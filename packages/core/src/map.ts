import { RESOURCES, type Content } from '@slow-matter/content';
import { addDebris } from './battle';
import { floorToNumber, product } from './fraction';
import { drawInt, randomUint32 } from './rng';
import type {
  Coordinates,
  GameState,
  HouseColony,
  PirateBase,
  ResourceAmounts,
  UnitCounts,
} from './state';
import { unitValue } from './units';

/**
 * The Seam: a line of systems with numbered slots. The static layout (which slots hold a planet,
 * its fields and trait) is a pure function of the seed, so it never needs saving. Dynamic things,
 * such as pirate bases and player planets, live in state.
 */

export type SlotContent =
  { kind: 'empty' } | { kind: 'planet'; fields: number; trait: string | null };

export function regionOf(system: number, content: Content): number {
  return Math.ceil(system / content.planets.systemsPerRegion);
}

export function isValidCoordinates(c: Coordinates, content: Content): boolean {
  return (
    Number.isInteger(c.system) &&
    Number.isInteger(c.slot) &&
    c.system >= 1 &&
    c.system <= content.planets.systems &&
    c.slot >= 1 &&
    c.slot <= content.planets.slotsPerSystem
  );
}

/** Expand the original roll, so the same seed keeps its sites and fixed field bonuses. */
export function extraFields(base: number, content: Content): number {
  return Math.round((base * content.planets.fieldBonusPercent) / 100);
}

/** The map version of new games (STORY_PLAN.md 10.4 and 10.6): weighted traits, regional yards. */
export const MAP_VERSION = 2;

/**
 * About half of all slots hold a planet. Half of all planets have no trait. Map version 1 draws the
 * other half evenly from the traits there since version 1; version 2 by the traits' weights, which
 * adds the lapsed works. A save keeps the version it was made with, so its map never changes.
 */
export function mapSlot(
  state: { seed: number; mapVersion?: number },
  content: Content,
  c: Coordinates,
): SlotContent {
  const stream = `map:${String(c.system)}:${String(c.slot)}`;
  const roll = (k: number) => randomUint32(state.seed, stream, k);
  if (roll(0) % 2 === 1) return { kind: 'empty' };
  const slot = content.planets.slots[c.slot - 1];
  if (!slot) return { kind: 'empty' };
  const range = slot.fieldsMax - slot.fieldsMin + 1;
  const version = state.mapVersion ?? 1;
  const traits = content.planets.traits.filter((t) => (t.since ?? 1) <= version);
  let trait: string | null = null;
  if (roll(2) % 2 === 1 && traits.length > 0) {
    if (version >= 2) {
      const total = traits.reduce((n, t) => n + t.weight, 0);
      let pick = roll(3) % total;
      for (const t of traits) {
        if (pick < t.weight) {
          trait = t.id;
          break;
        }
        pick -= t.weight;
      }
    } else trait = traits[roll(3) % traits.length]?.id ?? null;
  }
  const traitFields = traits.find((t) => t.id === trait)?.fields ?? 0;
  const base = slot.fieldsMin + (roll(1) % range);
  return { kind: 'planet', fields: base + extraFields(base, content) + traitFields, trait };
}

/** Value-share composition to unit counts: floor(share x value / unit value) per unit, in data order. */
export function compose(
  composition: Record<string, { num: number; den: number }>,
  value: number,
  content: Content,
): UnitCounts {
  const counts: UnitCounts = {};
  for (const [unit, share] of Object.entries(composition)) {
    const n = floorToNumber(product(value, share, { num: 1, den: unitValue(content, unit) }));
    if (n > 0) counts[unit] = n;
  }
  return counts;
}

function baseTier(content: Content, tier: number) {
  const tiers = content.pirates.baseTiers;
  const found = tiers[Math.min(tier, tiers.length) - 1];
  if (!found) throw new Error(`no pirate base tier ${String(tier)}`);
  return found;
}

/** A base's stock value as resources, split by the tier split and the value weights. */
export function splitStockValue(value: number, content: Content): ResourceAmounts {
  const w = content.economy.valueWeights;
  const split = content.pirates.baseStockSplit;
  const out = { metal: 0, crystal: 0, fuel: 0 };
  for (const r of RESOURCES) {
    out[r] = floorToNumber(product(value, split[r], { num: w[r].den, den: w[r].num }));
  }
  return out;
}

/** Fills a base's forces and stock from its tier. Deterministic, so a base is the same until it changes. */
export function equipBase(base: PirateBase, content: Content): void {
  const t = baseTier(content, base.tier);
  const { pirates } = content;
  const defenceValue = floorToNumber(product(t.value, pirates.baseDefenceShare));
  const composition = pirates.raidTiers[t.shipComposition - 1]?.composition ?? {};
  base.defences = compose(t.defences, defenceValue, content);
  base.ships = compose(composition, t.value - defenceValue, content);
  // The yard's Salvagers strip the wrecks its raids leave (breakerSalvage.ts).
  if (t.salvagers > 0) base.ships.salvager = t.salvagers;
  base.stock = splitStockValue(t.stock, content);
  base.destroyedAt = null;
}

/**
 * A yard's starting tier. Map version 1: one more per region away from home. Version 2: the
 * region's tier, plus or minus one by seed, so strength does not rise in a straight line with
 * distance (STORY_PLAN.md 10.6). Never below 1 or above the highest tier.
 */
function yardTier(
  draft: GameState,
  content: Content,
  region: number,
  homeRegion: number,
  n: number,
): number {
  const base = 1 + Math.abs(region - homeRegion);
  if (draft.mapVersion < 2) return base;
  const shift = (randomUint32(draft.seed, 'yards', n) % 3) - 1;
  return Math.max(1, Math.min(content.pirates.baseTiers.length, base + shift));
}

/**
 * Places pirate bases on empty slots, a fixed number per region, never in the home system.
 * Bases near the homeworld start at tier 1; tier rises by one per region further away. Mutates.
 */
export function placePirateBases(draft: GameState, content: Content, homeSystem: number): void {
  const { planets, pirates } = content;
  const homeRegion = regionOf(homeSystem, content);
  const regions = planets.systems / planets.systemsPerRegion;
  const taken = new Set<string>();
  let next = 1;
  for (let region = 1; region <= regions; region++) {
    const first = (region - 1) * planets.systemsPerRegion + 1;
    for (let i = 0; i < pirates.basesPerRegion; i++) {
      let c: Coordinates;
      do {
        c = {
          system: drawInt(draft, 'pirates', first, first + planets.systemsPerRegion - 1),
          slot: drawInt(draft, 'pirates', 1, planets.slotsPerSystem),
        };
      } while (
        c.system === homeSystem ||
        taken.has(`${String(c.system)}:${String(c.slot)}`) ||
        mapSlot(draft, content, c).kind !== 'empty'
      );
      taken.add(`${String(c.system)}:${String(c.slot)}`);
      const base: PirateBase = {
        id: `b${String(next++)}`,
        region,
        system: c.system,
        slot: c.slot,
        tier: yardTier(draft, content, region, homeRegion, next),
        generation: 1,
        ships: {},
        defences: {},
        stock: { metal: 0, crystal: 0, fuel: 0 },
        destroyedAt: null,
      };
      equipBase(base, content);
      draft.pirates.bases[base.id] = base;
    }
  }
}

export function baseAt(state: GameState, c: Coordinates): PirateBase | undefined {
  return Object.values(state.pirates.bases).find((b) => b.system === c.system && b.slot === c.slot);
}

export function houseColonyAt(state: GameState, c: Coordinates): HouseColony | undefined {
  return Object.values(state.houses.colonies).find(
    (h) => h.system === c.system && h.slot === c.slot,
  );
}

export function planetAt(state: GameState, c: Coordinates) {
  return Object.values(state.planets).find((p) => p.system === c.system && p.slot === c.slot);
}

export function discover(draft: GameState, system: number): boolean {
  if (draft.discovered.includes(system)) return false;
  draft.discovered = [...draft.discovered, system].sort((a, b) => a - b);
  // Probes, purchased charts and Tally's register all reveal the same field exactly once.
  const pending = draft.traders.unchartedWrecks ?? [];
  const wreck = pending.find((w) => w.target.system === system);
  if (wreck) {
    draft.traders.unchartedWrecks = pending.filter((w) => w !== wreck);
    const convoy = draft.traders.convoy;
    if (convoy)
      convoy.offers = convoy.offers.filter(
        (o) => o.kind !== 'wreckChart' || o.wreck.target.system !== system,
      );
    addDebris(draft, wreck.target, wreck.debris);
    draft.inbox.push({
      id: `r${String(draft.nextId++)}`,
      time: draft.time,
      kind: 'warWreck',
      ...wreck,
    });
  }
  return true;
}
