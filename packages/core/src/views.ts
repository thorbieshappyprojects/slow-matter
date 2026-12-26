import { prerequisites } from './prerequisites';
import { reachesStock, stockFlow } from './stock';
import { routeFuelPerHour } from './routes';
import { fleetReading } from './raidSignals';
import { collectionForecast } from './collectionForecast';
import { researchWithLicence } from './account';
import { workSeconds } from './work';
import { RESOURCES, type Content, type ResourceId } from '@slow-matter/content';
import { canAfford } from './queues';
import { nextLevel, queueBlocker, type CommandErrorCode } from './commands';
import {
  affordableAt,
  assemblyRate,
  buildSeconds,
  dayValue,
  levelCost,
  levelOf,
  planetEconomy,
  researchSeconds,
  resourcesAt,
  unitSeconds,
  type PlanetEconomy,
} from './economy';
import { resolveBattle, type BattleResult } from './combat';
import { takeLoot } from './battle';
import { coloniesPlanned, colonyCount, settlementBenefits } from './colonies';
import { baseAt, houseColonyAt, mapSlot, planetAt, regionOf, type SlotContent } from './map';
import {
  coloniesAllowed,
  usedFleetSlots,
  fleetSlots,
  playerCombatResearch,
  researchLevel,
  uniformCombatResearch,
} from './modifiers';
import {
  defenceValue,
  raidDefenceValue,
  deterrenceLine,
  deters,
  pirateCombatLevel,
  pirateStrength,
  raidStockLine,
  unprotectedValue,
} from './pirates';
import { empireDayValue } from './empireValue';
import { conquestThreshold, garrisonAt, houseStrength } from './houses';
import { nextResearchLevel, researchCost } from './researchCosts';
import { planetResearch, researchBlocker, researchPaysNow } from './research';
import { maxAffordable, orderBlocker, unitsAllowed } from './shipyard';
import { countsValue, orderUnitCost, valueOf } from './units';
import { planFleet } from './fleets';
import { hasReadyWaiting, waitingOn, type Waiting } from './payments';
import {
  isUnpaid,
  coordKey,
  type ConquestStage,
  type Demand,
  type Coordinates,
  type Debris,
  type HostileFleet,
  type FleetBand,
  type GameState,
  type GameTime,
  type PlanetId,
  type Planet,
  type ProbeIntel,
  type ResourceAmounts,
  type UnitCounts,
} from './state';

/** Pure read-only views for display. They never change state. */

export { resourcesAt, planetEconomy, type PlanetEconomy };

/** Keep the sticky bar and the production table on the same gross and net figures. */
export function resourceRates(
  state: GameState,
  planet: Planet,
  content: Content,
  economy = planetEconomy(state, planet, content),
) {
  const rate = (resource: ResourceId) => {
    const stock = planet.stocks[resource];
    const routes = resource === 'fuel' ? routeFuelPerHour(state, planet.id, content) : 0;
    const fusion = resource === 'fuel' && !planet.occupation ? economy.fuelBurnPerHour : 0;
    // The saved production rate already accounts for the fuel used by Fusion Plants.
    return { gross: stock.ratePerHour + fusion, fusion, ...stockFlow(stock, state.time, routes) };
  };
  return { metal: rate('metal'), crystal: rate('crystal'), fuel: rate('fuel') };
}

export interface BuildOption {
  building: string;
  level: number;
  nextLevel: number;
  cost: ResourceAmounts;
  /** Estimated after earlier queued levels finish. Fixed when construction starts. */
  seconds: number;
  blocker: CommandErrorCode | null;
  /** Whether the stock covers the cost now. If not, the item can still be queued and waits. */
  affordable: boolean;
  /** Something this planet pays for is still waiting, so a new item waits its turn. */
  behindUnpaid: boolean;
  /** Change in energy drawn and supplied by this level, compared with the level before it. */
  energyDrawn: number;
  energySupplied: number;
  /** Change in fuel burned per hour by this level: Fusion Plants only. */
  fuelBurned: number;
}

/** Energy drawn and supplied by one building at a level, on this planet. */
function buildingEnergy(
  state: GameState,
  planet: Planet,
  building: string,
  level: number,
  content: Content,
): { drawn: number; supplied: number; burned: number } {
  const only = { ...planet, buildings: { [building]: level }, fusionThrottle: null };
  const econ = planetEconomy(state, only, content, null);
  return { drawn: econ.energyDemand, supplied: econ.energySupply, burned: econ.fuelBurnPerHour };
}

export function buildOptions(state: GameState, planet: Planet, content: Content): BuildOption[] {
  const projected = { ...planet, buildings: { ...planet.buildings } };
  for (const item of planet.queue) projected.buildings[item.building] = item.level;
  return content.buildings.map((b) => {
    const next = nextLevel(planet, b.id);
    const cost = levelCost(content, b.id, next);
    return {
      building: b.id,
      level: levelOf(planet, b.id),
      nextLevel: next,
      cost,
      seconds: buildSeconds(state, projected, cost, content, { building: b.id, level: next }),
      blocker: queueBlocker(state, planet, b.id, content),
      affordable:
        !prerequisites(state, planet, { building: b.id, level: next }, content).length &&
        canAfford(planet, cost, state.time) &&
        !planet.queue.some(isUnpaid) &&
        !hasReadyWaiting(state, planet, content),
      behindUnpaid: planet.queue.some(isUnpaid) || hasReadyWaiting(state, planet, content),
      ...(() => {
        const before = buildingEnergy(state, planet, b.id, next - 1, content);
        const after = buildingEnergy(state, planet, b.id, next, content);
        return {
          energyDrawn: after.drawn - before.drawn,
          energySupplied: after.supplied - before.supplied,
          fuelBurned: after.burned - before.burned,
        };
      })(),
    };
  });
}

/**
 * What the next level of a building does to its planet (USABILITY_PLAN.md 1.4): the planet with the
 * building one level up against one level lower, everything else as it is. All figures include
 * planet factors, traits, research, difficulty, and the energy ratio.
 */
export interface BuildingOutcome {
  building: string;
  nextLevel: number;
  rateBefore: ResourceAmounts;
  rateAfter: ResourceAmounts;
  /** Supply minus demand after the level, and the share of mine output it allows. */
  energyBalanceAfter: number;
  energyFactorBefore: number;
  energyFactorAfter: number;
  /** Hours for the planet's extra output to pay the cost, as value. Null if it never does. */
  paybackHours: number | null;
  capacityBefore: ResourceAmounts;
  capacityAfter: ResourceAmounts;
  protectedBefore: ResourceAmounts;
  protectedAfter: ResourceAmounts;
  /** Build, unit, or research times after the level, as a share shorter, in percent. */
  fasterPercent: number;
  fieldsLeftAfter: number;
}

export function buildingOutcome(
  state: GameState,
  planet: Planet,
  building: string,
  content: Content,
): BuildingOutcome {
  const next = nextLevel(planet, building);
  const projected = { ...planet.buildings };
  for (const item of planet.queue) projected[item.building] = item.level;
  const at = (level: number) =>
    planetEconomy(state, { ...planet, buildings: { ...projected, [building]: level } }, content);
  const before = at(next - 1);
  const after = at(next);
  const cost = levelCost(content, building, next);
  const gain = dayValue(after.ratePerHour, content) - dayValue(before.ratePerHour, content);
  const speed = (e: typeof before) =>
    building === 'researchLab'
      ? 1 + e.labLevel
      : building === 'shipyard'
        ? (1 + e.shipyardLevel) * 2 ** e.nanoforgeLevel
        : assemblyRate(planet.homeworld, e.assemblyLevel, content) * 2 ** e.nanoforgeLevel;
  const speeds = ['assemblyWorks', 'shipyard', 'researchLab', 'nanoforge'].includes(building);
  return {
    building,
    nextLevel: next,
    rateBefore: before.ratePerHour,
    rateAfter: after.ratePerHour,
    energyBalanceAfter: after.energySupply - after.energyDemand,
    energyFactorBefore: before.energyFactorPermille,
    energyFactorAfter: after.energyFactorPermille,
    paybackHours: gain > 0 ? Math.ceil((valueOf(cost, content) * 24) / gain) : null,
    capacityBefore: before.capacity,
    capacityAfter: after.capacity,
    protectedBefore: before.protected,
    protectedAfter: after.protected,
    fasterPercent: speeds ? Math.floor((1 - speed(before) / speed(after)) * 100) : 0,
    // Queued items already hold their fields: this level takes one more, and may add some.
    fieldsLeftAfter: (() => {
      const now = planetEconomy(state, planet, content);
      return now.fieldsTotal - now.fieldsUsed - 1 + (after.fieldsTotal - before.fieldsTotal);
    })(),
  };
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

export { affordableAt };

// --- Milestones 4 and 5 -------------------------------------------------------------------------

/** One effect of a research, at the level reached now and at the next level. */
export interface ResearchEffectLine {
  type: string;
  /** The drive, stat, or second figure the line is about, where there is one. */
  detail: string | null;
  now: number;
  next: number;
  /** A second pair for effects with two figures (Fortification's rebuild points). */
  now2?: number;
  next2?: number;
}

/**
 * What the next level of a research does, as now against next (USABILITY_PLAN.md 1.4). Counts are
 * totals (fleet slots, colonies allowed); percentages are the research's own share.
 */
export function researchOutcome(
  state: GameState,
  research: string,
  content: Content,
): ResearchEffectLine[] {
  const r = content.researchById[research];
  if (!r) return [];
  // Queued levels count as done: the line is about the level this card would add.
  const next = nextResearchLevel(state, research);
  const done = next - 1;
  return r.effects.map((e): ResearchEffectLine => {
    switch (e.type) {
      case 'fleetSlots':
        return {
          type: e.type,
          detail: null,
          now: content.travel.baseFleetSlots + done * e.perLevel,
          next: content.travel.baseFleetSlots + next * e.perLevel,
        };
      case 'colonies':
        return { type: e.type, detail: null, now: done * e.perLevel, next: next * e.perLevel };
      case 'researchNetwork':
        // Research at the same time: one without the network, one more per level.
        return {
          type: e.type,
          detail: null,
          now: 1 + done * e.perLevel,
          next: 1 + next * e.perLevel,
        };
      case 'sensors':
        return { type: e.type, detail: null, now: done, next };
      case 'fortification':
        return {
          type: e.type,
          detail: null,
          now: done * e.heatCapacityPercentPerLevel,
          next: next * e.heatCapacityPercentPerLevel,
          now2: done * e.rebuildPointsPerLevel,
          next2: next * e.rebuildPointsPerLevel,
        };
      default: {
        const cap = 'maxPercent' in e ? e.maxPercent : Infinity;
        const pct = 'percentPerLevel' in e ? e.percentPerLevel : 0;
        const detail = 'stat' in e ? e.stat : null;
        return {
          type: e.type,
          detail,
          now: Math.min(cap, done * pct),
          next: Math.min(cap, next * pct),
        };
      }
    }
  });
}

export interface ResearchOption {
  research: string;
  level: number;
  nextLevel: number;
  cost: ResourceAmounts;
  seconds: number;
  blocker: CommandErrorCode | null;
  /** Paid at once if queued now; otherwise it waits in the queue, unpaid. */
  affordable: boolean;
  /** Something ahead in the research queue is still waiting for resources. */
  behindUnpaid: boolean;
}

export function researchOptions(
  state: GameState,
  planet: Planet,
  content: Content,
): ResearchOption[] {
  const econ = planetEconomy(state, planet, content);
  return content.research.map((r) => {
    const next = nextResearchLevel(state, r.id);
    const cost = researchCost(content, r.id, next);
    const lab = prerequisites(state, planet, { research: r.id, level: next }, content).find(
      (n) => n.kind === 'building' && n.order,
    );
    const seconds = researchSeconds(state, lab?.level ?? econ.labLevel, cost, content);
    return {
      research: r.id,
      level: researchLevel(state, r.id),
      nextLevel: next,
      cost,
      seconds: workSeconds(
        researchWithLicence(state, r.id, next, seconds, content),
        econ.workRatePermille,
      ),
      blocker: researchBlocker(state, planet, r.id, content),
      affordable: researchPaysNow(state, planet, r.id, content),
      behindUnpaid:
        planetResearch(state, planet.id).some(isUnpaid) || hasReadyWaiting(state, planet, content),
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
  baseSeconds: number;
  workRatePermille: number;
  /** Most that the stock covers now, within the limits. */
  max: number;
  /** Most that the limits allow, or null for no limit. Orders beyond the stock wait unpaid. */
  allowed: number | null;
  /** Something this planet pays for is still waiting, so a new order waits its turn. */
  behindUnpaid: boolean;
  /** Why one cannot be ordered, or null. */
  blocker: CommandErrorCode | null;
}

export function unitOptions(
  state: GameState,
  planet: Planet,
  content: Content,
  kind: 'ship' | 'defence',
): UnitOption[] {
  const list =
    kind === 'ship'
      ? content.ships.filter((u) => !u.requiresHouse || state.campaign.houseName)
      : content.defences;
  const econ = planetEconomy(state, planet, content);
  return list.map((u) => {
    const baseSeconds = unitSeconds(state, econ, u.cost, content);
    return {
      unit: u.id,
      kind,
      have: (kind === 'ship' ? planet.ships : planet.defences)[u.id] ?? 0,
      onOrder: planet.shipyard
        .filter((o) => o.unit === u.id)
        .reduce((n, o) => n + o.total - o.built, 0),
      cost: orderUnitCost(content, u.id),
      baseSeconds,
      workRatePermille: econ.workRatePermille,
      seconds: workSeconds(baseSeconds, econ.workRatePermille),
      max: maxAffordable(state, planet, u.id, content),
      allowed: unitsAllowed(state, planet, u.id, content),
      behindUnpaid: planet.shipyard.some(isUnpaid) || hasReadyWaiting(state, planet, content),
      blocker: orderBlocker(state, planet, u.id, 1, content),
    };
  });
}

export interface SlotView {
  slot: number;
  content: SlotContent;
  planetId: string | null;
  base: { id: string; tier: number; destroyed: boolean } | null;
  houseColony: { id: string; house: string; level: number; nameKey: string } | null;
  /** One of the player's planets held by a house. */
  occupiedBy: string | null;
  debris: Debris | null;
  intel: ProbeIntel | null;
}

/** One system as the player knows it. Undiscovered systems show nothing but the player's own planets. */
/** How a planet's place in its system changes output, as percentages against the reference 100. */
export interface SiteEffects {
  /** Solar Array output: higher nearer the star. */
  solar: number;
  /** Fuel Refinery output: higher in the cold. */
  refinery: number;
  /** Trait bonuses to mine and refinery output. */
  trait: Partial<Record<ResourceId, number>>;
}

const percentOf = (r: { num: number; den: number }) => Math.round((r.num * 100) / r.den) - 100;

export function siteEffects(
  content: Content,
  slot: number,
  trait: string | null,
  homeworld = false,
): SiteEffects | null {
  const site = homeworld ? content.planets.homeworld : content.planets.slots[slot - 1];
  if (!site) return null;
  const traitDef = trait === null ? undefined : content.planets.traits.find((x) => x.id === trait);
  const bonus: Partial<Record<ResourceId, number>> = {};
  for (const r of RESOURCES) {
    const f = traitDef?.production[r];
    if (f) bonus[r] = percentOf(f);
  }
  return { solar: percentOf(site.sunFactor), refinery: percentOf(site.coldFactor), trait: bonus };
}

/** A free planet in a surveyed system, as a colony site (USABILITY_PLAN.md 2.5). */
export interface ColonySite {
  /** One-time resources at current production, including the survey decision. */
  find: ResourceAmounts;
  target: Coordinates;
  fields: number;
  trait: string | null;
  effects: SiteEffects | null;
  /** One way for a Colony Ship from the origin. */
  seconds: number;
  /** Live breaker yards in the same system, by tier. */
  yards: number[];
}

export function colonySites(state: GameState, origin: Planet, content: Content): ColonySite[] {
  const out: ColonySite[] = [];
  const daily = empireDayValue(state, content);
  for (const system of [...state.discovered].sort((a, b) => a - b)) {
    for (let slot = 1; slot <= content.planets.slotsPerSystem; slot++) {
      const c = { system, slot };
      const at = mapSlot(state, content, c);
      if (at.kind !== 'planet' || planetAt(state, c) || houseColonyAt(state, c)) continue;
      const plan = planFleet(state, content, origin, {
        mission: 'colonise',
        target: c,
        ships: { colonyShip: 1 },
        cargo: { metal: 0, crystal: 0, fuel: 0 },
        throttle: 100,
      });
      const { find, veinFields } = settlementBenefits(state, c, at.trait, content, daily);
      out.push({
        target: c,
        find,
        fields: at.fields + veinFields,
        trait: at.trait,
        effects: siteEffects(content, slot, at.trait),
        seconds: plan.seconds,
        yards: Object.values(state.pirates.bases)
          .filter((b) => b.system === system && b.destroyedAt === null)
          .map((b) => b.tier),
      });
    }
  }
  return out;
}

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
      content: discovered || planet ? mapSlot(state, content, c) : { kind: 'empty' },
      planetId: planet?.id ?? null,
      houseColony: (() => {
        const hc = discovered ? houseColonyAt(state, c) : undefined;
        return hc ? { id: hc.id, house: hc.house, level: hc.level, nameKey: hc.nameKey } : null;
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
  /** Array levels reveal a size band, total, types, then full counts. */
  band: FleetBand | null;
  size: number | null;
  types: string[] | null;
  ships: UnitCounts | null;
  /** A takeover: the activity objected to, the defence that deters it, and the defence now. */
  demand: Demand | null;
  requiredDefence: number | null;
  defence: number | null;
  /** A House strike drawn by a Fleet Sighting. */
  sighting: boolean;
}

export function hostileViews(state: GameState, content: Content): HostileView[] {
  return Object.values(state.hostiles)
    .filter((h) => !h.undetected)
    .sort((a, b) => a.arriveAt - b.arriveAt || a.id.localeCompare(b.id))
    .map((h) => {
      const planet = state.planets[h.target];
      const level = planet ? levelOf(planet, 'sensorArray') : 0;
      return {
        id: h.id,
        kind: h.kind,
        house: h.house,
        stage: h.stage,
        tribute: h.tribute ? { ...h.tribute } : null,
        target: h.target,
        warnedAt: h.warnedAt,
        arriveAt: h.arriveAt,
        ...fleetReading(h, level, content),
        demand: h.demand ?? null,
        requiredDefence:
          h.kind === 'conquest' &&
          h.demand !== 'collectionDefault' &&
          h.demand !== 'lastStand' &&
          h.demand !== 'war' &&
          h.demand !== 'retake' &&
          planet
            ? conquestThreshold(state, planet, content)
            : null,
        defence: h.kind === 'conquest' && planet ? defenceValue(planet, content) : null,
        sighting: h.sighting !== undefined,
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

/**
 * What a won raid would carry home, by the latest probe report: the loot share of the stock it
 * read, cut to the cargo space. Null without a report that read the stock.
 */
export function lootForecast(
  state: GameState,
  target: Coordinates,
  cargoCapacity: number,
  content: Content,
): { loot: ResourceAmounts; capped: boolean } | null {
  const stock = state.intel[coordKey(target)]?.stock;
  if (!stock) return null;
  const full = takeLoot(stock, content.combat.playerRaidLootShare, Number.MAX_SAFE_INTEGER);
  const loot = takeLoot(stock, content.combat.playerRaidLootShare, cargoCapacity);
  return { loot, capped: RESOURCES.some((r) => loot[r] < full[r]) };
}

/**
 * Why breakers will or will not come, in one word: "early" in the raid-free days, "quiet" while the
 * unprotected stock is below what draws them, "deterred" while the defence is above the line, and
 * "exposed" when neither holds. An approaching raid is the hostile banner's business, not this.
 */
export type ThreatState = 'early' | 'quiet' | 'deterred' | 'exposed';

export interface PlanetThreat {
  state: ThreatState;
  defenceValue: number;
  /** Minimum defence required to deter a raid. */
  deterrenceLine: number;
  unprotectedValue: number;
  /** Unprotected stock worth at least this draws breakers. */
  stockLine: number;
  pirateStrength: number;
  /** Defence as a percentage of the deterrence line, and stock of the stock line. */
  defencePercent: number;
  stockPercent: number;
}

const shareOf = (n: number, of: number) => (of > 0 ? Math.floor((n * 100) / of) : 0);

export function planetThreat(state: GameState, planet: Planet, content: Content): PlanetThreat {
  const region = regionOf(planet.system, content);
  const defence = raidDefenceValue(state, planet, content);
  const line = deterrenceLine(state, region, content, state.time);
  const unprotected = unprotectedValue(state, planet, content, state.time);
  const stockLine = raidStockLine(state, planet, content);
  const strength = pirateStrength(state, region, content, state.time);
  const threat: ThreatState =
    strength <= 0
      ? 'early'
      : unprotected < stockLine
        ? 'quiet'
        : deters(defence, strength, content)
          ? 'deterred'
          : 'exposed';
  return {
    state: threat,
    defenceValue: defence,
    deterrenceLine: line,
    unprotectedValue: unprotected,
    stockLine,
    pirateStrength: strength,
    defencePercent: shareOf(defence, line),
    stockPercent: shareOf(unprotected, stockLine),
  };
}

/** A random observation time over the next day, at current rates and unchanged defences.
 * No hidden orders, future events, or random draws are consulted. These are condition
 * frequencies, not a prediction that a Breaker will choose this planet over another. */
export type RiskRating = 'low' | 'medium' | 'high' | number;
export type RaidAssessment =
  | { exact: PlanetThreat; warning: 'exposed' | null }
  | {
      exact: null;
      early: boolean;
      stock: RiskRating;
      defence: RiskRating | null;
      warning: 'stockRisk' | 'exposed' | null;
    };

export function raidAssessment(
  state: GameState,
  planet: Planet,
  content: Content,
): RaidAssessment | null {
  const level = researchLevel(state, 'fortification');
  if (level < 1) return null;
  const samples = content.pirates.assessmentSamples[Math.max(0, level - 3)];
  if (samples === undefined) {
    const exact = planetThreat(state, planet, content);
    return { exact, warning: exact.state === 'exposed' ? 'exposed' : null };
  }
  const line = raidStockLine(state, planet, content);
  const defence = raidDefenceValue(state, planet, content);
  const region = regionOf(planet.system, content);
  const daily = empireDayValue(state, content);
  const safe = planetEconomy(state, planet, content).protected;
  let draws = 0,
    deterred = 0,
    active = 0;
  for (let i = 0; i < samples; i++) {
    const at = state.time + Math.floor(((i + 0.5) * 86400) / samples);
    const strength = pirateStrength(state, region, content, at, daily);
    if (unprotectedValue(state, planet, content, at, safe) >= line) draws++;
    if (strength <= 0) continue;
    active++;
    if (deters(defence, strength, content)) deterred++;
  }
  const rating = (hits: number, total = samples): RiskRating => {
    if (level >= 3) return Math.round((100 * hits) / total);
    return hits * 3 < total ? 'low' : hits * 3 > 2 * total ? 'high' : 'medium';
  };
  const stock = rating(draws);
  const protection = level >= 2 && active > 0 ? rating(deterred, active) : null;
  const high = (r: RiskRating) => (typeof r === 'number' ? r >= 50 : r === 'high');
  const warning =
    !active || !high(stock)
      ? null
      : protection === null
        ? 'stockRisk'
        : high(protection)
          ? null
          : 'exposed';
  return { exact: null, early: active === 0, stock, defence: protection, warning };
}

/**
 * The most serious thing about a planet, for a mark on the planet switcher (USABILITY_PLAN.md 1.5):
 * a hostile fleet inbound, exposed to breakers or to a house, storage full, or an empty build queue.
 */
export type PlanetMark = 'hostile' | 'stockRisk' | 'exposed' | 'full' | 'idle';

export function planetMark(state: GameState, planet: Planet, content: Content): PlanetMark | null {
  if (planet.occupation) return null;
  if (Object.values(state.hostiles).some((h) => !h.undetected && h.target === planet.id))
    return 'hostile';
  const warning = raidAssessment(state, planet, content)?.warning;
  if (warning) return warning;
  const have = resourcesAt(planet, state.time);
  if (RESOURCES.some((r) => have[r] >= planet.stocks[r].capacity)) return 'full';
  if (!planet.holding && planet.queue.length === 0) return 'idle';
  return null;
}

/**
 * What needs the player's attention, most serious first (USABILITY_PLAN.md 2.2). A pure view: it
 * stores nothing and is never dismissed; a row goes when its cause does.
 */
export type AttentionRow =
  | {
      kind: 'hostile';
      planetId: PlanetId;
      at: GameTime;
      conquest: boolean;
      hostileId: string;
    }
  | { kind: 'tribute'; planetId: PlanetId; at: GameTime; hostileId: string }
  | { kind: 'collectionShort'; planetId: PlanetId; at: GameTime }
  | { kind: 'decision'; decisionId: string; event: string; at: GameTime }
  | { kind: 'exposed' | 'stockRisk'; planetId: PlanetId }
  | { kind: 'storage'; planetId: PlanetId; resource: ResourceId; at: GameTime }
  | { kind: 'convoy'; planetId: PlanetId; at: GameTime }
  | { kind: 'contract'; contractId: string; at: GameTime }
  | { kind: 'energy'; planetId: PlanetId; percent: number }
  | { kind: 'idle'; planetId: PlanetId }
  | { kind: 'researchIdle' }
  | { kind: 'shipsIdle'; planetId: PlanetId };

const ATTENTION_ORDER: Record<AttentionRow['kind'], number> = {
  hostile: 1,
  tribute: 2,
  collectionShort: 2,
  decision: 2,
  exposed: 3,
  stockRisk: 3,
  storage: 4,
  convoy: 5,
  contract: 5,
  energy: 6,
  idle: 7,
  researchIdle: 7,
  shipsIdle: 8,
};

export function attentionList(state: GameState, content: Content): AttentionRow[] {
  const rows: AttentionRow[] = [];
  const a = content.settings.attention;
  for (const h of Object.values(state.hostiles)) {
    if (h.undetected) continue;
    rows.push({
      kind: 'hostile',
      planetId: h.target,
      at: h.arriveAt,
      conquest: h.kind === 'conquest',
      hostileId: h.id,
    });
    if (h.kind === 'conquest' && h.tribute)
      rows.push({ kind: 'tribute', planetId: h.target, at: h.arriveAt, hostileId: h.id });
  }
  for (const d of Object.values(state.decisions))
    if (d.chosen === null)
      rows.push({ kind: 'decision', decisionId: d.id, event: d.event, at: d.deadline });
  const pickup = collectionForecast(state, content);
  if (pickup && !pickup.current.onTrack && !state.charter.refusePickup)
    rows.push({ kind: 'collectionShort', planetId: pickup.current.id, at: pickup.plan.pickupAt });
  const planets = planetList(state).filter((p) => !p.occupation);
  for (const p of planets) {
    const warning = raidAssessment(state, p, content)?.warning;
    if (warning) rows.push({ kind: warning, planetId: p.id });
    const have = resourcesAt(p, state.time);
    for (const r of RESOURCES) {
      const stock = p.stocks[r];
      const left = stock.capacity - have[r];
      const at =
        left <= 0 ? state.time : stock.ratePerHour > 0 ? reachesStock(stock, stock.capacity) : null;
      if (at !== null && at - state.time <= a.storageFullHours * 3600)
        rows.push({ kind: 'storage', planetId: p.id, resource: r, at });
    }
    const econ = planetEconomy(state, p, content);
    if (econ.energyFactorPermille < a.energyPercent * 10)
      rows.push({
        kind: 'energy',
        planetId: p.id,
        percent: Math.floor(econ.energyFactorPermille / 10),
      });
    if (!p.holding && p.queue.length === 0) rows.push({ kind: 'idle', planetId: p.id });
  }
  const convoy = state.traders.convoy;
  if (convoy && convoy.leaveAt > state.time)
    rows.push({ kind: 'convoy', planetId: convoy.planetId, at: convoy.leaveAt });
  for (const c of state.traders.contracts)
    rows.push({ kind: 'contract', contractId: c.id, at: c.deadline });
  if (
    state.research.queue.length === 0 &&
    planets.some((p) => !p.holding && (p.buildings.researchLab ?? 0) > 0)
  )
    rows.push({ kind: 'researchIdle' });
  const slotsFree = usedFleetSlots(state, content) < fleetSlots(state, content);
  // Idle freight matters only with a second world to carry to.
  if (slotsFree && planets.length > 1) {
    for (const p of planets) {
      // Freight ships, not probes with a little hold space.
      const carriers = Object.entries(p.ships).some(([id, n]) => {
        const ship = content.shipsById[id];
        return n > 0 && ship?.freight === true;
      });
      if (carriers) {
        rows.push({ kind: 'shipsIdle', planetId: p.id });
        break;
      }
    }
  }
  const time = (r: AttentionRow) => ('at' in r ? r.at : Infinity);
  return rows.sort(
    (x, y) => ATTENTION_ORDER[x.kind] - ATTENTION_ORDER[y.kind] || time(x) - time(y),
  );
}

/**
 * What a unit is strong and weak against, from the equal-value matchups (GAME_DESIGN.md section 9).
 * A ship beats what it wins against and loses to what it loses against; a defence holds against
 * the ships that lose attacking it and falls to those that win.
 */
export function unitMatchups(unit: string, content: Content): { strong: string[]; weak: string[] } {
  const m = content.combat.matchups;
  const row = m.ships[unit];
  if (row) {
    const results = Object.entries(row).filter(([other]) => other !== unit);
    return {
      strong: results.filter(([, r]) => r === 'win').map(([id]) => id),
      weak: results.filter(([, r]) => r === 'lose').map(([id]) => id),
    };
  }
  const attackers = Object.entries(m.defences).map(([ship, cols]) => [ship, cols[unit]] as const);
  return {
    strong: attackers.filter(([, r]) => r === 'lose').map(([id]) => id),
    weak: attackers.filter(([, r]) => r === 'win').map(([id]) => id),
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

/** The garrison holding an occupied planet now. */
export function garrisonView(
  state: GameState,
  planet: Planet,
  content: Content,
): UnitCounts | null {
  return planet.occupation ? garrisonAt(planet.occupation, state.time, content) : null;
}

export { houseStrength };

// --- Dashboard ----------------------------------------------------------------------------------

export interface EnergyLine {
  building: string;
  level: number;
  drawn: number;
  supplied: number;
}

/** Each building's share of the planet's energy balance, largest first. */
export function energyBreakdown(state: GameState, planet: Planet, content: Content): EnergyLine[] {
  const lines: EnergyLine[] = [];
  for (const b of content.buildings) {
    const level = levelOf(planet, b.id);
    if (level === 0) continue;
    const e = buildingEnergy(state, planet, b.id, level, content);
    if (e.drawn === 0 && e.supplied === 0) continue;
    lines.push({ building: b.id, level, drawn: e.drawn, supplied: e.supplied });
  }
  return lines.sort((a, b) => b.drawn + b.supplied - (a.drawn + a.supplied));
}

/** Everything a planet is waiting to pay for, in payment order, with when the next one starts. */
export interface WaitingView {
  waiting: Waiting[];
  /** The id of the item paid next, and when the stock covers it (null: storage too small or no income). */
  next: { id: string; at: GameTime | null } | null;
}

export function waitingView(state: GameState, planet: Planet, content: Content): WaitingView {
  // Rank only orders eligible for payment now. Keep the saved priority among ties.
  const waiting = waitingOn(state, planet, content).sort(
    (a, b) => Number(b.ready) - Number(a.ready),
  );
  const next = waiting.find((w) => w.ready);
  return {
    waiting,
    next: next ? { id: next.item.id, at: affordableAt(planet, next.cost, state.time) } : null,
  };
}

export interface StorageForecast {
  /** Hours from now, one point an hour. */
  hours: number[];
  /** Per resource, stock as a percentage of capacity at each hour (0 to 100). */
  percent: Record<ResourceId, number[]>;
  /** Seconds until each store is full at today's rates, 0 if full now, null if it never fills. */
  fullIn: Record<ResourceId, number | null>;
}

/**
 * Where the planet's stores stand over the next hours at the current rates: before anything is paid,
 * raided, or delivered (USABILITY_PLAN.md point 69).
 */
export function storageForecast(state: GameState, planet: Planet, hours = 24): StorageForecast {
  const steps = Array.from({ length: hours + 1 }, (_, h) => h);
  const percent = { metal: [], crystal: [], fuel: [] } as Record<ResourceId, number[]>;
  const fullIn = { metal: null, crystal: null, fuel: null } as Record<ResourceId, number | null>;
  for (const h of steps) {
    const at = resourcesAt(planet, state.time + h * 3600);
    for (const r of RESOURCES) {
      const cap = planet.stocks[r].capacity;
      percent[r].push(cap > 0 ? Math.min(100, Math.floor((at[r] * 100) / cap)) : 0);
    }
  }
  for (const r of RESOURCES) {
    const s = planet.stocks[r];
    const have = resourcesAt(planet, state.time)[r];
    fullIn[r] =
      have >= s.capacity ? 0 : s.ratePerHour > 0 ? reachesStock(s, s.capacity) - state.time : null;
  }
  return { hours: steps, percent, fullIn };
}

/** The Factor's reading of a target against the fleet at hand (STORY_PLAN.md 9). */
export type Assessment = 'light' | 'even' | 'heavy' | 'beyond' | 'none';

/**
 * The Factor's assessment: the battle forecast in words, never wrong about it (STORY_PLAN.md 9).
 * Against the armed ships at `planet`, by the latest probe report; a holding of a Chair whose
 * record shows its holdings on the map needs no probe (S14). Bands follow the battle verdicts:
 * light, a win that costs little; even, a costly win or a draw; heavy, a loss that hurts them;
 * beyond, a loss that does not. "none" without a reading.
 */
export function assessTarget(
  state: GameState,
  planet: Planet,
  target: Coordinates,
  content: Content,
): Assessment {
  const intel = state.intel[coordKey(target)];
  const units = intel?.ships && intel.defences ? { ...intel.ships, ...intel.defences } : null;
  if (!units) return 'none';
  const armed = Object.fromEntries(
    Object.entries(planet.ships).filter(([id, n]) => n > 0 && content.shipsById[id]?.armed),
  );
  if (Object.keys(armed).length === 0) return 'beyond';
  const level = intel?.research ?? pirateCombatLevel(state, content);
  const result = resolveBattle(
    { units: armed, research: playerCombatResearch(state, content) },
    { units, research: uniformCombatResearch(level, content) },
    content,
    () => 1000,
  );
  const share = (lost: UnitCounts, start: UnitCounts) => {
    const all = countsValue(start, content);
    return all > 0 ? (countsValue(lost, content) * 100) / all : 0;
  };
  const ours = share(result.attackerLost, armed);
  const theirs = share(result.defenderLost, units);
  const v = content.combat.verdict;
  if (result.outcome === 'attacker') return ours < v.easyLossPercent ? 'light' : 'even';
  if (result.outcome === 'draw') return 'even';
  return theirs >= v.closeKillPercent ? 'heavy' : 'beyond';
}

/** Which of the three wordings of a band: by a hash of an id, so no random counter moves. */
export function assessmentKey(band: Assessment, id: string): string {
  if (band === 'none') return 'factor.assess.none';
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `factor.assess.${band}.${String(1 + (h % 3))}`;
}
