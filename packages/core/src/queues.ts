import { prerequisites } from './prerequisites';
import { type Planet, type ResourceAmounts, type GameState, isUnpaid } from './state';
import { resourcesAt, scheduleAffordable, settle, recompute, buildSeconds } from './economy';
import { RESOURCES, type Content } from '@slow-matter/content';
import { buildIndex, toFront, isNextToPay, nextToPay } from './payments';
import { schedule } from './events';
import { startNextResearch, researchBlocker, researchPaysNow } from './research';
import { startNextOrder, orderBlocker, orderPaysNow } from './shipyard';
import { type CommandResult, fail } from './errors';
import { cloneState } from './clone';
import { nextResearchLevel, researchCost } from './researchCosts';
import { unitOf, orderUnitCost, totalCost } from './units';

/** Whether the planet's stock covers a cost right now. */
export function canAfford(planet: Planet, cost: ResourceAmounts, t: number): boolean {
  const have = resourcesAt(planet, t);
  return RESOURCES.every((r) => have[r] >= cost[r]);
}

/**
 * Starts the head of the queue if nothing is under construction. An unpaid head is paid first, or
 * waits until the stock covers it; recompute schedules the moment. Mutates the draft.
 */
export function startNextIfIdle(draft: GameState, planet: Planet, content: Content): void {
  // An item the storage can never hold is passed over: the next one that fits moves up.
  const index = buildIndex(draft, planet, content);
  if (index < 0) return;
  toFront(planet.queue, index);
  const head = planet.queue[0];
  if (!head) return;
  if (isUnpaid(head)) {
    // Not yet: something queued earlier pays first, or the stock does not cover it. Recompute has
    // scheduled queueAffordable for the moment it does.
    if (
      !isNextToPay(draft, planet.id, head.id, content) ||
      !canAfford(planet, head.cost, draft.time)
    ) {
      // The head may have just changed: the alarm is set for whatever the planet pays next.
      scheduleAffordable(draft, planet, content);
      return;
    }
    settle(planet, draft.time);
    for (const r of RESOURCES) planet.stocks[r].amount -= head.cost[r];
    head.paid = true;
    recompute(draft, planet, content);
  }
  head.startedAt = draft.time;
  head.endsAt = draft.time + buildSeconds(draft, planet, head.cost, content, head);
  schedule(draft, {
    kind: 'buildComplete',
    time: head.endsAt,
    planetId: planet.id,
    itemId: head.id,
  });
}

/**
 * Pays and starts what this planet has waiting, in queue order, for as long as the stock covers the
 * next item. Mutates the draft.
 */
export function payWaiting(draft: GameState, planet: Planet, content: Content): void {
  for (;;) {
    const next = nextToPay(draft, planet, content);
    if (!next || !canAfford(planet, next.cost, draft.time)) {
      // Waiting again: what comes next may not be what the alarm was set for, so set it anew.
      scheduleAffordable(draft, planet, content);
      return;
    }
    if (next.kind === 'building') startNextIfIdle(draft, planet, content);
    else if (next.kind === 'research') startNextResearch(draft, content);
    else startNextOrder(draft, planet, content);
    // Each pass pays one item or stops: nothing is paid twice and the loop ends.
    if (isUnpaid(next.item)) return;
  }
}

export function queueResearch(
  state: GameState,
  planetId: string,
  id: string,
  content: Content,
): CommandResult {
  const planet = state.planets[planetId];
  if (!planet) return fail('unknownPlanet');
  const blocker = researchBlocker(state, planet, id, content);
  if (blocker) return fail(blocker);
  const draft = cloneState(state);
  const p = draft.planets[planetId] as Planet;
  // Anything waiting on this planet that has become affordable goes first, so it pays in order.
  payWaiting(draft, p, content);
  const level = nextResearchLevel(draft, id);
  const free = draft.settings.testInstant === true;
  const cost = free ? { metal: 0, crystal: 0, fuel: 0 } : researchCost(content, id, level);
  const paid = free
    ? !prerequisites(draft, p, { research: id, level }, content).length
    : researchPaysNow(draft, p, id, content);
  if (paid) {
    settle(p, draft.time);
    for (const r of RESOURCES) p.stocks[r].amount -= cost[r];
  }
  draft.research.queue.push({
    id: `s${String(draft.nextId++)}`,
    research: id,
    level,
    cost,
    planetId,
    paid,
    startedAt: null,
    endsAt: null,
  });
  recompute(draft, p, content);
  startNextResearch(draft, content);
  return { ok: true, state: draft };
}

export function orderUnits(
  state: GameState,
  planetId: string,
  unit: string,
  count: number,
  content: Content,
  confirmed = false,
): CommandResult {
  const planet = state.planets[planetId];
  if (!planet) return fail('unknownPlanet');
  const blocker = orderBlocker(state, planet, unit, count, content);
  if (blocker) return fail(blocker);
  if (unit === 'flagship' && state.charter.standing !== 'broken' && !confirmed)
    return fail('wouldBreakCharter');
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
