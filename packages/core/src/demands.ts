import type { GameState, Planet, Demand, HostileFleet, EventOf } from './state';
import type { Content } from '@slow-matter/content';
import { difficultyOf } from './economy';
import { rivalOf } from './territory';
import { beginConquest, houseStrength, withdrawHouse, endlessWar, lastStand } from './houses';
import { gatheredValue, sightingLine } from './houseActivity';
import { sendLetter } from './letters';
import { pactsOnFuelSale } from './pacts';
import { floorToNumber, product } from './fraction';
import { compose, regionOf } from './map';
import { markMilestone } from './milestones';
import { createHostileArrival, pirateCombatLevel, defenceValue } from './pirates';
import { schedule } from './events';

/**
 * House demands and Fleet Sighting (GAME_DESIGN.md section 11.2, docs/story wave 5). Activity draws
 * a House's attention; fixed defences deter the fleet it assigns. A House acts only inside the zone
 * it disputes, so the recognized systems are safe from rivals. Each House has one demand:
 *
 * - Quench: warships based at an outpost within reach of a Quench place.
 * - Vale: fuel sold from an outpost with a Trade Port and a Fuel Refinery.
 *
 * A settled demand comes back only if the activity stops and restarts, or grows by half.
 */

const HOUR = 3600;
const DAY = 86_400;

function started(state: GameState, content: Content): boolean {
  return state.time >= difficultyOf(state, content).conquestStartDay * DAY;
}

function outposts(state: GameState, house: string, content: Content): Planet[] {
  return Object.values(state.planets)
    .filter((p) => !p.homeworld && !p.occupation && rivalOf(p.system, content) === house)
    .sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
}

/** A House may begin: it is not resting after its last takeover, and none runs at this world. */
function mayBegin(draft: GameState, house: string, planet: Planet, content: Content): boolean {
  const record = draft.houses.houses[house];
  if (!record || record.war?.ended || record.expedition === 'away') return false;
  const resting =
    record.lastConquestEnd !== null &&
    draft.time < record.lastConquestEnd + content.houses.pauseDays * DAY &&
    draft.time >= record.hostileUntil;
  if (resting) return false;
  if ((record.safeUntil[planet.id] ?? 0) > draft.time) return false;
  return !Object.values(draft.hostiles).some(
    (h) => h.kind === 'conquest' && h.target === planet.id,
  );
}

/**
 * The re-trigger rule: a demand fires the first time the activity is seen; after that only if it
 * stopped in between, or grew by the set share over what the last demand answered. Mutates.
 */
function activitySeen(
  draft: GameState,
  house: string,
  planet: Planet,
  value: number,
  content: Content,
): boolean {
  const record = draft.houses.houses[house];
  if (!record) return false;
  const basis = record.demands[planet.id];
  if (value <= 0) {
    if (basis) record.demands[planet.id] = { ...basis, stopped: true };
    return false;
  }
  if (!basis) return true;
  const grown = value * 100 >= basis.value * (100 + content.houses.demands.growthPercent);
  return basis.stopped || grown;
}

function demand(
  draft: GameState,
  house: string,
  planet: Planet,
  kind: Demand,
  value: number,
  content: Content,
): HostileFleet | null {
  if (!mayBegin(draft, house, planet, content)) return null;
  const hostile = beginConquest(draft, content, house, planet.id, kind);
  if (!hostile) return null;
  const record = draft.houses.houses[house];
  if (record) record.demands[planet.id] = { value, stopped: false };
  return hostile;
}

/** Quench: warships based at an outpost within reach of one of its places. */
function quenchCheck(draft: GameState, content: Content): void {
  const reach = content.houses.demands.reachSystems;
  const places = Object.values(draft.houses.colonies).filter((c) => c.house === 'quench');
  for (const planet of outposts(draft, 'quench', content)) {
    const near = places.some((c) => Math.abs(c.system - planet.system) <= reach);
    const value = near ? gatheredValue(planet, content) : 0;
    if (near && planet.ships.flagship && !draft.campaign.milestones.includes('earth:quench')) {
      draft.campaign.milestones.push('earth:quench');
      sendLetter(draft, content, 'quench', 'driveWitness', { planetId: planet.id }, false);
    }
    if (activitySeen(draft, 'quench', planet, value, content))
      demand(draft, 'quench', planet, 'warships', value, content);
  }
}

/**
 * Vale: a fuel sale from an outpost in its zone with a Trade Port and a working Fuel Refinery. A
 * tank for the mine's own use is safe. Called at commercial handover. Mutates.
 */
export function fuelSold(draft: GameState, planet: Planet, content: Content): void {
  if (
    draft.houses.houses.vale?.war?.finalOutcome === 'exiled' ||
    planet.homeworld ||
    planet.occupation
  )
    return;
  if (rivalOf(planet.system, content) !== 'vale') return;
  if ((planet.buildings.tradePort ?? 0) < 1 || (planet.buildings.fuelRefinery ?? 0) < 1) return;
  const record = draft.houses.houses.vale;
  if (!record) return;
  pactsOnFuelSale(draft, content);
  if (!started(draft, content)) return;
  const basis = record.demands[planet.id];
  // Each sale after a settled demand is a restart.
  if (basis && !basis.stopped) return;
  demand(draft, 'vale', planet, 'fuelSales', 1, content);
}

/**
 * Fleet Sighting: a House scout counts the ships at each outpost in the House's zone. A port
 * holding more than the line draws a strike on it, if the House has rested since its last one.
 * The report gives the time of the sighting; the strike is called off if the ships have gone.
 */
function sightingCheck(
  draft: GameState,
  house: string,
  content: Content,
  recognized = false,
): void {
  const s = content.houses.sighting;
  const record = draft.houses.houses[house];
  if (!record) return;
  if (record.lastSightingAt !== null && draft.time < record.lastSightingAt + s.pauseDays * DAY)
    return;
  const line = sightingLine(draft, content);
  const ports = recognized
    ? Object.values(draft.planets).filter(
        (p) => !p.homeworld && !p.occupation && rivalOf(p.system, content) === null,
      )
    : outposts(draft, house, content);
  const target = ports
    .map((p) => ({ p, value: gatheredValue(p, content) }))
    .filter((x) => x.value > line)
    .sort((a, b) => b.value - a.value)[0];
  if (!target) return;
  if (Object.values(draft.hostiles).some((h) => h.target === target.p.id)) return;
  const value = Math.min(
    houseStrength(draft, content),
    floorToNumber(product(target.value, s.strikeShare)),
  );
  if (value <= 0) return;
  const ships = compose(content.houses.composition, value, content);
  // A small strike still sends one hull of the House's first class.
  if (Object.keys(ships).length === 0) {
    const first = Object.keys(content.houses.composition)[0];
    if (first) ships[first] = 1;
  }
  record.lastSightingAt = draft.time;
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'fleetSighting',
    house,
    planetId: target.p.id,
    observedAt: draft.time,
    value: target.value,
  });
  // The first sighting: Kit says aloud that the advice has turned (sealed review, M6).
  if (!draft.campaign.milestones.includes('kit:firstSighting')) {
    markMilestone(draft, 'kit:firstSighting');
    sendLetter(draft, content, 'kit', 'firstSighting', { planetId: target.p.id });
  }
  const hours = Math.max(s.warningHours, content.settings.pirateWarningFloorHours);
  createHostileArrival(
    draft,
    content,
    {
      kind: 'pirateRaid',
      house,
      region: regionOf(target.p.system, content),
      target: target.p.id,
      ships,
      value,
      combatResearch: pirateCombatLevel(draft, content),
      launchStockValue: 0,
      sighting: target.value,
    },
    hours * HOUR,
  );
}

/**
 * After the break Lambda wants its systems back: it moves against the weakest of the founder's
 * worlds in the recognized systems, the charter world included, and counts ships there like any
 * rival. Mutates.
 */
function lambdaCheck(draft: GameState, content: Content): void {
  const mine = Object.values(draft.planets)
    .filter((p) => !p.occupation && rivalOf(p.system, content) === null)
    .sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
  const target = mine.find((p) => mayBegin(draft, 'lambda', p, content));
  if (target) beginConquest(draft, content, 'lambda', target.id, 'charterBroken');
  sightingCheck(draft, 'lambda', content, true);
}

/**
 * A House at war (HouseWar) moves on one of the founder's worlds at a time, some days after the
 * capture and some days after each takeover ends: first the planets taken from it, then the
 * worlds nearest its places. The charter world only in a war without end, and last. Mutates.
 */
function warCheck(draft: GameState, house: string, content: Content): void {
  const record = draft.houses.houses[house];
  if (!record) return;
  const lambda = house === content.houses.charterHouse;
  const expelled =
    !Object.values(draft.houses.colonies).some((c) => c.house === house) &&
    !Object.values(draft.planets).some((p) => p.occupation?.house === house);
  if (
    lambda &&
    !record.war &&
    expelled &&
    draft.charter.standing === 'broken' &&
    Object.values(draft.planets).some((p) => p.takenFrom === house)
  ) {
    record.war = {
      captured: Object.values(draft.planets).filter((p) => p.takenFrom === house).length,
      taken: 0,
      since: draft.time,
      ended: false,
    };
  }
  const war = record.war;
  if (!war || war.ended) return;
  if (expelled && record.expedition && record.expedition !== 'away') {
    withdrawHouse(draft, house);
    draft.inbox.push({
      kind: 'houseWarEnded',
      house,
      taken: war.taken,
      exile: true,
      id: 'r' + String(draft.nextId++),
      time: draft.time,
    });
    return;
  }
  if (lambda && !expelled) return;
  if (Object.values(draft.hostiles).some((h) => h.kind === 'conquest' && h.house === house)) return;
  const places = Object.values(draft.houses.colonies)
    .filter((c) => c.house === house)
    .map((c) => c.system);
  const planets = Object.values(draft.planets);
  const displaced =
    !places.length && !war.finalOutcome && !planets.some((p) => p.occupation?.house === house);
  if (!displaced) {
    if (draft.time < war.since + content.houses.retakeDays * DAY) return;
    const rest = content.houses.war.restDays * DAY;
    if (record.lastConquestEnd !== null && draft.time < record.lastConquestEnd + rest) return;
  }
  const reach = (p: Planet) =>
    places.length === 0 ? 0 : Math.min(...places.map((s) => Math.abs(s - p.system)));
  // A war without end takes the charter world too, last.
  const charterWorld = endlessWar(war, content);
  const targets = Object.values(draft.planets)
    .filter(
      (p) =>
        (charterWorld || !p.homeworld) &&
        !p.occupation &&
        (record.safeUntil[p.id] ?? 0) <= draft.time,
    )
    .sort(
      (a, b) =>
        Number(a.homeworld) - Number(b.homeworld) ||
        Number(b.takenFrom === house) - Number(a.takenFrom === house) ||
        defenceValue(a, content) - defenceValue(b, content) ||
        reach(a) - reach(b) ||
        Number(a.id.slice(1)) - Number(b.id.slice(1)),
    );
  if (displaced) {
    const target = targets.find(
      (p) =>
        p.takenFrom === house &&
        !Object.values(draft.hostiles).some((h) => h.kind === 'conquest' && h.target === p.id),
    );
    if (target) lastStand(draft, house, target, content);
    else if (!planets.some((p) => p.takenFrom === house && !p.occupation)) {
      withdrawHouse(draft, house);
      draft.inbox.push({
        kind: 'houseWarEnded',
        house,
        taken: war.taken,
        exile: true,
        id: 'r' + String(draft.nextId++),
        time: draft.time,
      });
    }
    return;
  }
  for (const p of targets)
    if (beginConquest(draft, content, house, p.id, p.takenFrom === house ? 'retake' : 'war'))
      return;
}

/** Every few hours per House: its demand check and its scouts. Mutates. */
export function houseCheck(draft: GameState, event: EventOf<'houseCheck'>, content: Content): void {
  schedule(draft, {
    kind: 'houseCheck',
    time: draft.time + content.houses.checkHours * HOUR,
    house: event.house,
  });
  // A war is declared by a capture, so it runs from then, before the usual start day too.
  if (draft.houses.houses[event.house]?.war?.finalOutcome === 'exiled') return;
  warCheck(draft, event.house, content);
  if (draft.houses.houses[event.house]?.war?.ended) return;
  if (
    !started(draft, content) ||
    Object.values(draft.hostiles).some((h) => h.house === event.house && h.demand === 'lastStand')
  )
    return;
  if (event.house === 'quench') quenchCheck(draft, content);
  if (event.house === content.houses.charterHouse) {
    if (draft.charter.standing === 'broken') lambdaCheck(draft, content);
    return;
  }
  sightingCheck(draft, event.house, content);
}

/** House checks run from the start; each does nothing before the conquest start day. Mutates. */
export function scheduleHouseChecks(draft: GameState, content: Content): void {
  for (const h of content.houses.houses)
    schedule(draft, {
      kind: 'houseCheck',
      time: draft.time + content.houses.checkHours * HOUR,
      house: h.id,
    });
}
