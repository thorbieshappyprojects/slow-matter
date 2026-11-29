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
  if (text.includes('/')) {
    const [n = '0', d = '1'] = text.split('/');
    const g = gcd(Number(n), Number(d)) || 1;
    return { num: Number(n) / g, den: Number(d) / g };
  }
  const [whole = '0', frac = ''] = text.split('.');
  const den = 10 ** frac.length;
  const num = Number(whole) * den + (frac === '' ? 0 : Number(frac));
  const g = gcd(num, den) || 1;
  return { num: num / g, den: den / g };
}

const decimal = z
  .string()
  .regex(
    /^(\d{1,6}(\.\d{1,4})?|\d{1,6}\/[1-9]\d{0,5})$/,
    'expected a decimal string such as "1.35" or a fraction such as "2/3"',
  )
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
  z.strictObject({
    type: z.literal('fusion'),
    coefficient: count,
    growth: decimal,
    fuelCoefficient: count,
  }),
  z.strictObject({ type: z.literal('shipyardSpeed') }),
  z.strictObject({ type: z.literal('researchSpeed') }),
  z.strictObject({ type: z.literal('warningHours'), perLevel: count }),
  z.strictObject({ type: z.literal('salvageYard') }),
  z.strictObject({ type: z.literal('tradePort') }),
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
  valueWeights: z.strictObject({ metal: decimal, crystal: decimal, fuel: decimal }),
  researchQueueSlots: count,
  shipBuildRatePerHour: count,
  minUnitSeconds: count,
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
      raidFreeDays: count,
      pirateStrength: decimal,
      pirateFullStrengthDay: count,
      pirateGreed: decimal,
      raidPauseHours: count,
      lootShare: decimal,
      pirateWarningHours: count,
      defencesRebuilt: decimal,
      debrisShare: decimal,
      enemyCombatResearch: z.number().int(),
      traderFeePercent: count,
      conquestStartDay: count,
      conquestDefenceDays: decimal,
      houseStrength: decimal,
      conquestWarningHours: count,
      tributeDays: decimal,
    }),
  ),
  pirateWarningFloorHours: count,
  conquestWarningFloorHours: count,
  defaultDifficulty: id,
  gameSpeeds: z.array(z.strictObject({ id: z.string().regex(/^x[0-9.]+$/), multiplier: decimal })),
  defaultGameSpeed: z.string(),
});
export type Settings = z.infer<typeof settingsSchema>;
export type Difficulty = Settings['difficulties'][number];
export type GameSpeed = Settings['gameSpeeds'][number];

export const UNIT_CLASSES = ['light', 'medium', 'heavy', 'capital', 'structure'] as const;
export const unitClass = z.enum(UNIT_CLASSES);
export type UnitClass = z.infer<typeof unitClass>;
export const DRIVES = ['shallow', 'deep', 'abyssal'] as const;
export type Drive = (typeof DRIVES)[number];

const combatValues = {
  cost: resourceAmounts,
  armed: z.boolean(),
  heatOutput: count,
  heatCapacity: count.min(1),
  cooling: count,
  bonus: z.partialRecord(unitClass, decimal),
  requires: requirements.default({ buildings: {}, research: {} }),
};

export const shipSchema = z.strictObject({
  id,
  class: z.enum(['light', 'medium', 'heavy', 'capital']),
  ...combatValues,
  drive: z.enum(DRIVES),
  speed: count.min(1),
  cargo: count,
  fuelUse: count,
  perEmpire: count.optional(),
});
export type Ship = z.infer<typeof shipSchema>;

export const defenceSchema = z.strictObject({
  id,
  ...combatValues,
  perPlanet: count.optional(),
});
export type Defence = z.infer<typeof defenceSchema>;

const researchEffect = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('fusionOutput'), percentPerLevel: count }),
  z.strictObject({ type: z.literal('driveSpeed'), drive: z.enum(DRIVES), percentPerLevel: count }),
  z.strictObject({
    type: z.literal('combatStat'),
    stat: z.enum(['heatOutput', 'cooling', 'heatCapacity']),
    percentPerLevel: count,
  }),
  z.strictObject({ type: z.literal('sensors') }),
  z.strictObject({ type: z.literal('fleetSlots'), perLevel: count }),
  z.strictObject({ type: z.literal('colonies'), perLevel: count }),
  z.strictObject({ type: z.literal('cargo'), percentPerLevel: count }),
  z.strictObject({ type: z.literal('debris'), percentPerLevel: count }),
  z.strictObject({ type: z.literal('production'), percentPerLevel: count }),
  z.strictObject({ type: z.literal('fleetFuel'), percentPerLevel: count, maxPercent: count }),
  z.strictObject({ type: z.literal('researchNetwork'), perLevel: count }),
  z.strictObject({
    type: z.literal('fortification'),
    heatCapacityPercentPerLevel: count,
    rebuildPointsPerLevel: count,
  }),
]);
export type ResearchEffect = z.infer<typeof researchEffect>;

export const researchSchema = z.strictObject({
  id,
  cost: resourceAmounts,
  growth: decimal,
  maxLevel: count.optional(),
  requires: z.strictObject({ labLevel: count, research: z.record(id, count) }),
  effects: z.array(researchEffect),
});
export type Research = z.infer<typeof researchSchema>;

export const travelSchema = z.strictObject({
  distance: z.strictObject({
    sameSystemBase: count,
    perSlot: count,
    otherSystemBase: count,
    perSystem: count,
  }),
  baseSeconds: count,
  fuelDistanceDivisor: count.min(1),
  minThrottlePercent: count,
});
export type Travel = z.infer<typeof travelSchema>;

export const combatSchema = z.strictObject({
  rounds: count.min(1),
  spreadMin: decimal,
  spreadMax: decimal,
  playerRaidLootShare: decimal,
  defenceRebuildCeiling: decimal,
  salvageYardRebuildPointsPerLevel: count,
  salvageYardRecoveryPercentPerLevel: count,
});
export type Combat = z.infer<typeof combatSchema>;

const composition = z.record(id, decimal);

export const piratesSchema = z.strictObject({
  checkHours: count.min(1),
  minUnprotectedValue: count,
  deterrenceFactor: decimal,
  fleetDefenceMultiplier: count,
  minFleetValue: count,
  callOffHoursBefore: count,
  callOffStockShare: decimal,
  destroyedBaseReduction: decimal,
  destroyedBaseFloor: decimal,
  destroyedBaseWindowDays: count,
  baseRespawnDays: count,
  basesPerRegion: count,
  raidTiers: z.array(z.strictObject({ fromDay: count, composition })).min(1),
  baseTiers: z
    .array(
      z.strictObject({
        tier: count.min(1),
        value: count,
        stock: count,
        sensors: count,
        shipComposition: count.min(1),
        defences: composition,
      }),
    )
    .min(1),
  baseDefenceShare: decimal,
  baseStockSplit: z.strictObject({ metal: decimal, crystal: decimal, fuel: decimal }),
});
export type Pirates = z.infer<typeof piratesSchema>;

const split = z.strictObject({ metal: decimal, crystal: decimal, fuel: decimal });

export const tradersSchema = z.strictObject({
  minFeePercent: count,
  tradePortFeeCutPercentPerLevel: count,
  rateShiftDays: count.min(1),
  rateShiftCapPermille: count.max(999),
  rateDecayPermillePerHour: count,
  convoyFirstHours: count,
  convoyIntervalHoursMin: count.min(1),
  convoyIntervalHoursMax: count.min(1),
  convoyStayHours: count.min(1),
  convoyOffers: count,
  extraOfferTradePortLevels: z.array(count),
  swapDays: decimal,
  batchDays: decimal,
  batchPrice: decimal,
  mercenaryDays: decimal,
  mercenaryPrice: decimal,
  mercenaryHours: count.min(1),
  convoyEscortDays: decimal,
  convoyGoodsDays: decimal,
  convoyGoodsSplit: split,
  convoyRaidFeeMultiplier: count.min(1),
  convoyRaidFeeDays: count,
  convoyRaidStopDays: count,
  contractFirstHours: count,
  contractIntervalHours: count.min(1),
  contractMaxOpen: count,
  contractHours: count.min(1),
  contractDays: decimal,
  contractRewardMinPercent: count,
  contractRewardMaxPercent: count,
  ruinsFindDays: decimal,
  ruinsFindSplit: split,
});
export type Traders = z.infer<typeof tradersSchema>;

export const housesSchema = z.strictObject({
  houses: z
    .array(z.strictObject({ id, region: count.min(1), colonyLevels: z.array(count.min(1)) }))
    .min(1),
  checkHours: count.min(1),
  pauseDays: count,
  exposedHours: count,
  ultimatumAt: decimal,
  launchAt: decimal,
  fleetDefenceMultiplier: decimal,
  composition,
  garrisonShare: decimal,
  tributeLaunchMultiplier: count.min(1),
  tributeSafeDays: count,
  garrisonGrowthPercentPerDay: count,
  garrisonMaxPercent: count.min(100),
  hostileDays: count,
  colonyRefitDays: count.min(1),
  colonyDefenceShare: decimal,
  colonyStockShare: decimal,
  colonyStockSplit: split,
  colonyLevels: z.array(z.strictObject({ level: count.min(1), value: count })).min(1),
  defenceTiers: z.array(z.strictObject({ fromLevel: count.min(1), defences: composition })).min(1),
  capturedMineBase: count,
  capturedMinePerLevel: count,
  capturedBuildings: z.array(id),
});
export type Houses = z.infer<typeof housesSchema>;

export const localeSchema = z.record(z.string(), z.string().trim().min(1));
