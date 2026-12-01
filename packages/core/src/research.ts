import { RESOURCES, type Content } from '@slow-matter/content';
import { cloneState } from './clone';
import { useResearchCredit } from './story';
import { fail, type CommandErrorCode, type CommandResult } from './errors';
import { schedule, unschedule } from './events';
import { ONE, floorToNumber, power, product } from './fraction';
import {
  planetEconomy,
  recomputeAll,
  researchSeconds,
  resourcesAt,
  scheduleAffordable,
  settle,
  recompute,
} from './economy';
import { researchLevel, researchNetworkLevel } from './modifiers';
import { hasReadyWaiting, isNextToPay, researchIndex, toFront } from './payments';
import { payWaiting } from './commands';
import { charterWorld, logOnce } from './letters';
import { isUnpaid, type EventOf, type GameState, type Planet, type ResourceAmounts } from './state';

/** One research runs at a time for the whole empire. Research applies everywhere at once. */

export function researchCost(content: Content, id: string, level: number): ResourceAmounts {
  const r = content.researchById[id];
  if (!r) throw new Error(`unknown research "${id}"`);
  const g = power(r.growth, level - 1);
  return {
    metal: floorToNumber(product(r.cost.metal, g)),
    crystal: floorToNumber(product(r.cost.crystal, g)),
    fuel: floorToNumber(product(r.cost.fuel, g)),
  };
}

export function nextResearchLevel(state: GameState, id: string): number {
  return (
    researchLevel(state, id) + state.research.queue.filter((q) => q.research === id).length + 1
  );
}

/** The lab on this planet plus the next-highest labs elsewhere, one per Research Network level. */
export function labLevels(state: GameState, planet: Planet, content: Content): number {
  const own = planetEconomy(state, planet, content).labLevel;
  const others = Object.values(state.planets)
    .filter((p) => p.id !== planet.id)
    .map((p) => planetEconomy(state, p, content).labLevel)
    .sort((a, b) => b - a)
    .slice(0, researchNetworkLevel(state, content));
  return others.reduce((sum, level) => sum + level, own);
}

export function researchBlocker(
  state: GameState,
  planet: Planet,
  id: string,
  content: Content,
): CommandErrorCode | null {
  const r = content.researchById[id];
  if (!r) return 'unknownResearch';
  const level = nextResearchLevel(state, id);
  if (r.maxLevel !== undefined && level > r.maxLevel) return 'maxLevel';
  if (planetEconomy(state, planet, content).labLevel < r.requires.labLevel)
    return 'requirementsNotMet';
  for (const [req, min] of Object.entries(r.requires.research)) {
    if (researchLevel(state, req) < min) return 'requirementsNotMet';
  }
  if (state.research.queue.length >= content.economy.researchQueueSlots) return 'researchQueueFull';
  // Resources are not a blocker: research the stock does not cover waits in the queue, unpaid.
  return null;
}

/** Whether queued research would be paid at once: the stock covers it and nothing waits ahead. */
export function researchPaysNow(state: GameState, planet: Planet, id: string, content: Content) {
  const cost = researchCost(content, id, nextResearchLevel(state, id));
  const have = resourcesAt(planet, state.time);
  return (
    RESOURCES.every((r) => have[r] >= cost[r]) &&
    !state.research.queue.some((q) => isUnpaid(q)) &&
    !hasReadyWaiting(state, planet)
  );
}

/**
 * Starts the head of the research queue if nothing is under way. An unpaid head is paid by its
 * planet first, or waits until that stock covers it; recompute schedules the moment. Mutates the draft.
 */
export function startNextResearch(draft: GameState, content: Content): void {
  startResearchHead(draft, content);
  // The shared queue decides which research item is ready to pay, and so what each planet pays
  // next: every planet's alarm is set anew.
  for (const id of Object.keys(draft.planets).sort()) {
    const p = draft.planets[id];
    if (p) scheduleAffordable(draft, p);
  }
}

function startResearchHead(draft: GameState, content: Content): void {
  const index = researchIndex(draft);
  if (index < 0) return;
  toFront(draft.research.queue, index);
  const head = draft.research.queue[0];
  if (!head) return;
  const planet = draft.planets[head.planetId];
  if (isUnpaid(head)) {
    if (!planet || planet.occupation) return;
    if (!isNextToPay(draft, planet.id, head.id)) return;
    const have = resourcesAt(planet, draft.time);
    if (RESOURCES.some((r) => have[r] < head.cost[r])) return;
    settle(planet, draft.time);
    for (const r of RESOURCES) planet.stocks[r].amount -= head.cost[r];
    head.paid = true;
    recompute(draft, planet, content);
  }
  const labs = planet ? labLevels(draft, planet, content) : 0;
  head.startedAt = draft.time;
  const seconds = researchSeconds(draft, labs, head.cost, content);
  // Proof: what is left of the released lab work is taken off research as it starts.
  head.endsAt = draft.time + seconds - useResearchCredit(draft, seconds);
  schedule(draft, { kind: 'researchComplete', time: head.endsAt, itemId: head.id });
}

export function completeResearch(
  draft: GameState,
  event: EventOf<'researchComplete'>,
  content: Content,
): void {
  const head = draft.research.queue[0];
  if (head?.id !== event.itemId)
    throw new Error(`researchComplete ${event.itemId} does not match the queue`);
  draft.research.queue.shift();
  // Production, energy, and fuel burn can all change, so every planet is brought forward first.
  for (const p of Object.values(draft.planets)) settle(p, draft.time);
  draft.research.levels[head.research] = head.level;
  recomputeAll(draft, content);
  draft.inbox.push({
    kind: 'researchComplete',
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    research: head.research,
    level: head.level,
  });
  logOnce(draft, content, 'firstResearch', {
    ...(charterWorld(draft) ? { planetId: charterWorld(draft)?.id } : {}),
  });
  startNextResearch(draft, content);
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
  const cost = researchCost(content, id, level);
  const paid = researchPaysNow(draft, p, id, content);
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

export function cancelResearch(state: GameState, itemId: string, content: Content): CommandResult {
  const index = state.research.queue.findIndex((q) => q.id === itemId);
  const item = state.research.queue[index];
  if (!item) return fail('unknownQueueItem');
  if (state.research.queue.slice(index + 1).some((q) => q.research === item.research)) {
    return fail('cancelHigherLevelFirst');
  }
  const draft = cloneState(state);
  const planet = draft.planets[item.planetId];
  if (planet && !isUnpaid(item)) {
    const share = item.startedAt === null ? ONE : content.economy.cancelRefundStarted;
    settle(planet, draft.time);
    for (const r of RESOURCES)
      planet.stocks[r].amount += floorToNumber(product(item.cost[r], share));
    recompute(draft, planet, content);
  }
  draft.research.queue.splice(index, 1);
  if (item.startedAt !== null)
    unschedule(draft, (e) => e.kind === 'researchComplete' && e.itemId === itemId);
  startNextResearch(draft, content);
  // The head may have changed: when its planet, and the cancelled item's, can pay is scheduled anew.
  const touched = new Set([item.planetId, draft.research.queue[0]?.planetId]);
  for (const id of [...touched].sort()) {
    const p = id === undefined ? undefined : draft.planets[id];
    if (!p) continue;
    settle(p, draft.time);
    recompute(draft, p, content);
  }
  return { ok: true, state: draft };
}
