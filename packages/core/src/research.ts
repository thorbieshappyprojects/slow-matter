import { RESOURCES, type Content } from '@slow-matter/content';
import { cloneState } from './clone';
import { fail, type CommandErrorCode, type CommandResult } from './errors';
import { schedule, unschedule } from './events';
import { ONE, floorToNumber, power, product } from './fraction';
import {
  planetEconomy,
  recomputeAll,
  researchSeconds,
  resourcesAt,
  settle,
  recompute,
} from './economy';
import { researchLevel, researchNetworkLevel } from './modifiers';
import type { EventOf, GameState, Planet, ResourceAmounts } from './state';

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
  const cost = researchCost(content, id, level);
  const have = resourcesAt(planet, state.time);
  if (RESOURCES.some((res) => have[res] < cost[res])) return 'insufficientResources';
  return null;
}

/** Starts the head of the research queue if nothing is under way. Mutates the draft. */
export function startNextResearch(draft: GameState, content: Content): void {
  const head = draft.research.queue[0];
  if (!head || head.startedAt !== null) return;
  const planet = draft.planets[head.planetId];
  const labs = planet ? labLevels(draft, planet, content) : 0;
  head.startedAt = draft.time;
  head.endsAt = draft.time + researchSeconds(draft, labs, head.cost, content);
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
  const level = nextResearchLevel(draft, id);
  const cost = researchCost(content, id, level);
  settle(p, draft.time);
  for (const r of RESOURCES) p.stocks[r].amount -= cost[r];
  recompute(draft, p, content);
  draft.research.queue.push({
    id: `s${String(draft.nextId++)}`,
    research: id,
    level,
    cost,
    planetId,
    startedAt: null,
    endsAt: null,
  });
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
  if (planet) {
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
  return { ok: true, state: draft };
}
