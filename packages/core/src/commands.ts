import { prerequisites, requiredBy } from './prerequisites';
import { type Guidance, type GameState, type Planet, type EventOf, isUnpaid } from './state';
import { type SendFleet, sendFleet, recallFleet } from './fleets';
import { type StartRoute, type UpdateRoute, startRoute, updateRoute, endRoute } from './routes';
import { type MoveQueueItem, type PayFirst, moveQueueItem, payFirst } from './reorder';
import {
  type ReserveOrder,
  type MakeUpDelivery,
  type SetCollectionPayment,
  type PayArrearsNotes,
  updateReserve,
  reserveOrder,
  makeUpDelivery,
  setCollectionPayment,
  payArrearsNotes,
} from './collection';
import { type PayPassage, payPassage } from './exports';
import { type Decide, decide } from './seamEvents';
import { type EarthCommand, earthCommand } from './earth';
import { type BrokerCommand, brokerCommand } from './broker';
import { type AnswerPact, answerPact } from './pacts';
import { type SignGuarantee, signGuarantee } from './guaranteePlan';
import { type OfferCharter, offerCharter } from './founding';
import { type ResourceId, type Content, RESOURCES } from '@slow-matter/content';
import { COMMAND_ERROR_CODES, type CommandErrorCode, type CommandResult, fail } from './errors';
import { nextResearchLevel } from './researchCosts';
import { queueResearch, startNextIfIdle, payWaiting, canAfford, orderUnits } from './queues';
import {
  levelOf,
  starterKit,
  difficultyOf,
  planetEconomy,
  settle,
  recompute,
  levelCost,
  recomputeAll,
} from './economy';
import { markMilestone } from './milestones';
import { leadsOnBuild } from './leads';
import { cloneState } from './clone';
import { hasReadyWaiting } from './payments';
import { ONE, floorToNumber, product } from './fraction';
import { unschedule } from './events';
import { disassemblyPlan } from './disassembly';
import { coloniesPlanned } from './colonies';
import { coloniesAllowed } from './modifiers';
import { campaignOver, campaignCheck } from './campaign';
import { returnToEarth } from './passage';
import { cancelResearch } from './research';
import { cancelOrder } from './shipyard';
import { acceptOffer, raidConvoy } from './traders';
import { payTribute } from './houses';
import { buyLicence } from './account';
import { buyImport, buyShips } from './markets';

export type Command =
  | { type: 'guidance'; level: Guidance; resetLessons?: boolean }
  | { type: 'lesson'; topic: string; status: 'seen' | 'skipped' | 'done' | 'replay' }
  | { type: 'queueBuilding'; planetId: string; building: string }
  | { type: 'cancelBuilding'; planetId: string; itemId: string }
  | { type: 'disassembleBuilding'; planetId: string; building: string; level: number }
  | { type: 'queueResearch'; planetId: string; research: string }
  | { type: 'cancelResearch'; itemId: string }
  /** Queues levels up to `level`, as many as fit; refused only if not even one does. */
  | { type: 'queueBuildingTo'; planetId: string; building: string; level: number }
  | { type: 'queueResearchTo'; planetId: string; research: string; level: number }
  | { type: 'returnToEarth'; confirmed: boolean }
  | { type: 'orderUnits'; planetId: string; unit: string; count: number; breakCharter?: boolean }
  | { type: 'cancelOrder'; planetId: string; orderId: string }
  | SendFleet
  | { type: 'recallFleet'; fleetId: string }
  | StartRoute
  | UpdateRoute
  | { type: 'endRoute'; fleetId: string }
  /** Moves a waiting item up, down, or to the top of its queue. */
  | MoveQueueItem
  | PayFirst
  | ReserveOrder
  | MakeUpDelivery
  | SetCollectionPayment
  | PayArrearsNotes
  | PayPassage
  | Decide
  | EarthCommand
  | BrokerCommand
  | { type: 'acceptOffer'; offerId: string; amount: number; inNotes?: boolean }
  | { type: 'raidConvoy' }
  | { type: 'payTribute'; hostileId: string; inNotes?: boolean }
  /** 1 to 24 characters after trimming, or null to restore the default name. */
  | { type: 'renamePlanet'; planetId: string; name: string | null }
  | { type: 'buyLicence'; research: string }
  | { type: 'setTestInstant'; on: boolean }
  | AnswerPact
  | SignGuarantee
  | OfferCharter
  | { type: 'buyImport'; resource: ResourceId; amount: number }
  | { type: 'buyShips'; unit: string; count: number }
  /** Makes a holding an outpost, if a place under the outpost limit is free. */
  | { type: 'developHolding'; planetId: string }
  /** Admin and playtesting only: change the running game's speed. Times already fixed stay as they are. */
  | { type: 'setGameSpeed'; gameSpeed: string }
  | { type: 'pause' }
  | { type: 'unpause' };

export { COMMAND_ERROR_CODES, type CommandErrorCode, type CommandResult };

export interface QueueToPlan {
  /** Levels the order asks for beyond what is built and queued. */
  wanted: number;
  /** Levels that fit now. */
  placed: number;
  /** Why the rest do not, or null if all fit. */
  stoppedBy: CommandErrorCode | null;
  /** The game with the levels that fit queued. */
  state: GameState;
}

/**
 * "Build to level N" and "research to level N" (USABILITY_PLAN.md point 64): one level per queue
 * slot, as many as fit, and why the rest do not.
 */
export function queueToPlan(
  state: GameState,
  command:
    | { type: 'queueBuildingTo'; planetId: string; building: string; level: number }
    | { type: 'queueResearchTo'; planetId: string; research: string; level: number },
  content: Content,
): QueueToPlan {
  const planet = state.planets[command.planetId];
  const next =
    command.type === 'queueBuildingTo'
      ? planet
        ? nextLevel(planet, command.building)
        : 1
      : nextResearchLevel(state, command.research);
  const wanted = Number.isInteger(command.level) ? Math.max(0, command.level - next + 1) : 0;
  let current = state;
  let placed = 0;
  let stoppedBy: CommandErrorCode | null = null;
  while (placed < wanted) {
    const r =
      command.type === 'queueBuildingTo'
        ? queueBuilding(current, command.planetId, command.building, content)
        : queueResearch(current, command.planetId, command.research, content);
    if (!r.ok) {
      stoppedBy = r.error;
      break;
    }
    current = r.state;
    placed++;
  }
  return { wanted, placed, stoppedBy: wanted === 0 ? 'invalidCount' : stoppedBy, state: current };
}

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
  if (building === 'tradePort') {
    const tr = content.traders;
    const feeRoom = difficultyOf(state, content).traderFeePercent - tr.minFeePercent;
    const lastCut = Math.ceil(feeRoom / tr.tradePortFeeCutPercentPerLevel);
    if (level > Math.max(lastCut, ...tr.extraOfferTradePortLevels)) return 'maxLevel';
  }
  if (prerequisites(state, planet, { building, level }, content).some((n) => !n.order))
    return 'requirementsNotMet';
  const econ = planetEconomy(state, planet, content);
  if (planet.queue.length >= econ.queueSlots) return 'queueFull';
  // A building that adds fields (the Terraformer) may take the last field, or go past it: once
  // built it gives back more than it uses.
  const addsFields = b.effects.some((e) => e.type === 'fields');
  if (!addsFields && econ.fieldsUsed >= econ.fieldsTotal) return 'noFreeFields';
  // Resources are not a blocker: an item the stock does not cover waits in the queue.
  return null;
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
  const kit = starterKit(draft, planet, head, content);
  if (kit) markMilestone(draft, kit.key);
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
  leadsOnBuild(draft, planet.id, head.building);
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
  const cost = state.settings.testInstant ? FREE : levelCost(content, building, level);
  // Anything waiting that has just become affordable pays first, so it is not counted as waiting.
  payWaiting(draft, p, content);
  // Pay now if the stock covers it and nothing is still waiting: the planet pays in queue order, so
  // a later item never spends what an earlier one is waiting for.
  const paid =
    !prerequisites(draft, p, { building, level }, content).length &&
    canAfford(p, cost, draft.time) &&
    !p.queue.some(isUnpaid) &&
    !hasReadyWaiting(draft, p, content);
  settle(p, draft.time);
  if (paid) for (const r of RESOURCES) p.stocks[r].amount -= cost[r];
  p.queue.push({
    id: `q${String(draft.nextId++)}`,
    building,
    level,
    cost,
    paid,
    startedAt: null,
    endsAt: null,
  });
  recompute(draft, p, content);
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
  if (requiredBy(state, planet, itemId, content)) return fail('orderRequired');

  const draft = cloneState(state);
  const p = draft.planets[planetId] as Planet;
  const share = item.startedAt === null ? ONE : content.economy.cancelRefundStarted;
  settle(p, draft.time);
  // An unpaid item has nothing to refund.
  if (!isUnpaid(item))
    for (const r of RESOURCES) p.stocks[r].amount += floorToNumber(product(item.cost[r], share));
  p.queue.splice(index, 1);
  recompute(draft, p, content);
  if (item.startedAt !== null) {
    unschedule(draft, (e) => e.kind === 'buildComplete' && e.itemId === itemId);
  }
  startNextIfIdle(draft, p, content);
  return { ok: true, state: draft };
}

function disassembleBuilding(
  state: GameState,
  command: Extract<Command, { type: 'disassembleBuilding' }>,
  content: Content,
): CommandResult {
  const { planetId, building, level } = command;
  const planet = state.planets[planetId];
  if (!planet) return fail('unknownPlanet');
  if (!Object.hasOwn(content.buildingsById, building)) return fail('unknownBuilding');
  const plan = disassemblyPlan(state, planet, building, content);
  // A raid or completed upgrade may have changed the level since confirmation opened.
  if (!plan || plan.level !== level) return fail('buildingLevelChanged');
  if (plan.blocker) return fail(plan.blocker);

  const draft = cloneState(state);
  const p = draft.planets[planetId] as Planet;
  settle(p, draft.time);
  for (const r of RESOURCES) p.stocks[r].amount += plan.recovery[r] - plan.fee[r];
  p.buildings[building] = level - 1;
  recompute(draft, p, content);
  payWaiting(draft, p, content);
  return { ok: true, state: draft };
}

export const PLANET_NAME_MAX = 24;

/** Orders that build at a planet: a holding takes none of them until it is made an outpost. */
const BUILD_ORDERS: ReadonlySet<Command['type']> = new Set([
  'queueBuilding',
  'queueBuildingTo',
  'queueResearch',
  'queueResearchTo',
  'orderUnits',
]);

function developHolding(state: GameState, planetId: string, content: Content): CommandResult {
  const planet = state.planets[planetId];
  if (!planet) return fail('unknownPlanet');
  if (!planet.holding) return fail('notAHolding');
  if (coloniesPlanned(state) >= coloniesAllowed(state, content)) return fail('colonyLimitReached');
  const draft = cloneState(state);
  Reflect.deleteProperty(draft.planets[planetId] as Planet, 'holding');
  return { ok: true, state: draft };
}

function renamePlanet(state: GameState, planetId: string, name: string | null): CommandResult {
  if (!state.planets[planetId]) return fail('unknownPlanet');
  const trimmed = name === null ? null : name.replace(/\s+/g, ' ').trim();
  if (trimmed !== null && (trimmed.length < 1 || trimmed.length > PLANET_NAME_MAX))
    return fail('invalidName');
  const draft = cloneState(state);
  (draft.planets[planetId] as Planet).name = trimmed;
  return { ok: true, state: draft };
}

/** The cost of anything ordered while test mode's instant building is on. */
const FREE = { metal: 0, crystal: 0, fuel: 0 };

/** Device-side assistance is permanent for this campaign, including after a rate reset. */
export function markAssisted(state: GameState): GameState {
  return state.settings.assisted
    ? state
    : { ...state, settings: { ...state.settings, assisted: true } };
}

/** Test builds: turns instant, free building on or off for this game. */
function setTestInstant(state: GameState, on: boolean): CommandResult {
  const draft = cloneState(state);
  if (on) {
    draft.settings.testInstant = true;
    draft.settings.assisted = true;
  } else Reflect.deleteProperty(draft.settings, 'testInstant');
  return { ok: true, state: draft };
}

/**
 * Validates and applies one command at `state.time`. Assumes the state is already advanced to now.
 * Never mutates its input and never throws for a rule violation.
 */
export function applyCommand(state: GameState, command: Command, content: Content): CommandResult {
  if (state.campaign.ending?.kind === 'returned') return fail('campaignOver');
  // Presentation only. Never run campaign hooks, allocate report IDs or change sender cooldowns.
  if (command.type === 'guidance' || command.type === 'lesson') {
    const draft = cloneState(state);
    if (command.type === 'guidance') {
      if (!['low', 'medium', 'high'].includes(command.level)) return fail('invalidTarget');
      draft.settings.guidance = command.level;
      if (command.resetLessons) draft.settings.lessons = {};
    } else {
      if (
        !['seen', 'skipped', 'done', 'replay'].includes(command.status) ||
        !/^[a-zA-Z0-9:-]{1,80}$/.test(command.topic)
      )
        return fail('invalidTarget');
      if (command.status === 'replay')
        Reflect.deleteProperty(draft.settings.lessons, command.topic);
      else draft.settings.lessons[command.topic] = command.status;
    }
    return { ok: true, state: draft };
  }
  if (state.settings.paused && command.type !== 'unpause') {
    return fail(command.type === 'pause' ? 'alreadyPaused' : 'paused');
  }
  // After a forced sale nothing the founder orders reaches anyone; pause still works.
  if (campaignOver(state) && command.type !== 'pause' && command.type !== 'unpause')
    return fail('campaignOver');
  if (command.type === 'returnToEarth') return returnToEarth(state, command.confirmed);
  // An occupied planet cannot be commanded until retaken.
  const planetId = 'planetId' in command ? command.planetId : undefined;
  if (planetId !== undefined && state.planets[planetId]?.occupation) return fail('planetOccupied');
  if (planetId !== undefined && state.planets[planetId]?.holding && BUILD_ORDERS.has(command.type))
    return fail('holdingNoBuild');
  const result = dispatch(state, command, content);
  if (!result.ok) return result;
  if (state.charter.standing !== 'broken' && result.state.charter.standing === 'broken') {
    for (const planet of Object.values(result.state.planets))
      if (!planet.occupation && !planet.holding) payWaiting(result.state, planet, content);
  }
  if (
    result.state.events.some((e) => e.kind === 'collectionPickup') ||
    command.type === 'setReserve' ||
    command.type === 'refusePickup' ||
    command.type === 'fillReserve'
  )
    updateReserve(result.state, content);
  campaignCheck(result.state, content);
  return result;
}

function dispatch(
  state: GameState,
  command: Exclude<Command, { type: 'lesson' | 'guidance' | 'returnToEarth' }>,
  content: Content,
): CommandResult {
  switch (command.type) {
    case 'queueBuilding':
      return queueBuilding(state, command.planetId, command.building, content);
    case 'disassembleBuilding':
      return disassembleBuilding(state, command, content);
    case 'cancelBuilding':
      return cancelBuilding(state, command.planetId, command.itemId, content);
    case 'queueResearch':
      return queueResearch(state, command.planetId, command.research, content);
    case 'cancelResearch':
      return cancelResearch(state, command.itemId, content);
    case 'queueBuildingTo':
    case 'queueResearchTo': {
      const plan = queueToPlan(state, command, content);
      return plan.placed === 0
        ? fail(plan.stoppedBy ?? 'invalidCount')
        : { ok: true, state: plan.state };
    }
    case 'orderUnits':
      return orderUnits(
        state,
        command.planetId,
        command.unit,
        command.count,
        content,
        command.breakCharter === true,
      );
    case 'cancelOrder':
      return cancelOrder(state, command.planetId, command.orderId, content);
    case 'sendFleet':
      return sendFleet(state, command, content);
    case 'recallFleet':
      return recallFleet(state, command.fleetId);
    case 'startRoute':
      return startRoute(state, command, content);
    case 'updateRoute':
      return updateRoute(state, command, content);
    case 'endRoute':
      return endRoute(state, command.fleetId, content);
    case 'moveQueueItem':
      return moveQueueItem(state, command, content);
    case 'payFirst':
      return payFirst(state, command, content);
    case 'setPickupPlanet':
    case 'refusePickup':
    case 'fillReserve':
    case 'setReserve':
      return reserveOrder(state, command);
    case 'makeUpDelivery':
      return makeUpDelivery(state, command, content);
    case 'setCollectionPayment':
      return setCollectionPayment(state, command);
    case 'payArrearsNotes':
      return payArrearsNotes(state, command, content);
    case 'payPassage':
      return payPassage(state, command, content);
    case 'decide':
      return decide(state, command, content);
    case 'postOffer':
    case 'cancelOffer':
    case 'acceptPickup':
      return brokerCommand(state, command, content);
    case 'acceptOffer':
      return acceptOffer(state, command.offerId, command.amount, content, command.inNotes === true);
    case 'raidConvoy':
      return raidConvoy(state, content);
    case 'payTribute':
      return payTribute(state, command.hostileId, content, command.inNotes === true);
    case 'renamePlanet':
      return renamePlanet(state, command.planetId, command.name);
    case 'buyLicence':
      return buyLicence(state, command.research, content);
    case 'setTestInstant':
      return setTestInstant(state, command.on);
    case 'answerPact':
      return answerPact(state, command, content);
    case 'signGuarantee':
      return signGuarantee(state, content);
    case 'launchEarth':
    case 'rescueCrew':
      return earthCommand(state, command, content);
    case 'offerCharter':
      return offerCharter(state, command, content);
    case 'buyImport':
      return buyImport(state, command.resource, command.amount, content);
    case 'buyShips':
      return buyShips(state, command.unit, command.count, content);
    case 'developHolding':
      return developHolding(state, command.planetId, content);
    case 'setGameSpeed': {
      if (!content.settings.gameSpeeds.some((s) => s.id === command.gameSpeed))
        return fail('unknownGameSpeed');
      const draft = cloneState(state);
      // Bring every stock to now at the old rates, then switch.
      for (const p of Object.values(draft.planets)) settle(p, draft.time);
      if (command.gameSpeed !== state.settings.gameSpeed) draft.settings.assisted = true;
      draft.settings.gameSpeed = command.gameSpeed;
      recomputeAll(draft, content);
      return { ok: true, state: draft };
    }
    case 'pause':
    case 'unpause': {
      if (command.type === 'unpause' && !state.settings.paused) return fail('notPaused');
      const draft = cloneState(state);
      draft.settings.paused = command.type === 'pause';
      return { ok: true, state: draft };
    }
  }
}
