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
  // Output curves: coefficient x L x (bend + L) / bend (GAME_DESIGN.md section 5, "Output curve").
  z.strictObject({
    type: z.literal('produces'),
    resource: resourceId,
    coefficient: count,
    bend: count.min(1),
    planetFactor: z.enum(['none', 'sun', 'cold']),
  }),
  z.strictObject({ type: z.literal('usesEnergy'), coefficient: count, bend: count.min(1) }),
  z.strictObject({
    type: z.literal('suppliesEnergy'),
    coefficient: count,
    bend: count.min(1),
    planetFactor: z.enum(['none', 'sun', 'cold']),
  }),
  z.strictObject({
    type: z.literal('storage'),
    resource: resourceId,
    coefficient: count,
    growth: decimal,
  }),
  z.strictObject({ type: z.literal('protects'), coefficient: count, growth: decimal }),
  // Energy-hours the planet can hold from its surplus and spend in a shortfall (2026-12-14).
  z.strictObject({ type: z.literal('energyStorage'), coefficient: count, growth: decimal }),
  z.strictObject({ type: z.literal('buildSpeed') }),
  z.strictObject({ type: z.literal('buildSpeedDoubling') }),
  z.strictObject({ type: z.literal('queueSlots'), perLevel: count }),
  z.strictObject({ type: z.literal('fields'), perLevel: count }),
  z.strictObject({
    type: z.literal('fusion'),
    coefficient: count,
    bend: count.min(1),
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
  /** Research the starting equipment carries: grade 1 of Drive Manufacturing. */
  startResearch: z.record(id, count),
  /** Ships the charter world starts with, counted in the loan. */
  startShips: z.record(id, count),
  buildQueueBaseSlots: count,
  buildRatePerHour: count,
  charterConstruction: z.strictObject({
    starters: z.array(id).nonempty(),
    firstLevelRate: count.min(1),
    firstUpgradeRate: count.min(1),
    assemblyRates: z.array(count.min(1)).nonempty(),
  }),
  minBuildSeconds: count,
  cancelRefundStarted: decimal,
  disassemblyFeePercent: count.min(1).max(100),
  cargoArea: z.strictObject({
    perShipyardLevel: count.min(1),
    extraPercent: count.max(100),
    graceHours: count.min(1),
    lossPercent: count.min(1).max(100),
    severeLossPercent: count.min(1).max(100),
  }),
  valueWeights: z.strictObject({ metal: decimal, crystal: decimal, fuel: decimal }),
  researchQueueSlots: count,
  shipBuildRatePerHour: count,
  minUnitSeconds: count,
  maxPowerPenaltyPercent: count.max(99),
  historyIntervalHours: count.min(1),
  historySamples: count.min(1),
});
export type Economy = z.infer<typeof economySchema>;

export const planetsSchema = z.strictObject({
  /** Share of the Colony Ship's cost recovered on landing, as the colony's first stock. */
  colonyShipSalvage: decimal,
  systems: count,
  mineField: z.strictObject({ metal: count, crystal: count, intervalHours: count.min(1) }),
  slotsPerSystem: count,
  systemsPerRegion: count,
  /** The charter world's system, and the system of the homeward exit. */
  homeSystem: count.min(1),
  exitSystem: count.min(1),
  fieldBonusPercent: count.max(100),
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
      /** Weight among traits on map version 2 and later; version 1 draws evenly. */
      weight: count.min(1),
      /** The first map version that has this trait. Older saves keep their maps. */
      since: count.min(1).optional(),
    }),
  ),
  /** Names for new outposts, and a pool used only on Icy worlds. */
  colonyNames: z.array(id),
  icyColonyNames: z.array(id),
});
export type Planets = z.infer<typeof planetsSchema>;

export const settingsSchema = z.strictObject({
  /** The Solar flare (STORY_PLAN.md 10.5): from which day, how often, how long, how much is left. */
  solarFlare: z.strictObject({
    fromDay: count,
    everyDaysMin: count.min(1),
    everyDaysMax: count.min(1),
    hours: count.min(1),
    solarPercent: count.max(100),
  }),
  difficulties: z.array(
    z.strictObject({
      id,
      playerProduction: decimal,
      buildTime: decimal,
      protectedDepotShare: decimal,
      raidFreeDays: count,
      pirateStrength: decimal,
      pirateFullStrengthDay: count,
      /** A planet is a raid target once its unprotected stock passes this share of its storage, as value. */
      raidStockShare: decimal,
      raidPauseHours: count,
      openingRaidRecoveryHours: count,
      lootShare: decimal,
      pirateWarningHours: count,
      sensorMinutesPerLevel: count.min(1),
      collateralMaxPercent: count.max(100),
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
  /** Real minutes away after which the game opens with a summary of what happened. */
  awaySummaryMinutes: count,
  /** Home's attention list: storage full within this many hours, mines below this share. */
  attention: z.strictObject({
    storageFullHours: count,
    energyPercent: count.max(100),
  }),
  defaultDifficulty: id,
  gameSpeeds: z.array(
    z.strictObject({
      id: z.string().regex(/^x[0-9.]+$/),
      multiplier: decimal,
      /** Test speeds are offered only while the client's test mode is on. */
      test: z.boolean().default(false),
      /** Fast speeds fill a queue quickly: their own base, used when larger than the economy's. */
      buildQueueBaseSlots: count.optional(),
    }),
  ),
  defaultGameSpeed: z.string(),
  /** Test speeds only: the overall speeds the fast-forward switch offers besides the game's own. */
  testBoostMultipliers: z.array(count.min(2)),
  /** The hidden clock rate in Settings (QUESTIONS.md point 82): how fast this device's clock may run. */
  clockRates: z.array(count.min(1)),
  /** Taps on "Game time" in Settings that reveal the clock rate. */
  clockRateRevealTaps: count.min(1),
  /** Games kept on one device at a time (the Games list in Settings). */
  maxGames: count.min(1),
  /** Where opted-in founders post records and achievements, and the page that shows them. */
  scoresUrl: z.url(),
  scoresPageUrl: z.url(),
  privacyPolicyUrl: z.url(),
  termsOfServiceUrl: z.url(),
});
export type Settings = z.infer<typeof settingsSchema>;
export type Difficulty = Settings['difficulties'][number];
export type GameSpeed = Settings['gameSpeeds'][number];

export const UNIT_CLASSES = ['light', 'medium', 'heavy', 'capital', 'structure'] as const;
export const unitClass = z.enum(UNIT_CLASSES);
export type UnitClass = z.infer<typeof unitClass>;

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
  art: id.optional(),
  crossing: z.boolean().optional(),
  houseOnly: z.boolean().optional(),
  requiresHouse: z.boolean().optional(),
  id,
  class: z.enum(['light', 'medium', 'heavy', 'capital']),
  ...combatValues,
  speed: count.min(1),
  cargo: count,
  fuelUse: count,
  perEmpire: count.optional(),
  /** A freight ship: offered first for transports, routes, and freight presets. */
  freight: z.boolean().default(false),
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
  z.strictObject({ type: z.literal('solarOutput'), percentPerLevel: count }),
  /** Faster flight for every ship (Depth). */
  z.strictObject({ type: z.literal('speed'), percentPerLevel: count }),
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
  z.strictObject({
    type: z.literal('disassemblyRecovery'),
    percentPerLevel: count,
    maxPercent: count.max(100),
  }),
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
  /**
   * A field whose levels each have their own cost and requirements (Keel Cutting's grades),
   * level 1 first. When given, it replaces cost, growth and requires level by level.
   */
  levels: z
    .array(
      z.strictObject({
        cost: resourceAmounts,
        requires: z.strictObject({ labLevel: count, research: z.record(id, count) }),
      }),
    )
    .optional(),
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
  /** Fleets in flight at once before Logistics. Trade routes take one each. */
  automatedRoutesLevel: count.min(1),
  baseFleetSlots: count.min(1),
  /** A trade route's shuttle with nothing to carry looks again after this long. */
  routeWaitMinutes: count.min(1),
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
  /** How a battle report reads a fight (core/src/verdict.ts): shares of value lost, in percent. */
  verdict: z.strictObject({
    /** A win losing less than this share of our value was easy; */
    easyLossPercent: count.max(100),
    /** less than this, hard-won; more, narrow. */
    hardLossPercent: count.max(100),
    /** A loss that took at least this share of theirs was close. */
    closeKillPercent: count.max(100),
  }),
  /** Equal-value matchups (GAME_DESIGN.md section 9): row attacks column. For display only. */
  matchups: z.strictObject({
    ships: z.record(id, z.record(id, z.enum(['win', 'edge', 'even', 'behind', 'lose']))),
    defences: z.record(id, z.record(id, z.enum(['win', 'edge', 'even', 'behind', 'lose']))),
  }),
});
export type Combat = z.infer<typeof combatSchema>;

const composition = z.record(id, decimal);

export const piratesSchema = z.strictObject({
  mediumFleet: count.min(1),
  largeFleet: count.min(2),
  collateralScaleShips: count.min(1),
  assessmentSamples: z.array(count.min(1)).min(1),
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
        /** Salvagers kept at the yard, sent to strip the wrecks a raid leaves (2026-12-15). */
        salvagers: count,
      }),
    )
    .min(1),
  baseDefenceShare: decimal,
  /** A yard's stock is at least this many hours of the empire's output, as value. */
  baseStockHours: count,
  baseStockSplit: z.strictObject({ metal: decimal, crystal: decimal, fuel: decimal }),
});
export type Pirates = z.infer<typeof piratesSchema>;

const split = z.strictObject({ metal: decimal, crystal: decimal, fuel: decimal });

export const tradersSchema = z.strictObject({
  broker: z.strictObject({
    matchHours: count.min(1),
    flightHours: count.min(1),
    expiryHours: count.min(1),
    capacity: count.min(1),
    carriers: count.min(1),
    handlingPercent: count.max(100),
  }),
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
  wreckChartPrice: decimal,
  mercenaryDays: decimal,
  mercenaryPrice: decimal,
  mercenaryHours: count.min(1),
  convoyEscortDays: decimal,
  convoyGoodsDays: decimal,
  convoyGoodsSplit: split,
  convoyNames: z.array(id).min(1),
  convoyRaidFeeMultiplier: count.min(1),
  convoyRaidFeeDays: count,
  convoyRaidStopDays: count,
  contractFirstHours: count,
  contractIntervalHours: count.min(1),
  contractMaxOpen: count,
  contractHours: count.min(1),
  /** A consignment asks this many hours of the empire's production of its resource... */
  contractResourceHours: count.min(1),
  /** ...capped at this share of the player's freight capacity, one trip. */
  contractCargoPercent: count.min(1),
  contractRewardMinPercent: count,
  contractRewardMaxPercent: count,
  ruinsFindDays: decimal,
  /** Lapsed works (map version 2): a smaller find, in days of empire production. */
  lapsedFindDays: decimal,
  ruinsFindSplit: split,
});
export type Traders = z.infer<typeof tradersSchema>;

export const housesSchema = z.strictObject({
  /** The house that issued the founder's charter and holds the debt. */
  charterHouse: id,
  houses: z
    .array(
      z.strictObject({
        id,
        /** Each place on its fixed system of the sector chart. */
        colonies: z.array(z.strictObject({ level: count.min(1), name: id, system: count.min(1) })),
      }),
    )
    .min(1),
  /**
   * The sector chart: who claims each run of systems. Recognized systems are Lambda's by agreement;
   * in a disputed run the named House claims operating rights against Lambda's paper claim.
   */
  territory: z
    .array(
      z.strictObject({ from: count.min(1), to: count.min(1), house: id, recognized: z.boolean() }),
    )
    .min(1),
  checkHours: count.min(1),
  pauseDays: count,
  /** House demands (wave 5): how near a House place counts as within reach, and what growth re-triggers. */
  demands: z.strictObject({ reachSystems: count, growthPercent: count }),
  /**
   * Fleet Sighting (wave 5): the ships at one port, in days of empire production and at least a
   * minimum value, that draw a House strike; its share of what was counted, warning and rest.
   */
  sighting: z.strictObject({
    lineDays: decimal,
    lineMin: count,
    strikeShare: decimal,
    warningHours: count,
    pauseDays: count,
  }),
  /** The Quench Chair's answer to an attack on its holding comes this many hours later. */
  quenchAnswerHours: count,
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
  /** Days after a capture before the House moves to take its outpost back. */
  retakeDays: count.min(1),
  colonyDefenceShare: decimal,
  colonyStockShare: decimal,
  colonyStockSplit: split,
  colonyLevels: z.array(z.strictObject({ level: count.min(1), value: count })).min(1),
  defenceTiers: z.array(z.strictObject({ fromLevel: count.min(1), defences: composition })).min(1),
  capturedMineBase: count,
  capturedMinePerLevel: count,
  capturedBuildings: z.array(id),
  /** The power plant a captured planet comes with, sized so its mines run at full rate there. */
  capturedPower: id,
  /** Stores a captured House planet comes with; larger places (House level) leave bigger ones. */
  capturedStorage: z.strictObject({
    buildings: z.array(id),
    level: count,
    largeLevel: count,
    largeFromLevel: count.min(1),
  }),
  /**
   * A capture is war with that House (not the charter House). It takes `takePerCapture` worlds for
   * each one taken from it, then stops; from `endlessFrom` captures on it never stops. One
   * takeover at a time, `restDays` apart.
   */
  war: z.strictObject({
    takePerCapture: count.min(1),
    endlessFrom: count.min(1),
    escalationPercent: count.min(1),
    finalStrength: count.min(1),
    finalFloor: count.min(1),
    restDays: count.min(1),
  }),
  /**
   * House pacts after the sponsor break (docs/story/HOUSE_PACTS.md, 3.0). Offers come by courier
   * `courierHours` after the break and stand for `answerDays`. Quench and Vale take a share of the
   * notes of the next `loads` independent exports; Quench lends an escort worth `escortShare` of
   * House strength for one run, Orrel one for its convoy, which must sail within
   * `orrelWindowHours` and leaves `orrelHoldShare` of the hold for Orrel's consignment. Ceasefire
   * terms cost `ceasefireDays` of empire production in notes.
   */
  pacts: z.strictObject({
    courierHours: count.min(1),
    answerDays: count.min(1),
    escortShare: decimal,
    loads: count.min(1),
    quenchLoadShare: decimal,
    valeLoadShare: decimal,
    orrelWindowHours: count.min(1),
    orrelHoldShare: decimal,
    ceasefireDays: decimal,
  }),
});
export type Houses = z.infer<typeof housesSchema>;

export const correspondenceSchema = z.strictObject({
  minDaysBetween: count,
  /**
   * Every letter id, by class. Business letters are always sent at once; flavour letters keep the
   * interval and may be dropped.
   */
  letters: z.record(id, z.enum(['business', 'flavour'])),
});
export type Correspondence = z.infer<typeof correspondenceSchema>;

/** The in-game Terms list, in the order it is shown. Each id needs term.<id>.name and .text. */
export const glossarySchema = z.strictObject({ terms: z.array(id).min(1) });
export type Glossary = z.infer<typeof glossarySchema>;

/** The charter (wave 4): the equipment loan, the royalty, and the weekly collection. */
export const charterSchema = z
  .strictObject({
    /** Total loan, including the spendable part paid into the Assay account. */
    loanPrincipal: count,
    startingNotes: count,
    /** Shares of newly mined metal and crystal: Lambda's royalty, and the loan repayment. */
    royaltyShare: decimal,
    loanShare: decimal,
    periodDays: count.min(1),
    manifestHoursBefore: count,
    /** Short pickups in a row that bring the clerk's demand and end the guard on the pads. */
    shortPickupsForDemand: count.min(1),
    reserveWarningHours: count.min(1),
    defaultMinimumPercent: count.min(1).max(100),
    recoveryFleetFloor: count.min(1),
    recoveryStrength: decimal,
    /** Hours between the forced sale's announcement and the sale, if neither condition clears. */
    reliefHours: count.min(1),
  })
  .refine((c) => c.startingNotes <= c.loanPrincipal, 'Starting notes must fit within the loan');
export type Charter = z.infer<typeof charterSchema>;

/** Exports (wave 6): the independent premium, Orrel's passage, and an interception's force. */
export const exportsSchema = z.strictObject({
  independentPremium: decimal,
  /** Share of the cargo Orrel takes as passage. */
  passageShare: decimal,
  /** An interception's force: this share of the cargo value, or this many times the escort. */
  interceptCargoShare: decimal,
  interceptEscortFactor: decimal,
  /**
   * An export's ships fly home empty and light (balance, 2026-12-14): the return takes this share
   * of the outbound time and burns this share of the outbound fuel.
   */
  returnShare: decimal,
  returnFuelShare: decimal,
});
export type Exports = z.infer<typeof exportsSchema>;

/** Assay notes (2.1): the account, freight fees, passage and research licences (GAME_DESIGN.md 3). */
export const notesSchema = z.strictObject({
  earth: z.strictObject({
    oneWayHours: count.min(1),
    fuel: count.min(1),
    bulkFuel: count.min(1),
    tradePercent: count.min(1),
    inspectionHours: count.min(1),
    distressDays: count.min(1),
    deadlineHours: count.min(1),
    rescueHours: count.min(1),
  }),
  /** The founder's fee for carrying another crew's ore, as a share of its value. */
  freightFeeShare: decimal,
  /** Orrel's passage, as a share of the cargo's value, paid in notes. */
  passageShare: decimal,
  /** Lambda credits ore on a pad at this share of its own export price (2.1 wave 2). */
  oreCreditShare: decimal,
  /** Imports at Registry cost this share of their value, in notes (2.1 wave 3). */
  importShare: decimal,
  /** Quench ships at Forge cost this share of their cost's value, in notes. */
  shipShare: decimal,
  /** Receipts kept on the account, newest first. */
  receiptsKept: z.number().int().positive(),
  licence: z.strictObject({
    /** The price as a share of the value of that level's research cost. */
    priceShare: decimal,
    /** From purchase to arrival at the lab, in hours. */
    deliveryHours: z.number().positive(),
    /** The licensed level's research time is multiplied by this. */
    timeFactor: decimal,
    /** House to the research it sells. */
    sellers: z.record(id, z.array(id)),
  }),
  /**
   * The Assay guarantee and the first charter (3.0). After the Independent Charter and
   * `qualifyingExports` independent exports, a crew asks for a guaranteed supply run: fuel worth
   * `guaranteeDays` of empire production, to its site within `guaranteeHours`; the Assay reserves
   * the covered value and takes `guaranteeFeeShare`. Honoured, the crew asks for a charter: an
   * advance and a passage reserve in notes, answered after `crewAnswerHours`; it then pays
   * `royaltyPerWeek` notes.
   */
  founding: z.strictObject({
    qualifyingExports: count.min(1),
    guaranteeFeeShare: decimal,
    guaranteeDays: decimal,
    guaranteeHours: count.min(1),
    answerDays: count.min(1),
    charterAdvance: count,
    passageReserve: count,
    crewAnswerHours: count.min(1),
    royaltyPerWeek: count,
  }),
});
export type Notes = z.infer<typeof notesSchema>;

/** The investigation (wave 8): South Cut's system, Mara's lot, and the leads in list order. */
export const leadsSchema = z.strictObject({
  southCutSystem: count.min(1),
  /** Lot eighteen: the metal Mara's crew packed, carried on an export for them. */
  lotMetal: count,
  /** Historical fares and liquid balance from the engineer’s copy of Mara’s settlement. */
  mara: z.strictObject({ crew: count.min(1), fare: count.min(1), cash: count }),
  order: z.array(z.strictObject({ id, steps: z.array(z.string().min(1)).min(1) })).min(1),
  /** Leads that pay (2026-12-14): price shares once the matching record is found. */
  rewards: z.strictObject({
    /** Vale's licences after Neri's receipt. */
    valeLicenceShare: decimal,
    /** Orrel's passage after Anik's orders. */
    orrelPassageShare: decimal,
    /** Tribute to Lambda after Seal's standing orders. */
    lambdaTributeShare: decimal,
  }),
});
export type Leads = z.infer<typeof leadsSchema>;

/** Events in the Seam (wave 9): pacing, decision windows and each event's numbers. Proposals, to playtest. */
export const eventsSchema = z.strictObject({
  fromDay: count,
  everyHours: count.min(1),
  /** Hours a decision stays open before its default applies. */
  decisionHours: count.min(1),
  flareWarningHours: count,
  debrisDelayShare: decimal,
  debrisWaitHours: count,
  debrisLossShare: decimal,
  /** Finds and fees in days of empire production. */
  findDays: decimal,
  feeDays: decimal,
  localBuyerShare: decimal,
  localBuyerPrice: decimal,
  convoysStopHours: count,
  routeWreckDays: decimal,
  remoteWreckDays: decimal,
  pumpFindFactor: count,
  floodFindShare: decimal,
  veinFields: count,
  surveyDays: decimal,
  discountMax: count,
  leakHours: count,
  leakRepairDays: decimal,
  evacuationFuelDays: decimal,
  boostPercent: count,
  boostDays: count,
  auditDays: decimal,
  /** Relative chance of each recurring event when one is due. */
  weights: z.record(id, count),
});
export type Events = z.infer<typeof eventsSchema>;

export const localeSchema = z.record(z.string(), z.string().trim().min(1));
