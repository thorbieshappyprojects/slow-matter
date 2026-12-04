import { RESOURCES, type Content } from '@slow-matter/content';
import { cloneState } from './clone';
import { logFinding, useResearchCredit } from './story';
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
import { hasReadyWaiting, isNextToPay, queuedSeq, researchIndex } from './payments';
import { payWaiting } from './commands';
import { charterWorld, logOnce, sendOnce } from './letters';
import {
  isUnpaid,
  type EventOf,
  type GameState,
  type Planet,
  type ResearchItem,
  type ResourceAmounts,
} from './state';

/**
 * Research (GAME_DESIGN.md section 6). Every planet with a lab keeps its own research queue, at its
 * own lab's speed, paid from its own stock. As many run at once as Research Network allows (one, plus
 * one per level). A field queued or under way on one planet cannot be taken up on another. Research
 * applies everywhere at once. All queues live in one list, `state.research.queue`; a planet's queue
 * is its items in that order.
 */

/** One planet's research queue, in order. */
export function planetResearch(state: GameState, planetId: string): ResearchItem[] {
  return state.research.queue.filter((q) => q.planetId === planetId);
}

/** How many research items may run at once: one, plus one per Research Network level. */
export function researchStreams(state: GameState, content: Content): number {
  return 1 + researchNetworkLevel(state, content);
}

/** How many research items are under way now. */
export function researchRunning(state: GameState): number {
  return state.research.queue.filter((q) => q.startedAt !== null).length;
}

/** What a level of a field needs: its own entry for a field with levels, else the field's. */
export function researchRequires(content: Content, id: string, level: number) {
  const r = content.researchById[id];
  if (!r) throw new Error(`unknown research "${id}"`);
  return r.levels?.[level - 1]?.requires ?? r.requires;
}

export function researchCost(content: Content, id: string, level: number): ResourceAmounts {
  const r = content.researchById[id];
  if (!r) throw new Error(`unknown research "${id}"`);
  const own = r.levels?.[level - 1];
  if (own) return { ...own.cost };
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

/** The lab levels that set research speed on this planet: its own lab. */
export function labLevels(state: GameState, planet: Planet, content: Content): number {
  return planetEconomy(state, planet, content).labLevel;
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
  const requires = researchRequires(content, id, level);
  if (planetEconomy(state, planet, content).labLevel < requires.labLevel)
    return 'requirementsNotMet';
  for (const [req, min] of Object.entries(requires.research)) {
    if (researchLevel(state, req) < min) return 'requirementsNotMet';
  }
  if (state.research.queue.some((q) => q.research === id && q.planetId !== planet.id))
    return 'researchElsewhere';
  if (planetResearch(state, planet.id).length >= content.economy.researchQueueSlots)
    return 'researchQueueFull';
  // Resources are not a blocker: research the stock does not cover waits in the queue, unpaid.
  return null;
}

/** Whether queued research would be paid at once: the stock covers it and nothing waits ahead. */
export function researchPaysNow(state: GameState, planet: Planet, id: string, content: Content) {
  const cost = researchCost(content, id, nextResearchLevel(state, id));
  const have = resourcesAt(planet, state.time);
  return (
    RESOURCES.every((r) => have[r] >= cost[r]) &&
    !planetResearch(state, planet.id).some((q) => isUnpaid(q)) &&
    !hasReadyWaiting(state, planet)
  );
}

/**
 * Starts research while streams are free: on each planet the item its queue takes up next, oldest
 * order first. An unpaid one is paid by its planet first, or waits until that stock covers it;
 * recompute schedules the moment. Mutates the draft.
 */
export function startNextResearch(draft: GameState, content: Content): void {
  startResearchHeads(draft, content);
  // Which research item is ready to pay depends on every queue and on the free streams, and so
  // does what each planet pays next: every planet's alarm is set anew.
  for (const id of Object.keys(draft.planets).sort()) {
    const p = draft.planets[id];
    if (p) scheduleAffordable(draft, p);
  }
}

/** Moves an item to the head of its planet's research queue, keeping the other planets' places. */
function toPlanetFront(queue: ResearchItem[], item: ResearchItem): void {
  const index = queue.indexOf(item);
  const first = queue.findIndex((q) => q.planetId === item.planetId);
  if (index <= first) return;
  queue.splice(index, 1);
  queue.splice(first, 0, item);
}

/** The item each planet's research queue takes up next, oldest order first. */
function researchHeads(draft: GameState): ResearchItem[] {
  return [...new Set(draft.research.queue.map((q) => q.planetId))]
    .map((id) => {
      const index = researchIndex(draft, id);
      return index < 0 ? undefined : planetResearch(draft, id)[index];
    })
    .filter((q) => q !== undefined)
    .sort((a, b) => queuedSeq(a) - queuedSeq(b));
}

function startResearchHeads(draft: GameState, content: Content): void {
  const streams = researchStreams(draft, content);
  for (let guard = 0; guard <= draft.research.queue.length; guard++) {
    // Each head is paid in its planet's turn, whether or not a stream is free for it.
    for (const item of researchHeads(draft)) pay(draft, item, content);
    if (researchRunning(draft) >= streams) return;
    const ready = researchHeads(draft).find((item) => !isUnpaid(item));
    if (!ready) return;
    start(draft, ready, content);
  }
}

/** Pays for this item if its planet's turn has come and the stock covers it. Mutates. */
function pay(draft: GameState, item: ResearchItem, content: Content): void {
  const planet = draft.planets[item.planetId];
  if (!isUnpaid(item) || !planet || planet.occupation) return;
  if (!isNextToPay(draft, planet.id, item.id)) return;
  const have = resourcesAt(planet, draft.time);
  if (RESOURCES.some((r) => have[r] < item.cost[r])) return;
  settle(planet, draft.time);
  for (const r of RESOURCES) planet.stocks[r].amount -= item.cost[r];
  item.paid = true;
  recompute(draft, planet, content);
}

/** Starts a paid item at the head of its planet's queue. Mutates. */
function start(draft: GameState, item: ResearchItem, content: Content): void {
  const planet = draft.planets[item.planetId];
  toPlanetFront(draft.research.queue, item);
  const labs = planet ? labLevels(draft, planet, content) : 0;
  item.startedAt = draft.time;
  const seconds = researchSeconds(draft, labs, item.cost, content);
  // Proof: what is left of the released lab work is taken off research as it starts.
  item.endsAt = draft.time + seconds - useResearchCredit(draft, seconds);
  schedule(draft, { kind: 'researchComplete', time: item.endsAt, itemId: item.id });
}

export function completeResearch(
  draft: GameState,
  event: EventOf<'researchComplete'>,
  content: Content,
): void {
  const index = draft.research.queue.findIndex((q) => q.id === event.itemId);
  const head = draft.research.queue[index];
  if (!head || head.startedAt === null)
    throw new Error(`researchComplete ${event.itemId} does not match the queue`);
  draft.research.queue.splice(index, 1);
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
  logFinding(draft, content, head.research, head.level);
  // Research the Chairs notice (STORY_PLAN.md 8, P28).
  for (const n of content.correspondence.researchNotices)
    if (n.research === head.research && n.level === head.level)
      sendOnce(draft, content, `research:${n.letter}`, n.house, n.letter);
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
  // Heads may have changed: when the planets with research can pay is scheduled anew.
  const touched = new Set([item.planetId, ...draft.research.queue.map((q) => q.planetId)]);
  for (const id of [...touched].sort()) {
    const p = draft.planets[id];
    if (!p) continue;
    settle(p, draft.time);
    recompute(draft, p, content);
  }
  return { ok: true, state: draft };
}
