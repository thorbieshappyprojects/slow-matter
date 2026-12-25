import { earthEvent } from './earth';
import { crewAnswer, crewRoyalty } from './founding';
import { workMineField, breakerSalvageArrives, breakerSalvageHome } from './breakerSalvage';
import { pactCourier, pactDeadline } from './pacts';
import { licenceArrives } from './account';
import type { Content } from '@slow-matter/content';
import { solarFlare, solarFlareEnd } from './flares';
import { cloneState } from './clone';
import { cargoLoss, syncCargoArea } from './cargoArea';
import { amountAt } from './stock';
import { completeBuild } from './commands';
import { payWaiting } from './queues';
import { recompute, settle } from './economy';
import { fleetArrives, fleetReturns } from './fleets';
import { sample } from './history';
import { colonyRefit, conquestArrives, conquestStage, houseRetake } from './houses';
import { detectRaid } from './raidSignals';
import { hostileArrives, hostileReview, pirateCheck, quenchAnswer, respawnBase } from './pirates';
import { completeResearch } from './research';
import { completeUnit } from './shipyard';
import {
  contractExpires,
  contractOffer,
  convoyArrives,
  convoyLeaves,
  mercenariesLeave,
} from './traders';
import type { GameState, GameTime, ScheduledEvent } from './state';
import { routeDepart } from './routes';
import { collectionManifest, collectionPickup, updateReserve } from './collection';
import { houseCheck } from './demands';
import { interception } from './exports';
import { pickupEvent } from './broker';
import { physicalLoss } from './pickupStock';
import { staged } from './cargoArea';
import { campaignCheck, forcedSale } from './campaign';
import { decisionDue, seamEvent } from './seamEvents';

function handle(draft: GameState, event: ScheduledEvent, content: Content): void {
  switch (event.kind) {
    case 'buildComplete':
      completeBuild(draft, event, content);
      return;
    case 'researchComplete':
      completeResearch(draft, event, content);
      return;
    case 'unitBuilt':
      completeUnit(draft, event, content);
      return;
    case 'fleetArrive':
      fleetArrives(draft, event, content);
      return;
    case 'fleetReturn':
      fleetReturns(draft, event, content);
      return;
    case 'pickup':
      pickupEvent(draft, event, content);
      return;
    case 'cargoLoss': {
      const planet = draft.planets[event.planetId];
      if (!planet || planet.occupation) return;
      const stock = planet.stocks[event.resource];
      const loss = cargoLoss(
        planet,
        event.resource,
        amountAt(stock, draft.time) + staged(draft, planet, event.resource),
        content,
      );
      if (loss > 0) {
        settle(planet, draft.time);
        physicalLoss(draft, planet, event.resource, loss, content);
        stock.cargoLost = (stock.cargoLost ?? 0) + loss;
      }
      syncCargoArea(draft, planet, content, event.resource);
      if (loss > 0) recompute(draft, planet, content);
      return;
    }
    case 'energyStoreEmpty':
    case 'fuelDepleted': {
      const planet = draft.planets[event.planetId];
      if (!planet) return;
      settle(planet, draft.time);
      recompute(draft, planet, content);
      return;
    }
    case 'pirateCheck':
      pirateCheck(draft, event, content);
      return;
    case 'raidDetection':
      detectRaid(draft, event.hostileId, content);
      return;
    case 'hostileReview':
      hostileReview(draft, event, content);
      return;
    case 'hostileArrive': {
      const hostile = draft.hostiles[event.hostileId];
      if (hostile?.kind === 'conquest') conquestArrives(draft, hostile, content);
      else if (hostile) hostileArrives(draft, hostile, content);
      return;
    }
    case 'conquestStage':
      conquestStage(draft, event, content);
      return;
    case 'colonyRefit':
      colonyRefit(draft, event, content);
      return;
    case 'houseRetake':
      houseRetake(draft, event, content);
      return;
    case 'sample':
      sample(draft, event, content);
      return;
    case 'routeDepart':
      routeDepart(draft, event, content);
      return;
    case 'interception':
      interception(draft, event, content);
      return;
    case 'forcedSale':
      forcedSale(draft);
      return;
    case 'seamEvent':
      seamEvent(draft, event, content);
      return;
    case 'decisionDue':
      decisionDue(draft, event, content);
      return;
    case 'houseCheck':
      houseCheck(draft, event, content);
      return;
    case 'collectionWarning':
      return;
    case 'collectionManifest':
      collectionManifest(draft, event, content);
      return;
    case 'collectionPickup':
      collectionPickup(draft, event, content);
      return;
    case 'licenceArrives':
      licenceArrives(draft, event.research, content);
      return;
    case 'guaranteeDeadline':
      // campaignCheck expires unanswered offers at this instant.
      return;
    case 'earthArrive':
    case 'earthReturn':
    case 'driveInspection':
    case 'distress':
    case 'rescueDeadline':
    case 'passageArrive':
      earthEvent(draft, event.kind, content);
      return;
    case 'crewAnswer':
      crewAnswer(draft, content);
      return;
    case 'crewRoyalty':
      crewRoyalty(draft, content);
      return;
    case 'pactCourier':
      pactCourier(draft, content);
      return;
    case 'pactDeadline':
      pactDeadline(draft, event.house);
      return;
    case 'queueAffordable': {
      const planet = draft.planets[event.planetId];
      if (planet) payWaiting(draft, planet, content);
      return;
    }
    case 'baseRespawn':
      respawnBase(draft, event, content);
      return;
    case 'mineSalvage':
      workMineField(draft, event.target, content);
      return;
    case 'breakerSalvageArrive':
      breakerSalvageArrives(draft, event.runId, content);
      return;
    case 'breakerSalvageHome':
      breakerSalvageHome(draft, event.runId, content);
      return;
    case 'convoyArrive':
      convoyArrives(draft, event, content);
      return;
    case 'convoyLeave':
      convoyLeaves(draft, event);
      return;
    case 'contractOffer':
      contractOffer(draft, event, content);
      return;
    case 'contractExpire':
      contractExpires(draft, event, content);
      return;
    case 'mercenariesLeave':
      mercenariesLeave(draft, event);
      return;
    case 'solarFlare':
      solarFlare(draft, event, content);
      return;
    case 'solarFlareEnd':
      solarFlareEnd(draft, event, content);
      return;
    case 'quenchAnswer':
      quenchAnswer(draft, event, content);
      return;
    default:
      event satisfies never;
      throw new Error('Unknown scheduled event');
  }
}

/**
 * Processes every event at or before t in (time, seq) order and returns the new state at time t.
 * advance(advance(s, t1), t2) equals advance(s, t2). While paused, game time is frozen and the
 * state is returned unchanged. The app can opt into a read-only snapshot for idle ticks.
 * Callers running mutable trials need the default independent draft even between events.
 */
export function advance(
  state: GameState,
  t: GameTime,
  content: Content,
  mode: 'copy' | 'snapshot' = 'copy',
): GameState {
  if (!Number.isInteger(t)) throw new RangeError(`game time must be an integer, got ${String(t)}`);
  if (t < state.time)
    throw new RangeError(`cannot advance backwards from ${String(state.time)} to ${String(t)}`);
  if (state.settings.paused) return state;
  if (mode === 'snapshot' && (state.events[0]?.time ?? Infinity) > t) return { ...state, time: t };

  const draft = cloneState(state);
  advanceDraft(draft, t, content);
  return draft;
}

/** Forecasting advances the same private copy at successive stops. */
export function advanceDraft(draft: GameState, t: GameTime, content: Content): void {
  for (
    let event = draft.events[0];
    event !== undefined && event.time <= t;
    event = draft.events[0]
  ) {
    draft.events.shift();
    draft.time = event.time;
    handle(draft, event, content);
    if (draft.campaign.ending?.kind === 'returned') return;
    // Pure observation (including hourly samples) must not rewrite production segments.
    if (
      event.kind !== 'sample' &&
      event.kind !== 'raidDetection' &&
      event.kind !== 'houseCheck' &&
      event.kind !== 'pirateCheck' &&
      event.kind !== 'colonyRefit' &&
      draft.charter.standing !== 'broken' &&
      draft.events.some((e) => e.kind === 'collectionPickup')
    )
      updateReserve(draft, content);
    campaignCheck(draft, content);
  }
  draft.time = t;
}
