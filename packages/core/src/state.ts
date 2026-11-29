import type { ResourceId } from '@slow-matter/content';

export type UnitCounts = Record<string, number>;

/** Integer seconds since the save was created. */
export type GameTime = number;
export type PlanetId = string;
export type ResourceAmounts = Record<ResourceId, number>;

export const SCHEMA_VERSION = 4;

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
  /** Paid when queued. */
  cost: ResourceAmounts;
  startedAt: GameTime | null;
  endsAt: GameTime | null;
}

export interface Planet {
  id: PlanetId;
  homeworld: boolean;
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

export interface ShipyardOrder {
  id: string;
  unit: string;
  kind: 'ship' | 'defence';
  total: number;
  built: number;
  unitCost: ResourceAmounts;
  /** Fixed when the order starts. */
  unitSeconds: number | null;
  nextAt: GameTime | null;
}

export interface ResearchItem {
  id: string;
  research: string;
  level: number;
  cost: ResourceAmounts;
  /** Where it was started: its lab sets the speed and it paid the cost. */
  planetId: PlanetId;
  startedAt: GameTime | null;
  endsAt: GameTime | null;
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
  phase: 'outbound' | 'returning';
}

export type ConquestStage = 'scouts' | 'ultimatum' | 'launched';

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
  /** The warning time. Arrival is never sooner than the notice floor after it. */
  warnedAt: GameTime;
  arriveAt: GameTime;
  launchStockValue: number;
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
      }
    | { kind: 'raidCalledOff'; planetId: PlanetId }
    | { kind: 'salvaged'; target: Coordinates; collected: Debris }
    | { kind: 'colonyFounded'; planetId: PlanetId; find: ResourceAmounts }
    | { kind: 'coloniseFailed'; target: Coordinates; reason: 'occupied' | 'colonyLimit' }
    | { kind: 'convoyArrived'; planetId: PlanetId; leaveAt: GameTime; offers: number }
    | { kind: 'contractOffered'; contract: Contract }
    | { kind: 'contractFulfilled'; contract: Contract }
    | { kind: 'contractMissed'; target: Coordinates }
    | { kind: 'mercenariesLeft'; planetId: PlanetId; ships: UnitCounts }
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
}

export function coordKey(c: Coordinates): string {
  return `${String(c.system)}:${String(c.slot)}`;
}
