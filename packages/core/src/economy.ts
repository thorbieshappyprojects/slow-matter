import {
  RESOURCES,
  type Content,
  type Difficulty,
  type GameSpeed,
  type Ratio,
} from '@slow-matter/content';
import { schedule, unschedule } from './events';
import { staged, syncCargoArea } from './cargoArea';
import { ONE, floorToNumber, invert, power, product, type Fraction } from './fraction';
import { fusionBonusPercent, productionBonusPercent, solarBonusPercent } from './modifiers';
import { valueOf } from './units';
import { amountAt, reachesStock, reservedAt } from './stock';
export { amountAt } from './stock';
import { nextToPay } from './payments';
import { syncWork, workRate } from './work';
import { type GameState, type GameTime, type Planet, type ResourceAmounts } from './state';

export function zeroAmounts(): ResourceAmounts {
  return { metal: 0, crystal: 0, fuel: 0 };
}

export function levelOf(planet: Planet, building: string): number {
  return planet.buildings[building] ?? 0;
}

export function difficultyOf(state: GameState, content: Content): Difficulty {
  const found = content.settings.difficulties.find((d) => d.id === state.settings.difficulty);
  if (!found) throw new Error(`unknown difficulty "${state.settings.difficulty}"`);
  return found;
}

export function gameSpeedOf(state: GameState, content: Content): GameSpeed {
  const found = content.settings.gameSpeeds.find((s) => s.id === state.settings.gameSpeed);
  if (!found) throw new Error(`unknown game speed "${state.settings.gameSpeed}"`);
  return found;
}

/** Cost of reaching `level`: base x growth^(level - 1), rounded down per resource. */
export function levelCost(content: Content, building: string, level: number): ResourceAmounts {
  const b = content.buildingsById[building];
  if (!b) throw new Error(`unknown building "${building}"`);
  const g = power(b.growth, level - 1);
  return {
    metal: floorToNumber(product(b.cost.metal, g)),
    crystal: floorToNumber(product(b.cost.crystal, g)),
    fuel: floorToNumber(product(b.cost.fuel, g)),
  };
}

/**
 * coefficient x L x (bend + L) / bend, the shape of every production and energy formula: close to
 * linear while L is small against `bend`, quadratic after. It grows far slower than a geometric
 * curve, so late levels of one mine pay off less than a new outpost (GAME_DESIGN.md section 5).
 */
function perLevel(coefficient: number, bend: number, level: number): Fraction {
  return product(coefficient, level, { num: bend + level, den: bend });
}

export interface PlanetEconomy {
  energySupply: number;
  energyDemand: number;
  /** Fuel per hour may be negative while a Fusion Plant burns more than the planet makes. */
  ratePerHour: ResourceAmounts;
  /** What the planet would make with enough energy. Equal to ratePerHour without a shortage. */
  potentialPerHour: ResourceAmounts;
  /** Share of mine and refinery output the energy supply allows, in per mille (1000 = full). */
  energyFactorPermille: number;
  /** Speed of local research and shipyard work, including emergency power. */
  workRatePermille: number;
  /** Energy-hours the planet's Accumulator holds at most; 0 without one. */
  energyStorage: number;
  /** The Accumulator's charge now, and whether it covers a shortfall now. */
  energyStored: number;
  storeCovering: boolean;
  capacity: ResourceAmounts;
  /** Stock that raids can never take. */
  protected: ResourceAmounts;
  fieldsTotal: number;
  fieldsUsed: number;
  queueSlots: number;
  assemblyLevel: number;
  nanoforgeLevel: number;
  shipyardLevel: number;
  labLevel: number;
  warningHours: number;
  salvageYardLevel: number;
  tradePortLevel: number;
  /** Fusion output in per mille: 1000 unless the fuel stock is empty. */
  fusionThrottle: number;
  /** Fuel the Fusion Plants burn per hour, already taken out of ratePerHour.fuel. */
  fuelBurnPerHour: number;
}

/**
 * Everything a planet's buildings add up to. Each formula is computed exactly and rounded down once.
 * If mines and refineries need more energy than is supplied, they all run at supply / demand.
 * Base income is never reduced.
 */
export function planetEconomy(
  state: GameState,
  planet: Planet,
  content: Content,
  throttle: number | null = planet.fusionThrottle,
): PlanetEconomy {
  const difficulty = difficultyOf(state, content);
  const speed = gameSpeedOf(state, content).multiplier;
  const site = planet.homeworld
    ? content.planets.homeworld
    : content.planets.slots[planet.slot - 1];
  if (!site) throw new Error(`planet ${planet.id} has no slot ${String(planet.slot)}`);
  const trait =
    planet.trait === null ? undefined : content.planets.traits.find((t) => t.id === planet.trait);
  const siteFactor = (f: 'none' | 'sun' | 'cold'): Ratio =>
    f === 'sun' ? site.sunFactor : f === 'cold' ? site.coldFactor : ONE;
  const extraction: Ratio = { num: 100 + productionBonusPercent(state, content), den: 100 };
  const fusionBonus: Ratio = { num: 100 + fusionBonusPercent(state, content), den: 100 };
  const solarBonus: Ratio = { num: 100 + solarBonusPercent(state, content), den: 100 };
  const fusionShare: Ratio = { num: throttle ?? 1000, den: 1000 };
  // A solar flare runs the arrays low (STORY_PLAN.md 10.5); a Light Well does not care.
  const flaring = planet.flareUntil !== undefined && state.time < planet.flareUntil;
  // Sheltered crews take the arrays offline for the flare; otherwise they run low (wave 9).
  const flare: Ratio = flaring
    ? planet.flareShelter
      ? { num: 0, den: 1 }
      : { num: content.settings.solarFlare.solarPercent, den: 100 }
    : ONE;
  // A coolant leak halves the refineries; an evacuation's extra hands raise every mine (wave 9).
  const leak: Ratio =
    planet.leakUntil !== undefined && state.time < planet.leakUntil ? { num: 1, den: 2 } : ONE;
  const boost: Ratio =
    planet.boostUntil !== undefined && state.time < planet.boostUntil
      ? { num: 100 + content.events.boostPercent, den: 100 }
      : ONE;

  let energySupply = 0;
  let energyDemand = 0;
  let fuelBurn = 0;
  let vault = 0;
  let fieldsBonus = 0;
  let queueSlots = Math.max(
    content.economy.buildQueueBaseSlots,
    gameSpeedOf(state, content).buildQueueBaseSlots ?? 0,
  );
  let assemblyLevel = 0;
  let nanoforgeLevel = 0;
  let shipyardLevel = 0;
  let labLevel = 0;
  let warningHours = 0;
  let salvageYardLevel = 0;
  let tradePortLevel = 0;
  let energyStorage = 0;
  const capacity = zeroAmounts();
  const nominal: { resource: keyof ResourceAmounts; amount: number }[] = [];

  for (const building of content.buildings) {
    const level = levelOf(planet, building.id);
    for (const effect of building.effects) {
      switch (effect.type) {
        case 'produces':
          nominal.push({
            resource: effect.resource,
            amount: floorToNumber(
              product(
                perLevel(effect.coefficient, effect.bend, level),
                siteFactor(effect.planetFactor),
                trait?.production[effect.resource] ?? ONE,
                extraction,
                difficulty.playerProduction,
                speed,
                boost,
                effect.resource === 'fuel' ? leak : ONE,
              ),
            ),
          });
          break;
        case 'usesEnergy':
          energyDemand += floorToNumber(perLevel(effect.coefficient, effect.bend, level));
          break;
        case 'suppliesEnergy':
          energySupply += floorToNumber(
            product(
              perLevel(effect.coefficient, effect.bend, level),
              siteFactor(effect.planetFactor),
              solarBonus,
              flare,
            ),
          );
          break;
        case 'fusion':
          energySupply += floorToNumber(
            product(perLevel(effect.coefficient, effect.bend, level), fusionBonus, fusionShare),
          );
          fuelBurn += floorToNumber(
            product(perLevel(effect.fuelCoefficient, effect.bend, level), fusionShare, speed),
          );
          break;
        case 'storage':
          capacity[effect.resource] += floorToNumber(
            product(effect.coefficient, power(effect.growth, level)),
          );
          break;
        case 'energyStorage':
          if (level > 0)
            energyStorage += floorToNumber(
              product(effect.coefficient, power(effect.growth, level)),
            );
          break;
        case 'protects':
          if (level > 0)
            vault += floorToNumber(product(effect.coefficient, power(effect.growth, level)));
          break;
        case 'queueSlots':
          queueSlots += level * effect.perLevel;
          break;
        case 'fields':
          fieldsBonus += level * effect.perLevel;
          break;
        case 'buildSpeed':
          assemblyLevel += level;
          break;
        case 'buildSpeedDoubling':
          nanoforgeLevel += level;
          break;
        case 'shipyardSpeed':
          shipyardLevel += level;
          break;
        case 'researchSpeed':
          labLevel += level;
          break;
        case 'warningHours':
          warningHours += level * effect.perLevel;
          break;
        case 'salvageYard':
          salvageYardLevel += level;
          break;
        case 'tradePort':
          tradePortLevel += level;
          break;
      }
    }
  }

  // A charged Accumulator makes up a shortfall in full until it runs empty (energyStoreEmpty).
  const energyStored = storedAt(planet, state.time, energyStorage);
  const storeCovering = energyDemand > energySupply && energyStored > 0;
  const usable = storeCovering ? energyDemand : energySupply;
  const ratePerHour = zeroAmounts();
  for (const r of RESOURCES) {
    ratePerHour[r] = floorToNumber(product(content.economy.baseIncomePerHour[r], speed));
  }
  const potentialPerHour = { ...ratePerHour };
  for (const { resource, amount } of nominal) {
    potentialPerHour[resource] += amount;
    ratePerHour[resource] +=
      energyDemand > usable
        ? floorToNumber(product(amount, { num: usable, den: energyDemand }))
        : amount;
  }
  ratePerHour.fuel -= fuelBurn;
  potentialPerHour.fuel -= fuelBurn;
  const energyFactorPermille =
    energyDemand > usable ? Math.floor((usable * 1000) / energyDemand) : 1000;

  const protectedAmounts = zeroAmounts();
  for (const r of RESOURCES) {
    protectedAmounts[r] =
      vault + floorToNumber(product(capacity[r], difficulty.protectedDepotShare));
  }

  let fieldsUsed = planet.queue.length;
  for (const level of Object.values(planet.buildings)) fieldsUsed += level;

  return {
    energySupply,
    energyDemand,
    ratePerHour,
    potentialPerHour,
    energyFactorPermille,
    workRatePermille: workRate(
      energySupply === 0 && energyStored === 0 ? 0 : energyFactorPermille,
      content,
    ),
    energyStorage,
    energyStored,
    storeCovering,
    capacity,
    protected: protectedAmounts,
    fieldsTotal: planet.fields + fieldsBonus,
    fieldsUsed,
    queueSlots,
    assemblyLevel,
    nanoforgeLevel,
    shipyardLevel,
    labLevel,
    warningHours,
    salvageYardLevel,
    tradePortLevel,
    fusionThrottle: throttle ?? 1000,
    fuelBurnPerHour: fuelBurn,
  };
}

/** 3600 x (metal + crystal) / (rate x speed levels), times difficulty, divided by game speed, with a floor. */
function scaledSeconds(
  state: GameState,
  content: Content,
  cost: ResourceAmounts,
  ratePerHour: number,
  speedFactor: bigint,
  minimum: number,
): number {
  const raw = floorToNumber(
    product(
      3600,
      cost.metal + cost.crystal,
      difficultyOf(state, content).buildTime,
      invert(gameSpeedOf(state, content).multiplier),
      { n: 1n, d: BigInt(ratePerHour) * speedFactor },
    ),
  );
  return Math.max(minimum, raw);
}

type BuildOrder = { building: string; level: number };

export function assemblyRate(homeworld: boolean, level: number, content: Content): number {
  const e = content.economy;
  const local = homeworld ? e.charterConstruction.assemblyRates[level] : undefined;
  return local ?? e.buildRatePerHour * (1 + level);
}

/** One kit per starter and one shared upgrade. Only completion consumes a kit. */
export function starterKit(state: GameState, planet: Planet, order: BuildOrder, content: Content) {
  const c = content.economy.charterConstruction;
  if (!planet.homeworld || !c.starters.includes(order.building) || order.level > 2) return null;
  const first = order.level === 1;
  const key = first ? 'starter:' + order.building : 'starter:upgrade';
  if (state.campaign.milestones.includes(key)) return null;
  if (!first && c.starters.some((id) => levelOf(planet, id) >= 2)) return null;
  return { key, rate: first ? c.firstLevelRate : c.firstUpgradeRate };
}

export function buildSeconds(
  state: GameState,
  planet: Planet,
  cost: ResourceAmounts,
  content: Content,
  order: BuildOrder,
): number {
  const econ = planetEconomy(state, planet, content);
  const rate = assemblyRate(planet.homeworld, econ.assemblyLevel, content);
  const kit = starterKit(state, planet, order, content);
  return scaledSeconds(
    state,
    content,
    cost,
    Math.max(rate, kit?.rate ?? 0),
    2n ** BigInt(econ.nanoforgeLevel),
    content.economy.minBuildSeconds,
  );
}

/** Per unit, for ships and defences. */
export function unitSeconds(
  state: GameState,
  econ: PlanetEconomy,
  unitCost: ResourceAmounts,
  content: Content,
): number {
  const factor = BigInt(1 + econ.shipyardLevel) * 2n ** BigInt(econ.nanoforgeLevel);
  return scaledSeconds(
    state,
    content,
    unitCost,
    content.economy.shipBuildRatePerHour,
    factor,
    content.economy.minUnitSeconds,
  );
}

/** Research time with a given sum of lab levels. */
export function researchSeconds(
  state: GameState,
  labLevels: number,
  cost: ResourceAmounts,
  content: Content,
): number {
  return scaledSeconds(
    state,
    content,
    cost,
    content.economy.buildRatePerHour,
    BigInt(1 + labLevels),
    content.economy.minBuildSeconds,
  );
}

export function resourcesAt(planet: Planet, t: GameTime): ResourceAmounts {
  return {
    metal: amountAt(planet.stocks.metal, t),
    crystal: amountAt(planet.stocks.crystal, t),
    fuel: amountAt(planet.stocks.fuel, t),
  };
}

/** The Accumulator's charge at t, within its capacity (energy-hours). */
export function storedAt(planet: Planet, t: GameTime, capacity: number): number {
  const s = planet.energyStore;
  if (!s || capacity <= 0) return 0;
  const raw = s.amount + Math.floor((s.ratePerHour * (t - s.since)) / 3600);
  return Math.max(0, Math.min(Math.min(capacity, s.capacity), raw));
}

/** Brings every stock segment forward to t. Call before changing amounts, rates, or capacity. Mutates. */
export function settle(planet: Planet, t: GameTime): void {
  if (planet.energyStore) {
    planet.energyStore.amount = storedAt(planet, t, planet.energyStore.capacity);
    planet.energyStore.since = t;
  }
  for (const r of RESOURCES) {
    const stock = planet.stocks[r];
    const next = amountAt(stock, t);
    // What the mines added counts toward the royalty and the loan share (wave 4).
    const b = stock.reserve;
    const saved = b ? reservedAt(stock, t) - b.saved : 0;
    const gross = next - stock.amount + saved;
    if (b && gross > 0) {
      b.saved += saved;
      b.fraction = (b.fraction + gross * b.percent) % 100;
    }
    if ((r === 'metal' || r === 'crystal') && stock.ratePerHour > 0 && gross > 0) {
      planet.mined ??= { metal: 0, crystal: 0 };
      planet.mined[r] += gross;
    }
    stock.amount = next;
    stock.since = t;
  }
}

/**
 * Rewrites rates and capacity from the planet's buildings and the empire's research. Settle first.
 * While fuel lasts, a Fusion Plant runs at full output and a fuelDepleted event is scheduled for the
 * moment the stock runs out. With the stock empty it runs at the highest output fuel income can
 * sustain. Mutates the draft.
 */
export function recompute(draft: GameState, planet: Planet, content: Content): void {
  unschedule(draft, (e) => e.kind === 'queueAffordable' && e.planetId === planet.id);
  if (planet.occupation) {
    syncCargoArea(draft, planet, content);
    // The anchor is dark: nothing is produced until the planet is retaken.
    planet.fusionThrottle = null;
    for (const r of RESOURCES) planet.stocks[r].ratePerHour = 0;
    unschedule(draft, (e) => e.kind === 'fuelDepleted' && e.planetId === planet.id);
    return;
  }
  const full = planetEconomy(draft, planet, content, null);
  let throttle: number | null = null;
  if (planet.stocks.fuel.amount <= 0 && full.ratePerHour.fuel < 0) {
    let lo = 0;
    let hi = 1000;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (planetEconomy(draft, planet, content, mid).ratePerHour.fuel >= 0) lo = mid;
      else hi = mid - 1;
    }
    throttle = lo;
  }
  planet.fusionThrottle = throttle;
  const econ = throttle === null ? full : planetEconomy(draft, planet, content, throttle);
  for (const r of RESOURCES) {
    planet.stocks[r].ratePerHour = econ.ratePerHour[r];
    planet.stocks[r].capacity = econ.capacity[r];
  }
  unschedule(draft, (e) => e.kind === 'fuelDepleted' && e.planetId === planet.id);
  syncCargoArea(draft, planet, content);
  storeAfter(draft, planet, econ);
  syncWork(draft, planet, econ.workRatePermille, content);
  const fuel = planet.stocks.fuel;
  if (fuel.ratePerHour < 0 && fuel.amount > 0) {
    const at = fuel.since + Math.ceil((fuel.amount * 3600) / -fuel.ratePerHour);
    schedule(draft, { kind: 'fuelDepleted', time: Math.max(at, draft.time), planetId: planet.id });
  }
  scheduleAffordable(draft, planet, content);
}

/**
 * The Accumulator's segment after a recompute: it charges from the surplus, or covers the
 * shortfall and is due to run empty at a known time. Mutates.
 */
function storeAfter(draft: GameState, planet: Planet, econ: PlanetEconomy): void {
  unschedule(draft, (e) => e.kind === 'energyStoreEmpty' && e.planetId === planet.id);
  if (econ.energyStorage <= 0) {
    Reflect.deleteProperty(planet, 'energyStore');
    return;
  }
  const amount = Math.min(econ.energyStorage, planet.energyStore?.amount ?? 0);
  const ratePerHour =
    econ.energySupply > econ.energyDemand
      ? econ.energySupply - econ.energyDemand
      : econ.storeCovering
        ? econ.energySupply - econ.energyDemand
        : 0;
  planet.energyStore = { amount, since: draft.time, ratePerHour, capacity: econ.energyStorage };
  if (ratePerHour < 0 && amount > 0) {
    const at = draft.time + Math.ceil((amount * 3600) / -ratePerHour);
    schedule(draft, { kind: 'energyStoreEmpty', time: at, planetId: planet.id });
  }
}

/**
 * Sets the planet's one alarm for the moment its stock covers the item it pays next, across its
 * build queue, research, and shipyard. Call it whenever what the planet pays next may have changed,
 * including from another planet's side (the research queue is shared). Mutates the draft.
 */
export function scheduleAffordable(draft: GameState, planet: Planet, content: Content): void {
  unschedule(draft, (e) => e.kind === 'queueAffordable' && e.planetId === planet.id);
  if (planet.occupation) return;
  const next = nextToPay(draft, planet, content);
  const at = next ? affordableAt(planet, next.cost, draft.time) : null;
  if (at !== null) schedule(draft, { kind: 'queueAffordable', time: at, planetId: planet.id });
}

export function recomputeAll(draft: GameState, content: Content): void {
  for (const id of Object.keys(draft.planets).sort()) {
    const planet = draft.planets[id];
    if (!planet) continue;
    settle(planet, draft.time);
    recompute(draft, planet, content);
  }
}

/** Value of a day of production. Negative fuel rates count as zero. */
export function dayValue(rates: ResourceAmounts, content: Content): number {
  return valueOf(
    {
      metal: Math.max(0, rates.metal) * 24,
      crystal: Math.max(0, rates.crystal) * 24,
      fuel: Math.max(0, rates.fuel) * 24,
    },
    content,
  );
}

/** Stock above the protected amount, per resource. */
export function unprotectedAt(
  state: GameState,
  planet: Planet,
  content: Content,
  t: GameTime,
  safe = planetEconomy(state, planet, content).protected,
): ResourceAmounts {
  const have = resourcesAt(planet, t);
  return {
    metal: Math.max(0, have.metal + staged(state, planet, 'metal') - safe.metal),
    crystal: Math.max(0, have.crystal + staged(state, planet, 'crystal') - safe.crystal),
    fuel: Math.max(0, have.fuel + staged(state, planet, 'fuel') - safe.fuel),
  };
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
    const at = reachesStock(stock, need);
    latest = Math.max(latest, at);
  }
  return latest;
}
