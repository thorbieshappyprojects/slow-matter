import type {
  GameState,
  PirateBase,
  EventOf,
  ResourceAmounts,
  Planet,
  GameTime,
  HostileFleet,
  UnitCounts,
  Demand,
} from './state';
import { type Content, RESOURCES } from '@slow-matter/content';
import { difficultyOf, unprotectedAt, planetEconomy, settle, recompute } from './economy';
import { schedule, unschedule } from './events';
import { colonyCount } from './colonies';
import { equipBase, splitStockValue, regionOf, compose } from './map';
import { floorToNumber, product } from './fraction';
import { empireDayValue, playerPlanets } from './empireValue';
import {
  valueOf,
  countsValue,
  defendingShips,
  cleanCounts,
  applyShipLosses,
  subtractCounts,
} from './units';
import { playerCombatResearch, averageCombatLevel, uniformCombatResearch } from './modifiers';
import { scheduleDetection } from './raidSignals';
import { sightingDispersed } from './houseActivity';
import { fight, addDebris, takeLoot } from './battle';
import { drawInt } from './rng';
import { recordsOf } from './records';
import { physicalLoss } from './pickupStock';
import { lootPad } from './collectionPad';
import { sendBreakerSalvage } from './breakerSalvage';
import { sendLetter } from './letters';

/** Breakers, GAME_DESIGN.md section 11.1. */

const HOUR = 3600;
const DAY = 86_400;

function report(draft: GameState) {
  return { id: `r${String(draft.nextId++)}`, time: draft.time };
}

export function regionCount(content: Content): number {
  return content.planets.systems / content.planets.systemsPerRegion;
}

/** First threat check per region at the end of the raid-free days, then every few hours. */
export function schedulePirateChecks(draft: GameState, content: Content): void {
  const first = Math.max(draft.time, difficultyOf(draft, content).raidFreeDays * DAY);
  for (let region = 1; region <= regionCount(content); region++) {
    schedule(draft, { kind: 'pirateCheck', time: first, region });
  }
}

export function respawnBaseLater(draft: GameState, base: PirateBase, content: Content): void {
  base.destroyedAt = draft.time;
  draft.pirates.destroyed.push({ region: base.region, at: draft.time });
  schedule(draft, {
    kind: 'baseRespawn',
    time: draft.time + content.pirates.baseRespawnDays * DAY,
    baseId: base.id,
  });
}

/** A destroyed base returns one tier higher, up to the highest tier. */
export function respawnBase(
  draft: GameState,
  event: EventOf<'baseRespawn'>,
  content: Content,
): void {
  const base = draft.pirates.bases[event.baseId];
  if (!base) return;
  base.tier = Math.min(content.pirates.baseTiers.length, base.tier + 1);
  base.generation += 1;
  equipBase(base, content);
  Reflect.deleteProperty(draft.intel, `${String(base.system)}:${String(base.slot)}`);
}

/**
 * What a breaker yard holds: its tier stock, or some hours of the empire's output if that is more.
 * Read when probed or raided, so a yard keeps pace with the empire that robs it.
 */
export function baseStock(state: GameState, base: PirateBase, content: Content): ResourceAmounts {
  const tier = content.pirates.baseTiers[Math.min(base.tier, content.pirates.baseTiers.length) - 1];
  const tierValue = tier?.stock ?? 0;
  const empireValue = floorToNumber(
    product(empireDayValue(state, content), { num: content.pirates.baseStockHours, den: 24 }),
  );
  return splitStockValue(Math.max(tierValue, empireValue), content);
}

/**
 * Unprotected stock worth at least this draws breakers: a share of what the planet can hold, and
 * never less than the minimum. Storage, not production, so the rule reads the same at every speed.
 */
export function raidStockLine(state: GameState, planet: Planet, content: Content): number {
  const greed = floorToNumber(
    product(difficultyOf(state, content).raidStockShare, storageValue(planet, content)),
  );
  return Math.max(greed, content.pirates.minUnprotectedValue);
}

/** Whether a defence keeps breakers away at this strength (strength below 1.5 x defence). */
export function deters(defence: number, strength: number, content: Content): boolean {
  const f = content.pirates.deterrenceFactor;
  return strength * f.den < defence * f.num;
}

/** What the planet's depots and tanks can hold, as value. */
export function storageValue(planet: Planet, content: Content): number {
  return valueOf(
    {
      metal: planet.stocks.metal.capacity,
      crystal: planet.stocks.crystal.capacity,
      fuel: planet.stocks.fuel.capacity,
    },
    content,
  );
}

/** Defences plus armed ships stationed at the planet, as value. */
export function defenceValue(planet: Planet, content: Content): number {
  return countsValue(planet.defences, content) + countsValue(defendingShips(planet), content, true);
}

// Fortification strengthens fixed batteries. A stationed ship receives no such bonus.
export function raidDefenceValue(state: GameState, planet: Planet, content: Content): number {
  const fixed = countsValue(planet.defences, content);
  const bonus = playerCombatResearch(state, content).defenceCapacity;
  return defenceValue(planet, content) + floorToNumber(product(fixed, { num: bonus, den: 100 }));
}

export function unprotectedValue(
  state: GameState,
  planet: Planet,
  content: Content,
  t: GameTime,
  safe?: ResourceAmounts,
): number {
  return valueOf(unprotectedAt(state, planet, content, t, safe), content);
}

/**
 * strength factor x empire production per day x ramp, lowered by bases destroyed in the region
 * recently. The ramp rises from 0 at the end of the raid-free days to 1 at the full-strength day.
 */
export function pirateStrength(
  state: GameState,
  region: number,
  content: Content,
  t: GameTime,
  daily?: number,
): number {
  const d = difficultyOf(state, content);
  const start = d.raidFreeDays * DAY;
  if (t < start) return 0;
  const full = d.pirateFullStrengthDay * DAY;
  const ramp =
    full <= start
      ? { num: 1, den: 1 }
      : { num: Math.min(t - start, full - start), den: full - start };
  const p = content.pirates;
  const recent = state.pirates.destroyed.filter(
    (x) => x.region === region && x.at > t - p.destroyedBaseWindowDays * DAY,
  ).length;
  // 1 - reduction x recent, not below the floor. All shares are exact fractions.
  const cut = p.destroyedBaseReduction;
  const floor = p.destroyedBaseFloor;
  let factor = { num: cut.den - cut.num * recent, den: cut.den };
  if (factor.num * floor.den < floor.num * factor.den) factor = floor;
  return floorToNumber(
    product(d.pirateStrength, daily ?? empireDayValue(state, content), ramp, factor),
  );
}

/** The composition tier for the current game day. */
export function raidComposition(content: Content, t: GameTime) {
  const day = Math.floor(t / DAY);
  let chosen = content.pirates.raidTiers[0];
  for (const tier of content.pirates.raidTiers) if (tier.fromDay <= day) chosen = tier;
  return chosen?.composition ?? {};
}

export function pirateCombatLevel(state: GameState, content: Content): number {
  return Math.max(
    0,
    averageCombatLevel(state, content) + difficultyOf(state, content).enemyCombatResearch,
  );
}

/** Minimum integer defence that strictly beats the Breaker check. */
export function deterrenceLine(
  state: GameState,
  region: number,
  content: Content,
  t: GameTime,
): number {
  const f = content.pirates.deterrenceFactor;
  const strength = pirateStrength(state, region, content, t);
  return strength <= 0 ? 0 : 1 + floorToNumber(product(strength, { num: f.den, den: f.num }));
}

export interface HostileArrival {
  kind: HostileFleet['kind'];
  /** Conquest only. */
  house: string | null;
  region: number;
  target: string;
  ships: UnitCounts;
  value: number;
  combatResearch: number;
  launchStockValue: number;
  /** A takeover's reason. */
  demand?: Demand;
  /** A strike drawn by a Fleet Sighting: the ship value counted. */
  sighting?: number;
}

/** The minimum flight time for a kind of hostile arrival, in seconds (ARCHITECTURE.md section 11). */
export function noticeFloor(kind: HostileFleet['kind'], content: Content): number {
  const s = content.settings;
  const hours = kind === 'conquest' ? s.conquestWarningFloorHours : s.pirateWarningFloorHours;
  return hours * HOUR;
}

/**
 * The only way a hostile fleet is created (ARCHITECTURE.md section 11). Flight time has a floor.
 * A Breaker raid may travel undetected for part or all of it.
 * A conquest also schedules its ultimatum and launch stages. Mutates.
 */
export function createHostileArrival(
  draft: GameState,
  content: Content,
  arrival: HostileArrival,
  notice: number,
): HostileFleet {
  const floor = noticeFloor(arrival.kind, content);
  if (!Number.isInteger(notice) || notice < floor) {
    throw new Error(`hostile notice ${String(notice)} s is below the ${String(floor)} s floor`);
  }
  const conquest = arrival.kind === 'conquest';
  const hostile: HostileFleet = {
    id: `h${String(draft.nextId++)}`,
    ...arrival,
    stage: conquest ? 'scouts' : null,
    tribute: null,
    ships: cleanCounts(arrival.ships),
    launchedAt: draft.time,
    warnedAt: draft.time,
    arriveAt: draft.time + notice,
  };
  draft.hostiles[hostile.id] = hostile;
  if (arrival.demand === 'collectionDefault' || arrival.demand === 'lastStand') {
    // Already launched, with no delay fee or preliminary negotiation.
    hostile.stage = 'launched';
    draft.inbox.push({
      ...report(draft),
      kind: 'conquestLaunched',
      ...(arrival.demand === 'lastStand' ? { lastStand: true } : { recovery: true }),
      hostileId: hostile.id,
      house: arrival.house ?? '',
      planetId: hostile.target,
      arriveAt: hostile.arriveAt,
      tribute: { metal: 0, crystal: 0, fuel: 0 },
    });
  } else if (conquest) {
    const h = content.houses;
    for (const [stage, share] of [
      ['ultimatum', h.ultimatumAt],
      ['launched', h.launchAt],
    ] as const) {
      schedule(draft, {
        kind: 'conquestStage',
        time: draft.time + floorToNumber(product(notice, share)),
        hostileId: hostile.id,
        stage,
      });
    }
    draft.inbox.push({
      ...report(draft),
      kind: 'conquestScouts',
      hostileId: hostile.id,
      house: arrival.house ?? '',
      planetId: hostile.target,
      arriveAt: hostile.arriveAt,
    });
  } else {
    const review = hostile.arriveAt - content.pirates.callOffHoursBefore * HOUR;
    if (review > draft.time)
      schedule(draft, { kind: 'hostileReview', time: review, hostileId: hostile.id });
    hostile.undetected = true;
    scheduleDetection(draft, hostile, content);
  }
  schedule(draft, { kind: 'hostileArrive', time: hostile.arriveAt, hostileId: hostile.id });
  return hostile;
}

/**
 * The battle log is append-only, including during offline catch-up. Only resolved
 * ordinary Breaker raids count. A recall produces no battle, even if detected.
 */
export function openingRaidRecord(state: GameState) {
  let losses = 0;
  let triggers = 0;
  let streak = 0;
  let recovery: { at: GameTime; system: number } | null = null;
  for (const r of state.inbox) {
    if (r.kind === 'colonyFounded') {
      recovery = null;
      break;
    }
    if (
      r.kind !== 'battle' ||
      r.hostileId === undefined ||
      r.planetId === null ||
      r.attacker.owner !== 'pirates' ||
      r.defender.owner !== 'player' ||
      r.bondedBy !== undefined ||
      r.strikeBy !== undefined
    )
      continue;
    if (r.outcome !== 'attacker') {
      streak = 0;
      recovery = null;
      continue;
    }
    losses++;
    if (++streak >= 2) {
      triggers++;
      recovery = { at: r.time, system: r.location.system };
    }
  }
  return { losses, triggers, recovery };
}

/** Every few hours, per region: pirates pick the richest planet they can beat, if any. */
export function pirateCheck(
  draft: GameState,
  event: EventOf<'pirateCheck'>,
  content: Content,
): void {
  const p = content.pirates;
  schedule(draft, {
    kind: 'pirateCheck',
    time: draft.time + p.checkHours * HOUR,
    region: event.region,
  });
  const region = event.region;
  const d = difficultyOf(draft, content);
  if (Object.values(draft.hostiles).some((h) => h.kind === 'pirateRaid' && h.region === region))
    return;
  const last = draft.pirates.lastRaid[String(region)];
  if (last !== undefined) {
    const next = last + d.raidPauseHours * HOUR;
    if (draft.time < next) return;
    // Inspect the opening only inside the extra window. The ordinary pause
    // remains anchored to the last raid even if an outpost is founded meanwhile.
    if (draft.time < next + d.openingRaidRecoveryHours * HOUR && colonyCount(draft) === 0) {
      const { recovery } = openingRaidRecord(draft);
      if (recovery?.at === last && regionOf(recovery.system, content) === region) return;
    }
  }
  const strength = pirateStrength(draft, region, content, draft.time);
  if (strength <= 0) return;

  let best: { planet: Planet; value: number; defence: number } | null = null;
  for (const planet of playerPlanets(draft)) {
    if (regionOf(planet.system, content) !== region) continue;
    const value = unprotectedValue(draft, planet, content, draft.time);
    if (value < raidStockLine(draft, planet, content)) continue;
    const defence = raidDefenceValue(draft, planet, content);
    // Strength must be at least deterrenceFactor x defence.
    if (deters(defence, strength, content)) continue;
    if (!best || value > best.value) best = { planet, value, defence };
  }
  if (!best) return;

  const fleetValue = Math.min(
    strength,
    Math.max(p.fleetDefenceMultiplier * best.defence, p.minFleetValue),
  );
  const composition = raidComposition(content, draft.time);
  const ships = compose(composition, fleetValue, content);
  if (Object.keys(ships).length === 0) {
    const first = Object.keys(composition)[0];
    if (first) ships[first] = 1;
  }
  const stock = unprotectedAt(draft, best.planet, content, draft.time);
  const expected = floorToNumber(product(stock.metal + stock.crystal + stock.fuel, d.lootShare));
  const freighter = content.shipsById.freighter;
  if (freighter && expected > 0) ships.freighter = Math.ceil(expected / freighter.cargo);

  const flightHours = d.pirateWarningHours;
  createHostileArrival(
    draft,
    content,
    {
      kind: 'pirateRaid',
      house: null,
      region,
      target: best.planet.id,
      ships,
      value: fleetValue,
      combatResearch: pirateCombatLevel(draft, content),
      launchStockValue: best.value,
    },
    flightHours * HOUR,
  );
}

function endRaid(draft: GameState, hostile: HostileFleet): void {
  if (hostile.undetected)
    unschedule(draft, (e) => e.kind === 'raidDetection' && e.hostileId === hostile.id);
  Reflect.deleteProperty(draft.hostiles, hostile.id);
  draft.pirates.lastRaid[String(hostile.region)] = draft.time;
}

/** Ordinary loot raids may turn back. A House-funded reprisal stays committed. */
export function hostileReview(
  draft: GameState,
  event: EventOf<'hostileReview'>,
  content: Content,
): void {
  const hostile = draft.hostiles[event.hostileId];
  if (!hostile) return;
  const planet = draft.planets[hostile.target];
  // A strike drawn by a sighting looks only at the ships it came for.
  if (hostile.sighting !== undefined) {
    if (!sightingDispersed(draft, hostile, content)) return;
    unschedule(draft, (e) => e.kind === 'hostileArrive' && e.hostileId === hostile.id);
    endRaid(draft, hostile);
    if (!hostile.undetected)
      draft.inbox.push({
        ...report(draft),
        kind: 'raidCalledOff',
        hostileId: hostile.id,
        planetId: hostile.target,
        ...(hostile.house ? { strikeBy: hostile.house } : {}),
      });
    return;
  }
  // A House paid for a reprisal. Its contract does not depend on the loot.
  if (hostile.house && planet && !planet.occupation) return;
  const share = content.pirates.callOffStockShare;
  const stockGone =
    !planet ||
    unprotectedValue(draft, planet, content, draft.time) * share.den <
      hostile.launchStockValue * share.num;
  const outgunned =
    planet !== undefined && raidDefenceValue(draft, planet, content) > hostile.value;
  if (!stockGone && !outgunned) return;
  unschedule(draft, (e) => e.kind === 'hostileArrive' && e.hostileId === hostile.id);
  endRaid(draft, hostile);
  if (!hostile.undetected)
    draft.inbox.push({
      ...report(draft),
      kind: 'raidCalledOff',
      hostileId: hostile.id,
      planetId: hostile.target,
    });
}

export interface PlanetBattle {
  outcome: ReturnType<typeof fight>;
  shipsBefore: UnitCounts;
  defencesBefore: UnitCounts;
}

/** A hostile fleet attacks one of the player's planets: ships (hired ones first) and defences fight. Mutates. */
export function defendPlanet(
  draft: GameState,
  planet: Planet,
  attacker: { owner: 'pirates' | 'house'; ships: UnitCounts; research: number },
  content: Content,
): PlanetBattle {
  const econ = planetEconomy(draft, planet, content);
  const research = playerCombatResearch(draft, content);
  const shipsBefore = defendingShips(planet);
  const defencesBefore = { ...planet.defences };
  const outcome = fight(
    draft,
    {
      location: { system: planet.system, slot: planet.slot },
      attacker: {
        owner: attacker.owner,
        ships: attacker.ships,
        research: uniformCombatResearch(attacker.research, content),
      },
      defender: {
        owner: 'player',
        ships: shipsBefore,
        defences: planet.defences,
        research,
        rebuildPoints:
          econ.salvageYardLevel * content.combat.salvageYardRebuildPointsPerLevel +
          research.rebuildPoints,
        recoveryPercent: econ.salvageYardLevel * content.combat.salvageYardRecoveryPercentPerLevel,
      },
    },
    content,
  );
  applyShipLosses(planet, outcome.defenderShipsLost);
  subtractCounts(planet.defences, outcome.defenderDefencesLost);
  addDebris(draft, { system: planet.system, slot: planet.slot }, outcome.debris);
  return { outcome, shipsBefore, defencesBefore };
}

export function collateralChance(state: GameState, ships: UnitCounts, content: Content): number {
  const max = difficultyOf(state, content).collateralMaxPercent;
  const armed = Object.entries(ships).reduce(
    (n, [id, count]) => n + (content.shipsById[id]?.armed ? count : 0),
    0,
  );
  return Math.floor((max * armed) / (armed + content.pirates.collateralScaleShips));
}

/** Damage one civilian level. Leave queued upgrades and their paid costs intact. */
function collateralDamage(draft: GameState, planet: Planet, ships: UnitCounts, content: Content) {
  const chance = collateralChance(draft, ships, content);
  if (!chance || drawInt(draft, 'collateral', 1, 100) > chance) return;
  const options = content.buildings.filter(
    (b) =>
      b.category === 'economy' &&
      (planet.buildings[b.id] ?? 0) > 0 &&
      !planet.queue.some((q) => q.building === b.id),
  );
  if (!options.length) return;
  const building = options[drawInt(draft, 'collateral', 0, options.length - 1)]?.id;
  if (!building) return;
  settle(planet, draft.time);
  const level = (planet.buildings[building] ?? 1) - 1;
  planet.buildings[building] = level;
  recompute(draft, planet, content);
  return { building, level };
}

export function planetBattleReport(
  draft: GameState,
  planet: Planet,
  battle: PlanetBattle,
  attacker: { owner: 'pirates' | 'house'; ships: UnitCounts; research: number },
  loot: ResourceAmounts,
  content: Content,
  hostile: HostileFleet,
): void {
  const { outcome } = battle;
  const collateral =
    outcome.outcome === 'attacker'
      ? collateralDamage(draft, planet, attacker.ships, content)
      : undefined;
  draft.inbox.push({
    ...(collateral ? { collateral } : {}),
    ...report(draft),
    kind: 'battle',
    hostileId: hostile.id,
    ...(hostile.house && hostile.kind !== 'conquest'
      ? hostile.sighting !== undefined
        ? { strikeBy: hostile.house }
        : { bondedBy: hostile.house }
      : {}),
    location: { system: planet.system, slot: planet.slot },
    planetId: planet.id,
    attacker: {
      owner: attacker.owner,
      start: { ...attacker.ships },
      lost: outcome.attackerLost,
      research: attacker.research,
    },
    defender: {
      owner: 'player',
      start: cleanCounts({ ...battle.shipsBefore, ...battle.defencesBefore }),
      lost: cleanCounts({ ...outcome.defenderShipsLost, ...outcome.defenderDefencesLost }),
      research: averageCombatLevel(draft, content),
    },
    outcome: outcome.outcome,
    rounds: outcome.rounds,
    loot,
    debris: outcome.debris,
    rebuilt: outcome.rebuilt,
    baseDestroyed: false,
  });
}

/** Battle at the planet. Raids take only stock above protection. */
export function hostileArrives(draft: GameState, hostile: HostileFleet, content: Content): void {
  const planet = draft.planets[hostile.target];
  endRaid(draft, hostile);
  if (!planet || planet.occupation) return;

  const attacker = {
    owner: 'pirates' as const,
    ships: hostile.ships,
    research: hostile.combatResearch,
  };
  const battle = defendPlanet(draft, planet, attacker, content);
  const { outcome } = battle;
  if (outcome.outcome !== 'attacker') recordsOf(draft).raidsBeaten += 1;
  let loot = { metal: 0, crystal: 0, fuel: 0 };
  if (outcome.outcome === 'attacker') {
    const survivors = { ...hostile.ships };
    subtractCounts(survivors, outcome.attackerLost);
    let cargo = 0;
    for (const [id, n] of Object.entries(survivors))
      cargo += (content.shipsById[id]?.cargo ?? 0) * n;
    settle(planet, draft.time);
    loot = takeLoot(
      unprotectedAt(draft, planet, content, draft.time),
      difficultyOf(draft, content).lootShare,
      cargo,
    );
    for (const r of RESOURCES) physicalLoss(draft, planet, r, loot[r], content);
    // A pad Lambda no longer guards is taken too, in what cargo space is left.
    const fromPad = lootPad(
      draft,
      planet,
      difficultyOf(draft, content).lootShare,
      cargo - loot.metal - loot.crystal - loot.fuel,
      content,
    );
    for (const r of RESOURCES) loot[r] += fromPad[r];
    recompute(draft, planet, content);
  }
  planetBattleReport(draft, planet, battle, attacker, loot, content, hostile);
  // Wrecks left in orbit draw the region's Salvagers, won or lost.
  sendBreakerSalvage(draft, hostile.region, planet, content);
  // A raid carried under a Chair's bond: the Chair thanks the founder afterwards (STORY_PLAN.md 10.1).
  if (hostile.house)
    sendLetter(draft, content, hostile.house, 'raidAnswered', { planetId: planet.id });
}

/** Rival Houses hire Breakers for reprisals. Prefer the launch port, except the charter world. */
export function quenchAnswer(
  draft: GameState,
  event: EventOf<'quenchAnswer'>,
  content: Content,
): void {
  const from = draft.planets[event.planetId];
  const holdings = playerPlanets(draft).filter((p) => !p.homeworld);
  const target =
    from && !from.homeworld && !from.occupation
      ? from
      : [...holdings].sort(
          (a, b) =>
            unprotectedValue(draft, b, content, draft.time) -
              unprotectedValue(draft, a, content, draft.time) ||
            Number(a.id.slice(1)) - Number(b.id.slice(1)),
        )[0];
  if (!target) return;
  const region = regionOf(target.system, content);
  const strength = pirateStrength(draft, region, content, draft.time);
  const defence = raidDefenceValue(draft, target, content);
  if (strength <= 0) return;
  const p = content.pirates;
  const value = Math.min(strength, Math.max(p.fleetDefenceMultiplier * defence, p.minFleetValue));
  const composition = raidComposition(content, draft.time);
  const ships = compose(composition, value, content);
  if (Object.keys(ships).length === 0) {
    const first = Object.keys(composition)[0];
    if (first) ships[first] = 1;
  }
  const d = difficultyOf(draft, content);
  const stock = unprotectedAt(draft, target, content, draft.time);
  const expected = floorToNumber(product(stock.metal + stock.crystal + stock.fuel, d.lootShare));
  const freighter = content.shipsById.freighter;
  if (freighter && expected > 0) ships.freighter = Math.ceil(expected / freighter.cargo);
  const hours = d.pirateWarningHours;
  createHostileArrival(
    draft,
    content,
    {
      kind: 'pirateRaid',
      house: event.house ?? 'quench',
      region,
      target: target.id,
      ships,
      value,
      combatResearch: pirateCombatLevel(draft, content),
      launchStockValue: unprotectedValue(draft, target, content, draft.time),
    },
    hours * HOUR,
  );
}
