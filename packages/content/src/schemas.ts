import { z } from 'zod';

/** An exact non-negative fraction. Decimals in JSON are written as strings ("1.35") and parsed exactly. */
export interface Ratio {
  readonly num: number;
  readonly den: number;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

export function parseDecimal(text: string): Ratio {
  const [whole = '0', frac = ''] = text.split('.');
  const den = 10 ** frac.length;
  const num = Number(whole) * den + (frac === '' ? 0 : Number(frac));
  const g = gcd(num, den) || 1;
  return { num: num / g, den: den / g };
}

const decimal = z
  .string()
  .regex(/^\d{1,6}(\.\d{1,4})?$/, 'expected a decimal string such as "1.35"')
  .transform(parseDecimal);

const id = z.string().regex(/^[a-z][a-zA-Z0-9]*$/, 'expected a camelCase id');
const count = z.number().int().nonnegative();

export const RESOURCES = ['metal', 'crystal', 'fuel'] as const;
export const resourceId = z.enum(RESOURCES);
export type ResourceId = z.infer<typeof resourceId>;

const resourceAmounts = z.strictObject({ metal: count, crystal: count, fuel: count });

const effect = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('produces'),
    resource: resourceId,
    coefficient: count,
    growth: decimal,
    planetFactor: z.enum(['none', 'sun', 'cold']),
  }),
  z.strictObject({ type: z.literal('usesEnergy'), coefficient: count, growth: decimal }),
  z.strictObject({
    type: z.literal('suppliesEnergy'),
    coefficient: count,
    growth: decimal,
    planetFactor: z.enum(['none', 'sun', 'cold']),
  }),
  z.strictObject({
    type: z.literal('storage'),
    resource: resourceId,
    coefficient: count,
    growth: decimal,
  }),
  z.strictObject({ type: z.literal('protects'), coefficient: count, growth: decimal }),
  z.strictObject({ type: z.literal('buildSpeed') }),
  z.strictObject({ type: z.literal('buildSpeedDoubling') }),
  z.strictObject({ type: z.literal('queueSlots'), perLevel: count }),
  z.strictObject({ type: z.literal('fields'), perLevel: count }),
]);
export type BuildingEffect = z.infer<typeof effect>;

const requirements = z.strictObject({
  buildings: z.record(id, count).default({}),
  research: z.record(id, count).default({}),
});

export const buildingSchema = z.strictObject({
  id,
  category: z.enum(['economy', 'industry', 'colony']),
  cost: resourceAmounts,
  growth: decimal,
  maxLevel: count.optional(),
  requires: requirements.default({ buildings: {}, research: {} }),
  effects: z.array(effect),
});
export type Building = z.infer<typeof buildingSchema>;

export const economySchema = z.strictObject({
  startStock: resourceAmounts,
  baseIncomePerHour: resourceAmounts,
  startBuildings: z.record(id, count),
  buildQueueBaseSlots: count,
  buildRatePerHour: count,
  minBuildSeconds: count,
  cancelRefundStarted: decimal,
});
export type Economy = z.infer<typeof economySchema>;

export const planetsSchema = z.strictObject({
  systems: count,
  slotsPerSystem: count,
  systemsPerRegion: count,
  homeRegion: count,
  homeworld: z.strictObject({
    slot: count,
    fields: count,
    sunFactor: decimal,
    coldFactor: decimal,
  }),
  slots: z.array(
    z.strictObject({
      slot: count,
      sunFactor: decimal,
      coldFactor: decimal,
      fieldsMin: count,
      fieldsMax: count,
    }),
  ),
  traits: z.array(
    z.strictObject({
      id,
      production: z.partialRecord(resourceId, decimal),
      fields: z.number().int(),
    }),
  ),
});
export type Planets = z.infer<typeof planetsSchema>;

export const settingsSchema = z.strictObject({
  difficulties: z.array(
    z.strictObject({
      id,
      playerProduction: decimal,
      buildTime: decimal,
      protectedDepotShare: decimal,
    }),
  ),
  defaultDifficulty: id,
  gameSpeeds: z.array(z.strictObject({ id: z.string().regex(/^x[0-9.]+$/), multiplier: decimal })),
  defaultGameSpeed: z.string(),
});
export type Settings = z.infer<typeof settingsSchema>;
export type Difficulty = Settings['difficulties'][number];
export type GameSpeed = Settings['gameSpeeds'][number];

export const localeSchema = z.record(z.string(), z.string().trim().min(1));
