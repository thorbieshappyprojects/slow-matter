import { commitmentActive, sandboxOf, seatOf } from './state';
import { RESOURCES, type Content } from '@slow-matter/content';
import { addDebris, fight, takeLoot } from './battle';
import { cloneState } from './clone';
import { coloniesPlanned, makePlanet } from './colonies';
import { dayValue, difficultyOf, planetEconomy, recompute, resourcesAt, settle } from './economy';
import { fail, type CommandResult } from './errors';
import { schedule, unschedule } from './events';
import { floorToNumber, product } from './fraction';
import { compose, houseColonyAt, mapSlot, planetAt, regionOf } from './map';
import {
  averageCombatLevel,
  coloniesAllowed,
  playerCombatResearch,
  uniformCombatResearch,
} from './modifiers';
import {
  createHostileArrival,
  defenceValue,
  defendPlanet,
  empireDayValue,
  pirateCombatLevel,
  planetBattleReport,
} from './pirates';
import { charterHouse, sendLetter, sendOnce } from './letters';
import { grantRecord, storyBeat } from './story';
import { drawInt } from './rng';
import { cargoCapacity } from './travel';
import {
  coordKey,
  type Coordinates,
  type EventOf,
  type Fleet,
  type GameState,
  type GameTime,
  type HostileFleet,
  type HouseColony,
  type HouseRecord,
  type HouseState,
  type Occupation,
  type Planet,
  type ResourceAmounts,
  type UnitCounts,
} from './state';
import { addCounts, cleanCounts, countsValue, subtractCounts, unitValue, valueOf } from './units';

/** The Tenured, GAME_DESIGN.md section 11.2. */

const HOUR = 3600;
const DAY = 86_400;

function report(draft: GameState) {
  return { id: `r${String(draft.nextId++)}`, time: draft.time };
}

// --- Setup --------------------------------------------------------------------------------------

export function initialHouses(content: Content): HouseState {
  const houses: Record<string, HouseRecord> = {};
  for (const h of content.houses.houses) {
    houses[h.id] = {
      id: h.id,
      region: h.region,
      lastConquestEnd: null,
      hostileUntil: 0,
      safeUntil: {},
    };
  }
  return { houses, colonies: {} };
}

function colonyLevelValue(content: Content, level: number): number {
  const found = content.houses.colonyLevels[level - 1];
  if (!found) throw new Error(`no house colony level ${String(level)}`);
  return found.value;
}

export function colonySensors(level: number): number {
  return Math.floor(level / 2) + 1;
}

/** Fills a colony's forces and stock from its level. Deterministic, so it is the same until it changes. */
export function equipColony(colony: HouseColony, content: Content): void {
  const h = content.houses;
  const value = colonyLevelValue(content, colony.level);
  const defenceValueShare = floorToNumber(product(value, h.colonyDefenceShare));
  let mix = h.defenceTiers[0]?.defences ?? {};
  for (const tier of h.defenceTiers) if (tier.fromLevel <= colony.level) mix = tier.defences;
  colony.defences = compose(mix, defenceValueShare, content);
  colony.ships = compose(h.composition, value - defenceValueShare, content);
  const stock = floorToNumber(product(value, h.colonyStockShare));
  const w = content.economy.valueWeights;
  colony.stock = { metal: 0, crystal: 0, fuel: 0 };
  for (const r of RESOURCES) {
    colony.stock[r] = floorToNumber(
      product(stock, h.colonyStockSplit[r], { num: w[r].den, den: w[r].num }),
    );
  }
  colony.raidedAt = null;
}

/**
 * Places each house's colonies on free planets in its region. The lowest levels sit closest to the
 * player's home system. Mutates.
 */
export function placeHouseColonies(draft: GameState, content: Content, homeSystem: number): void {
  const { planets } = content;
  let next = 1;
  for (const house of content.houses.houses) {
    const first = (house.region - 1) * planets.systemsPerRegion + 1;
    const free: Coordinates[] = [];
    for (let system = first; system < first + planets.systemsPerRegion; system++) {
      for (let slot = 1; slot <= planets.slotsPerSystem; slot++) {
        const c = { system, slot };
        if (system === homeSystem || planetAt(draft, c) || houseColonyAt(draft, c)) continue;
        if (mapSlot(draft, content, c).kind === 'planet') free.push(c);
      }
    }
    const chosen: Coordinates[] = [];
    while (chosen.length < house.colonies.length && free.length > 0) {
      const i = drawInt(draft, 'houses', 0, free.length - 1);
      chosen.push(...free.splice(i, 1));
    }
    chosen.sort(
      (a, b) =>
        Math.abs(a.system - homeSystem) - Math.abs(b.system - homeSystem) || a.slot - b.slot,
    );
    const named = [...house.colonies].sort((a, b) => a.level - b.level);
    chosen.forEach((c, i) => {
      const entry = named[i];
      const colony: HouseColony = {
        id: `hc${String(next++)}`,
        house: house.id,
        level: entry?.level ?? 1,
        nameKey: `houseColony.${entry?.name ?? ''}`,
        system: c.system,
        slot: c.slot,
        ships: {},
        defences: {},
        stock: { metal: 0, crystal: 0, fuel: 0 },
        raidedAt: null,
      };
      equipColony(colony, content);
      draft.houses.colonies[colony.id] = colony;
    });
  }
}

/** Conquest checks begin on the conquest start day. */
export function scheduleHouseChecks(draft: GameState, content: Content): void {
  const first = Math.max(draft.time, difficultyOf(draft, content).conquestStartDay * DAY);
  for (const h of content.houses.houses)
    schedule(draft, { kind: 'houseCheck', time: first, house: h.id });
}

// --- Exposure -----------------------------------------------------------------------------------

/** The defence a colony needs: a share of a day of its own production. */
export function conquestThreshold(state: GameState, planet: Planet, content: Content): number {
  const rates = planetEconomy(state, planet, content).ratePerHour;
  return floorToNumber(
    product(difficultyOf(state, content).conquestDefenceDays, dayValue(rates, content)),
  );
}

/** Below the threshold right now. The homeworld and occupied planets are never exposed. */
export function belowThreshold(state: GameState, planet: Planet, content: Content): boolean {
  if (planet.homeworld || planet.occupation) return false;
  return defenceValue(planet, content) < conquestThreshold(state, planet, content);
}

/** Restarts or stops each colony's exposure clock. Called after every event and command. Mutates. */
export function updateExposure(draft: GameState, content: Content): void {
  for (const planet of Object.values(draft.planets)) {
    if (!belowThreshold(draft, planet, content)) planet.exposedSince = null;
    else if (planet.exposedSince === null) {
      planet.exposedSince = draft.time;
      // Only once conquest is a real prospect: before that, every new colony would draw a letter.
      if (draft.time >= difficultyOf(draft, content).conquestStartDay * DAY - 3 * DAY) {
        // The first notice for a holding is business; a repeat is flavour and may be dropped.
        const occasion = `exposed:${planet.id}`;
        const repeat = draft.correspondence.occasions.includes(occasion);
        if (!repeat) draft.correspondence.occasions = [...draft.correspondence.occasions, occasion];
        sendLetter(
          draft,
          content,
          charterHouse(content),
          'exposed',
          { planetId: planet.id },
          repeat,
        );
      }
    }
  }
}

export function isExposed(
  state: GameState,
  planet: Planet,
  content: Content,
  noGrace = false,
): boolean {
  return (
    planet.exposedSince !== null &&
    (noGrace || state.time - planet.exposedSince >= content.houses.exposedHours * HOUR)
  );
}

// --- Conquest -----------------------------------------------------------------------------------

export function houseStrength(state: GameState, content: Content): number {
  // The Open Seam and the Third Chair: the Quench Chair presses harder (CAMPAIGN.md section 11).
  const ending = sandboxOf(state);
  const after =
    ending === 'raise' || ending === 'sail'
      ? content.vigil.sandbox.quenchStrength
      : { num: 1, den: 1 };
  return floorToNumber(
    product(difficultyOf(state, content).houseStrength, empireDayValue(state, content), after),
  );
}

/** A day of the colony's production of each resource, times the difficulty's tribute factor. */
export function tributeFor(state: GameState, planet: Planet, content: Content): ResourceAmounts {
  const rates = planetEconomy(state, planet, content).ratePerHour;
  const days = difficultyOf(state, content).tributeDays;
  const out = { metal: 0, crystal: 0, fuel: 0 };
  for (const r of RESOURCES) out[r] = floorToNumber(product(Math.max(0, rates[r]) * 24, days));
  return out;
}

function conquests(state: GameState): HostileFleet[] {
  return Object.values(state.hostiles).filter((h) => h.kind === 'conquest');
}

/** Every 12 hours per house: begin a conquest of the most exposed colony, if the house may. */
export function houseCheck(draft: GameState, event: EventOf<'houseCheck'>, content: Content): void {
  const h = content.houses;
  schedule(draft, {
    kind: 'houseCheck',
    time: draft.time + h.checkHours * HOUR,
    house: event.house,
  });
  const house = draft.houses.houses[event.house];
  if (!house) return;
  // Registry: the Lambda Chair starts no more conquests.
  if (house.id === content.houses.charterHouse && draft.story.records.includes('registry')) return;
  // Neither Chair starts one during the Commitment; the Quiet Seam has no Quench conquest at all.
  if (commitmentActive(draft)) return;
  const ending = sandboxOf(draft);
  if (ending === 'cap') return;
  sendOnce(draft, content, `conquestBegins:${house.id}`, house.id, 'conquestBegins');
  if (conquests(draft).some((c) => c.house === house.id)) return;
  const hostile = draft.time < house.hostileUntil;
  if (
    !hostile &&
    house.lastConquestEnd !== null &&
    draft.time <
      house.lastConquestEnd +
        (ending === 'raise' ? content.vigil.sandbox.raiseQuenchPauseDays : h.pauseDays) * DAY
  )
    return;
  if (houseStrength(draft, content) <= 0) return;

  const targeted = new Set(conquests(draft).map((c) => c.target));
  let best: { planet: Planet; shortfall: number } | null = null;
  for (const id of Object.keys(draft.planets).sort(
    (a, b) => Number(a.slice(1)) - Number(b.slice(1)),
  )) {
    const planet = draft.planets[id] as Planet;
    if (planet.homeworld || planet.occupation || targeted.has(planet.id)) continue;
    // Lambda, for some days after an attack on its holding, reviews without the grace (10.1).
    const noGrace = hostile && house.id === content.houses.charterHouse;
    if (!isExposed(draft, planet, content, noGrace)) continue;
    if ((house.safeUntil[planet.id] ?? 0) > draft.time) continue;
    const shortfall = conquestThreshold(draft, planet, content) - defenceValue(planet, content);
    if (!best || shortfall > best.shortfall) best = { planet, shortfall };
  }
  if (!best) return;
  const d = difficultyOf(draft, content);
  const hours = Math.max(
    content.settings.conquestWarningFloorHours,
    d.conquestWarningHours + planetEconomy(draft, best.planet, content).warningHours,
  );
  sendLetter(draft, content, house.id, 'scouts', { planetId: best.planet.id });
  createHostileArrival(
    draft,
    content,
    {
      kind: 'conquest',
      house: house.id,
      region: regionOf(best.planet.system, content),
      target: best.planet.id,
      ships: {},
      value: 0,
      combatResearch: 0,
      launchStockValue: 0,
    },
    hours * HOUR,
  );
}

function endConquest(draft: GameState, hostile: HostileFleet): void {
  Reflect.deleteProperty(draft.hostiles, hostile.id);
  unschedule(
    draft,
    (e) => (e.kind === 'conquestStage' || e.kind === 'hostileArrive') && e.hostileId === hostile.id,
  );
  const house = hostile.house ? draft.houses.houses[hostile.house] : undefined;
  if (house) house.lastConquestEnd = draft.time;
}

/** The conquest fleet: the house mix, plus Garrison Ships to hold the planet. */
export function conquestFleet(value: number, content: Content): UnitCounts {
  const h = content.houses;
  const ships = compose(h.composition, value, content);
  const garrison = Math.max(
    1,
    floorToNumber(
      product(value, h.garrisonShare, { num: 1, den: unitValue(content, 'garrisonShip') }),
    ),
  );
  ships.garrisonShip = (ships.garrisonShip ?? 0) + garrison;
  return cleanCounts(ships);
}

export function conquestStage(
  draft: GameState,
  event: EventOf<'conquestStage'>,
  content: Content,
): void {
  const hostile = draft.hostiles[event.hostileId];
  if (!hostile) return;
  const planet = draft.planets[hostile.target];
  const house = hostile.house ?? '';
  if (!planet || planet.occupation) {
    endConquest(draft, hostile);
    return;
  }
  if (event.stage === 'ultimatum') {
    if (!belowThreshold(draft, planet, content)) {
      endConquest(draft, hostile);
      draft.inbox.push({
        ...report(draft),
        kind: 'conquestStoodDown',
        house,
        planetId: planet.id,
        reason: 'defended',
      });
      sendLetter(draft, content, house, 'closed', { planetId: planet.id });
      return;
    }
    hostile.stage = 'ultimatum';
    hostile.tribute = tributeFor(draft, planet, content);
    // Seal: the Lambda Chair asks for less once its schedule is out of its hands.
    if (house === content.houses.charterHouse && draft.story.records.includes('seal')) {
      const share = content.correspondence.story.sealTributeShare;
      for (const r of RESOURCES)
        hostile.tribute[r] = floorToNumber(product(hostile.tribute[r], share));
    }
    draft.inbox.push({
      ...report(draft),
      kind: 'conquestUltimatum',
      hostileId: hostile.id,
      house,
      planetId: planet.id,
      tribute: { ...hostile.tribute },
    });
    sendLetter(draft, content, house, 'ultimatum', { planetId: planet.id });
    // The first notice: the Factor explains the two ways out (STORY_PLAN.md 9).
    storyBeat(draft, content, 'factorNotice', { planetId: planet.id });
    return;
  }
  const h = content.houses;
  const defence = defenceValue(planet, content);
  const colonyDay = dayValue(planetEconomy(draft, planet, content).ratePerHour, content);
  const value = Math.min(
    houseStrength(draft, content),
    Math.max(floorToNumber(product(defence, h.fleetDefenceMultiplier)), colonyDay),
  );
  hostile.stage = 'launched';
  hostile.value = value;
  hostile.ships = conquestFleet(value, content);
  hostile.combatResearch = pirateCombatLevel(draft, content);
  const base = hostile.tribute ?? tributeFor(draft, planet, content);
  hostile.tribute = { metal: 0, crystal: 0, fuel: 0 };
  for (const r of RESOURCES) hostile.tribute[r] = base[r] * h.tributeLaunchMultiplier;
  draft.inbox.push({
    ...report(draft),
    kind: 'conquestLaunched',
    hostileId: hostile.id,
    house,
    planetId: planet.id,
    arriveAt: hostile.arriveAt,
    tribute: { ...hostile.tribute },
  });
  sendLetter(draft, content, house, 'launched', { planetId: planet.id });
}

/** Pays the house from the colony's own stock. The colony is then safe from that house for a while. */
export function payTribute(state: GameState, hostileId: string, content: Content): CommandResult {
  const hostile = state.hostiles[hostileId];
  if (hostile?.kind !== 'conquest') return fail('unknownHostile');
  if (!hostile.tribute) return fail('noTributeYet');
  const planet = state.planets[hostile.target];
  if (!planet) return fail('unknownPlanet');
  const have = resourcesAt(planet, state.time);
  const tribute = hostile.tribute;
  if (RESOURCES.some((r) => have[r] < tribute[r])) return fail('insufficientResources');
  const draft = cloneState(state);
  const p = draft.planets[planet.id] as Planet;
  settle(p, draft.time);
  for (const r of RESOURCES) p.stocks[r].amount -= tribute[r];
  recompute(draft, p, content);
  const h = draft.hostiles[hostileId] as HostileFleet;
  endConquest(draft, h);
  const house = h.house ? draft.houses.houses[h.house] : undefined;
  if (house) house.safeUntil[p.id] = draft.time + content.houses.tributeSafeDays * DAY;
  // The charter house books the fee; it is not applied to the return (STORY_PLAN.md 6.1).
  if (h.house === content.houses.charterHouse)
    draft.correspondence.stayFees += valueOf(tribute, content);
  draft.inbox.push({
    ...report(draft),
    kind: 'conquestStoodDown',
    house: h.house ?? '',
    planetId: p.id,
    reason: 'tribute',
  });
  sendLetter(draft, content, h.house ?? '', 'paid', { planetId: p.id });
  return { ok: true, state: draft };
}

/** The anchor goes dark: everything at the colony is lost, buildings stay. Mutates. */
function occupy(
  draft: GameState,
  planet: Planet,
  house: string,
  garrison: UnitCounts,
  content: Content,
): void {
  settle(planet, draft.time);
  planet.occupation = { house, since: draft.time, original: cleanCounts(garrison), lost: {} };
  planet.ships = {};
  planet.defences = {};
  planet.mercenaries = [];
  planet.queue = [];
  planet.shipyard = [];
  planet.exposedSince = null;
  for (const r of RESOURCES) planet.stocks[r].amount = 0;
  unschedule(
    draft,
    (e) =>
      (e.kind === 'buildComplete' || e.kind === 'unitBuilt' || e.kind === 'mercenariesLeave') &&
      e.planetId === planet.id,
  );
  if (draft.traders.convoy?.planetId === planet.id) {
    const id = draft.traders.convoy.id;
    draft.traders.convoy = null;
    unschedule(draft, (e) => e.kind === 'convoyLeave' && e.convoyId === id);
  }
  for (const h of Object.values(draft.hostiles)) {
    if (h.target === planet.id && h.kind !== 'conquest') {
      Reflect.deleteProperty(draft.hostiles, h.id);
      if (h.kind === 'vigil') draft.vigil.lastStrikeEnd = draft.time;
      unschedule(
        draft,
        (e) => (e.kind === 'hostileArrive' || e.kind === 'hostileReview') && e.hostileId === h.id,
      );
    }
  }
  recompute(draft, planet, content);
}

export function conquestArrives(draft: GameState, hostile: HostileFleet, content: Content): void {
  const planet = draft.planets[hostile.target];
  endConquest(draft, hostile);
  if (!planet || planet.occupation) return;
  const attacker = {
    owner: 'house' as const,
    ships: hostile.ships,
    research: hostile.combatResearch,
  };
  const battle = defendPlanet(draft, planet, attacker, content);
  planetBattleReport(draft, planet, battle, attacker, { metal: 0, crystal: 0, fuel: 0 }, content);
  if (battle.outcome.outcome !== 'attacker') {
    sendLetter(draft, content, hostile.house ?? '', 'defeated', { planetId: planet.id });
    return;
  }
  const survivors = { ...hostile.ships };
  subtractCounts(survivors, battle.outcome.attackerLost);
  occupy(draft, planet, hostile.house ?? '', survivors, content);
  draft.inbox.push({
    ...report(draft),
    kind: 'planetOccupied',
    house: hostile.house ?? '',
    planetId: planet.id,
  });
  sendLetter(draft, content, hostile.house ?? '', 'occupied', { planetId: planet.id });
}

/** The garrison grows by a share of its original counts per day, up to a ceiling, less its losses. */
export function garrisonAt(occupation: Occupation, t: GameTime, content: Content): UnitCounts {
  const h = content.houses;
  const elapsed = Math.max(0, t - occupation.since);
  const extraCap = (h.garrisonMaxPercent - 100) * DAY;
  const extra = Math.min(extraCap, h.garrisonGrowthPercentPerDay * elapsed);
  const out: UnitCounts = {};
  for (const [id, n] of Object.entries(occupation.original)) {
    const grown = floorToNumber(product(n, { num: 100 * DAY + extra, den: 100 * DAY }));
    const left = grown - (occupation.lost[id] ?? 0);
    if (left > 0) out[id] = left;
  }
  return out;
}

// --- The player against house colonies and garrisons --------------------------------------------

function makeHostile(draft: GameState, house: string, content: Content): void {
  const record = draft.houses.houses[house];
  if (record) record.hostileUntil = draft.time + content.houses.hostileDays * DAY;
}

function refitLater(draft: GameState, colony: HouseColony, content: Content): void {
  if (colony.raidedAt !== null) return;
  colony.raidedAt = draft.time;
  schedule(draft, {
    kind: 'colonyRefit',
    time: draft.time + content.houses.colonyRefitDays * DAY,
    colonyId: colony.id,
  });
}

export function colonyRefit(
  draft: GameState,
  event: EventOf<'colonyRefit'>,
  content: Content,
): void {
  const colony = draft.houses.colonies[event.colonyId];
  if (!colony) return;
  // The seats do not refit during the Commitment; in the Quiet Seam no Quench holding refits.
  if (commitmentActive(draft) && seatOf(colony.nameKey) !== null) return;
  if (sandboxOf(draft) === 'cap' && colony.house !== content.houses.charterHouse) return;
  equipColony(colony, content);
  Reflect.deleteProperty(draft.intel, coordKey(colony));
}

function playerAttack(
  draft: GameState,
  fleet: Fleet,
  defender: { ships: UnitCounts; defences: UnitCounts },
  content: Content,
) {
  const level = pirateCombatLevel(draft, content);
  const before = { ...fleet.ships };
  const start = cleanCounts({ ...defender.ships, ...defender.defences });
  const outcome = fight(
    draft,
    {
      location: fleet.target,
      attacker: {
        owner: 'player',
        ships: fleet.ships,
        research: playerCombatResearch(draft, content),
      },
      defender: {
        owner: 'house',
        ships: defender.ships,
        defences: defender.defences,
        research: uniformCombatResearch(level, content),
        rebuildPoints: 0,
        recoveryPercent: 0,
      },
    },
    content,
  );
  subtractCounts(fleet.ships, outcome.attackerLost);
  addDebris(draft, fleet.target, outcome.debris);
  const push = (loot: ResourceAmounts, planetId: string | null) => {
    draft.inbox.push({
      ...report(draft),
      kind: 'battle',
      location: { ...fleet.target },
      planetId,
      attacker: {
        owner: 'player',
        start: before,
        lost: outcome.attackerLost,
        research: averageCombatLevel(draft, content),
      },
      defender: {
        owner: 'house',
        start,
        lost: cleanCounts({ ...outcome.defenderShipsLost, ...outcome.defenderDefencesLost }),
        research: level,
      },
      outcome: outcome.outcome,
      rounds: outcome.rounds,
      loot,
      debris: outcome.debris,
      rebuilt: {},
      baseDestroyed: false,
    });
  };
  return { outcome, push };
}

/**
 * The first won battle at a house colony recovers its record (CAMPAIGN.md section 5). Registry
 * ends the Lambda Chair's conquests for good. Mutates.
 */
function recordWon(draft: GameState, colony: HouseColony, content: Content): void {
  const record = colony.nameKey.split('.').at(-1) ?? '';
  if (!grantRecord(draft, content, record, { system: colony.system, slot: colony.slot })) return;
  if (record === 'registry') {
    for (const h of conquests(draft).filter((c) => c.house === content.houses.charterHouse))
      endConquest(draft, h);
  }
}

/** A raid on a house colony: loot on a win. The house turns hostile and the colony refits later. */
export function raidHouseColony(
  draft: GameState,
  fleet: Fleet,
  colony: HouseColony,
  content: Content,
): void {
  const { outcome, push } = playerAttack(draft, fleet, colony, content);
  subtractCounts(colony.ships, outcome.defenderShipsLost);
  subtractCounts(colony.defences, outcome.defenderDefencesLost);
  let loot = { metal: 0, crystal: 0, fuel: 0 };
  if (outcome.outcome === 'attacker') {
    recordWon(draft, colony, content);
    const cargo = cargoCapacity(draft, content, fleet.ships);
    loot = takeLoot(colony.stock, content.combat.playerRaidLootShare, cargo);
    for (const r of RESOURCES) {
      colony.stock[r] -= loot[r];
      fleet.cargo[r] += loot[r];
    }
  }
  push(loot, null);
  holdingBattle(draft, content, colony);
  chairsAnswer(
    draft,
    content,
    colony,
    fleet,
    countsValue({ ...outcome.defenderShipsLost, ...outcome.defenderDefencesLost }, content) +
      valueOf(loot, content),
  );
  makeHostile(draft, colony.house, content);
  refitLater(draft, colony, content);
  sendLetter(draft, content, colony.house, 'colonyRaided', {
    target: { system: colony.system, slot: colony.slot },
  });
}

/**
 * The Chairs answer an attack on their holdings (STORY_PLAN.md 10.1). Lambda records the damages
 * on the next statement, added to the return; its reviews skip the grace while it is hostile.
 * Quench answers with a stock raid some hours later. Neither during the Commitment; Lambda's ends
 * for good at Registry (S18). Mutates.
 */
function chairsAnswer(
  draft: GameState,
  content: Content,
  colony: HouseColony,
  fleet: Fleet,
  damage: number,
): void {
  if (commitmentActive(draft)) return;
  if (colony.house === content.houses.charterHouse) {
    if (!draft.story.records.includes('registry')) draft.correspondence.damages += damage;
    return;
  }
  schedule(draft, {
    kind: 'quenchAnswer',
    time: draft.time + content.houses.quenchAnswerHours * HOUR,
    planetId: fleet.origin,
  });
}

/** The Factor's line on the first battle at a Chair's holding, which knows which one it was. */
function holdingBattle(draft: GameState, content: Content, colony: HouseColony): void {
  sendOnce(draft, content, `holdingBattle:${colony.id}`, 'factor', 'holdingBattle', {
    target: { system: colony.system, slot: colony.slot },
  });
}

/**
 * Occupy: take a house colony or retake an occupied one of the player's. On a win one Garrison
 * Ship is consumed and the rest of the fleet stays. Returns true if the fleet stays.
 */
export function occupyArrives(draft: GameState, fleet: Fleet, content: Content): boolean {
  const own = planetAt(draft, fleet.target);
  if (own?.occupation) {
    const garrison = garrisonAt(own.occupation, draft.time, content);
    const { outcome, push } = playerAttack(
      draft,
      fleet,
      { ships: garrison, defences: {} },
      content,
    );
    addCounts(own.occupation.lost, outcome.defenderShipsLost);
    push({ metal: 0, crystal: 0, fuel: 0 }, own.id);
    if (outcome.outcome !== 'attacker' || !(fleet.ships.garrisonShip ?? 0)) return false;
    subtractCounts(fleet.ships, { garrisonShip: 1 });
    own.occupation = null;
    settle(own, draft.time);
    addCounts(own.ships, fleet.ships);
    recompute(draft, own, content);
    draft.inbox.push({ ...report(draft), kind: 'planetRetaken', planetId: own.id });
    return true;
  }
  const colony = houseColonyAt(draft, fleet.target);
  if (!colony) return false;
  const { outcome, push } = playerAttack(draft, fleet, colony, content);
  subtractCounts(colony.ships, outcome.defenderShipsLost);
  subtractCounts(colony.defences, outcome.defenderDefencesLost);
  push({ metal: 0, crystal: 0, fuel: 0 }, null);
  holdingBattle(draft, content, colony);
  chairsAnswer(
    draft,
    content,
    colony,
    fleet,
    countsValue({ ...outcome.defenderShipsLost, ...outcome.defenderDefencesLost }, content),
  );
  makeHostile(draft, colony.house, content);
  if (outcome.outcome === 'attacker') recordWon(draft, colony, content);
  const won = outcome.outcome === 'attacker' && (fleet.ships.garrisonShip ?? 0) > 0;
  // This fleet already counts among the planned colonies.
  if (!won || coloniesPlanned(draft) > coloniesAllowed(draft, content)) {
    if (won)
      draft.inbox.push({
        ...report(draft),
        kind: 'coloniseFailed',
        target: { ...fleet.target },
        reason: 'colonyLimit',
      });
    refitLater(draft, colony, content);
    return false;
  }
  const site = mapSlot(draft, content, fleet.target);
  if (site.kind !== 'planet') return false;
  const h = content.houses;
  const planet = makePlanet(
    `p${String(Math.max(0, ...Object.keys(draft.planets).map((id) => Number(id.slice(1)))) + 1)}`,
    { ...fleet.target, fields: site.fields, trait: site.trait },
    false,
    draft.time,
    content,
    colony.stock,
    colony.nameKey,
  );
  const mines = h.capturedMineBase + h.capturedMinePerLevel * colony.level;
  for (const b of h.capturedBuildings) planet.buildings[b] = mines;
  subtractCounts(fleet.ships, { garrisonShip: 1 });
  addCounts(planet.ships, fleet.ships);
  draft.planets[planet.id] = planet;
  Reflect.deleteProperty(draft.houses.colonies, colony.id);
  unschedule(draft, (e) => e.kind === 'colonyRefit' && e.colonyId === colony.id);
  Reflect.deleteProperty(draft.intel, coordKey(fleet.target));
  recompute(draft, planet, content);
  draft.inbox.push({
    ...report(draft),
    kind: 'colonyCaptured',
    house: colony.house,
    planetId: planet.id,
    level: colony.level,
  });
  sendLetter(draft, content, colony.house, 'colonyTaken', { planetId: planet.id });
  return true;
}
