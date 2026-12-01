import {
  RESOURCES,
  type Content,
  type Defence,
  type Ratio,
  type Ship,
  type UnitClass,
} from '@slow-matter/content';
import { floorToNumber, product } from './fraction';
import type { CombatResearch } from './modifiers';
import type { Planet, ResourceAmounts, UnitCounts } from './state';

export type Unit = (Ship & { kind: 'ship' }) | (Defence & { kind: 'defence'; class: 'structure' });

export function unitOf(content: Content, id: string): Unit {
  const ship = content.shipsById[id];
  if (ship) return { ...ship, kind: 'ship' };
  const defence = content.defencesById[id];
  if (defence) return { ...defence, kind: 'defence', class: 'structure' };
  const still = content.stillsById[id];
  if (still) return { ...still, kind: 'ship' };
  throw new Error(`unknown unit "${id}"`);
}

/** Metal-equivalent value: 1 metal = 1, 1 crystal = 1.5, 1 fuel = 3, rounded down. */
export function valueOf(amounts: ResourceAmounts, content: Content): number {
  const w = content.economy.valueWeights;
  // Common denominator keeps the sum exact before the single rounding.
  let n = 0n;
  let d = 1n;
  for (const r of RESOURCES) {
    const weight = w[r];
    const term = BigInt(amounts[r]) * BigInt(weight.num);
    n = n * BigInt(weight.den) + term * d;
    d *= BigInt(weight.den);
  }
  return floorToNumber({ n, d });
}

export function unitValue(content: Content, id: string): number {
  return valueOf(unitOf(content, id).cost, content);
}

export function countsValue(counts: UnitCounts, content: Content, armedOnly = false): number {
  let total = 0;
  for (const id of Object.keys(counts).sort()) {
    const n = counts[id] ?? 0;
    if (n === 0) continue;
    if (armedOnly && !unitOf(content, id).armed) continue;
    total += n * unitValue(content, id);
  }
  return total;
}

export function totalCost(unitCost: ResourceAmounts, count: number): ResourceAmounts {
  return {
    metal: unitCost.metal * count,
    crystal: unitCost.crystal * count,
    fuel: unitCost.fuel * count,
  };
}

export interface CombatStats {
  unit: string;
  class: UnitClass;
  armed: boolean;
  heatOutput: number;
  heatCapacity: number;
  cooling: number;
  bonus: Partial<Record<UnitClass, Ratio>>;
}

/** Per-unit combat values after research, each rounded down once. */
export function combatStats(content: Content, id: string, research: CombatResearch): CombatStats {
  const u = unitOf(content, id);
  const pct = (base: number, percent: number) =>
    floorToNumber(product(base, { num: 100 + percent, den: 100 }));
  const capacityPercent =
    research.heatCapacity + (u.kind === 'defence' ? research.defenceCapacity : 0);
  return {
    unit: id,
    class: u.class,
    armed: u.armed,
    heatOutput: pct(u.heatOutput, research.heatOutput),
    heatCapacity: Math.max(1, pct(u.heatCapacity, capacityPercent)),
    cooling: pct(u.cooling, research.cooling),
    bonus: u.bonus,
  };
}

export function addCounts(into: UnitCounts, add: UnitCounts): void {
  for (const [id, n] of Object.entries(add)) {
    if (n > 0) into[id] = (into[id] ?? 0) + n;
  }
}

/** Removes counts, dropping ids that reach zero. Throws if more are removed than exist. */
export function subtractCounts(from: UnitCounts, remove: UnitCounts): void {
  for (const [id, n] of Object.entries(remove)) {
    if (n === 0) continue;
    const left = (from[id] ?? 0) - n;
    if (left < 0) throw new Error(`cannot remove ${String(n)} ${id}`);
    if (left === 0) Reflect.deleteProperty(from, id);
    else from[id] = left;
  }
}

/** Drops zero entries so saves and comparisons stay canonical. */
export function cleanCounts(counts: UnitCounts): UnitCounts {
  const out: UnitCounts = {};
  for (const id of Object.keys(counts).sort()) {
    const n = counts[id] ?? 0;
    if (n > 0) out[id] = n;
  }
  return out;
}

/** Own and hired ships at a planet together, as they fight. */
export function defendingShips(planet: Planet): UnitCounts {
  const all = { ...planet.ships };
  for (const g of planet.mercenaries) addCounts(all, g.ships);
  return cleanCounts(all);
}

/** Mercenaries take losses before the player's own ships, oldest contract first. Mutates. */
export function applyShipLosses(planet: Planet, lost: UnitCounts): void {
  for (const [id, n] of Object.entries(lost)) {
    let left = n;
    for (const g of planet.mercenaries) {
      const take = Math.min(left, g.ships[id] ?? 0);
      if (take > 0) subtractCounts(g.ships, { [id]: take });
      left -= take;
    }
    if (left > 0) subtractCounts(planet.ships, { [id]: left });
  }
}

/**
 * What one unit costs to order now. In the Quiet Seam ships cost more metal and crystal: keels are
 * foundry-made and carried in (CAMPAIGN.md section 11). Defences are unchanged.
 */
export function orderUnitCost(
  state: { vigil?: { operationDone?: boolean; ending?: 'cap' | 'raise' | 'sail' | null } },
  content: Content,
  id: string,
): ResourceAmounts {
  const u = unitOf(content, id);
  if (u.kind !== 'ship' || !state.vigil?.operationDone || state.vigil.ending !== 'cap')
    return { ...u.cost };
  const up = { num: 100 + content.vigil.sandbox.capShipCostPercent, den: 100 };
  return {
    metal: floorToNumber(product(u.cost.metal, up)),
    crystal: floorToNumber(product(u.cost.crystal, up)),
    fuel: u.cost.fuel,
  };
}
