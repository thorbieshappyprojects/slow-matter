import type { Content } from '@slow-matter/content';
import { solarFlare, solarFlareEnd } from './flares';
import { cloneState } from './clone';
import { completeBuild, payWaiting } from './commands';
import { recompute, settle } from './economy';
import { fleetArrives, fleetReturns } from './fleets';
import { statement } from './letters';
import { sample } from './history';
import { colonyRefit, conquestArrives, conquestStage, houseCheck, updateExposure } from './houses';
import { hostileArrives, hostileReview, pirateCheck, quenchAnswer, respawnBase } from './pirates';
import { commitmentStep, finaleCheck, operationResult, operationStrike } from './finale';
import { vigilArrives, vigilCheck, vigilReview, vigilWorld, yardRefilled } from './vigil';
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
import { storyBeatDue, storyCheck } from './story';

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
    case 'hostileReview': {
      const hostile = draft.hostiles[event.hostileId];
      if (hostile?.kind === 'vigil') vigilReview(draft, hostile, content);
      else hostileReview(draft, event, content);
      return;
    }
    case 'hostileArrive': {
      const hostile = draft.hostiles[event.hostileId];
      if (hostile?.kind === 'conquest') conquestArrives(draft, hostile, content);
      else if (hostile?.kind === 'vigil')
        operationResult(draft, hostile, vigilArrives(draft, hostile, content), content);
      else if (hostile) hostileArrives(draft, hostile, content);
      return;
    }
    case 'vigilCheck':
      vigilCheck(draft, event, content);
      return;
    case 'vigilWorld':
      vigilWorld(draft, event, content);
      return;
    case 'yardRefilled':
      yardRefilled(draft, event, content);
      return;
    case 'commitmentStep':
      commitmentStep(draft, event, content);
      return;
    case 'operationStrike':
      operationStrike(draft, event, content);
      return;
    case 'houseCheck':
      houseCheck(draft, event, content);
      return;
    case 'conquestStage':
      conquestStage(draft, event, content);
      return;
    case 'colonyRefit':
      colonyRefit(draft, event, content);
      return;
    case 'statement':
      statement(draft, event, content);
      return;
    case 'sample':
      sample(draft, event, content);
      return;
    case 'storyBeat':
      storyBeatDue(draft, event, content);
      return;
    case 'routeDepart':
      routeDepart(draft, event, content);
      return;
    case 'queueAffordable': {
      const planet = draft.planets[event.planetId];
      if (planet) payWaiting(draft, planet, content);
      return;
    }
    case 'baseRespawn':
      respawnBase(draft, event, content);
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
      contractExpires(draft, event);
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
  }
}

/**
 * Processes every event at or before t in (time, seq) order and returns the new state at time t.
 * advance(advance(s, t1), t2) equals advance(s, t2). While paused, game time is frozen and the
 * state is returned unchanged.
 */
export function advance(state: GameState, t: GameTime, content: Content): GameState {
  if (!Number.isInteger(t)) throw new RangeError(`game time must be an integer, got ${String(t)}`);
  if (t < state.time)
    throw new RangeError(`cannot advance backwards from ${String(state.time)} to ${String(t)}`);
  if (state.settings.paused) return state;

  const draft = cloneState(state);
  for (
    let event = draft.events[0];
    event !== undefined && event.time <= t;
    event = draft.events[0]
  ) {
    draft.events.shift();
    draft.time = event.time;
    handle(draft, event, content);
    updateExposure(draft, content);
    storyCheck(draft, content);
    finaleCheck(draft, content);
  }
  draft.time = t;
  return draft;
}
