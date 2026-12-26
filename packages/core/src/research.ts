import { prerequisites, requiredBy } from './prerequisites';
import { type GameState, type ResearchItem, type Planet, isUnpaid, type EventOf } from './state';
import { type Content, RESOURCES } from '@slow-matter/content';
import { researchNetworkLevel } from './modifiers';
import { type CommandErrorCode, type CommandResult, fail } from './errors';
import { nextResearchLevel, researchCost } from './researchCosts';
import {
  planetEconomy,
  resourcesAt,
  scheduleAffordable,
  settle,
  recompute,
  researchSeconds,
  recomputeAll,
} from './economy';
import { hasReadyWaiting, researchIndex, queuedSeq, isNextToPay } from './payments';
import { licensedSeconds } from './account';
import { startWork, workSeconds, syncWork } from './work';
import { schedule, unschedule } from './events';
import { scheduleDetection } from './raidSignals';
import { leadsOnResearch } from './leads';
import { sendKitNote } from './letters';
import { cloneState } from './clone';
import { ONE, floorToNumber, product } from './fraction';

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
  if (prerequisites(state, planet, { research: id, level }, content).some((n) => !n.order))
    return 'requirementsNotMet';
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
    !prerequisites(state, planet, { research: id, level: nextResearchLevel(state, id) }, content)
      .length &&
    RESOURCES.every((r) => have[r] >= cost[r]) &&
    !planetResearch(state, planet.id).some((q) => isUnpaid(q)) &&
    !hasReadyWaiting(state, planet, content)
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
    if (p) scheduleAffordable(draft, p, content);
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
function researchHeads(draft: GameState, content: Content): ResearchItem[] {
  return [...new Set(draft.research.queue.map((q) => q.planetId))]
    .map((id) => {
      const index = researchIndex(draft, id, content);
      return index < 0 ? undefined : planetResearch(draft, id)[index];
    })
    .filter((q) => q !== undefined)
    .sort((a, b) => queuedSeq(a) - queuedSeq(b));
}

function startResearchHeads(draft: GameState, content: Content): void {
  const streams = researchStreams(draft, content);
  for (let guard = 0; guard <= draft.research.queue.length; guard++) {
    // Each head is paid in its planet's turn, whether or not a stream is free for it.
    for (const item of researchHeads(draft, content)) pay(draft, item, content);
    if (researchRunning(draft) >= streams) return;
    const ready = researchHeads(draft, content).find((item) => !isUnpaid(item));
    if (!ready) return;
    start(draft, ready, content);
  }
}

/** Pays for this item if its planet's turn has come and the stock covers it. Mutates. */
function pay(draft: GameState, item: ResearchItem, content: Content): void {
  const planet = draft.planets[item.planetId];
  if (!isUnpaid(item) || !planet || planet.occupation) return;
  if (!isNextToPay(draft, planet.id, item.id, content)) return;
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
  if (!planet) throw new Error(`Missing research planet ${item.planetId}`);
  const econ = planetEconomy(draft, planet, content);
  item.startedAt = draft.time;
  const seconds = licensedSeconds(
    draft,
    item.research,
    item.level,
    researchSeconds(draft, econ.labLevel, item.cost, content),
    content,
  );
  // Proof: what is left of the released lab work is taken off research as it starts.
  item.work = startWork(seconds, econ.workRatePermille, draft.time);
  item.endsAt = draft.time + workSeconds(seconds, econ.workRatePermille);
  schedule(draft, { kind: 'researchComplete', time: item.endsAt, itemId: item.id });
  syncWork(draft, planet, econ.workRatePermille, content);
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
  if (head.research === 'sensors') {
    for (const h of Object.values(draft.hostiles)) scheduleDetection(draft, h, content);
  }
  leadsOnResearch(draft, head.research, head.level);
  const maxDrive = content.researchById.keelCutting?.maxLevel;
  if (head.research === 'keelCutting' && maxDrive && head.level === Math.ceil(maxDrive / 2))
    sendKitNote(draft, content, 'driveCrossing');
  if (
    head.research === 'keelCutting' &&
    head.level === maxDrive &&
    draft.charter.standing !== 'broken'
  ) {
    const inspection = draft.time + content.notes.earth.inspectionHours * 3600;
    const scout = Object.values(draft.houses.colonies).find(
      (h) => h.house === content.houses.charterHouse,
    );
    draft.campaign.testSite = {
      planetId: head.planetId,
      at: draft.time,
      inspection,
      ...(scout ? { source: scout.id } : {}),
    };
    if (scout) schedule(draft, { kind: 'driveInspection', time: inspection });
  }
  recomputeAll(draft, content);
  draft.inbox.push({
    kind: 'researchComplete',
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    research: head.research,
    level: head.level,
  });
  startNextResearch(draft, content);
}

export function cancelResearch(state: GameState, itemId: string, content: Content): CommandResult {
  const index = state.research.queue.findIndex((q) => q.id === itemId);
  const item = state.research.queue[index];
  if (!item) return fail('unknownQueueItem');
  if (state.research.queue.slice(index + 1).some((q) => q.research === item.research)) {
    return fail('cancelHigherLevelFirst');
  }
  const payer = state.planets[item.planetId];
  if (payer && requiredBy(state, payer, itemId, content)) return fail('orderRequired');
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
