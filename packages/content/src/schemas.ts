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
  /** Research the kit carries: a charter is a licence, and it licenses the lightest keel. */
  startResearch: z.record(id, count),
  buildQueueBaseSlots: count,
  buildRatePerHour: count,
  minBuildSeconds: count,
  cancelRefundStarted: decimal,
  valueWeights: z.strictObject({ metal: decimal, crystal: decimal, fuel: decimal }),
  researchQueueSlots: count,
  shipBuildRatePerHour: count,
  minUnitSeconds: count,
  historyIntervalHours: count.min(1),
  historySamples: count.min(1),
});
export type Economy = z.infer<typeof economySchema>;

export const planetsSchema = z.strictObject({
  /** Share of the Colony Ship's cost recovered on landing, as the colony's first stock. */
  colonyShipSalvage: decimal,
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
      /** Weight among traits on map version 2 and later; version 1 draws evenly. */
      weight: count.min(1),
      /** The first map version that has this trait. Older saves keep their maps. */
      since: count.min(1).optional(),
    }),
  ),
  colonyNames: z.array(id),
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
      lootShare: decimal,
      pirateWarningHours: count,
      defencesRebuilt: decimal,
      debrisShare: decimal,
      enemyCombatResearch: z.number().int(),
      traderFeePercent: count,
      conquestStartDay: count,
      /** Days after conquest start when the first strikes come (CAMPAIGN.md section 10). */
      firstStrikeDays: count,
      /** The Vigil (CAMPAIGN.md section 10): strength in days of empire production... */
      vigilStrength: decimal,
      /** ...the Still Line in days of empire production, in ships at one planet... */
      stillLine: decimal,
      /** ...hours of warning before a strike (never below the floor), and the pause after one. */
      strikeWarningHours: count,
      strikePauseHours: count,
      /** Days after conquest start before the Commitment can begin (step 7c). */
      commitmentFloorDays: count,
      /** Share of their original defence the seats keep at step 5 (step 7c). */
      seatsAtStep5: decimal,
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
  /** Home suggests exporting the save after this many hours without one. */
  exportPromptHours: count.min(1),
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
  /** A yard's stock is at least this many hours of the empire's output, as value. */
  baseStockHours: count,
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
        region: count.min(1),
        colonies: z.array(z.strictObject({ level: count.min(1), name: id })),
      }),
    )
    .min(1),
  checkHours: count.min(1),
  pauseDays: count,
  exposedHours: count,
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

export const correspondenceSchema = z.strictObject({
  minDaysBetween: count,
  statementDays: count.min(1),
  /** The first statements have their own text (statement1, statement2, ...). */
  statementVariants: count,
  /** Day on which the log notes the charter world's clock running slow. */
  clockDriftDays: count,
  /** Share of the charter world's fields built at which the log notes the ground running out. */
  fieldsTightPercent: count.max(100),
  /** Houses that write ahead of conquest reviews, and how many days before they begin. */
  conquestNotices: z.array(
    z.strictObject({
      house: id,
      daysBefore: count,
      /** The beat in which this house introduces itself: the notice never comes before it. */
      introducedBy: id.optional(),
    }),
  ),
  /**
   * Every letter id sent outside the story beats, by class (STORY_PLAN.md 1.3). Business letters
   * are always sent at once; flavour letters keep the interval and may be dropped.
   */
  letters: z.record(id, z.enum(['business', 'flavour'])),
  /**
   * The Factor (STORY_PLAN.md 9): how many surnames the list in the locale has, the charter day
   * their relief falls due, and how long after a total loss they write.
   */
  factor: z.strictObject({ names: count.min(1), reliefDay: count, fleetLostDelayHours: count }),
  /** Research a Chair notices: one business letter the first time a level is completed (P28). */
  researchNotices: z.array(
    z.strictObject({ research: id, level: count.min(1), house: id, letter: id }),
  ),
  /** The story layer (step 7a): beats in the order of the beat table, sent once per save. */
  story: z.strictObject({
    /** A beat that waits is delivered no sooner than this after the last one. */
    spacingHours: count,
    /** The return shown in statements: this many days of empire production, as value. */
    returnDays: count,
    /** From this day, about one instrument entry in this many takes two numbers. */
    logSkip: z.strictObject({ fromDay: count, oneIn: count.min(2) }),
    /** Act 3 begins by this day even without a broken yard. */
    act3FallbackDay: count,
    /** Act 5 begins this many days after the first strikes day even without a strike. */
    act5AfterFirstStrikesDays: count,
    /** The second Chair introduces itself at least this many days before its review notice. */
    introBeforeNoticeDays: count,
    beats: z.array(
      z.strictObject({
        id,
        /** "log" for the instruments, a house id, or "assay". */
        sender: id,
        /** "action": answers something the player did, sent at once. "day": waits for the day. */
        trigger: z.enum(['action', 'day']),
        day: count.optional(),
        /** Open items this beat opens and closes, by number. */
        opens: z.array(count.min(1)).default([]),
        closes: z.array(count.min(1)).default([]),
        /** Terms this beat uses for the first time. */
        terms: z.array(id).default([]),
      }),
    ),
    /** Records won at house colonies, by colony name, and the open items each closes or opens. */
    records: z.array(
      z.strictObject({
        id,
        opens: z.array(count.min(1)).default([]),
        closes: z.array(count.min(1)).default([]),
        /** A record that puts every holding of this house on the map. */
        reveals: id.optional(),
        /** Records that must be held for the full text; before, a neutral one (QUESTIONS 123). */
        fullAfter: z.array(id).default([]),
      }),
    ),
    /**
     * Reveal rules (STORY.md Part 2): locked words, what unlocks each, what an unlock implies, and
     * per text key that uses a locked word, the unlocks it is shown behind ("plain" for an ordinary
     * sense of the word). The content check enforces it. Sealed.
     */
    reveal: z.strictObject({
      words: z.array(z.strictObject({ id, pattern: z.string().min(1), unlock: z.string() })),
      implies: z.record(z.string(), z.array(z.string())),
      keys: z.record(z.string(), z.array(z.string()).min(1)),
      /** Keys that break the rules for a known, recorded reason: reported, not failed. */
      waived: z.record(z.string(), z.string().min(1)).default({}),
    }),
    /** Light Wells: fuel burned per tonne of ore thawed, for the figure after Proof (S10). */
    lightWell: z.strictObject({ fuelPerTonne: count.min(1) }),
    /** Proof: research time credited, in hours. */
    proofCreditHours: count,
    /**
     * Seam Studies writes findings (STORY_PLAN.md 7.3, P24): one log entry per completed level, up
     * to `count`. From `fileFromLevel` on each has a second text, used once Proof is held.
     */
    findings: z.strictObject({ field: id, count: count, fileFromLevel: count.min(1) }),
    /** Seal: the share of tribute the Lambda Chair still asks. */
    sealTributeShare: decimal,
    /** The meeting (CAMPAIGN.md section 6). */
    meeting: z.strictObject({
      afterYardBrokenHours: count,
      floorDay: count,
      fuelDays: decimal,
      minFuel: count,
      /** Where the meeting point is drawn, and where breakers are set back after it. */
      region: count.min(1),
      breakerRegion: count.min(1),
    }),
  }),
});
export type Correspondence = z.infer<typeof correspondenceSchema>;

export const localeSchema = z.record(z.string(), z.string().trim().min(1));

const stillComposition = z.record(id, decimal);

/** The third opponent (CAMPAIGN.md section 7). Its units are not buildable. */
export const vigilSchema = z.strictObject({
  coldContactBeforeConquestDays: count,
  worldEventsAfterConquestDays: count,
  firstConvoyLostAfterConquestDays: count,
  worldEventEveryDays: count.min(1),
  yardEmptyDays: count.min(1),
  convoyPauseDays: count.min(1),
  checkHours: count.min(1),
  reviewHoursBefore: count,
  stageRampDays: count.min(1),
  stageFactorStart: decimal,
  stageFactorEnd: decimal,
  strikeShareOfGathered: decimal,
  stillLineMin: count,
  warningFloorHours: count.min(10),
  secondNoteHours: count,
  units: z.array(
    z.strictObject({
      id,
      class: z.enum(['light', 'medium', 'heavy', 'capital']),
      value: count.min(1),
      heatOutput: count,
      heatCapacity: count.min(1),
      cooling: count,
    }),
  ),
  compositions: z.strictObject({
    strikes: stillComposition,
    commitmentEarly: stillComposition,
    commitmentLate: stillComposition,
  }),
  /** The finale phase (CAMPAIGN.md section 8). */
  commitment: z.strictObject({
    stepHours: count.min(1),
    steps: count.min(1),
    stillLineDropPerStep: decimal,
    stageFactorPerStep: decimal,
    shortPauseFromStep: count,
    shortPauseHours: count,
    lateCompositionFromStep: count,
    /** Convoys keep away from this region during the Commitment. */
    faceRegion: count.min(1),
  }),
  /** The last operations (CAMPAIGN.md section 9). Warnings never below 12 hours. */
  operations: z.strictObject({
    warningHours: count.min(12),
    retryHours: count.min(1),
    capSecondShare: decimal,
    /** Raise the anchors: the strike's size by attempt, the last one repeating. */
    raiseShares: z.array(decimal).min(1),
    floorValue: decimal,
    floorSensors: count,
  }),
  /** The rules of the Seam after an ending (CAMPAIGN.md section 11). */
  sandbox: z.strictObject({
    capShipCostPercent: count,
    raiseProductionPercent: count,
    sailProductionPercent: count,
    sailPayoutDays: count,
    sailPayoutSplit: z.strictObject({ metal: decimal, crystal: decimal, fuel: decimal }),
    quenchStrength: decimal,
    raiseQuenchPauseDays: count,
    capBreakerStrength: decimal,
    sailBreakerStrength: decimal,
    sailFasterRaidsRegion: count.min(1),
    sailRaidPauseShare: decimal,
    /** Quiet Seam: the Light Wells relit as plain burners, output changed by this percent (S10). */
    capWellOutputPercent: z.number().int().min(-100),
  }),
});
export type Vigil = z.infer<typeof vigilSchema>;
