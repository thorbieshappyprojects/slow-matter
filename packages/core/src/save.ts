import type { Content } from '@slow-matter/content';
import { initialHouses, updateExposure } from './houses';
import { setUpHouses, setUpSeam } from './newGame';
import { initialTraders, scheduleTraders } from './traders';
import { SCHEMA_VERSION, type GameState, type HostileFleet, type Planet } from './state';

/**
 * One save is one JSON document: the game state plus the client's wall-clock bookkeeping
 * (ARCHITECTURE.md section 14). Clients without a wall clock, such as the CLI, omit `wall`.
 */
export interface SaveFile {
  format: 'slow-matter-save';
  state: GameState;
  wall?: { anchor: number };
}

export class SaveError extends Error {
  override name = 'SaveError';
}

/**
 * Migrations run in sequence: entry i upgrades a schema i + 1 state to schema i + 2.
 * An old save must always load, so entries are only ever appended.
 */
type Migration = (state: Record<string, unknown>, content: Content) => Record<string, unknown>;

const MIGRATIONS: readonly Migration[] = [
  // 1 -> 2: research queue, shipyard, fleets, the map, and pirates (milestones 4 and 5).
  (raw, content) => {
    const state = raw as unknown as GameState;
    for (const planet of Object.values(state.planets) as Partial<Planet>[]) {
      planet.ships ??= {};
      planet.defences ??= {};
      planet.shipyard ??= [];
      planet.fusionThrottle ??= null;
    }
    state.research.queue = [];
    state.fleets = {};
    state.hostiles = {};
    state.discovered = [];
    state.pirates = { bases: {}, lastRaid: {}, destroyed: [] };
    state.debris = {};
    state.intel = {};
    const home = Object.values(state.planets).find((p) => p.homeworld);
    if (home) setUpSeam(state, content, home.system);
    return state as unknown as Record<string, unknown>;
  },
  // 2 -> 3: colonies, mercenaries, and traders (milestone 6).
  (raw, content) => {
    const state = raw as unknown as GameState;
    for (const planet of Object.values(state.planets) as Partial<Planet>[]) {
      planet.mercenaries ??= [];
      planet.foundedAt ??= 0;
    }
    state.traders = initialTraders();
    scheduleTraders(state, content);
    return state as unknown as Record<string, unknown>;
  },
  // 3 -> 4: houses, exposure, and occupation (milestone 7).
  (raw, content) => {
    const state = raw as unknown as GameState;
    for (const planet of Object.values(state.planets) as Partial<Planet>[]) {
      planet.exposedSince ??= null;
      planet.occupation ??= null;
    }
    for (const h of Object.values(state.hostiles) as Partial<HostileFleet>[]) {
      h.house ??= null;
      h.stage ??= null;
      h.tribute ??= null;
    }
    state.houses = initialHouses(content);
    const home = Object.values(state.planets).find((p) => p.homeworld);
    if (home) setUpHouses(state, content, home.system);
    updateExposure(state, content);
    return state as unknown as Record<string, unknown>;
  },
];

export function encodeSave(file: SaveFile): string {
  return JSON.stringify(file);
}

/** Parses a save and migrates it to the current schema. Throws SaveError for anything that is not a save. */
export function decodeSave(text: string, content: Content): SaveFile {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SaveError('not valid JSON');
  }
  if (
    typeof raw !== 'object' ||
    raw === null ||
    (raw as { format?: unknown }).format !== 'slow-matter-save'
  ) {
    throw new SaveError('not a Slow Matter save');
  }
  const file = raw as { state?: unknown; wall?: unknown };
  if (typeof file.state !== 'object' || file.state === null)
    throw new SaveError('save has no state');
  let state = file.state as Record<string, unknown>;
  const version = state.schemaVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new SaveError('save has no schema version');
  }
  if (version > SCHEMA_VERSION) {
    throw new SaveError(
      `save is from a newer version (schema ${String(version)}, this build reads ${String(SCHEMA_VERSION)})`,
    );
  }
  for (let v = version; v < SCHEMA_VERSION; v++) {
    const migrate = MIGRATIONS[v - 1];
    if (!migrate) throw new SaveError(`no migration from schema ${String(v)}`);
    state = { ...migrate(state, content), schemaVersion: v + 1 };
  }
  const anchor = (file.wall as { anchor?: unknown } | undefined)?.anchor;
  return {
    format: 'slow-matter-save',
    state: state as unknown as GameState,
    ...(typeof anchor === 'number' && Number.isFinite(anchor) ? { wall: { anchor } } : {}),
  };
}
