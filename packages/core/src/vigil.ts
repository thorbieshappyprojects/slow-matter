import type { Content, Ratio } from '@slow-matter/content';
import { difficultyOf } from './economy';
import { schedule, unschedule } from './events';
import { floorToNumber, product } from './fraction';
import { compose, equipBase, regionOf } from './map';
import {
  createHostileArrival,
  defendPlanet,
  empireDayValue,
  pirateCombatLevel,
  planetBattleReport,
  playerPlanets,
} from './pirates';
import { randomUint32 } from './rng';
import { storyBeat, storyBeatAt } from './story';
import { countsValue, defendingShips } from './units';
import type { EventOf, GameState, HostileFleet, Planet, VigilState } from './state';

/**
 * The third opponent (CAMPAIGN.md section 7, step 7b). It answers mass, not guns: it keys on the
 * ships gathered at one planet and ignores defences when it chooses. It never loots, never occupies,
 * and leaves no debris. Strikes come only through the hostile-arrival function, with a warning of
 * at least ten hours.
 */

const HOUR = 3600;
const DAY = 86_400;

export function initialVigil(): VigilState {
  return {
    firstStrikeAt: null,
    lastStrikeEnd: null,
    worldEvents: 0,
    commitmentStep: 0,
    ending: null,
    operation: null,
    floor: null,
    operationDone: false,
  };
}

/** Conquest start, in seconds: the clock the Vigil's stages run on. */
function conquestStart(state: GameState, content: Content): number {
  return difficultyOf(state, content).conquestStartDay * DAY;
}

/** When stage 3 begins: the first strikes. */
export function firstStrikesAt(state: GameState, content: Content): number {
  return conquestStart(state, content) + difficultyOf(state, content).firstStrikeDays * DAY;
}

/** When the next fleet home first reports a missing hour. */
export function coldContactFrom(state: GameState, content: Content): number {
  return conquestStart(state, content) - content.vigil.coldContactBeforeConquestDays * DAY;
}

/**
 * Schedules the world events and the strike check, once. A save that is already past their first
 * time gets them now. Mutates.
 */
export function scheduleVigil(draft: GameState, content: Content): void {
  const v = content.vigil;
  if (!draft.events.some((e) => e.kind === 'vigilWorld'))
    schedule(draft, {
      kind: 'vigilWorld',
      time: Math.max(
        draft.time,
        conquestStart(draft, content) + v.worldEventsAfterConquestDays * DAY,
      ),
    });
  if (!draft.events.some((e) => e.kind === 'vigilCheck'))
    schedule(draft, {
      kind: 'vigilCheck',
      time: Math.max(draft.time, firstStrikesAt(draft, content)),
    });
}

/** Every ship stationed at the planet, armed or not, hired ones included. Not defences. */
export function gatheredValue(planet: Planet, content: Content): number {
  return countsValue(defendingShips(planet), content);
}

/** Ships gathered above this at one planet draw a strike. */
export function stillLine(state: GameState, content: Content): number {
  const d = difficultyOf(state, content);
  const c = content.vigil.commitment;
  // Each Commitment step lowers the line by a tenth of its base.
  const drop = c.stillLineDropPerStep;
  const step = state.vigil.commitmentStep;
  const share = { num: drop.den - step * drop.num, den: drop.den };
  return Math.max(
    content.vigil.stillLineMin,
    floorToNumber(product(empireDayValue(state, content), d.stillLine, share)),
  );
}

/** Strike compositions: the first strikes, Commitment steps 1 and 2, then from step 3. */
export function stillComposition(
  state: GameState,
  content: Content,
  value: number,
  late = false,
): Record<string, Ratio> {
  const v = content.vigil;
  const step = state.vigil.commitmentStep;
  if (!late && step === 0) return v.compositions.strikes;
  if (!late && step < v.commitment.lateCompositionFromStep) return v.compositions.commitmentEarly;
  const mix = v.compositions.commitmentLate;
  // A Great Still only if the budget covers one; otherwise its share goes to Stills.
  const great = v.units.find((u) => u.class === 'capital');
  const greatShare = great ? mix[great.id] : undefined;
  if (!great || !greatShare || floorToNumber(product(value, greatShare)) >= great.value) return mix;
  const out: Record<string, Ratio> = {};
  for (const [id, r] of Object.entries(mix)) if (id !== great.id) out[id] = r;
  const still = v.units.find((u) => u.class === 'heavy');
  const base = still ? out[still.id] : undefined;
  if (still && base)
    out[still.id] = {
      num: base.num * greatShare.den + greatShare.num * base.den,
      den: base.den * greatShare.den,
    };
  return out;
}

/** 0.6 at the first strikes, rising evenly to 1.0 over the ramp, then flat. */
function stageFactor(state: GameState, content: Content): Ratio {
  const v = content.vigil;
  // During the Commitment: 1.0 plus a tenth per step.
  const step = state.vigil.commitmentStep;
  if (step > 0) {
    const per = v.commitment.stageFactorPerStep;
    return { num: per.den + step * per.num, den: per.den };
  }
  const ramp = v.stageRampDays * DAY;
  const elapsed = Math.min(ramp, Math.max(0, state.time - firstStrikesAt(state, content)));
  const a = v.stageFactorStart;
  const b = v.stageFactorEnd;
  // a + (b - a) x elapsed / ramp, over one denominator.
  return {
    num: a.num * b.den * ramp + (b.num * a.den - a.num * b.den) * elapsed,
    den: a.den * b.den * ramp,
  };
}

export function vigilStrength(state: GameState, content: Content): number {
  const d = difficultyOf(state, content);
  return floorToNumber(
    product(empireDayValue(state, content), d.vigilStrength, stageFactor(state, content)),
  );
}

/** What the player sees of the Vigil at a planet: only once the Standard record is held. */
export function vigilView(
  state: GameState,
  planet: Planet,
  content: Content,
): { line: number; gathered: number; over: boolean } | null {
  if (!state.story.records.includes('standard') || state.vigil.operationDone) return null;
  const line = stillLine(state, content);
  const gathered = gatheredValue(planet, content);
  return { line, gathered, over: gathered > line };
}

function endStrike(draft: GameState, hostile: HostileFleet): void {
  Reflect.deleteProperty(draft.hostiles, hostile.id);
  draft.vigil.lastStrikeEnd = draft.time;
}

/** Every 12 hours from the first strikes: the planet with the most ships above the line is struck. */
export function vigilCheck(
  draft: GameState,
  _event: EventOf<'vigilCheck'>,
  content: Content,
): void {
  const v = content.vigil;
  const d = difficultyOf(draft, content);
  if (draft.vigil.operationDone) return;
  schedule(draft, { kind: 'vigilCheck', time: draft.time + v.checkHours * HOUR });
  if (Object.values(draft.hostiles).some((h) => h.kind === 'vigil')) return;
  // While Cap it or Raise the anchors runs, nothing else is struck.
  if (draft.vigil.ending === 'cap' || draft.vigil.ending === 'raise') return;
  const step = draft.vigil.commitmentStep;
  const pause =
    step >= v.commitment.shortPauseFromStep ? v.commitment.shortPauseHours : d.strikePauseHours;
  const last = draft.vigil.lastStrikeEnd;
  if (last !== null && draft.time < last + pause * HOUR) return;

  const line = stillLine(draft, content);
  let best: { planet: Planet; gathered: number } | null = null;
  for (const planet of playerPlanets(draft)) {
    const gathered = gatheredValue(planet, content);
    if (gathered <= line) continue;
    if (!best || gathered > best.gathered) best = { planet, gathered };
  }
  if (!best) return;

  const value = Math.min(
    vigilStrength(draft, content),
    floorToNumber(product(best.gathered, v.strikeShareOfGathered)),
  );
  const ships = compose(stillComposition(draft, content, value), value, content);
  if (Object.keys(ships).length === 0) ships[v.units[0]?.id ?? 'lesserStill'] = 1;
  const notice = Math.max(v.warningFloorHours, d.strikeWarningHours) * HOUR;
  createHostileArrival(
    draft,
    content,
    {
      kind: 'vigil',
      house: null,
      region: regionOf(best.planet.system, content),
      target: best.planet.id,
      ships,
      value,
      combatResearch: pirateCombatLevel(draft, content),
      launchStockValue: best.gathered,
    },
    notice,
  );
  draft.vigil.firstStrikeAt ??= draft.time;
}

/** An hour before contact the Vigil looks again, and turns back if the ships are under the line. */
export function vigilReview(draft: GameState, hostile: HostileFleet, content: Content): void {
  // The last operation does not turn back.
  if (hostile.operation) return;
  const planet = draft.planets[hostile.target];
  if (planet && !planet.occupation && gatheredValue(planet, content) > stillLine(draft, content))
    return;
  unschedule(draft, (e) => e.kind === 'hostileArrive' && e.hostileId === hostile.id);
  endStrike(draft, hostile);
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'vigilWithdrawn',
    planetId: hostile.target,
  });
}

/**
 * Contact: the stills fight everything at the planet. Nothing is taken and nothing is left.
 * Returns the outcome, or null if there was nobody to fight.
 */
export function vigilArrives(
  draft: GameState,
  hostile: HostileFleet,
  content: Content,
): 'attacker' | 'defender' | 'draw' | null {
  const planet = draft.planets[hostile.target];
  endStrike(draft, hostile);
  if (!planet || planet.occupation) return null;
  const attacker = {
    owner: 'vigil' as const,
    ships: hostile.ships,
    research: hostile.combatResearch,
  };
  const battle = defendPlanet(draft, planet, attacker, content);
  planetBattleReport(draft, planet, battle, attacker, { metal: 0, crystal: 0, fuel: 0 }, content);
  if (!draft.story.sent.includes('stillSeen')) {
    storyBeat(draft, content, 'stillSeen', { planetId: planet.id });
    storyBeatAt(draft, content, 'secondNote', draft.time + content.vigil.secondNoteHours * HOUR);
    // The reversal said aloud (S7).
    storyBeat(draft, content, 'factorStrike', { planetId: planet.id });
  }
  return battle.outcome.outcome;
}

/**
 * Stage 2: about every three days, alternately, a breaker yard in a surveyed system is emptied for a
 * while, or the next convoy is lost and convoys pause. Mutates.
 */
export function vigilWorld(
  draft: GameState,
  _event: EventOf<'vigilWorld'>,
  content: Content,
): void {
  const v = content.vigil;
  if (draft.vigil.operationDone) return;
  const n = draft.vigil.worldEvents;
  draft.vigil.worldEvents = n + 1;
  const next =
    n === 0
      ? conquestStart(draft, content) + v.firstConvoyLostAfterConquestDays * DAY
      : draft.time + v.worldEventEveryDays * DAY;
  schedule(draft, { kind: 'vigilWorld', time: Math.max(draft.time + HOUR, next) });

  if (n % 2 === 0) {
    const yards = Object.values(draft.pirates.bases)
      .filter((b) => b.destroyedAt === null && draft.discovered.includes(b.system))
      .sort((a, b) => a.id.localeCompare(b.id));
    const base = yards[randomUint32(draft.seed, 'vigil', n) % Math.max(1, yards.length)];
    if (!base) return;
    // Gone as if broken, but no region is weakened and it comes back at the same tier.
    base.destroyedAt = draft.time;
    Reflect.deleteProperty(draft.intel, `${String(base.system)}:${String(base.slot)}`);
    schedule(draft, {
      kind: 'yardRefilled',
      time: draft.time + v.yardEmptyDays * DAY,
      baseId: base.id,
    });
    storyBeat(draft, content, 'emptyYard', { target: { system: base.system, slot: base.slot } });
    return;
  }
  // The next convoy does not come; the one after waits for the pause.
  unschedule(draft, (e) => e.kind === 'convoyArrive');
  schedule(draft, { kind: 'convoyArrive', time: draft.time + v.convoyPauseDays * DAY });
  if (!draft.story.sent.includes('convoyLost')) {
    storyBeat(draft, content, 'convoyLost');
    storyBeat(draft, content, 'quenchWeather');
  }
}

/** An emptied yard is full again, at the tier it had. */
export function yardRefilled(
  draft: GameState,
  event: EventOf<'yardRefilled'>,
  content: Content,
): void {
  const base = draft.pirates.bases[event.baseId];
  if (!base || base.destroyedAt === null) return;
  base.destroyedAt = null;
  equipBase(base, content);
}
