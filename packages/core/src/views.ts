import { RESOURCES, type Content } from '@slow-matter/content';
import { nextLevel, queueBlocker, type CommandErrorCode } from './commands';
import {
  amountAt,
  buildSeconds,
  levelCost,
  levelOf,
  planetEconomy,
  researchSeconds,
  resourcesAt,
  unitSeconds,
  type PlanetEconomy,
} from './economy';
import { resolveBattle, type BattleResult } from './combat';
import { coloniesPlanned, colonyCount } from './colonies';
import { baseAt, houseColonyAt, mapSlot, planetAt, regionOf, type SlotContent } from './map';
import {
  coloniesAllowed,
  playerCombatResearch,
  researchLevel,
  uniformCombatResearch,
} from './modifiers';
import { defenceValue, deterrenceLine, pirateStrength, unprotectedValue } from './pirates';
import { conquestThreshold, garrisonAt, houseStrength, isExposed } from './houses';
import { labLevels, nextResearchLevel, researchBlocker, researchCost } from './research';
import { maxAffordable, orderBlocker } from './shipyard';
import {
  coordKey,
  type ConquestStage,
  type Coordinates,
  type Debris,
  type HostileFleet,
  type GameState,
  type GameTime,
  type Planet,
  type ProbeIntel,
  type ResourceAmounts,
  type UnitCounts,
} from './state';

/** Pure read-only views for display. They never change state. */

export { resourcesAt, planetEconomy, type PlanetEconomy };

export interface BuildOption {
  building: string;
  level: number;
  nextLevel: number;
  cost: ResourceAmounts;
  /** Estimated with the current Assembly Works level. Fixed when construction starts. */
  seconds: number;
  blocker: CommandErrorCode | null;
}

export function buildOptions(state: GameState, planet: Planet, content: Content): BuildOption[] {
  return content.buildings.map((b) => {
    const next = nextLevel(planet, b.id);
    const cost = levelCost(content, b.id, next);
    return {
      building: b.id,
      level: levelOf(planet, b.id),
      nextLevel: next,
      cost,
      seconds: buildSeconds(state, planet, cost, content),
      blocker: queueBlocker(state, planet, b.id, content),
    };
  });
}

/** Planets in id order. Use this rather than Object.values where order matters. */
export function planetList(state: GameState): Planet[] {
  return Object.keys(state.planets)
    .sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)))
    .map((id) => state.planets[id] as Planet);
}

export function nextEventTime(state: GameState): GameTime | null {
  return state.events[0]?.time ?? null;
}

/**
 * The earliest game time at which the planet's stock covers `cost` at current rates, or null if it
 * never will: the cost exceeds capacity, or a missing resource is not being produced.
 */
export function affordableAt(planet: Planet, cost: ResourceAmounts, t: GameTime): GameTime | null {
  let latest = t;
  for (const r of RESOURCES) {
    const stock = planet.stocks[r];
    const need = cost[r];
    if (amountAt(stock, t) >= need) continue;
    if (need > stock.capacity || stock.ratePerHour <= 0) return null;
    // amount + floor(rate * (T - since) / 3600) >= need
    const at = stock.since + Math.ceil(((need - stock.amount) * 3600) / stock.ratePerHour);
    latest = Math.max(latest, at);
  }
  return latest;
}

// --- Milestones 4 and 5 -------------------------------------------------------------------------

export interface ResearchOption {
  research: string;
  level: number;
  nextLevel: number;
  cost: ResourceAmounts;
  seconds: number;
  blocker: CommandErrorCode | null;
}

export function researchOptions(
  state: GameState,
  planet: Planet,
  content: Content,
): ResearchOption[] {
  const labs = labLevels(state, planet, content);
  return content.research.map((r) => {
    const next = nextResearchLevel(state, r.id);
    const cost = researchCost(content, r.id, next);
    return {
      research: r.id,
      level: researchLevel(state, r.id),
      nextLevel: next,
      cost,
      seconds: researchSeconds(state, labs, cost, content),
      blocker: researchBlocker(state, planet, r.id, content),
    };
  });
}

export interface UnitOption {
  unit: string;
  kind: 'ship' | 'defence';
  /** Stationed here (ships) or built here (defences). */
  have: number;
  onOrder: number;
  cost: ResourceAmounts;
  seconds: number;
  /** Most that can be ordered now, by resources and limits. */
  max: number;
  /** Why one cannot be ordered, or null. */
  blocker: CommandErrorCode | null;
}

export function unitOptions(
  state: GameState,
  planet: Planet,
  content: Content,
  kind: 'ship' | 'defence',
): UnitOption[] {
  const list = kind === 'ship' ? content.ships : content.defences;
  return list.map((u) => ({
    unit: u.id,
    kind,
    have: (kind === 'ship' ? planet.ships : planet.defences)[u.id] ?? 0,
    onOrder: planet.shipyard
      .filter((o) => o.unit === u.id)
      .reduce((n, o) => n + o.total - o.built, 0),
    cost: { ...u.cost },
    seconds: unitSeconds(state, planet, u.cost, content),
    max: maxAffordable(state, planet, u.id, content),
    blocker: orderBlocker(state, planet, u.id, 1, content),
  }));
}

export interface SlotView {
  slot: number;
  content: SlotContent;
  planetId: string | null;
  base: { id: string; tier: number; destroyed: boolean } | null;
  houseColony: { id: string; house: string; level: number } | null;
  /** One of the player's planets held by a house. */
  occupiedBy: string | null;
  debris: Debris | null;
  intel: ProbeIntel | null;
}

/** One system as the player knows it. Undiscovered systems show nothing but the player's own planets. */
export function systemView(
  state: GameState,
  system: number,
  content: Content,
): { discovered: boolean; slots: SlotView[] } {
  const discovered = state.discovered.includes(system);
  const slots: SlotView[] = [];
  for (let slot = 1; slot <= content.planets.slotsPerSystem; slot++) {
    const c = { system, slot };
    const planet = planetAt(state, c);
    const base = baseAt(state, c);
    slots.push({
      slot,
      content: discovered || planet ? mapSlot(state.seed, content, c) : { kind: 'empty' },
      planetId: planet?.id ?? null,
      houseColony: (() => {
        const hc = discovered ? houseColonyAt(state, c) : undefined;
        return hc ? { id: hc.id, house: hc.house, level: hc.level } : null;
      })(),
      occupiedBy: planet?.occupation?.house ?? null,
      base:
        discovered && base
          ? { id: base.id, tier: base.tier, destroyed: base.destroyedAt !== null }
          : null,
      debris: state.debris[coordKey(c)] ?? null,
      intel: state.intel[coordKey(c)] ?? null,
    });
  }
  return { discovered, slots };
}

export interface HostileView {
  id: string;
  kind: HostileFleet['kind'];
  house: string | null;
  stage: ConquestStage | null;
  tribute: ResourceAmounts | null;
  target: string;
  warnedAt: GameTime;
  arriveAt: GameTime;
  /** What the target's Sensor Array reveals: total ship count at level 1, types at 3, exact numbers at 5. */
  size: number | null;
  types: string[] | null;
  ships: UnitCounts | null;
}

export function hostileViews(state: GameState): HostileView[] {
  return Object.values(state.hostiles)
    .sort((a, b) => a.arriveAt - b.arriveAt || a.id.localeCompare(b.id))
    .map((h) => {
      const planet = state.planets[h.target];
      const level = planet ? levelOf(planet, 'sensorArray') : 0;
      const armed = Object.fromEntries(
        Object.entries(h.ships).filter(([id]) => id !== 'freighter'),
      );
      // A conquest fleet is assembled at launch: before that there is nothing to count.
      const assembled = h.kind === 'pirateRaid' || h.stage === 'launched';
      return {
        id: h.id,
        kind: h.kind,
        house: h.house,
        stage: h.stage,
        tribute: h.tribute ? { ...h.tribute } : null,
        target: h.target,
        warnedAt: h.warnedAt,
        arriveAt: h.arriveAt,
        size: assembled && level >= 1 ? Object.values(h.ships).reduce((a, b) => a + b, 0) : null,
        types: assembled && level >= 3 ? Object.keys(armed).sort() : null,
        ships: assembled && level >= 5 ? { ...h.ships } : null,
      };
    });
}

/** Expected result against the latest probe report, spread fixed at 100%. Null without one. */
export function battleForecast(
  state: GameState,
  ships: UnitCounts,
  target: Coordinates,
  content: Content,
): BattleResult | null {
  const intel = state.intel[coordKey(target)];
  if (!intel?.ships || !intel.defences) return null;
  return resolveBattle(
    { units: ships, research: playerCombatResearch(state, content) },
    {
      units: { ...intel.ships, ...intel.defences },
      research: uniformCombatResearch(intel.research ?? 0, content),
    },
    content,
    () => 1000,
  );
}

export interface PlanetThreat {
  defenceValue: number;
  /** Pirates never raid a planet defended above this. */
  deterrenceLine: number;
  unprotectedValue: number;
  pirateStrength: number;
}

export function planetThreat(state: GameState, planet: Planet, content: Content): PlanetThreat {
  const region = regionOf(planet.system, content);
  return {
    defenceValue: defenceValue(planet, content),
    deterrenceLine: deterrenceLine(state, region, content, state.time),
    unprotectedValue: unprotectedValue(state, planet, content, state.time),
    pirateStrength: pirateStrength(state, region, content, state.time),
  };
}

// --- Milestone 6 --------------------------------------------------------------------------------

export interface ColonyLimit {
  colonies: number;
  /** Colony fleets on their way. */
  underway: number;
  allowed: number;
}

export function colonyLimit(state: GameState, content: Content): ColonyLimit {
  const colonies = colonyCount(state);
  return {
    colonies,
    underway: coloniesPlanned(state) - colonies,
    allowed: coloniesAllowed(state, content),
  };
}

/** Expected result of raiding the convoy with the planet's armed ships, spread fixed at 100%. */
export function convoyRaidForecast(state: GameState, content: Content): BattleResult | null {
  const convoy = state.traders.convoy;
  const planet = convoy ? state.planets[convoy.planetId] : undefined;
  if (!convoy || !planet) return null;
  const armed = Object.fromEntries(
    Object.entries(planet.ships).filter(([id]) => content.shipsById[id]?.armed),
  );
  if (Object.keys(armed).length === 0) return null;
  return resolveBattle(
    { units: armed, research: playerCombatResearch(state, content) },
    { units: convoy.escort, research: uniformCombatResearch(convoy.escortResearch, content) },
    content,
    () => 1000,
  );
}

// --- Milestone 7 --------------------------------------------------------------------------------

export interface ExposureView {
  /** The defence the colony needs to stay safe. */
  threshold: number;
  defenceValue: number;
  /** Seconds below the threshold without a break, or null. */
  exposedFor: number | null;
  /** Hours below the threshold before a house may act. */
  graceHours: number;
  /** Below the threshold for the whole grace period: a house may begin a conquest. */
  exposed: boolean;
}

/** The colony's exposure rating. Null for the homeworld and occupied planets. */
export function exposureView(
  state: GameState,
  planet: Planet,
  content: Content,
): ExposureView | null {
  if (planet.homeworld || planet.occupation) return null;
  return {
    threshold: conquestThreshold(state, planet, content),
    defenceValue: defenceValue(planet, content),
    exposedFor: planet.exposedSince === null ? null : state.time - planet.exposedSince,
    graceHours: content.houses.exposedHours,
    exposed: isExposed(state, planet, content),
  };
}

/** The garrison holding an occupied planet now. */
export function garrisonView(
  state: GameState,
  planet: Planet,
  content: Content,
): UnitCounts | null {
  return planet.occupation ? garrisonAt(planet.occupation, state.time, content) : null;
}

export { houseStrength };
