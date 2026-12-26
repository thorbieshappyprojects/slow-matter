import { type GameState, type Planet, isUnpaid, type EventOf } from './state';
import { type Content, RESOURCES } from '@slow-matter/content';
import { unitOf, totalCost, orderUnitCost } from './units';
import { type CommandErrorCode, type CommandResult, fail } from './errors';
import {
  levelOf,
  resourcesAt,
  scheduleAffordable,
  settle,
  recompute,
  planetEconomy,
  unitSeconds,
} from './economy';
import { researchLevel } from './modifiers';
import { hasReadyWaiting, orderIndex, toFront, orderCost, isNextToPay } from './payments';
import { breakCharter } from './exports';
import { startWork, workSeconds, syncWork, nextUnit } from './work';
import { schedule, unschedule } from './events';
import { sendKitNote } from './letters';
import { cloneState } from './clone';
import { floorToNumber, product } from './fraction';

/** Ships and defences: one shipyard queue per planet, worked in sequence, one unit at a time. */

/** Units of a type that exist or are on order anywhere in the empire. */
export function empireCount(state: GameState, unit: string): number {
  let n =
    state.campaign.earth &&
    (unit === 'flagship' || (unit === 'bulkCarrier' && state.campaign.earth.bulk))
      ? 1
      : 0;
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
  if (content.shipsById[unit]?.houseOnly) return 'unknownUnit';
  if (content.shipsById[unit]?.requiresHouse && !state.campaign.houseName)
    return 'requirementsNotMet';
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
    !hasReadyWaiting(state, planet, content)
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
    if (
      !isNextToPay(draft, planet.id, head.id, content) ||
      RESOURCES.some((r) => have[r] < cost[r])
    ) {
      // The head may have just changed: the alarm is set for whatever the planet pays next.
      scheduleAffordable(draft, planet, content);
      return;
    }
    settle(planet, draft.time);
    for (const r of RESOURCES) planet.stocks[r].amount -= cost[r];
    head.paid = true;
    recompute(draft, planet, content);
  }
  // This is the first actual work on a paid order, including automatic promotion while away.
  if (head.unit === 'flagship') breakCharter(draft, content, { planetId: planet.id });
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
  if (head.unit === 'freighter' && !draft.correspondence.occasions.includes('firstFreighter')) {
    draft.correspondence.occasions.push('firstFreighter');
    sendKitNote(draft, content, 'firstFreighter', { planetId: planet.id });
  }
  if (head.unit === 'flagship') {
    const seen = draft.campaign.milestones.includes('earthDrive');
    if (!seen) draft.campaign.milestones.push('earthDrive');
    sendKitNote(draft, content, seen ? 'driveRestored' : 'driveReady', { planetId: planet.id });
  }
  head.built += 1;
  const into = head.kind === 'ship' ? planet.ships : planet.defences;
  into[head.unit] = (into[head.unit] ?? 0) + 1;
  if (head.built < head.total) {
    if (!head.work) throw new Error('Missing Shipyard work clock');
    head.nextAt = nextUnit(head.work, draft.time);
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
