import { SCHEMA_VERSION, type GameState } from './state';

/**
 * One save is one JSON document: the game state plus the client's wall-clock bookkeeping
 * (ARCHITECTURE.md section 14). Clients without a wall clock, such as the CLI, omit `wall`.
 */
export interface SaveFile {
  format: 'slow-matter-save';
  state: GameState;
  wall?: { anchor: number; marks?: WallMark[] };
}

/**
 * One fixed point between game time and the real clock, kept by the client: at real time `real`
 * (ms) the game stood at `time`, and from there it ran `rate` game seconds per real second (0 while
 * paused). The client adds one at every pause, unpause, and clock-rate change, so it can tell the
 * real time of any game time. Data only: core never reads a clock.
 */
export interface WallMark {
  time: number;
  real: number;
  rate: number;
}

function wallMarks(raw: unknown): WallMark[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const marks: WallMark[] = [];
  for (const m of raw as unknown[]) {
    if (typeof m !== 'object' || m === null) return undefined;
    const { time, real, rate } = m as Record<string, unknown>;
    if (
      typeof time !== 'number' ||
      typeof real !== 'number' ||
      typeof rate !== 'number' ||
      !Number.isFinite(time) ||
      !Number.isFinite(real) ||
      !Number.isFinite(rate) ||
      rate < 0
    )
      return undefined;
    marks.push({ time, real, rate });
  }
  return marks;
}

export class SaveError extends Error {
  override name = 'SaveError';
}

export function encodeSave(file: SaveFile): string {
  return JSON.stringify(file);
}

/** Parses a save of the current schema. Throws SaveError for anything else, older saves included. */
export function decodeSave(text: string): SaveFile {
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
  const state = file.state as Record<string, unknown>;
  const version = state.schemaVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new SaveError('save has no schema version');
  }
  if (version > SCHEMA_VERSION) {
    throw new SaveError(
      `save is from a newer version (schema ${String(version)}, this build reads ${String(SCHEMA_VERSION)})`,
    );
  }
  // 2.0 starts over: a save from version 1 cannot be continued.
  if (version < SCHEMA_VERSION) throw new SaveError('save is from Slow Matter 1');
  // Saves made during the 2.0 waves before the outpost name pools have no list of names used yet.
  state.colonyNamesUsed ??= [];
  const wall = file.wall as { anchor?: unknown; marks?: unknown } | undefined;
  const anchor = wall?.anchor;
  // Unreadable marks are dropped, not fatal: the client starts a new timeline from the anchor.
  const marks = wallMarks(wall?.marks);
  return {
    format: 'slow-matter-save',
    state: state as unknown as GameState,
    ...(typeof anchor === 'number' && Number.isFinite(anchor)
      ? { wall: marks ? { anchor, marks } : { anchor } }
      : {}),
  };
}
