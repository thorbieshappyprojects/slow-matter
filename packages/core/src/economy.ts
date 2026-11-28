import {
  RESOURCES,
  type Content,
  type Difficulty,
  type GameSpeed,
  type Ratio,
} from '@slow-matter/content';
import { ONE, floorToNumber, invert, power, product, type Fraction } from './fraction';
import type { GameState, GameTime, Planet, ResourceAmounts, Stock } from './state';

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

/** coefficient x L x growth^L, the shape of every production and energy formula. */
function perLevel(coefficient: number, growth: Ratio, level: number): Fraction {
  return product(coefficient, level, power(growth, level));
}

export interface PlanetEconomy {
  energySupply: number;
  energyDemand: number;
  ratePerHour: ResourceAmounts;
  capacity: ResourceAmounts;
  /** Stock that raids can never take. */
  protected: ResourceAmounts;
  fieldsTotal: number;
  fieldsUsed: number;
  queueSlots: number;
  assemblyLevel: number;
  nanoforgeLevel: number;
}

/**
 * Everything a planet's buildings add up to. Each formula is computed exactly and rounded down once.
 * If mines and refineries need more energy than is supplied, they all run at supply / demand.
 * Base income is never reduced.
 */
export function planetEconomy(state: GameState, planet: Planet, content: Content): PlanetEconomy {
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

  let energySupply = 0;
  let energyDemand = 0;
  let vault = 0;
  let fieldsBonus = 0;
  let queueSlots = content.economy.buildQueueBaseSlots;
  let assemblyLevel = 0;
  let nanoforgeLevel = 0;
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
                perLevel(effect.coefficient, effect.growth, level),
                siteFactor(effect.planetFactor),
                trait?.production[effect.resource] ?? ONE,
                difficulty.playerProduction,
                speed,
              ),
            ),
          });
          break;
        case 'usesEnergy':
          energyDemand += floorToNumber(perLevel(effect.coefficient, effect.growth, level));
          break;
        case 'suppliesEnergy':
          energySupply += floorToNumber(
            product(
              perLevel(effect.coefficient, effect.growth, level),
              siteFactor(effect.planetFactor),
            ),
          );
          break;
        case 'storage':
          capacity[effect.resource] += floorToNumber(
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
      }
    }
  }

  const ratePerHour = zeroAmounts();
  for (const r of RESOURCES) {
    ratePerHour[r] = floorToNumber(product(content.economy.baseIncomePerHour[r], speed));
  }
  for (const { resource, amount } of nominal) {
    ratePerHour[resource] +=
      energyDemand > energySupply
        ? floorToNumber(product(amount, { num: energySupply, den: energyDemand }))
        : amount;
  }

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
    capacity,
    protected: protectedAmounts,
    fieldsTotal: planet.fields + fieldsBonus,
    fieldsUsed,
    queueSlots,
    assemblyLevel,
    nanoforgeLevel,
  };
}

export function buildSeconds(
  state: GameState,
  planet: Planet,
  cost: ResourceAmounts,
  content: Content,
): number {
  const econ = planetEconomy(state, planet, content);
  const { economy } = content;
  const raw = floorToNumber(
    product(
      3600,
      cost.metal + cost.crystal,
      difficultyOf(state, content).buildTime,
      invert(gameSpeedOf(state, content).multiplier),
      {
        n: 1n,
        d:
          BigInt(economy.buildRatePerHour) *
          BigInt(1 + econ.assemblyLevel) *
          2n ** BigInt(econ.nanoforgeLevel),
      },
    ),
  );
  return Math.max(economy.minBuildSeconds, raw);
}

export function amountAt(stock: Stock, t: GameTime): number {
  if (stock.amount >= stock.capacity) return stock.amount;
  const produced = Math.floor((stock.ratePerHour * Math.max(0, t - stock.since)) / 3600);
  return Math.min(stock.capacity, stock.amount + produced);
}

export function resourcesAt(planet: Planet, t: GameTime): ResourceAmounts {
  return {
    metal: amountAt(planet.stocks.metal, t),
    crystal: amountAt(planet.stocks.crystal, t),
    fuel: amountAt(planet.stocks.fuel, t),
  };
}

/** Brings every stock segment forward to t. Call before changing amounts, rates, or capacity. Mutates. */
export function settle(planet: Planet, t: GameTime): void {
  for (const r of RESOURCES) {
    const stock = planet.stocks[r];
    stock.amount = amountAt(stock, t);
    stock.since = t;
  }
}

/** Rewrites rates and capacity from the planet's buildings. Settle first. Mutates. */
export function recompute(state: GameState, planet: Planet, content: Content): void {
  const econ = planetEconomy(state, planet, content);
  for (const r of RESOURCES) {
    planet.stocks[r].ratePerHour = econ.ratePerHour[r];
    planet.stocks[r].capacity = econ.capacity[r];
  }
}
