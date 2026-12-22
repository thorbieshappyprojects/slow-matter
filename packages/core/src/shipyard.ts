import { RESOURCES, type Content } from '@slow-matter/content';
import { cloneState } from './clone';
import { fail, type CommandErrorCode, type CommandResult } from './errors';
import { schedule, unschedule } from './events';
import { floorToNumber, product } from './fraction';
import {
  levelOf,
  planetEconomy,
  recompute,
  resourcesAt,
  scheduleAffordable,
  settle,
  unitSeconds,
} from './economy';
import { researchLevel } from './modifiers';
import { isUnpaid, type EventOf, type GameState, type Planet } from './state';
import { hasReadyWaiting, isNextToPay, orderCost, orderIndex, toFront } from './payments';
import { payWaiting } from './commands';
import { orderUnitCost, totalCost, unitOf } from './units';
import { nextUnit, startWork, syncWork, workSeconds } from './work';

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
  // Resources are not a blocker: an order the stock does not cover waits in the queue, unpaid.
  return null;
}

/** Whether an order would be paid at once: the stock covers it and nothing on the planet waits. */
export function orderPaysNow(
  state: GameState,
  planet: Planet,
  unit: string,
  count: number,
  content: Content,
): boolean {
  const cost = totalCost(orderUnitCost(content, unit), count);
  const have = resourcesAt(planet, state.time);
  return (
    RESOURCES.every((r) => have[r] >= cost[r]) &&
    !planet.shipyard.some(isUnpaid) &&
    !hasReadyWaiting(state, planet)
  );
}

/** The most units of this type the planet can order right now. */
export function maxAffordable(
  state: GameState,
  planet: Planet,
  unit: string,
  content: Content,
): number {
  const cost = orderUnitCost(content, unit);
  const have = resourcesAt(planet, state.time);
  let n = Infinity;
  for (const r of RESOURCES) if (cost[r] > 0) n = Math.min(n, Math.floor(have[r] / cost[r]));
  const allowed = unitsAllowed(state, planet, unit, content);
  if (allowed !== null) n = Math.min(n, allowed);
  return Number.isFinite(n) ? n : 0;
}

export function startNextOrder(draft: GameState, planet: Planet, content: Content): void {
  const index = orderIndex(planet, draft.time);
  if (index < 0) return;
  toFront(planet.shipyard, index);
  const head = planet.shipyard[0];
  if (!head) return;
  if (isUnpaid(head)) {
    // Not yet: something queued earlier pays first, or the stock does not cover the order.
    const cost = orderCost(head);
    const have = resourcesAt(planet, draft.time);
    if (!isNextToPay(draft, planet.id, head.id) || RESOURCES.some((r) => have[r] < cost[r])) {
      // The head may have just changed: the alarm is set for whatever the planet pays next.
      scheduleAffordable(draft, planet);
      return;
    }
    settle(planet, draft.time);
    for (const r of RESOURCES) planet.stocks[r].amount -= cost[r];
    head.paid = true;
    recompute(draft, planet, content);
  }
  const econ = planetEconomy(draft, planet, content);
  const base = unitSeconds(draft, econ, head.unitCost, content);
  head.work = startWork(base, econ.workRatePermille, draft.time);
  head.unitSeconds = workSeconds(base, econ.workRatePermille);
  head.nextAt = draft.time + head.unitSeconds;
  schedule(draft, { kind: 'unitBuilt', time: head.nextAt, planetId: planet.id, orderId: head.id });
  syncWork(draft, planet, econ.workRatePermille, content);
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
    head.nextAt = head.work ? nextUnit(head.work, draft.time) : draft.time + head.unitSeconds;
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
  const free = draft.settings.testInstant === true;
  const each = free ? { metal: 0, crystal: 0, fuel: 0 } : orderUnitCost(content, unit);
  const cost = totalCost(each, count);
  payWaiting(draft, p, content);
  const paid = free || orderPaysNow(draft, p, unit, count, content);
  settle(p, draft.time);
  if (paid) for (const r of RESOURCES) p.stocks[r].amount -= cost[r];
  p.shipyard.push({
    id: `o${String(draft.nextId++)}`,
    unit,
    kind: u.kind,
    total: count,
    built: 0,
    unitCost: each,
    paid,
    unitSeconds: null,
    nextAt: null,
  });
  recompute(draft, p, content);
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
  // An unpaid order took nothing, so it gives nothing back.
  for (const r of isUnpaid(order) ? [] : RESOURCES) {
    p.stocks[r].amount +=
      order.unitCost[r] * (remaining - started) +
      floorToNumber(product(order.unitCost[r] * started, content.economy.cancelRefundStarted));
  }
  recompute(draft, p, content);
  p.shipyard.splice(index, 1);
  unschedule(draft, (e) => e.kind === 'unitBuilt' && e.orderId === orderId);
  recompute(draft, p, content);
  startNextOrder(draft, p, content);
  return { ok: true, state: draft };
}
