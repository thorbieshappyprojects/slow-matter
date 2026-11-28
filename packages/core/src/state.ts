import type { ResourceId } from '@slow-matter/content';

/** Integer seconds since the save was created. */
export type GameTime = number;
export type PlanetId = string;
export type ResourceAmounts = Record<ResourceId, number>;

export const SCHEMA_VERSION = 1;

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
}

export interface BuildCompleteEvent {
  kind: 'buildComplete';
  time: GameTime;
  seq: number;
  planetId: PlanetId;
  itemId: string;
}

export type ScheduledEvent = BuildCompleteEvent;

export interface BuildCompleteReport {
  kind: 'buildComplete';
  id: string;
  time: GameTime;
  planetId: PlanetId;
  building: string;
  level: number;
}

export type Report = BuildCompleteReport;

export interface GameSettings {
  difficulty: string;
  gameSpeed: string;
  /** Pause is a freeze: game time does not advance and only `unpause` is accepted. */
  paused: boolean;
}

export interface ResearchState {
  levels: Record<string, number>;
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
}
