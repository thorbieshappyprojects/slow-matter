import { RESOURCES, type Content } from '@slow-matter/content';
import { cloneState } from './clone';
import { fail, type CommandErrorCode, type CommandResult } from './errors';
import { schedule, unschedule } from './events';
import { floorToNumber, product } from './fraction';
import { levelOf, recompute, resourcesAt, settle, unitSeconds } from './economy';
import { researchLevel } from './modifiers';
import type { EventOf, GameState, Planet } from './state';
import { totalCost, unitOf } from './units';

/** Ships and defences: one shipyard queue per planet, worked in sequence, one unit at a time. */

/** Units of a type that exist or are on order anywhere in the empire. */
export function empireCount(state: GameState, unit: string): number {
  let n = 0;
  for (const p of Object.values(state.planets)) {
    n += (p.ships[unit] ?? 0) + (p.defences[unit] ?? 0);
    for (const o of p.shipyard) if (o.unit === unit) n += o.total - o.built;
  }
  for (const f of Object.values(state.fleets)) n += f.ships[unit] ?? 0;
  return n;
}

export function planetCount(planet: Planet, unit: string): number {
  let n = (planet.ships[unit] ?? 0) + (planet.defences[unit] ?? 0);
  for (const o of planet.shipyard) if (o.unit === unit) n += o.total - o.built;
  return n;
}

/** How many more of this unit the limits allow, or null for no limit. */
export function unitsAllowed(
  state: GameState,
  planet: Planet,
  unit: string,
  content: Content,
): number | null {
  const u = unitOf(content, unit);
  const perPlanet = u.kind === 'defence' ? u.perPlanet : undefined;
  const perEmpire = u.kind === 'ship' ? u.perEmpire : undefined;
  if (perPlanet !== undefined) return Math.max(0, perPlanet - planetCount(planet, unit));
  if (perEmpire !== undefined) return Math.max(0, perEmpire - empireCount(state, unit));
  return null;
}

export function orderBlocker(
  state: GameState,
  planet: Planet,
  unit: string,
  count: number,
  content: Content,
): CommandErrorCode | null {
  if (!(unit in content.shipsById) && !(unit in content.defencesById)) return 'unknownUnit';
  if (!Number.isInteger(count) || count < 1) return 'invalidCount';
  const u = unitOf(content, unit);
  for (const [b, min] of Object.entries(u.requires.buildings))
    if (levelOf(planet, b) < min) return 'requirementsNotMet';
  for (const [r, min] of Object.entries(u.requires.research))
    if (researchLevel(state, r) < min) return 'requirementsNotMet';
  const allowed = unitsAllowed(state, planet, unit, content);
  if (allowed !== null && count > allowed) return 'limitReached';
  const cost = totalCost(u.cost, count);
  const have = resourcesAt(planet, state.time);
  if (RESOURCES.some((r) => have[r] < cost[r])) return 'insufficientResources';
  return null;
}

/** The most units of this type the planet can order right now. */
export function maxAffordable(
  state: GameState,
  planet: Planet,
  unit: string,
  content: Content,
): number {
  const u = unitOf(content, unit);
  const have = resourcesAt(planet, state.time);
  let n = Infinity;
  for (const r of RESOURCES) if (u.cost[r] > 0) n = Math.min(n, Math.floor(have[r] / u.cost[r]));
  const allowed = unitsAllowed(state, planet, unit, content);
  if (allowed !== null) n = Math.min(n, allowed);
  return Number.isFinite(n) ? n : 0;
}

export function startNextOrder(draft: GameState, planet: Planet, content: Content): void {
  const head = planet.shipyard[0];
  if (!head || head.unitSeconds !== null) return;
  head.unitSeconds = unitSeconds(draft, planet, head.unitCost, content);
  head.nextAt = draft.time + head.unitSeconds;
  schedule(draft, { kind: 'unitBuilt', time: head.nextAt, planetId: planet.id, orderId: head.id });
}

export function completeUnit(
  draft: GameState,
  event: EventOf<'unitBuilt'>,
  content: Content,
): void {
  const planet = draft.planets[event.planetId];
  const head = planet?.shipyard[0];
  if (!planet || head?.id !== event.orderId || head.unitSeconds === null) {
    throw new Error(`unitBuilt ${event.orderId} does not match the shipyard on ${event.planetId}`);
  }
  head.built += 1;
  const into = head.kind === 'ship' ? planet.ships : planet.defences;
  into[head.unit] = (into[head.unit] ?? 0) + 1;
  if (head.built < head.total) {
    head.nextAt = draft.time + head.unitSeconds;
    schedule(draft, {
      kind: 'unitBuilt',
      time: head.nextAt,
      planetId: planet.id,
      orderId: head.id,
    });
    return;
  }
  planet.shipyard.shift();
  draft.inbox.push({
    kind: 'unitsBuilt',
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    planetId: planet.id,
    unit: head.unit,
    count: head.total,
  });
  startNextOrder(draft, planet, content);
}

export function orderUnits(
  state: GameState,
  planetId: string,
  unit: string,
  count: number,
  content: Content,
): CommandResult {
  const planet = state.planets[planetId];
  if (!planet) return fail('unknownPlanet');
  const blocker = orderBlocker(state, planet, unit, count, content);
  if (blocker) return fail(blocker);
  const draft = cloneState(state);
  const p = draft.planets[planetId] as Planet;
  const u = unitOf(content, unit);
  const cost = totalCost(u.cost, count);
  settle(p, draft.time);
  for (const r of RESOURCES) p.stocks[r].amount -= cost[r];
  recompute(draft, p, content);
  p.shipyard.push({
    id: `o${String(draft.nextId++)}`,
    unit,
    kind: u.kind,
    total: count,
    built: 0,
    unitCost: { ...u.cost },
    unitSeconds: null,
    nextAt: null,
  });
  startNextOrder(draft, p, content);
  return { ok: true, state: draft };
}

/** Units not started are refunded in full, the unit in progress at the started share. */
export function cancelOrder(
  state: GameState,
  planetId: string,
  orderId: string,
  content: Content,
): CommandResult {
  const planet = state.planets[planetId];
  if (!planet) return fail('unknownPlanet');
  const index = planet.shipyard.findIndex((o) => o.id === orderId);
  const order = planet.shipyard[index];
  if (!order) return fail('unknownOrder');
  const draft = cloneState(state);
  const p = draft.planets[planetId] as Planet;
  const remaining = order.total - order.built;
  const started = order.unitSeconds !== null ? 1 : 0;
  settle(p, draft.time);
  for (const r of RESOURCES) {
    p.stocks[r].amount +=
      order.unitCost[r] * (remaining - started) +
      floorToNumber(product(order.unitCost[r] * started, content.economy.cancelRefundStarted));
  }
  recompute(draft, p, content);
  p.shipyard.splice(index, 1);
  unschedule(draft, (e) => e.kind === 'unitBuilt' && e.orderId === orderId);
  startNextOrder(draft, p, content);
  return { ok: true, state: draft };
}
