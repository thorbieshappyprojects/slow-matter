import { RESOURCES, type Content, type ResourceId } from '@slow-matter/content';
import { cloneState } from './clone';
import { schedule, unschedule } from './events';
import { ONE, floorToNumber, product } from './fraction';
import {
  buildSeconds,
  levelCost,
  levelOf,
  planetEconomy,
  recompute,
  resourcesAt,
  settle,
} from './economy';
import { COMMAND_ERROR_CODES, fail, type CommandErrorCode, type CommandResult } from './errors';
import { recallFleet, sendFleet, type SendFleet } from './fleets';
import { cancelResearch, queueResearch } from './research';
import { cancelOrder, orderUnits } from './shipyard';
import { acceptOffer, exchange, raidConvoy } from './traders';
import { payTribute, updateExposure } from './houses';
import type { EventOf, GameState, Planet } from './state';

export type Command =
  | { type: 'queueBuilding'; planetId: string; building: string }
  | { type: 'cancelBuilding'; planetId: string; itemId: string }
  | { type: 'queueResearch'; planetId: string; research: string }
  | { type: 'cancelResearch'; itemId: string }
  | { type: 'orderUnits'; planetId: string; unit: string; count: number }
  | { type: 'cancelOrder'; planetId: string; orderId: string }
  | SendFleet
  | { type: 'recallFleet'; fleetId: string }
  | { type: 'exchange'; planetId: string; sell: ResourceId; buy: ResourceId; amount: number }
  | { type: 'acceptOffer'; offerId: string; amount: number }
  | { type: 'raidConvoy' }
  | { type: 'payTribute'; hostileId: string }
  | { type: 'pause' }
  | { type: 'unpause' };

export { COMMAND_ERROR_CODES, type CommandErrorCode, type CommandResult };

/** The level the next queued item of this building would reach. */
export function nextLevel(planet: Planet, building: string): number {
  return levelOf(planet, building) + planet.queue.filter((q) => q.building === building).length + 1;
}

/** Why `building` cannot be queued on `planet` right now, or null if it can. */
export function queueBlocker(
  state: GameState,
  planet: Planet,
  building: string,
  content: Content,
): CommandErrorCode | null {
  const b = content.buildingsById[building];
  if (!b) return 'unknownBuilding';
  const level = nextLevel(planet, building);
  if (b.maxLevel !== undefined && level > b.maxLevel) return 'maxLevel';
  for (const [req, min] of Object.entries(b.requires.buildings)) {
    if (levelOf(planet, req) < min) return 'requirementsNotMet';
  }
  for (const [req, min] of Object.entries(b.requires.research)) {
    if ((state.research.levels[req] ?? 0) < min) return 'requirementsNotMet';
  }
  const econ = planetEconomy(state, planet, content);
  if (planet.queue.length >= econ.queueSlots) return 'queueFull';
  if (econ.fieldsUsed >= econ.fieldsTotal) return 'noFreeFields';
  const cost = levelCost(content, building, level);
  const have = resourcesAt(planet, state.time);
  if (RESOURCES.some((r) => have[r] < cost[r])) return 'insufficientResources';
  return null;
}

/** Starts the head of the queue if nothing is under construction. Mutates the draft. */
export function startNextIfIdle(draft: GameState, planet: Planet, content: Content): void {
  const head = planet.queue[0];
  if (!head || head.startedAt !== null) return;
  head.startedAt = draft.time;
  head.endsAt = draft.time + buildSeconds(draft, planet, head.cost, content);
  schedule(draft, {
    kind: 'buildComplete',
    time: head.endsAt,
    planetId: planet.id,
    itemId: head.id,
  });
}

/** Event handler. Mutates the draft. */
export function completeBuild(
  draft: GameState,
  event: EventOf<'buildComplete'>,
  content: Content,
): void {
  const planet = draft.planets[event.planetId];
  const head = planet?.queue[0];
  if (!planet || head?.id !== event.itemId) {
    throw new Error(`buildComplete ${event.itemId} does not match the queue on ${event.planetId}`);
  }
  settle(planet, draft.time);
  planet.buildings[head.building] = head.level;
  planet.queue.shift();
  recompute(draft, planet, content);
  draft.inbox.push({
    kind: 'buildComplete',
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    planetId: planet.id,
    building: head.building,
    level: head.level,
  });
  startNextIfIdle(draft, planet, content);
}

function queueBuilding(
  state: GameState,
  planetId: string,
  building: string,
  content: Content,
): CommandResult {
  const planet = state.planets[planetId];
  if (!planet) return fail('unknownPlanet');
  const blocker = queueBlocker(state, planet, building, content);
  if (blocker) return fail(blocker);

  const draft = cloneState(state);
  const p = draft.planets[planetId] as Planet;
  const level = nextLevel(p, building);
  const cost = levelCost(content, building, level);
  settle(p, draft.time);
  for (const r of RESOURCES) p.stocks[r].amount -= cost[r];
  recompute(draft, p, content);
  p.queue.push({
    id: `q${String(draft.nextId++)}`,
    building,
    level,
    cost,
    startedAt: null,
    endsAt: null,
  });
  startNextIfIdle(draft, p, content);
  return { ok: true, state: draft };
}

/**
 * Refunds 100% if work has not started, the economy's started share (50%) if it has.
 * Only the highest queued level of a building can be cancelled, so later costs stay correct.
 */
function cancelBuilding(
  state: GameState,
  planetId: string,
  itemId: string,
  content: Content,
): CommandResult {
  const planet = state.planets[planetId];
  if (!planet) return fail('unknownPlanet');
  const index = planet.queue.findIndex((q) => q.id === itemId);
  const item = planet.queue[index];
  if (!item) return fail('unknownQueueItem');
  if (planet.queue.slice(index + 1).some((q) => q.building === item.building))
    return fail('cancelHigherLevelFirst');

  const draft = cloneState(state);
  const p = draft.planets[planetId] as Planet;
  const share = item.startedAt === null ? ONE : content.economy.cancelRefundStarted;
  settle(p, draft.time);
  for (const r of RESOURCES) p.stocks[r].amount += floorToNumber(product(item.cost[r], share));
  recompute(draft, p, content);
  p.queue.splice(index, 1);
  if (item.startedAt !== null) {
    unschedule(draft, (e) => e.kind === 'buildComplete' && e.itemId === itemId);
  }
  startNextIfIdle(draft, p, content);
  return { ok: true, state: draft };
}

/**
 * Validates and applies one command at `state.time`. Assumes the state is already advanced to now.
 * Never mutates its input and never throws for a rule violation.
 */
export function applyCommand(state: GameState, command: Command, content: Content): CommandResult {
  if (state.settings.paused && command.type !== 'unpause') {
    return fail(command.type === 'pause' ? 'alreadyPaused' : 'paused');
  }
  // An occupied planet's anchor is dark: it cannot be commanded until retaken.
  const planetId = 'planetId' in command ? command.planetId : undefined;
  if (planetId !== undefined && state.planets[planetId]?.occupation) return fail('planetOccupied');
  const result = dispatch(state, command, content);
  if (!result.ok) return result;
  updateExposure(result.state, content);
  return result;
}

function dispatch(state: GameState, command: Command, content: Content): CommandResult {
  switch (command.type) {
    case 'queueBuilding':
      return queueBuilding(state, command.planetId, command.building, content);
    case 'cancelBuilding':
      return cancelBuilding(state, command.planetId, command.itemId, content);
    case 'queueResearch':
      return queueResearch(state, command.planetId, command.research, content);
    case 'cancelResearch':
      return cancelResearch(state, command.itemId, content);
    case 'orderUnits':
      return orderUnits(state, command.planetId, command.unit, command.count, content);
    case 'cancelOrder':
      return cancelOrder(state, command.planetId, command.orderId, content);
    case 'sendFleet':
      return sendFleet(state, command, content);
    case 'recallFleet':
      return recallFleet(state, command.fleetId);
    case 'exchange':
      return exchange(state, command.planetId, command.sell, command.buy, command.amount, content);
    case 'acceptOffer':
      return acceptOffer(state, command.offerId, command.amount, content);
    case 'raidConvoy':
      return raidConvoy(state, content);
    case 'payTribute':
      return payTribute(state, command.hostileId, content);
    case 'pause':
    case 'unpause': {
      if (command.type === 'unpause' && !state.settings.paused) return fail('notPaused');
      const draft = cloneState(state);
      draft.settings.paused = command.type === 'pause';
      return { ok: true, state: draft };
    }
  }
}
