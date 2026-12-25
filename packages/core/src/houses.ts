import { leadKnown, leadsAtLambdaPlace, leadsOnProbe } from './leads';
import { readAccount, recordEvidence, settleNotes } from './account';
import { activityStopped, demandSettled } from './houseActivity';
import { RESOURCES, type Content } from '@slow-matter/content';
import { addDebris, fight, takeLoot } from './battle';
import { cloneState } from './clone';
import { makePlanet } from './colonies';
import { dayValue, difficultyOf, planetEconomy, recompute, resourcesAt, settle } from './economy';
import { fail, type CommandResult } from './errors';
import { schedule, unschedule } from './events';
import { floorToNumber, product } from './fraction';
import { compose, houseColonyAt, mapSlot, planetAt, regionOf } from './map';
import { averageCombatLevel, playerCombatResearch, uniformCombatResearch } from './modifiers';
import {
  createHostileArrival,
  defenceValue,
  defendPlanet,
  pirateCombatLevel,
  planetBattleReport,
} from './pirates';
import { empireDayValue } from './empireValue';
import { sendLetter } from './letters';
import { recordsOf } from './records';
import { drawInt } from './rng';
import { cargoCapacity } from './travel';
import {
  coordKey,
  type Demand,
  type Coordinates,
  type EventOf,
  type Fleet,
  type GameState,
  type GameTime,
  type HostileFleet,
  type HouseColony,
  type HouseRecord,
  type HouseWar,
  type HouseState,
  type Occupation,
  seatOf,
  type Planet,
  type ResourceAmounts,
  type UnitCounts,
} from './state';
import { addCounts, cleanCounts, subtractCounts, unitValue, valueOf } from './units';

/** The Houses, GAME_DESIGN.md section 11.2. */

const HOUR = 3600;
const DAY = 86_400;

/**
 * The power plant level a captured planet needs so its mines run at full rate under its own sun:
 * the lowest level from `from` up whose supply covers the demand. A holding cannot build, so it
 * has to sustain itself from the start. Reads the planet's buildings; does not change them.
 */
export function powerLevel(
  state: GameState,
  planet: Planet,
  content: Content,
  from: number,
): number {
  const plant = content.houses.capturedPower;
  const trial: Planet = { ...planet, buildings: { ...planet.buildings } };
  for (let level = from; level < from + 100; level++) {
    trial.buildings[plant] = level;
    const econ = planetEconomy(state, trial, content, null);
    if (econ.energySupply >= econ.energyDemand) return level;
  }
  return from + 100;
}

function report(draft: GameState) {
  return { id: `r${String(draft.nextId++)}`, time: draft.time };
}

// --- Setup --------------------------------------------------------------------------------------

export function initialHouses(content: Content): HouseState {
  const houses: Record<string, HouseRecord> = {};
  for (const h of content.houses.houses) {
    houses[h.id] = {
      id: h.id,
      demands: {},
      lastSightingAt: null,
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
 * Places each House's places on the system the sector chart gives them: a free planet there, drawn
 * by seed, or the nearest system with one. Never in the home system. Mutates.
 */
export function placeHouseColonies(draft: GameState, content: Content, homeSystem: number): void {
  const { planets } = content;
  let next = 1;
  const freeIn = (system: number): Coordinates[] => {
    const free: Coordinates[] = [];
    if (system < 1 || system > planets.systems || system === homeSystem) return free;
    for (let slot = 1; slot <= planets.slotsPerSystem; slot++) {
      const c = { system, slot };
      if (planetAt(draft, c) || houseColonyAt(draft, c)) continue;
      if (mapSlot(draft, content, c).kind === 'planet') free.push(c);
    }
    return free;
  };
  for (const house of content.houses.houses) {
    for (const entry of house.colonies) {
      let free: Coordinates[] = [];
      for (let d = 0; free.length === 0 && d < planets.systems; d++)
        free = [...freeIn(entry.system - d), ...(d > 0 ? freeIn(entry.system + d) : [])];
      const c = free[drawInt(draft, 'houses', 0, free.length - 1)];
      if (!c) continue;
      const colony: HouseColony = {
        id: `hc${String(next++)}`,
        house: house.id,
        level: entry.level,
        nameKey: `houseColony.${entry.name}`,
        system: c.system,
        slot: c.slot,
        ships: {},
        defences: {},
        stock: { metal: 0, crystal: 0, fuel: 0 },
        raidedAt: null,
      };
      equipColony(colony, content);
      draft.houses.colonies[colony.id] = colony;
    }
  }
}

/** Conquest checks begin on the conquest start day. */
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

// --- Conquest -----------------------------------------------------------------------------------

export function houseStrength(state: GameState, content: Content): number {
  return floorToNumber(
    product(difficultyOf(state, content).houseStrength, empireDayValue(state, content)),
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

/**
 * Begins a House's takeover of one of the player's outposts: the warning now, the terms and the
 * launch on their stages, the arrival after the warning time. Nothing calls it on its own yet: the
 * activity checks that decide when a House objects come in a later wave. Returns the hostile, or
 * null when the House may not act against this world. Mutates.
 */
export function beginConquest(
  draft: GameState,
  content: Content,
  houseId: string,
  planetId: string,
  demand?: Demand,
): HostileFleet | null {
  const house = draft.houses.houses[houseId];
  const planet = draft.planets[planetId];
  if (
    !house ||
    !planet ||
    planet.occupation ||
    house.war?.finalOutcome === 'exiled' ||
    house.expedition === 'away'
  )
    return null;
  // The charter world is Lambda's to take back once the charter is broken, and the target of a
  // House whose war has no end; no one else's.
  if (
    planet.homeworld &&
    !(houseId === 'lambda' && draft.charter.standing === 'broken') &&
    !endlessWar(house.war, content)
  )
    return null;
  if ((house.safeUntil[planet.id] ?? 0) > draft.time) return null;
  if (Object.values(draft.hostiles).some((h) => h.kind === 'conquest' && h.target === planet.id))
    return null;
  const d = difficultyOf(draft, content);
  const hours = Math.max(
    content.settings.conquestWarningFloorHours,
    d.conquestWarningHours + planetEconomy(draft, planet, content).warningHours,
  );
  sendLetter(draft, content, house.id, 'scouts', {
    planetId: planet.id,
    ...(demand ? { extra: `demand.${demand}` } : {}),
  });
  return createHostileArrival(
    draft,
    content,
    {
      kind: 'conquest',
      house: house.id,
      region: regionOf(planet.system, content),
      target: planet.id,
      ships: {},
      value: 0,
      combatResearch: 0,
      launchStockValue: 0,
      ...(demand ? { demand } : {}),
    },
    hours * HOUR,
  );
}

/** The displaced House commits its reserve in one flight, with full notice and no tribute. */
export function lastStand(draft: GameState, house: string, planet: Planet, content: Content): void {
  const w = content.houses.war;
  const record = draft.houses.houses[house];
  if (!record || record.expedition || !record.war || record.war.ended) return;
  record.expedition = 'away';
  const value = Math.max(w.finalFloor, houseStrength(draft, content) * w.finalStrength);
  const remaining = value - unitValue(content, 'earthCarrier');
  const troopCost = unitValue(content, 'garrisonShip');
  const troops = Math.max(
    1,
    floorToNumber(product(remaining, content.houses.garrisonShare, { num: 1, den: troopCost })),
  );
  const ships = compose(content.houses.composition, remaining - troopCost * troops, content);
  ships.earthCarrier = 1;
  ships.garrisonShip = troops;
  const notice = Math.max(
    content.settings.conquestWarningFloorHours,
    difficultyOf(draft, content).conquestWarningHours +
      planetEconomy(draft, planet, content).warningHours,
  );
  createHostileArrival(
    draft,
    content,
    {
      kind: 'conquest',
      house,
      demand: 'lastStand',
      target: planet.id,
      region: regionOf(planet.system, content),
      value,
      ships,
      combatResearch: pirateCombatLevel(draft, content),
      launchStockValue: 0,
    },
    notice * HOUR,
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
  demandSettled(draft, hostile);
}

/** A severe default sends a real fleet at once. No defence cap, truce or tribute option. */
export function launchRecovery(
  draft: GameState,
  home: Planet,
  bill: number,
  content: Content,
): void {
  const c = content.charter;
  const value = Math.max(
    c.recoveryFleetFloor,
    bill,
    floorToNumber(product(houseStrength(draft, content), c.recoveryStrength)),
  );
  createHostileArrival(
    draft,
    content,
    {
      kind: 'conquest',
      house: content.houses.charterHouse,
      region: regionOf(home.system, content),
      target: home.id,
      demand: 'collectionDefault',
      ships: conquestFleet(value, content),
      value,
      combatResearch: pirateCombatLevel(draft, content),
      launchStockValue: 0,
    },
    content.settings.conquestWarningFloorHours * HOUR,
  );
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
    // The activity the House objected to has stopped: it stands down.
    if (activityStopped(draft, hostile, content)) {
      // Pact evidence: the founder pulled the warships back when the House asked.
      recordEvidence(draft, {
        house,
        action: 'demandMet',
        target: { system: planet.system, slot: planet.slot },
      });
      endConquest(draft, hostile);
      draft.inbox.push({
        ...report(draft),
        kind: 'conquestStoodDown',
        house,
        planetId: planet.id,
        reason: 'withdrawn',
      });
      sendLetter(draft, content, house, 'closed', { planetId: planet.id });
      return;
    }
    if (
      hostile.demand !== 'retake' &&
      hostile.demand !== 'war' &&
      !belowThreshold(draft, planet, content)
    ) {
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
    // Seal's standing orders, once read, cap what Lambda's captains may ask (leads that pay).
    if (house === 'lambda' && leadKnown(draft, 'lambda', 'seal'))
      for (const r of RESOURCES)
        hostile.tribute[r] = floorToNumber(
          product(hostile.tribute[r], content.leads.rewards.lambdaTributeShare),
        );
    draft.inbox.push({
      ...report(draft),
      kind: 'conquestUltimatum',
      hostileId: hostile.id,
      house,
      planetId: planet.id,
      tribute: { ...hostile.tribute },
    });
    sendLetter(draft, content, house, 'ultimatum', { planetId: planet.id });
    return;
  }
  const h = content.houses;
  const defence = defenceValue(planet, content);
  const colonyDay = dayValue(planetEconomy(draft, planet, content).ratePerHour, content);
  const budget = houseStrength(draft, content);
  const captures = draft.houses.houses[house]?.war?.captured ?? 1;
  const scale = 100 + (captures - 1) * h.war.escalationPercent;
  const value =
    hostile.demand === 'retake' || hostile.demand === 'war'
      ? Math.max(colonyDay, Math.floor((budget * scale) / 100))
      : Math.min(
          budget,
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
export function payTribute(
  state: GameState,
  hostileId: string,
  content: Content,
  inNotes = false,
): CommandResult {
  const hostile = state.hostiles[hostileId];
  if (hostile?.kind !== 'conquest') return fail('unknownHostile');
  if (!hostile.tribute) return fail('noTributeYet');
  const planet = state.planets[hostile.target];
  if (!planet) return fail('unknownPlanet');
  const have = resourcesAt(planet, state.time);
  const tribute = hostile.tribute;
  // The delay can be paid from the Assay account at the tribute's value (2.1).
  const notes = valueOf(tribute, content);
  if (inNotes) {
    if (readAccount(state).notes < notes) return fail('insufficientNotes');
  } else if (RESOURCES.some((r) => have[r] < tribute[r])) return fail('insufficientResources');
  const draft = cloneState(state);
  const p = draft.planets[planet.id] as Planet;
  settle(p, draft.time);
  if (inNotes)
    settleNotes(draft, content, { kind: 'service', notes: -notes, party: hostile.house ?? '' });
  else for (const r of RESOURCES) p.stocks[r].amount -= tribute[r];
  recompute(draft, p, content);
  const h = draft.hostiles[hostileId] as HostileFleet;
  endConquest(draft, h);
  const house = h.house ? draft.houses.houses[h.house] : undefined;
  if (house) house.safeUntil[p.id] = draft.time + content.houses.tributeSafeDays * DAY;
  // The charter house books the fee; it is not applied to the return (STORY_PLAN.md 6.1).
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
  for (const r of RESOURCES) {
    planet.stocks[r].amount = 0;
    delete planet.stocks[r].reserve;
  }
  delete planet.pad;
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
      unschedule(
        draft,
        (e) =>
          (e.kind === 'hostileArrive' ||
            e.kind === 'hostileReview' ||
            e.kind === 'raidDetection') &&
          e.hostileId === h.id,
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
  planetBattleReport(
    draft,
    planet,
    battle,
    attacker,
    { metal: 0, crystal: 0, fuel: 0 },
    content,
    hostile,
  );
  const rival = hostile.house ?? '';
  const war = draft.houses.houses[rival]?.war;
  if (hostile.demand === 'lastStand' && war) {
    const record = draft.houses.houses[rival];
    if (record) record.expedition = 'spent';
    if (
      battle.outcome.outcome === 'attacker' &&
      (hostile.ships.garrisonShip ?? 0) > (battle.outcome.attackerLost.garrisonShip ?? 0)
    ) {
      war.finalOutcome = 'regrouped';
      sendLetter(draft, content, rival, 'regrouped', { planetId: planet.id }, false);
    } else {
      withdrawHouse(draft, rival);
      draft.inbox.push({
        ...report(draft),
        kind: 'houseWarEnded',
        house: rival,
        taken: war.taken,
        exile: true,
      });
      recordsOf(draft).takeoversBeaten += 1;
      return;
    }
  }
  if (battle.outcome.outcome !== 'attacker') {
    recordsOf(draft).takeoversBeaten += 1;
    if (hostile.demand !== 'lastStand')
      sendLetter(draft, content, hostile.house ?? '', 'defeated', { planetId: planet.id });
    return;
  }
  const survivors = { ...hostile.ships };
  subtractCounts(survivors, battle.outcome.attackerLost);
  delete survivors.earthCarrier;
  occupy(draft, planet, hostile.house ?? '', survivors, content);
  draft.inbox.push({
    ...report(draft),
    kind: 'planetOccupied',
    house: hostile.house ?? '',
    planetId: planet.id,
  });
  const recovered = hostile.demand === 'collectionDefault' && planet.homeworld;
  sendLetter(draft, content, hostile.house ?? '', recovered ? 'recovered' : 'occupied', {
    planetId: planet.id,
  });
  if (recovered) {
    draft.campaign.ending = {
      kind: 'charterWorldLost',
      at: draft.time,
      house: content.houses.charterHouse,
    };
    draft.campaign.saleDueAt = null;
    unschedule(
      draft,
      (e) =>
        e.kind === 'forcedSale' ||
        e.kind === 'collectionWarning' ||
        e.kind === 'collectionManifest' ||
        e.kind === 'collectionPickup',
    );
    draft.inbox.push({
      ...report(draft),
      kind: 'campaignEnded',
      ending: 'charterWorldLost',
      house: content.houses.charterHouse,
    });
  } else warTook(draft, content, hostile.house ?? '');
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
      ...(fleet.mission === 'occupy' && outcome.outcome === 'attacker' && fleet.ships.garrisonShip
        ? { stationed: true }
        : {}),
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

/** A raid on a house colony: loot on a win. The house turns hostile and the colony refits later. */
export function raidHouseColony(
  draft: GameState,
  fleet: Fleet,
  colony: HouseColony,
  content: Content,
): void {
  const { outcome, push } = playerAttack(draft, fleet, colony, content);
  // A raid on one of Lambda's places reads its record too (sealed review).
  if (colony.house === 'lambda')
    leadsAtLambdaPlace(draft, colony.nameKey, { system: colony.system, slot: colony.slot });
  subtractCounts(colony.ships, outcome.defenderShipsLost);
  subtractCounts(colony.defences, outcome.defenderDefencesLost);
  let loot = { metal: 0, crystal: 0, fuel: 0 };
  if (outcome.outcome === 'attacker') {
    const cargo = cargoCapacity(draft, content, fleet.ships);
    loot = takeLoot(colony.stock, content.combat.playerRaidLootShare, cargo);
    for (const r of RESOURCES) {
      colony.stock[r] -= loot[r];
      fleet.cargo[r] += loot[r];
    }
  }
  push(loot, null);
  houseAnswers(draft, content, colony, fleet);
  makeHostile(draft, colony.house, content);
  refitLater(draft, colony, content);
  witnessAttack(draft, content, colony, false);
  sendLetter(draft, content, colony.house, 'colonyRaided', {
    target: { system: colony.system, slot: colony.slot },
  });
}

function witnessAttack(
  draft: GameState,
  content: Content,
  colony: HouseColony,
  captured: boolean,
): void {
  const target = { system: colony.system, slot: colony.slot };
  sendLetter(
    draft,
    content,
    'assay',
    captured ? 'captureRecorded' : 'raidRecorded',
    { target },
    false,
  );
  if (colony.house === content.houses.charterHouse) return;
  // A rival actively contesting a sponsored outpost threatens Lambda's claim.
  const disputed =
    draft.charter.standing !== 'broken' &&
    Object.values(draft.hostiles).some(
      (h) =>
        h.house === colony.house &&
        h.kind === 'conquest' &&
        draft.planets[h.target]?.takenFrom !== colony.house,
    );
  sendLetter(
    draft,
    content,
    'lambda',
    captured
      ? disputed
        ? 'captureRival'
        : 'captureWarning'
      : disputed
        ? 'raidRival'
        : 'raidWarning',
    { target },
    false,
  );
}

/** A House answers an attack on its holdings with a stock raid some hours later. Mutates. */
function houseAnswers(draft: GameState, content: Content, colony: HouseColony, fleet: Fleet): void {
  if (colony.house === content.houses.charterHouse) return;
  schedule(draft, {
    kind: 'quenchAnswer',
    house: colony.house,
    time: draft.time + content.houses.quenchAnswerHours * HOUR,
    planetId: fleet.origin,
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
  makeHostile(draft, colony.house, content);
  const won = outcome.outcome === 'attacker' && (fleet.ships.garrisonShip ?? 0) > 0;
  if (!won) {
    houseAnswers(draft, content, colony, fleet);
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
  planet.buildings[h.capturedPower] = powerLevel(draft, planet, content, mines);
  // The House's stores stay: enough to refuel a fleet and to be worth holding.
  const stores = h.capturedStorage;
  const storeLevel = colony.level >= stores.largeFromLevel ? stores.largeLevel : stores.level;
  for (const b of stores.buildings) planet.buildings[b] = storeLevel;
  // A seat is kept as an outpost; every other House planet as a holding.
  if (seatOf(colony.nameKey) === null) planet.holding = colony.house;
  planet.takenFrom = colony.house;
  // Pact evidence: a grievance the House will name in its terms.
  recordEvidence(draft, {
    house: colony.house,
    action: 'siteCaptured',
    target: { system: colony.system, slot: colony.slot },
  });
  subtractCounts(fleet.ships, { garrisonShip: 1 });
  addCounts(planet.ships, fleet.ships);
  draft.planets[planet.id] = planet;
  leadsOnProbe(draft, { system: colony.system, slot: colony.slot });
  Reflect.deleteProperty(draft.houses.colonies, colony.id);
  unschedule(draft, (e) => e.kind === 'colonyRefit' && e.colonyId === colony.id);
  Reflect.deleteProperty(draft.intel, coordKey(fleet.target));
  recompute(draft, planet, content);
  const war = declareWar(draft, content, colony.house);
  draft.inbox.push({
    ...report(draft),
    kind: 'colonyCaptured',
    house: colony.house,
    planetId: planet.id,
    level: colony.level,
    ...(war ? { goal: warGoal(war, content) } : {}),
  });
  witnessAttack(draft, content, colony, true);
  sendLetter(draft, content, colony.house, 'colonyTaken', { planetId: planet.id });
  // The charter House answers through the break; every other House through its war (demands.ts).
  if (!war)
    schedule(draft, {
      kind: 'houseRetake',
      time: draft.time + h.retakeDays * DAY,
      house: colony.house,
      planetId: planet.id,
    });
  return true;
}

/** The worlds a House at war means to take before it stops; null when it will not stop. */
export function warGoal(war: HouseWar, content: Content): number | null {
  const w = content.houses.war;
  return war.captured >= w.endlessFrom ? null : war.captured * w.takePerCapture;
}

/** A war that will not stop: it takes the charter world too. */
export function endlessWar(war: HouseWar | undefined, content: Content): boolean {
  return war !== undefined && !war.ended && warGoal(war, content) === null;
}

/** A capture starts or widens the House's war. Not the charter House's: the break covers it. */
function declareWar(draft: GameState, content: Content, houseId: string): HouseWar | null {
  const record = draft.houses.houses[houseId];
  if (!record || houseId === content.houses.charterHouse) return null;
  record.war = {
    captured: (record.war?.captured ?? 0) + 1,
    taken: record.war?.taken ?? 0,
    since: record.war && !record.war.ended ? record.war.since : draft.time,
    ended: false,
  };
  return record.war;
}

/** A world taken in a war counts toward its goal; at the goal the House stops. Mutates. */
function warTook(draft: GameState, content: Content, houseId: string): void {
  const war = draft.houses.houses[houseId]?.war;
  if (!war || war.ended) return;
  war.taken += 1;
  const goal = warGoal(war, content);
  if (goal === null || war.taken < goal) return;
  war.ended = true;
  draft.inbox.push({ ...report(draft), kind: 'houseWarEnded', house: houseId, taken: war.taken });
}

/**
 * Some days after a capture the House moves to take its outpost back: its usual takeover, scouts,
 * terms, then a fleet with Garrison Ships. Not after the outpost has changed hands again, and not
 * while another takeover runs there or paid terms still hold. Mutates.
 */
export function houseRetake(
  draft: GameState,
  event: EventOf<'houseRetake'>,
  content: Content,
): void {
  const planet = draft.planets[event.planetId];
  if (!planet || planet.occupation || planet.homeworld) return;
  beginConquest(draft, content, event.house, planet.id, 'retake');
}

/** End local operations. A House on Earth still exists, but has no further expedition. */
export function withdrawHouse(s: GameState, house: string) {
  const rec = s.houses.houses[house];
  if (!rec?.war) return;
  rec.war.ended = true;
  rec.war.finalOutcome = 'exiled';
  rec.expedition = 'spent';
  const ids = new Set(
    Object.values(s.hostiles)
      .filter((h) => h.house === house)
      .map((h) => h.id),
  );
  for (const id of ids) Reflect.deleteProperty(s.hostiles, id);
  unschedule(
    s,
    (e) =>
      ((e.kind === 'interception' || e.kind === 'quenchAnswer') && e.house === house) ||
      ('hostileId' in e && ids.has(e.hostileId)),
  );
}

/** Retarget the same expedition if a rival takes its landing port before it arrives. */
export function reviewExpeditions(s: GameState, c: Content) {
  for (const h of Object.values(s.hostiles)) {
    if (h.demand !== 'lastStand' || !h.house) continue;
    const old = s.planets[h.target];
    if (old && !old.occupation && old.takenFrom === h.house) continue;
    const rec = s.houses.houses[h.house];
    const dest = Object.values(s.planets)
      .filter(
        (p) =>
          p.takenFrom === h.house &&
          !p.occupation &&
          (rec?.safeUntil[p.id] ?? 0) <= s.time &&
          !Object.values(s.hostiles).some((x) => x.target === p.id && x.kind === 'conquest'),
      )
      .sort((a, b) => defenceValue(a, c) - defenceValue(b, c))[0];
    if (!dest) {
      withdrawHouse(s, h.house);
      s.inbox.push({
        ...report(s),
        kind: 'houseWarEnded',
        house: h.house,
        taken: rec?.war?.taken ?? 0,
        exile: true,
      });
      continue;
    }
    h.target = dest.id;
    h.region = regionOf(dest.system, c);
    h.warnedAt = s.time;
    h.arriveAt = Math.max(h.arriveAt, s.time + c.settings.conquestWarningFloorHours * HOUR);
    unschedule(s, (e) => e.kind === 'hostileArrive' && e.hostileId === h.id);
    schedule(s, { kind: 'hostileArrive', time: h.arriveAt, hostileId: h.id });
    s.inbox.push({
      ...report(s),
      kind: 'conquestLaunched',
      lastStand: true,
      hostileId: h.id,
      house: h.house,
      planetId: dest.id,
      arriveAt: h.arriveAt,
      tribute: { metal: 0, crystal: 0, fuel: 0 },
    });
  }
}
