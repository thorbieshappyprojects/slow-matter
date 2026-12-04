import type { ResourceId } from '@slow-matter/content';

export type UnitCounts = Record<string, number>;

/** Integer seconds since the save was created. */
export type GameTime = number;
export type PlanetId = string;
export type ResourceAmounts = Record<ResourceId, number>;

export const SCHEMA_VERSION = 20;

export interface Coordinates {
  system: number;
  slot: number;
}

/**
 * A stockpile as a segment (ARCHITECTURE.md section 9):
 * amount at t = amount >= capacity ? amount : min(capacity, amount + floor(ratePerHour * (t - since) / 3600)).
 * Rewritten only at events and commands, never because time passed.
 */
export interface Stock {
  amount: number;
  since: GameTime;
  ratePerHour: number;
  capacity: number;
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
  /** Since when the defence has been below the conquest threshold without a break, or null. */
  exposedSince: GameTime | null;
  /** A solar flare runs until then (STORY_PLAN.md 10.5). */
  flareUntil?: GameTime;
  /** Fuel the Light Wells here have burned, kept as a running total (sealed S10). */
  wellFuel?: { perHour: number; since: GameTime; total: number };
  /** Held by a house: the anchor is dark until retaken. */
  occupation: Occupation | null;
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

export interface HouseRecord {
  id: string;
  region: number;
  lastConquestEnd: GameTime | null;
  /** Raided or robbed of a colony: conquest checks ignore the pause until then. */
  hostileUntil: GameTime;
  /** Planet id to the time the planet is safe from this house after tribute. */
  safeUntil: Record<PlanetId, GameTime>;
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
 * True for an item queued without payment. Items from saves before schema 7 have no flag and were
 * all paid, so only an explicit false counts.
 */
/** The two seats of the finale, by the holding's fixed name (CAMPAIGN.md section 9). */
export function seatOf(nameKey: string | null): 'registry' | 'forge' | null {
  if (nameKey === 'houseColony.registry') return 'registry';
  if (nameKey === 'houseColony.forge') return 'forge';
  return null;
}

/**
 * The ending whose sandbox rules are in force, or null while the arc runs. Older saves read here
 * during migration have no Vigil state yet.
 */
export function sandboxOf(state: {
  vigil?: { operationDone?: boolean; ending?: Ending | null };
}): Ending | null {
  return state.vigil?.operationDone ? (state.vigil.ending ?? null) : null;
}

/** The Commitment is under way: from its first step until an ending is played out. */
export function commitmentActive(state: {
  vigil?: { commitmentStep?: number; operationDone?: boolean };
}): boolean {
  return (state.vigil?.commitmentStep ?? 0) > 0 && !state.vigil?.operationDone;
}

export function isUnpaid(item: { paid?: boolean }): boolean {
  return item.paid === false;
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
  /** Fixed when the order starts. */
  unitSeconds: number | null;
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
] as const;
export type Mission = (typeof MISSIONS)[number];

export interface Fleet {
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
  /** Set on a trade route's shuttle: it flies transport round trips until the route ends. */
  route?: TradeRoute;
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

export interface HostileFleet {
  id: string;
  kind: 'pirateRaid' | 'conquest' | 'vigil';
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
  /** The warning time. Arrival is never sooner than the notice floor after it. */
  warnedAt: GameTime;
  arriveAt: GameTime;
  launchStockValue: number;
  /** A Vigil strike of the last operation: no turning back, and its result counts. */
  operation?: boolean;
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
}

export interface PirateState {
  bases: Record<string, PirateBase>;
  /** Region number to the time its last raid ended. */
  lastRaid: Record<string, GameTime>;
  destroyed: { region: number; at: GameTime }[];
}

/** Exchange rate shift for one resource in per mille, decaying towards 0 from `since`. */
export interface RateShift {
  permille: number;
  since: GameTime;
}

export type ConvoyOffer =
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
  reward: { resource: ResourceId; amount: number };
  /** A free planet in the Seam where the trader waits. */
  target: Coordinates;
  offeredAt: GameTime;
  deadline: GameTime;
  /** A story consignment: no expiry, no payment, outside the limit. */
  special?: 'meeting';
}

export interface TraderState {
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
  /** Detail 3: a breaker yard's tier or a holding's level. Absent in reports from before 2026-12. */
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
    | { kind: 'fuelDepleted'; planetId: PlanetId }
    | { kind: 'pirateCheck'; region: number }
    | { kind: 'hostileReview'; hostileId: string }
    | { kind: 'hostileArrive'; hostileId: string }
    | { kind: 'baseRespawn'; baseId: string }
    | { kind: 'convoyArrive' }
    | { kind: 'convoyLeave'; convoyId: string }
    | { kind: 'contractOffer' }
    | { kind: 'contractExpire'; contractId: string }
    | { kind: 'mercenariesLeave'; planetId: PlanetId; groupId: string }
    | { kind: 'houseCheck'; house: string }
    | { kind: 'conquestStage'; hostileId: string; stage: 'ultimatum' | 'launched' }
    | { kind: 'colonyRefit'; colonyId: string }
    | { kind: 'statement'; period: number }
    /** A solar flare starts somewhere (STORY_PLAN.md 10.5), and ends at one planet. */
    | { kind: 'solarFlare' }
    | { kind: 'solarFlareEnd'; planetId: PlanetId }
    /** The Quench Chair answers an attack on its holding (STORY_PLAN.md 10.1). */
    | { kind: 'quenchAnswer'; planetId: PlanetId }
    | { kind: 'sample' }
    /** The planet's stock now covers an unpaid head: of its build queue, or of the research queue. */
    | { kind: 'queueAffordable'; planetId: PlanetId }
    | { kind: 'routeDepart'; fleetId: string }
    | { kind: 'storyBeat'; beat: string; planetId: PlanetId | null; target: Coordinates | null }
    /** The Vigil (CAMPAIGN.md section 7): the strike check, a world event, an emptied yard refilled. */
    | { kind: 'vigilCheck' }
    | { kind: 'vigilWorld' }
    | { kind: 'yardRefilled'; baseId: string }
    /** The finale: the next Commitment step, and a last-operation strike to launch. */
    | { kind: 'commitmentStep' }
    | { kind: 'operationStrike' }
  );

export type EventKind = ScheduledEvent['kind'];
export type EventOf<K extends EventKind> = Extract<ScheduledEvent, { kind: K }>;

export interface BattleSide {
  owner: 'player' | 'pirates' | 'traders' | 'house' | 'vigil';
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
    | { kind: 'probeReport'; intel: ProbeIntel }
    | {
        kind: 'battle';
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
      }
    | {
        kind: 'raidWarning';
        hostileId: string;
        planetId: PlanetId;
        arriveAt: GameTime;
        ships: UnitCounts | null;
        /** A raid carried under a Chair's bond: its answer to an attack. Absent otherwise. */
        house?: string | null;
      }
    /** A solar flare: the planet's Solar Arrays run low until then. */
    | { kind: 'solarFlare'; planetId: PlanetId; until: GameTime }
    | { kind: 'raidCalledOff'; planetId: PlanetId }
    /** A falling thermal floor: a Vigil strike on its way. */
    | {
        kind: 'vigilWarning';
        hostileId: string;
        planetId: PlanetId;
        arriveAt: GameTime;
        /** A strike of the last operation: it is held, not avoided. Absent before schema 16. */
        operation?: boolean;
      }
    /** The floor at the planet recovered: the strike turned back. */
    | { kind: 'vigilWithdrawn'; planetId: PlanetId }
    | { kind: 'salvaged'; target: Coordinates; collected: Debris }
    | {
        kind: 'colonyFounded';
        planetId: PlanetId;
        find: ResourceAmounts;
        /** What the broken-down Colony Ship gave. Absent in reports from before schema 9. */
        landed?: ResourceAmounts;
        /** The cargo the fleet unloaded. Absent in reports from before schema 12. */
        cargo?: ResourceAmounts;
      }
    | { kind: 'coloniseFailed'; target: Coordinates; reason: 'occupied' | 'colonyLimit' }
    | {
        kind: 'convoyArrived';
        planetId: PlanetId;
        leaveAt: GameTime;
        offers: number;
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
        reason: 'defended' | 'tribute';
      }
    | { kind: 'planetOccupied'; house: string; planetId: PlanetId }
    | { kind: 'planetRetaken'; planetId: PlanetId }
    | { kind: 'colonyCaptured'; house: string; planetId: PlanetId; level: number }
    | {
        kind: 'letter';
        /** A house id, or "assay". */
        sender: string;
        /** Locale key suffix: letter.<sender>.<letter>. */
        letter: string;
        planetId: PlanetId | null;
        target: Coordinates | null;
        period: number | null;
        /** Instruments only: the running entry number. Absent before schema 13. */
        entry?: number | null;
        /** Statements: the return as value, read when issued. Absent before schema 13. */
        figure?: number | null;
        /** A second line from the same sender: a locale key suffix. */
        extra?: string | null;
        /** Statements: stay fees received in the period, as value. Absent before schema 18. */
        fees?: number | null;
        /** A second number the text shows. */
        figure2?: number | null;
      }
  );

export type ReportKind = Report['kind'];

export interface GameSettings {
  difficulty: string;
  gameSpeed: string;
  /** Pause is a freeze: game time does not advance and only `unpause` is accepted. */
  paused: boolean;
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
  /** Map generation version (STORY_PLAN.md 10.4, 10.6): 1 for saves made before it, 2 now. */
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
  /** The story layer: acts, beats sent, open items, terms, records (CAMPAIGN.md, step 7a). */
  story: StoryState;
  /** The third opponent (CAMPAIGN.md section 7, step 7b). */
  vigil: VigilState;
  /** How many default colony names have been used. */
  nextColonyName: number;
  /** Recent production samples, oldest first, for the dashboard. */
  history: HistorySample[];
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

export interface VigilState {
  /** When the first strike was launched at the player, or null. */
  firstStrikeAt: GameTime | null;
  /** When the last strike ended (met, turned back, or called off), or null. */
  lastStrikeEnd: GameTime | null;
  /** World events so far. They alternate: an emptied yard, then a lost convoy. */
  worldEvents: number;
  /** The Commitment (CAMPAIGN.md section 8): 0 before it, then 1 to 5. Cleared after an ending. */
  commitmentStep: number;
  /** The player's entry, once chosen. Never changed. */
  ending: Ending | null;
  /** The last operation while it runs: attempts so far, and for Cap it the halves lowered. */
  operation: { attempt: number; halves: number } | null;
  /** The Sail target while it stands: its place and what is left of it. */
  floor: { system: number; slot: number; ships: UnitCounts } | null;
  /** The ending is played out; the sandbox rules are in force. */
  operationDone: boolean;
}

export type Ending = 'cap' | 'raise' | 'sail';

export interface StoryState {
  /** 1 to 7; 7 is "After". */
  act: number;
  /** Beat ids, in the order they were sent or scheduled. */
  sent: string[];
  /** When the last spaced beat was, or will be, delivered. */
  lastStoryDelivery: GameTime;
  /** Open items by number. An item not listed has not opened yet. */
  openItems: Record<number, 'open' | 'closed'>;
  /** What closed each closed item: a beat or a record id. */
  closedBy: Record<number, string>;
  terms: string[];
  records: string[];
  /** Acts whose chapter card has been seen. */
  cardsShown: number[];
  /** The last instrument entry number given out. */
  entry: number;
  /** Proof: research seconds still to be taken off research that starts later. */
  researchCredit?: number;
  /** When the first breaker yard was broken, for the carried note a day later. */
  yardBrokenAt?: GameTime;
  /** What opened each act, and when (STORY_PLAN.md 1.5). Acts begun before schema 17 have none. */
  actBegan: Record<number, ActStart>;
}

/** The moment an act began and the event that opened it, for the chapter card's cause line. */
export interface ActStart {
  time: GameTime;
  /** The cause, as a text key suffix: `chapter.cause.{cause}`. */
  cause: string;
  target: Coordinates | null;
}

export interface CorrespondenceState {
  /** Sender to the time of its last letter. */
  lastSent: Record<string, GameTime>;
  /** One-time occasions already marked. */
  occasions: string[];
  /** Stay fees the charter house received since the last statement, as value (STORY_PLAN.md 6.1). */
  stayFees: number;
  /** Damages the charter house recorded since the last statement, as value (STORY_PLAN.md 10.1). */
  damages: number;
}

export function coordKey(c: Coordinates): string {
  return `${String(c.system)}:${String(c.slot)}`;
}
