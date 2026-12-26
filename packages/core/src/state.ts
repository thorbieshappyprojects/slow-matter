import type { ResourceId } from '@slow-matter/content';

export type UnitCounts = Record<string, number>;

/** Integer seconds since the save was created. */
export type GameTime = number;
export type PlanetId = string;
export type ResourceAmounts = Record<ResourceId, number>;

/** Current on-disk schema. The supported range starts in saveMigrations.ts. */
export const SCHEMA_VERSION = 102;

export interface Coordinates {
  system: number;
  slot: number;
}

/**
 * A stockpile as a segment (ARCHITECTURE.md section 9):
 * Free inventory adds whole production units less the collection share, up to capacity.
 * Transfers above capacity stay available. See stock.ts for the split and its inverse.
 * Rewritten only at events and commands, never because time passed.
 */
export interface Stock {
  amount: number;
  since: GameTime;
  ratePerHour: number;
  capacity: number;
  /** Running total of losses from exposed cargo on this planet. */
  cargoLost?: number;
  /** Ore committed to collection, outside free inventory. Fraction is in hundredths. */
  reserve?: { saved: number; target: number; percent: number; fraction: number };
}

export interface QueueItem {
  id: string;
  building: string;
  /** The level this item will reach. */
  level: number;
  /** Taken when queued if the stock covers it, otherwise when the item reaches the head and can be afforded. */
  cost: ResourceAmounts;
  paid: boolean;
  startedAt: GameTime | null;
  endsAt: GameTime | null;
  /** Payment place after a move in the queue; absent means the id's number. */
  seq?: number;
}

export interface Planet {
  id: PlanetId;
  homeworld: boolean;
  /** A name the player gave it, or null for the default. */
  name: string | null;
  /** Locale key of the default name, or null to show the coordinates. */
  nameKey: string | null;
  system: number;
  slot: number;
  /** Building fields, including any trait bonus. Terraformer fields are added on top. */
  fields: number;
  trait: string | null;
  buildings: Record<string, number>;
  stocks: Record<ResourceId, Stock>;
  /** The head is the item under construction. One item at a time per planet. */
  queue: QueueItem[];
  /** Ships stationed here. They defend the planet. */
  ships: UnitCounts;
  defences: UnitCounts;
  /** Ship and defence orders, worked in sequence. */
  shipyard: ShipyardOrder[];
  /** Fusion output in per mille while the fuel stock is empty, or null for full output. */
  fusionThrottle: number | null;
  /** Hired from convoys. They defend this planet only and leave at `leaveAt`. */
  mercenaries: MercenaryGroup[];
  /** When the anchor was set: 0 for the homeworld. */
  foundedAt: GameTime;
  /** A solar flare runs until then (STORY_PLAN.md 10.5). */
  flareUntil?: GameTime;
  /** Held by a house: the anchor is dark until retaken. */
  occupation: Occupation | null;
  /**
   * The Accumulator's charge (2026-12-14), in energy-hours: a segment like a stock. It fills from
   * surplus energy and covers a shortfall until empty. Absent without an Accumulator.
   */
  energyStore?: { amount: number; since: GameTime; ratePerHour: number; capacity: number };
  /**
   * A House planet taken by Occupy and kept as it was (2026-12-11): the House it was taken from. It
   * needs no outpost place, nothing is built there, and its mines run as taken. `developHolding`
   * makes it an outpost when a place is free. Absent on outposts, the seats included.
   */
  holding?: string;
  /** The House this planet was taken from, outposts included. Its war goes for it first. */
  takenFrom?: string;
  /** Metal and crystal mined here since founding, counted as the stock settles. */
  mined?: { metal: number; crystal: number };
  /** The load packed for the next collection, from the manifest until pickup. */
  pad?: { metal: number; crystal: number };
  /** Events (wave 9): crews sheltered through a flare, a coolant leak, an evacuation's extra hands. */
  flareShelter?: boolean;
  leakUntil?: GameTime;
  boostUntil?: GameTime;
}

export interface Occupation {
  house: string;
  since: GameTime;
  /** The conquest fleet's survivors. The garrison grows from these. */
  original: UnitCounts;
  /** Garrison losses to failed retakes. */
  lost: UnitCounts;
}

export interface HouseColony {
  id: string;
  house: string;
  level: number;
  /** Locale key of its fixed name. */
  nameKey: string;
  system: number;
  slot: number;
  ships: UnitCounts;
  defences: UnitCounts;
  stock: ResourceAmounts;
  /** Set after a raid; the colony refits to full strength later. */
  raidedAt: GameTime | null;
}

/** What a House objects to at an outpost (wave 5). */
/**
 * Why a House moves on a world. `retake`: an outpost the founder took from it. `war`: any world,
 * in the war a capture starts (HouseWar).
 */
export type Demand =
  'warships' | 'fuelSales' | 'charterBroken' | 'collectionDefault' | 'lastStand' | 'retake' | 'war';

/**
 * A capture is war with that House (GAME_DESIGN.md, House colonies). Counts run over the whole
 * game: a second capture raises the goal, and the worlds already taken count toward it.
 */
/**
 * How the story ends. `charterWorldLost`: a rival House took the charter world, and the game is
 * lost at once (2026-12-12). Lambda taking it goes through the forced sale.
 */
export type Ending = 'independent' | 'forcedSale' | 'charterWorldLost' | 'returned';

export interface HouseWar {
  /** House planets the founder has taken. */
  captured: number;
  /** The founder's worlds the House has taken since the first capture. */
  taken: number;
  /** Resolution of the single attempt to retake a lost House's last base. */
  finalOutcome?: 'regrouped' | 'exiled';
  /** First capture of this war. Further losses never postpone the response. */
  since: GameTime;
  /** The House has taken what it meant to and stopped, until the next capture. */
  ended: boolean;
}

export interface HouseRecord {
  expedition?: 'away' | 'spent' | 'recalled';
  id: string;
  /** Per outpost: the activity the last demand answered, and whether it stopped since. */
  demands: Record<PlanetId, { value: number; stopped: boolean }>;
  /** When its scouts last reported a sighting that drew a strike. */
  lastSightingAt: GameTime | null;
  lastConquestEnd: GameTime | null;
  /** Raided or robbed of a colony: conquest checks ignore the pause until then. */
  hostileUntil: GameTime;
  /** Planet id to the time the planet is safe from this house after tribute. */
  safeUntil: Record<PlanetId, GameTime>;
  /** Absent until the founder first takes one of its planets. */
  war?: HouseWar;
}

export interface HouseState {
  houses: Record<string, HouseRecord>;
  colonies: Record<string, HouseColony>;
}

export interface MercenaryGroup {
  id: string;
  ships: UnitCounts;
  leaveAt: GameTime;
}

/**
 * Forge and Registry, the two places the campaign is won at, by the holding's fixed name. Held, they
 * do not count toward the outpost limit.
 */
export function seatOf(nameKey: string | null): 'registry' | 'forge' | null {
  if (nameKey === 'houseColony.registry') return 'registry';
  if (nameKey === 'houseColony.forge') return 'forge';
  return null;
}

export function isUnpaid(item: { paid: boolean }): boolean {
  return !item.paid;
}

/** A segment of work. One second at full speed completes 1000 units of work. */
export interface WorkClock {
  baseSeconds: number;
  remaining: number;
  since: GameTime;
  rate: number;
}

export interface ShipyardOrder {
  id: string;
  unit: string;
  kind: 'ship' | 'defence';
  total: number;
  built: number;
  unitCost: ResourceAmounts;
  /** False while it waits for the stock to cover the whole order. Paid when it is reached. */
  paid: boolean;
  /** Duration of one whole unit at the current power level. */
  unitSeconds: number | null;
  work?: WorkClock;
  /** Payment place after a move in the queue; absent means the id's number. */
  seq?: number;
  nextAt: GameTime | null;
}

export interface ResearchItem {
  id: string;
  research: string;
  level: number;
  cost: ResourceAmounts;
  /** Where it was started: its lab sets the speed and it paid the cost. */
  planetId: PlanetId;
  /** False while it waits in the queue for the stock to cover it. Paid when it is reached. */
  paid: boolean;
  startedAt: GameTime | null;
  endsAt: GameTime | null;
  work?: WorkClock;
  /** Payment place after a move in the queue; absent means the id's number. */
  seq?: number;
}

export const MISSIONS = [
  'transport',
  'station',
  'colonise',
  'probe',
  'raid',
  'salvage',
  'deliver',
  'occupy',
  'export',
  'collect',
] as const;
export type Mission = (typeof MISSIONS)[number];

export interface Fleet {
  contractId?: string;
  id: string;
  mission: Mission;
  origin: PlanetId;
  target: Coordinates;
  ships: UnitCounts;
  cargo: ResourceAmounts;
  throttle: number;
  departAt: GameTime;
  arriveAt: GameTime;
  returnAt: GameTime | null;
  /** "docked": a trade route's shuttle waiting at its origin for something to carry. */
  phase: 'outbound' | 'returning' | 'docked';
  /** Launched at an uncharted system. Its survey path stays centred on the star after discovery. */
  survey?: boolean;
  /** Set on a trade route's shuttle: it flies transport round trips until the route ends. */
  route?: TradeRoute;
  /** Set on an export: the buyer and how it pays (wave 6). */
  export?: ExportOrder;
}

export interface ExportOrder {
  /** Offer dates identify the terms in force at departure. */
  terms?: Record<string, number>;
  buyer: 'lambda' | 'independent';
  /** Orrel's passage paid (in notes since 2.1): Orrel lets it through. */
  passagePaid: boolean;
  passageCost: number;
  quotedNet: number;
  /** Dispatched while the founder held Forge and Registry: the shipment that can win (wave 7). */
  whileHeld: boolean;
  /** Carries Mara's lot eighteen as well (wave 8). */
  lot?: boolean;
  /** Allied ships riding with this export under a pact (3.0): they fight, then go home. */
  escort?: UnitCounts;
  /** Sails in Orrel's convoy: Orrel's patrols let it through. */
  convoy?: boolean;
}

/** Numeric consequences at the moment of a choice, also used to preview it. */
export interface DecisionEffect {
  transfer?: { planetId: PlanetId; amounts: ResourceAmounts };
  debris?: Debris;
  charge?: number;
  lost?: UnitCounts;
  delay?: number;
  arrival?: GameTime;
}

/** An event in the Seam waiting for the founder's answer (wave 9). */
export interface Decision {
  id: string;
  event: string;
  planetId: PlanetId | null;
  target: Coordinates | null;
  fleetId: string | null;
  /** A figure the event shows, such as a cap or a find. */
  amount: number;
  offeredAt: GameTime;
  deadline: GameTime;
  /** A timed event keeps the answer until its moment. */
  chosen: string | null;
}

/** The campaign (waves 6 and 7): the break with Lambda, exports, milestones and the ending. */
export interface EarthTrip {
  id: string;
  kind: 'trade' | 'return' | 'rescue';
  origin: string;
  bulk: boolean;
  depart: number;
  arrival: number;
  back: number;
  metal: number;
  crystal: number;
  fuel: number;
  notes: number;
  phase: 'outbound' | 'returning' | 'waiting';
}
export interface CampaignState {
  earth?: EarthTrip;
  returnedByShip?: boolean;
  testSite?: {
    planetId: string;
    at: number;
    inspection: number;
    source?: string;
    observed?: number;
  };
  rescue?: {
    status: 'distress' | 'flagship' | 'assay' | 'safe';
    deadline: number;
    arrive?: number;
  };
  firstRoyalty?: number;
  brokeAt: GameTime | null;
  exports: number;
  independentExports: number;
  /** Aim milestones reached, by id. */
  milestones: string[];
  /** A Shipyard has stood on one of the founder's worlds: from then on a forced sale is possible. */
  hadShipyard: boolean;
  /** The forced sale is pending: both conditions hold, and the relief window runs until then. */
  saleDueAt: GameTime | null;
  ending: { kind: Ending; at: GameTime; house?: string; independentAt?: GameTime } | null;
  /** House pacts after the sponsor break (pacts.ts, 3.0), by House. */
  pacts: Record<string, Pact>;
  /** The Assay guarantee and the first charter (founding.ts, 3.0). */
  founding?: Founding;
  /** The founder's House, registered when a crew accepts the first charter. */
  houseName?: string;
  /** Records and achievements (records.ts). */
  records: RecordsState;
}

/**
 * A House's offer after the sponsor break and what became of it (docs/story/HOUSE_PACTS.md). A pact
 * cites the founder's dealings; a ceasefire answers a war; a job is offered to a stranger.
 */
export interface Pact {
  house: string;
  kind: 'pact' | 'ceasefire' | 'job';
  status: 'coming' | 'offered' | 'active' | 'fulfilled' | 'declined' | 'expired' | 'breached';
  /** The courier with the offer arrives; then the founder has until `deadline` to answer. */
  arrivesAt: GameTime;
  deadline: GameTime;
  /** The dealing the offer cites. */
  evidence?: string;
  /** Quench and Vale: independent exports still owing their share. */
  loadsLeft?: number;
  /** Quench: the loaned escort has sailed its one run. Vale: the tanker has met its one run. */
  spent?: boolean;
  /** Orrel: the convoy sails only if an export is dispatched before this. */
  windowEnds?: GameTime;
  /** Ceasefire: the notes the terms ask. */
  price?: number;
}

/** From the crew's first request to the founder's House (founding.ts). */
export interface Founding {
  stage:
    | 'expired'
    | 'guaranteeOffered'
    | 'guaranteeActive'
    | 'honoured'
    | 'defaulted'
    | 'charterSent'
    | 'founded';
  /** The crew's site, the goods and how much, for the guaranteed run. */
  site: Coordinates;
  resource: ResourceId;
  amount: number;
  /** The value the Assay reserves and the fee it takes. */
  covered: number;
  fee: number;
  deadline: GameTime;
  /** Independent exports when the request came: a new request needs one more after a default. */
  exportsAt: number;
  houseName?: string;
}

/** What the Scores page can show: running maximums and achievements earned (records.ts). */
export interface RecordsState {
  /** When the first flagship stood. */
  flagshipAt: GameTime | null;
  /** The most worlds held at once. */
  maxWorlds: number;
  /** The highest output of metal, crystal and fuel together, per day. */
  maxOutputPerDay: number;
  /** Highest net earnings since independence. */
  bestFortune?: number;
  /** The largest export delivered: metal and crystal sold. */
  largestExport: number;
  /** Breaker raids beaten off. */
  raidsBeaten: number;
  /** House takeovers beaten off. */
  takeoversBeaten: number;
  /** An independent export delivered on Orrel's paid passage. */
  passageDelivered: boolean;
  /** One of the first four collections came up short. */
  shortEarly: boolean;
  /** Achievement id to the time it was earned. */
  earned: Record<string, GameTime>;
}

/** A standing transport between two own planets (GAME_DESIGN.md, trade routes). */
export interface TradeRoute {
  destination: PlanetId;
  /** Per resource, what the origin keeps. Each trip loads what is above it. */
  reserve: ResourceAmounts;
  /** The resources the route carries. */
  carry: ResourceId[];
  trips: number;
  delivered: ResourceAmounts;
  fuelBurned: number;
  startedAt: GameTime;
  /** Set when the route is ending: the shuttle comes home after this trip and stays. */
  stopping: boolean;
}

export type ConquestStage = 'scouts' | 'ultimatum' | 'launched';

export type FleetBand = 'small' | 'medium' | 'large';

export interface HostileFleet {
  id: string;
  kind: 'pirateRaid' | 'conquest';
  /** Conquest only. */
  house: string | null;
  stage: ConquestStage | null;
  /** Conquest only: what calls it off, from the ultimatum on. */
  tribute: ResourceAmounts | null;
  region: number;
  target: PlanetId;
  ships: UnitCounts;
  value: number;
  combatResearch: number;
  launchedAt?: GameTime;
  undetected?: boolean;
  /** Launch time until a signal is received, then time of detection. */
  warnedAt: GameTime;
  arriveAt: GameTime;
  launchStockValue: number;
  /** A takeover's reason: the activity the House objects to. */
  demand?: Demand;
  /** A strike drawn by a Fleet Sighting: the ship value the scout counted. */
  sighting?: number;
}

export interface PirateBase {
  id: string;
  region: number;
  system: number;
  slot: number;
  tier: number;
  generation: number;
  ships: UnitCounts;
  defences: UnitCounts;
  stock: ResourceAmounts;
  destroyedAt: GameTime | null;
  /** When the founder last destroyed Salvagers here: the yard has its full count again a day later. */
  salvagersLostAt?: GameTime;
}

/** Breaker Salvagers on their way to strip the wreck field over one of the founder's planets. */
export interface BreakerSalvage {
  id: string;
  baseId: string;
  /** The yard's generation at launch: a yard destroyed and rebuilt meanwhile does not get them back. */
  generation: number;
  planetId: PlanetId | null;
  target: Coordinates;
  salvagers: number;
  arriveAt: GameTime;
  /** Set once they have loaded: then they are on their way home. */
  returnAt?: GameTime;
}

export interface PirateState {
  bases: Record<string, PirateBase>;
  /** Salvage runs after raids. */
  salvage: Record<string, BreakerSalvage>;
  /** Region number to the time its last raid ended. */
  lastRaid: Record<string, GameTime>;
  destroyed: { region: number; at: GameTime }[];
}

/** Exchange rate shift for one resource in per mille, decaying towards 0 from `since`. */
export interface RateShift {
  permille: number;
  since: GameTime;
}

export interface WarWreck {
  target: Coordinates;
  debris: Debris;
}

export type ConvoyOffer =
  | { id: string; kind: 'wreckChart'; wreck: WarWreck; notes: number }
  | { id: string; kind: 'swap'; sell: ResourceId; buy: ResourceId; max: number }
  | { id: string; kind: 'batch'; unit: string; count: number; cost: ResourceAmounts }
  | { id: string; kind: 'mercenaries'; ships: UnitCounts; cost: ResourceAmounts };

export interface Convoy {
  id: string;
  /** Locale key of the convoy's name. */
  nameKey: string;
  planetId: PlanetId;
  arrivedAt: GameTime;
  leaveAt: GameTime;
  offers: ConvoyOffer[];
  escort: UnitCounts;
  escortResearch: number;
  goods: ResourceAmounts;
}

export interface Contract {
  id: string;
  resource: ResourceId;
  amount: number;
  /** `inNotes`: every second contract pays notes to the account instead (2.1); `amount` is notes. */
  reward: { resource: ResourceId; amount: number; inNotes?: boolean };
  /** The founder's guaranteed supply run for a crew (founding.ts): no reward, the guarantee. */
  guarantee?: boolean;
  /** A free planet in the Seam where the trader waits. */
  target: Coordinates;
  offeredAt: GameTime;
  deadline: GameTime;
}

export interface Pickup {
  id: string;
  planetId: string;
  sell: ResourceId;
  buy: ResourceId | 'notes';
  amount: number;
  initial: number;
  minimum: number;
  posted: number;
  expires: number;
  status: 'posted' | 'matched' | 'accepted' | 'settled' | 'expired' | 'cancelled' | 'failed';
  reason?: 'stock' | 'closed' | 'missed' | 'terms' | 'room' | 'occupied';
  voyage?: {
    id: string;
    carrier: string;
    convoy?: string;
    from: number;
    hold: number;
    inventory: number;
    eta: number;
    receive: number;
    fee: number;
    approved: boolean;
    vale: boolean;
  };
  completed?: number;
}
export interface TraderState {
  pickups: Pickup[];
  /** One field per unsurveyed system at most. Only known fields belong in GameState.debris. */
  unchartedWrecks?: WarWreck[];
  contractCount?: number;
  shifts: Record<ResourceId, RateShift>;
  convoy: Convoy | null;
  contracts: Contract[];
  /** Raiding a convoy multiplies the fee until this time. */
  feeRaisedUntil: GameTime;
  /** and stops convoys until this time. */
  convoysStoppedUntil: GameTime;
}

export interface Debris {
  metal: number;
  crystal: number;
}

export interface ProbeIntel {
  time: GameTime;
  target: Coordinates;
  detail: number;
  stock: ResourceAmounts | null;
  ships: UnitCounts | null;
  defences: UnitCounts | null;
  research: number | null;
  /** Detail 3: a breaker yard's tier or a holding's level. */
  level?: number | null;
}

interface EventBase {
  time: GameTime;
  seq: number;
}

export type ScheduledEvent = EventBase &
  (
    | { kind: 'buildComplete'; planetId: PlanetId; itemId: string }
    | { kind: 'researchComplete'; itemId: string }
    | { kind: 'unitBuilt'; planetId: PlanetId; orderId: string }
    | { kind: 'fleetArrive'; fleetId: string }
    | { kind: 'fleetReturn'; fleetId: string }
    | {
        kind:
          | 'earthArrive'
          | 'earthReturn'
          | 'driveInspection'
          | 'distress'
          | 'rescueDeadline'
          | 'passageArrive';
      }
    | { kind: 'pickup'; order: string; step: 'match' | 'visit' | 'expire' }
    | { kind: 'cargoLoss'; planetId: PlanetId; resource: ResourceId }
    | { kind: 'fuelDepleted'; planetId: PlanetId }
    | { kind: 'energyStoreEmpty'; planetId: PlanetId }
    | { kind: 'pirateCheck'; region: number }
    | { kind: 'raidDetection'; hostileId: string }
    | { kind: 'hostileReview'; hostileId: string }
    | { kind: 'hostileArrive'; hostileId: string }
    | { kind: 'baseRespawn'; baseId: string }
    /** Breaker Salvagers reach the wrecks over a planet, or get home. */
    | { kind: 'mineSalvage'; target: Coordinates }
    | { kind: 'breakerSalvageArrive'; runId: string }
    | { kind: 'breakerSalvageHome'; runId: string }
    | { kind: 'convoyArrive' }
    | { kind: 'convoyLeave'; convoyId: string }
    | { kind: 'contractOffer' }
    | { kind: 'contractExpire'; contractId: string }
    | { kind: 'mercenariesLeave'; planetId: PlanetId; groupId: string }
    | { kind: 'conquestStage'; hostileId: string; stage: 'ultimatum' | 'launched' }
    | { kind: 'colonyRefit'; colonyId: string }
    /** A House moves to take back an outpost the founder captured from it. */
    | { kind: 'houseRetake'; house: string; planetId: PlanetId }
    /** A solar flare starts somewhere (STORY_PLAN.md 10.5), and ends at one planet. */
    | { kind: 'solarFlare' }
    | { kind: 'solarFlareEnd'; planetId: PlanetId }
    /** The Quench Chair answers an attack on its holding (STORY_PLAN.md 10.1). */
    | { kind: 'quenchAnswer'; planetId: PlanetId; house?: string }
    | { kind: 'houseCheck'; house: string }
    | { kind: 'sample' }
    /** The planet's stock now covers an unpaid head: of its build queue, or of the research queue. */
    | { kind: 'queueAffordable'; planetId: PlanetId }
    | { kind: 'routeDepart'; fleetId: string }
    /** The weekly collection: the manifest a day ahead, then the pickup. */
    | { kind: 'collectionManifest' }
    | { kind: 'collectionWarning' }
    /** A House meets an export in flight (wave 6). */
    | { kind: 'interception'; fleetId: string; house: string }
    /** The forced sale's relief window ends (wave 7). */
    | { kind: 'forcedSale' }
    /** Events in the Seam (wave 9): the next one comes due, or a decision's deadline. */
    | { kind: 'seamEvent' }
    | { kind: 'decisionDue'; decisionId: string }
    | { kind: 'collectionPickup' }
    | { kind: 'licenceArrives'; research: string }
    | { kind: 'pactCourier' }
    | { kind: 'guaranteeDeadline' }
    | { kind: 'crewAnswer' }
    | { kind: 'crewRoyalty' }
    | { kind: 'pactDeadline'; house: string }
  );

export type EventKind = ScheduledEvent['kind'];
export type EventOf<K extends EventKind> = Extract<ScheduledEvent, { kind: K }>;

export interface BattleSide {
  owner: 'player' | 'pirates' | 'traders' | 'house';
  start: UnitCounts;
  lost: UnitCounts;
  research: number;
}

interface ReportBase {
  id: string;
  time: GameTime;
}

export type Report = ReportBase &
  (
    | { kind: 'buildComplete'; planetId: PlanetId; building: string; level: number }
    | { kind: 'researchComplete'; research: string; level: number }
    | {
        kind: 'collected';
        target: Coordinates;
        cargo: ResourceAmounts;
        ships: UnitCounts;
      }
    | { kind: 'licenceArrived'; research: string; level: number; house: string }
    | { kind: 'houseFounded'; house: string }
    | { kind: 'unitsBuilt'; planetId: PlanetId; unit: string; count: number }
    | {
        kind: 'fleetArrived';
        mission: Mission;
        target: Coordinates;
        ships: UnitCounts;
        cargo: ResourceAmounts;
      }
    | {
        kind: 'fleetReturned';
        mission: Mission;
        planetId: PlanetId;
        ships: UnitCounts;
        cargo: ResourceAmounts;
      }
    | { kind: 'systemSurveyed'; system: number }
    | ({ kind: 'warWreck' } & WarWreck)
    | { kind: 'probeReport'; intel: ProbeIntel }
    | {
        stationed?: boolean;
        /** Export patrol outcome, independent of surviving allied escorts. */
        interception?: { house: string; fleetId: string; taken: boolean; returning: boolean };
        strikeBy?: string;
        hostileId?: string;
        kind: 'battle';
        /** A stock raid commissioned by a House. */
        bondedBy?: string;
        location: Coordinates;
        planetId: PlanetId | null;
        attacker: BattleSide;
        defender: BattleSide;
        outcome: 'attacker' | 'defender' | 'draw';
        rounds: number;
        loot: ResourceAmounts;
        debris: Debris;
        rebuilt: UnitCounts;
        baseDestroyed: boolean;
        collateral?: { building: string; level: number };
      }
    | {
        kind: 'raidWarning';
        hostileId: string;
        planetId: PlanetId;
        arriveAt: GameTime;
        ships: UnitCounts | null;
        band?: FleetBand | null;
        size?: number | null;
        types?: string[] | null;
        /** A raid carried under a House's bond: its answer to an attack. Absent otherwise. */
        house?: string | null;
        /** A House strike drawn by a Fleet Sighting. */
        sighting?: boolean;
      }
    /** A solar flare: the planet's Solar Arrays run low until then. */
    | {
        kind: 'solarFlare';
        planetId: PlanetId;
        until: GameTime;
        sheltered: boolean;
        arrayLevel: number;
        levelLost: boolean;
        solarPercent: number;
      }
    | { kind: 'raidCalledOff'; planetId: PlanetId; hostileId?: string; strikeBy?: string }
    | { kind: 'salvaged'; target: Coordinates; collected: Debris }
    /** A Sensor Array saw breaker Salvagers leave for the wrecks over a planet. */
    | { kind: 'salvageSighted'; planetId: PlanetId; salvagers: number; arriveAt: GameTime }
    /** Breaker Salvagers reached the wrecks over a planet: what they took, nothing if it was gone. */
    | { kind: 'wreckStripped'; planetId: PlanetId; target: Coordinates; taken: Debris }
    | {
        kind: 'fleetSighting';
        house: string;
        planetId: PlanetId;
        observedAt: GameTime;
        value: number;
      }
    | {
        kind: 'collectionManifest';
        period: number;
        pickupAt: GameTime;
        lines: CollectionLine[];
        /** Notes set aside from the account (2.1). */
        notes?: number;
        /** Ore the pads still lack at Lambda's credit price (2.1). */
        short?: { metal: number; crystal: number };
      }
    | { kind: 'saleWarning'; house: string; at: GameTime }
    | { kind: 'saleCancelled' }
    | {
        kind: 'decisionOffered';
        decisionId: string;
        event: string;
        planetId: PlanetId | null;
        target: Coordinates | null;
        deadline: GameTime;
        amount: number;
      }
    | {
        kind: 'decisionMade';
        event: string;
        choice: string;
        planetId: PlanetId | null;
        decisionId?: string;
        target?: Coordinates | null;
        amount?: number;
        deadline?: GameTime;
        automatic?: boolean;
        fleetId?: string | null;
        effect?: DecisionEffect;
      }
    | {
        kind: 'campaignEnded';
        ending: Ending;
        house: string | null;
        shipment?: { metal: number; crystal: number; notes: number; treaty: boolean };
      }
    | {
        kind: 'exportSold';
        buyer: 'lambda' | 'independent';
        sold: ResourceAmounts;
        proceeds: number;
        lot: boolean;
        /** The founder's freight fee for Mara's lot, in notes (2.1). */
        freightFee?: number;
        settlement: {
          quench: number;
          vale: number;
          passage: number;
          net: number;
          quoted: number;
        };
      }
    | {
        kind: 'collectionReceipt';
        period: number;
        lines: CollectionLine[];
        royaltyValue: number;
        loanValue: number;
        principal: number;
        carried: number;
        arrears: number;
      }
    | {
        kind: 'colonyFounded';
        planetId: PlanetId;
        find: ResourceAmounts;
        /** What the broken-down Colony Ship gave. */
        landed: ResourceAmounts;
        /** The cargo the fleet unloaded. */
        cargo: ResourceAmounts;
      }
    | { kind: 'coloniseFailed'; target: Coordinates; reason: 'occupied' | 'colonyLimit' }
    | {
        kind: 'convoyArrived';
        planetId: PlanetId;
        leaveAt: GameTime;
        offers: number;
        wreckChart?: boolean;
        /** Locale key of the convoy's name. */
        convoy: string;
      }
    | { kind: 'contractOffered'; contract: Contract }
    | { kind: 'contractFulfilled'; contract: Contract }
    | { kind: 'contractMissed'; target: Coordinates }
    | { kind: 'mercenariesLeft'; planetId: PlanetId; ships: UnitCounts }
    | {
        kind: 'routeEnded';
        origin: PlanetId;
        destination: PlanetId;
        reason: 'ended' | 'destinationLost' | 'originLost';
        trips: number;
        delivered: ResourceAmounts;
        fuelBurned: number;
      }
    | {
        kind: 'conquestScouts';
        hostileId: string;
        house: string;
        planetId: PlanetId;
        arriveAt: GameTime;
      }
    | {
        kind: 'conquestUltimatum';
        hostileId: string;
        house: string;
        planetId: PlanetId;
        tribute: ResourceAmounts;
      }
    | {
        kind: 'conquestLaunched';
        lastStand?: boolean;
        recovery?: boolean;
        hostileId: string;
        house: string;
        planetId: PlanetId;
        arriveAt: GameTime;
        tribute: ResourceAmounts;
      }
    | {
        kind: 'conquestStoodDown';
        house: string;
        planetId: PlanetId;
        reason: 'defended' | 'tribute' | 'withdrawn';
      }
    | { kind: 'planetOccupied'; house: string; planetId: PlanetId }
    | { kind: 'planetRetaken'; planetId: PlanetId }
    | {
        kind: 'colonyCaptured';
        house: string;
        planetId: PlanetId;
        level: number;
        /** Worlds the House means to take in its war; null: no end. Absent: no war (Lambda). */
        goal?: number | null;
      }
    | { exile?: boolean; kind: 'houseWarEnded'; house: string; taken: number }
    | {
        kind: 'letter';
        /** A house id, or "assay". */
        sender: string;
        /** Locale key suffix: letter.<sender>.<letter>. */
        letter: string;
        planetId: PlanetId | null;
        target: Coordinates | null;
        period: number | null;
        /** A number the text shows. */
        figure?: number | null;
        /** A second line from the same sender: a locale key suffix. */
        extra?: string | null;
        /** A second number the text shows. */
        figure2?: number | null;
      }
  );

export type ReportKind = Report['kind'];

export type Guidance = 'low' | 'medium' | 'high';
export interface GameSettings {
  guidance: Guidance;
  lessons: Record<string, 'seen' | 'skipped' | 'done'>;
  difficulty: string;
  gameSpeed: string;
  /** Pause is a freeze: game time does not advance and only `unpause` is accepted. */
  paused: boolean;
  /**
   * Test builds only (Admin page): new buildings, research and shipyard orders cost nothing and
   * take the minimum time. Such a game is never published to the Scores page.
   */
  testInstant?: boolean;
  /** Test assistance remains part of this game even after switching it off. */
  assisted?: boolean;
}

export interface ResearchState {
  levels: Record<string, number>;
  /** One research at a time for the whole empire. The head is under way. */
  queue: ResearchItem[];
}

/** Plain JSON data only: no undefined, Map, Date, or class instances. A save is this object. */
export interface GameState {
  schemaVersion: number;
  seed: number;
  /** Map generation version (STORY_PLAN.md 10.4, 10.6): see map.ts. */
  mapVersion: number;
  time: GameTime;
  nextEventSeq: number;
  /** Counter for queue item and report ids. */
  nextId: number;
  /** Ordered by (time, seq). */
  events: ScheduledEvent[];
  rngCounters: Record<string, number>;
  planets: Record<PlanetId, Planet>;
  research: ResearchState;
  inbox: Report[];
  settings: GameSettings;
  fleets: Record<string, Fleet>;
  hostiles: Record<string, HostileFleet>;
  /** Surveyed systems, ascending. */
  discovered: number[];
  pirates: PirateState;
  /** Keyed by coordinates, "system:slot". */
  debris: Record<string, Debris>;
  intel: Record<string, ProbeIntel>;
  traders: TraderState;
  houses: HouseState;
  correspondence: CorrespondenceState;
  /** The charter's loan, royalty and weekly collections (wave 4). */
  charter: CharterState;
  campaign: CampaignState;
  /** Open decisions from events in the Seam (wave 9). */
  decisions: Record<string, Decision>;
  /** How many default colony names have been used. */
  colonyNamesUsed: string[];
  /** Recent production samples, oldest first, for the dashboard. */
  history: HistorySample[];
  /** The founder's account at the Assay. */
  account: AccountState;
}

/** One entry on the Assay account: what was paid in or out, and why. */
export interface Receipt {
  order?: string;
  id: string;
  time: GameTime;
  kind:
    | 'advance'
    | 'export'
    | 'freight'
    | 'licence'
    | 'passage'
    | 'collection'
    | 'released'
    | 'service'
    | 'import'
    | 'ships'
    | 'contract'
    | 'guarantee'
    | 'charter'
    | 'broker'
    | 'earth'
    | 'rescue'
    | 'royalty';
  /** Notes in (positive) or out (negative). */
  notes: number;
  /** Export: the buyer. Licence: the House. */
  party?: string;
  /** Export: metal and crystal sold. */
  sold?: { metal: number; crystal: number };
  /** Licence: the research and level. */
  research?: string;
  level?: number;
}

/** A research licence bought from a House: one level, delivered, used once when it starts. */
export interface Licence {
  house: string;
  level: number;
  /** When the designs reach the lab; null once delivered. */
  arrivesAt: GameTime | null;
}

/** A House's conduct the founder can be credited with later (House pacts, recorded from 2.1). */
export interface Evidence {
  house: string;
  action: 'passagePaid' | 'demandMet' | 'evacuationAided' | 'siteCaptured' | 'exportDelivered';
  time: GameTime;
  target?: Coordinates;
}

export interface AccountState {
  notes: number;
  /** Lifetime eligible earnings (Fortune): sales, freight fees, contracts, less imports. */
  earned: number;
  /** Newest first, capped at `notes.json` receiptsKept. */
  receipts: Receipt[];
  /** Research id to its licence. */
  licences: Record<string, Licence>;
  /** Notes held by the Assay against a guarantee or a passage promise: not spendable. */
  reserved?: number;
  /** Bought and waiting to be collected: imports at the exit, Quench ships at Forge (2.1). */
  waiting?: { imports: ResourceAmounts; ships: UnitCounts };
  evidence: Evidence[];
}

/** Per resource in RESOURCES order: metal, crystal, fuel. Arrays keep the save small. */
export type Triple = [number, number, number];

export interface PlanetSample {
  stock: Triple;
  rate: Triple;
  /** Rate with enough energy. */
  potential: Triple;
  capacity: Triple;
  /** Supply, demand. */
  energy: [number, number];
}

export interface HistorySample {
  time: GameTime;
  planets: Record<string, PlanetSample>;
}

type Pair = { metal: number; crystal: number };

/** One world's line of a collection: due (royalty, loan) and what its pad holds or paid. */
export interface CollectionLine {
  planetId: PlanetId;
  royalty: Pair;
  loan: Pair;
  /** On a manifest: what was loaded on the pad. On a receipt: what was left short. */
  loaded: Pair;
}

export interface CharterState {
  /** One personal fare. */
  fare: 'conditional' | 'earned' | 'forfeited' | 'redeemed';
  /** Good; suspended after two short pickups until the arrears are paid; broken with Lambda. */
  standing: 'good' | 'suspended' | 'broken';
  /** Cash included in the original loan, retained when the ledger rolls over. */
  startingNotes?: number;
  /** Loan value still owed, at the signing prices. */
  principal: number;
  /** Pickups so far. */
  period: number;
  manifest: {
    at: GameTime;
    pickupAt: GameTime;
    lines: CollectionLine[];
    /** Notes set aside from the account for this collection (2.1); settled at pickup. */
    notes?: { royalty: number; loan: number };
  } | null;
  /** Pay collections from the Assay account first (2.1). Absent means yes. */
  payFromNotes?: boolean;
  /** Absent uses the ore-credit-adjusted share. A manual setting persists across pickups. */
  reservePercent?: number;
  /** One pickup only. */
  fillReserve?: boolean;
  pickupPlanet?: PlanetId;
  refusePickup?: boolean;
  reserveWarned?: 'soon' | 'late';
  /** Left short at the last pickup: due again, once, at the charter world. */
  carried: { royalty: Pair; loan: Pair };
  /** Short twice: paid only by a make-up delivery. */
  arrears: { royalty: Pair; loan: Pair };
  shortStreak: number;
  /** Value delivered so far. */
  delivered: { royalty: number; loan: number };
  /** Per world: royalty and loan shares already claimed from its mining, in units. */
  claimed: Record<PlanetId, { royalty: Pair; loan: Pair }>;
}

export interface CorrespondenceState {
  /** Sender to the time of its last letter. */
  lastSent: Record<string, GameTime>;
  /** One-time occasions already marked. */
  occasions: string[];
}

export function coordKey(c: Coordinates): string {
  return `${String(c.system)}:${String(c.slot)}`;
}
