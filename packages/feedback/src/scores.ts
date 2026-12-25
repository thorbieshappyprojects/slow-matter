import { readFileSync } from 'node:fs';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { cleanName } from './scoreName.ts';

export { cleanName };

/**
 * Public high scores and achievements (docs/WEBSITE.md). Opt in: the app posts only when the
 * player turns on "Publish scores" in Settings. The game runs offline, so nothing here is verified.
 *
 * Every board and achievement is defined in SCORES below. Titles and descriptions are player text:
 * plain noir tone, no exclamation marks, no dashes.
 */

export type Direction = 'lower' | 'higher';
export type Unit = 'days' | 'level' | 'count' | 'resources';

export const SCORES = {
  boards: {
    independentCharterDays: {
      direction: 'lower',
      unit: 'days',
      title: 'Fastest Independent Charter',
    },
    flagshipDays: { direction: 'lower', unit: 'days', title: 'Fastest flagship' },
    metalMine: { direction: 'higher', unit: 'level', title: 'Highest Metal Mine' },
    crystalMine: { direction: 'higher', unit: 'level', title: 'Highest Crystal Mine' },
    fuelRefinery: { direction: 'higher', unit: 'level', title: 'Highest Fuel Refinery' },
    shipyard: { direction: 'higher', unit: 'level', title: 'Highest Shipyard' },
    seamStudies: { direction: 'higher', unit: 'level', title: 'Highest Seam Studies' },
    worlds: { direction: 'higher', unit: 'count', title: 'Most worlds held at once' },
    outputPerDay: { direction: 'higher', unit: 'resources', title: 'Highest output per day' },
    largestExport: {
      direction: 'higher',
      unit: 'resources',
      title: 'Largest single export delivered',
    },
    fortune: { direction: 'higher', unit: 'resources', title: 'Fortune in Assay notes' },
  },
  achievements: {
    houseFounded: {
      title: 'House Founded',
      description: 'Have a crew accept the first charter you write.',
    },
    paidInFull: { title: 'Paid in Full', description: 'Clear Lambda’s loan.' },
    neverShort: { title: 'Never Short', description: 'Pay the first four collections in full.' },
    ownBottom: { title: 'Own Bottom', description: 'Carry a load in your own Freighter.' },
    lotEighteen: { title: 'Lot Eighteen', description: 'Deliver the stranded load.' },
    passagePaid: {
      title: 'Passage Paid',
      description: 'Bring an export through Orrel’s systems on paid passage.',
    },
    longHaul: { title: 'Long Haul', description: 'Keep one trade route running for 7 days.' },
    yardAndExit: { title: 'The Yard and the Exit', description: 'Hold Forge and Registry.' },
    noQuarter: { title: 'No Quarter Given', description: 'Beat off 10 breaker raids.' },
    held: { title: 'Held', description: 'Beat off a House takeover.' },
    threeHouses: {
      title: 'Three Houses',
      description: 'Hold planets taken from Orrel, Vale and Quench at once.',
    },
    brutalCharter: {
      title: 'Brutal Charter',
      description: 'Win the Independent Charter on Brutal.',
    },
    wide: { title: 'Wide', description: 'Hold 20 worlds at once.' },
    flagship: { title: 'Flagship', description: 'Build a flagship.' },
    flagshipBy30: { title: 'Flagship by Day 30', description: 'Build a flagship before day 30.' },
    records: { title: 'The Records', description: 'Find every former charter’s record.' },
  },
  difficulties: {
    calm: 'Calm',
    standard: 'Steady',
    hard: 'Hard',
    brutal: 'Brutal',
  },
  speeds: {
    'x0.5': '×0.5',
    x1: '×1',
    x2: '×2',
    x4: '×4',
  },
} as const satisfies {
  boards: Record<string, { direction: Direction; unit: Unit; title: string }>;
  achievements: Record<string, { title: string; description: string }>;
  difficulties: Record<string, string>;
  speeds: Record<string, string>;
};

export type BoardId = keyof typeof SCORES.boards;
export type AchievementId = keyof typeof SCORES.achievements;
export type Difficulty = keyof typeof SCORES.difficulties;
export type Speed = keyof typeof SCORES.speeds;

export const BOARD_IDS = Object.keys(SCORES.boards) as BoardId[];
export const ACHIEVEMENT_IDS = Object.keys(SCORES.achievements) as AchievementId[];
export const DIFFICULTIES = Object.keys(SCORES.difficulties) as Difficulty[];
export const SPEEDS = Object.keys(SCORES.speeds) as Speed[];

/** One submission as the app sends it. */
export interface ScoreSubmission {
  format: 'slow-matter-scores';
  player: { id: string; name: string };
  app: { version: string; build: string };
  game: { id: string; difficulty: Difficulty; speed: Speed };
  records: Partial<Record<BoardId, number>>;
  achievements: AchievementId[];
}

/** Values above this are refused: no game gets near it, and it keeps the page readable. */
const MAX_VALUE = 1e12;

const has = <T extends object>(table: T, key: unknown): key is keyof T =>
  typeof key === 'string' && Object.hasOwn(table, key);

const short = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const playerId = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{32}$/.test(v);
const gameId = (v: unknown): v is string => short(v, 10) && /^[1-9]\d*$/.test(v);
const scoreValue = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= MAX_VALUE;

/** The submission, or why it is refused. Unknown boards and achievements are ignored. */
export function parseSubmission(body: unknown): ScoreSubmission | string {
  if (typeof body !== 'object' || body === null) return 'not an object';
  const r = body as Record<string, unknown>;
  if (r.format !== 'slow-matter-scores') return 'not a score submission';
  const { player, app, game } = r;
  if (!isObject(player)) return 'no player';
  if (!playerId(player.id)) return 'bad player id';
  const name = cleanName(player.name);
  if (name === null) return 'bad name';
  if (!isObject(app) || !short(app.version, 20) || !short(app.build, 20)) return 'no build';
  if (!isObject(game) || !gameId(game.id)) return 'no game';
  if (!has(SCORES.difficulties, game.difficulty)) return 'bad difficulty';
  if (!has(SCORES.speeds, game.speed)) return 'bad speed';
  if (!isObject(r.records)) return 'bad records';
  const records: Partial<Record<BoardId, number>> = {};
  for (const [key, value] of Object.entries(r.records)) {
    if (!has(SCORES.boards, key)) continue;
    if (!scoreValue(value)) return `bad record ${key}`;
    records[key] = value;
  }
  if (!Array.isArray(r.achievements) || r.achievements.length > 200) return 'bad achievements';
  const achievements = [
    ...new Set(r.achievements.filter((a): a is AchievementId => has(SCORES.achievements, a))),
  ];
  return {
    format: 'slow-matter-scores',
    player: { id: player.id, name },
    app: { version: app.version, build: app.build },
    game: { id: game.id, difficulty: game.difficulty, speed: game.speed },
    records,
    achievements,
  };
}

/** A best value on one board, at one difficulty and speed. */
export interface Best {
  value: number;
  gameId: string;
  at: string;
}

export interface PlayerEntry {
  /** The name last submitted. */
  name: string;
  updatedAt: string;
  /** Keyed `board|difficulty|speed`. */
  best: Record<string, Best>;
  /** Achievement id to the time it was first reported. */
  achievements: Partial<Record<AchievementId, string>>;
}

export interface ScoreFile {
  format: 'slow-matter-scores-store';
  /** Keyed by the player's secret device id. Never shown. */
  players: Record<string, PlayerEntry>;
}

export const SCORES_FILE = 'scores.json';

export const boardKey = (board: BoardId, difficulty: Difficulty, speed: Speed) =>
  `${board}|${difficulty}|${speed}`;

const boardKeys = new Set(
  BOARD_IDS.flatMap((id) =>
    DIFFICULTIES.flatMap((difficulty) => SPEEDS.map((speed) => boardKey(id, difficulty, speed))),
  ),
);

function timestamp(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString() === value;
}

/** Reject the whole file if any entry is damaged. A partial load would lose players on the next write. */
function validScoreFile(file: unknown): file is ScoreFile {
  if (!isObject(file) || file.format !== 'slow-matter-scores-store' || !isObject(file.players))
    return false;
  for (const [id, player] of Object.entries(file.players)) {
    if (
      !playerId(id) ||
      !isObject(player) ||
      cleanName(player.name) === null ||
      !timestamp(player.updatedAt) ||
      !isObject(player.best) ||
      !isObject(player.achievements)
    )
      return false;
    for (const [key, best] of Object.entries(player.best)) {
      if (
        !boardKeys.has(key) ||
        !isObject(best) ||
        !scoreValue(best.value) ||
        !gameId(best.gameId) ||
        !timestamp(best.at)
      )
        return false;
    }
    for (const [key, when] of Object.entries(player.achievements)) {
      if (!has(SCORES.achievements, key) || !timestamp(when)) return false;
    }
  }
  return true;
}

const better = (board: BoardId, a: number, b: number) =>
  SCORES.boards[board].direction === 'lower' ? a < b : a > b;

/** One row of a board as shown. */
export interface Row {
  rank: number;
  name: string;
  value: number;
}

export interface Standings {
  difficulty: Difficulty;
  speed: Speed;
  boards: { id: BoardId; rows: Row[] }[];
  achievements: { id: AchievementId; earned: number }[];
  founders: number;
}

/**
 * All scores, in memory and in one JSON file in the inbox folder. Writes go to a temporary file and
 * are renamed into place one at a time. Readers only see the last successful rename.
 */
export class ScoreBook {
  readonly path: string;
  readonly maxPlayers: number;
  /** Set when the file on disk could not be read: the book then refuses to write over it. */
  readonly broken: boolean;
  private data: ScoreFile;
  private writing: Promise<void> = Promise.resolve();
  private writeFailed = false;
  private cache = new Map<string, Standings>();

  constructor(dir: string, maxPlayers: number) {
    this.path = join(dir, SCORES_FILE);
    this.maxPlayers = maxPlayers;
    this.data = { format: 'slow-matter-scores-store', players: {} };
    let broken = false;
    try {
      const loaded: unknown = JSON.parse(readFileSync(this.path, 'utf8'));
      if (!validScoreFile(loaded)) throw new Error('invalid score file');
      this.data = loaded;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
        console.error(`scores: ${this.path} unreadable, scores unavailable`, err);
        broken = true;
      }
    }
    this.broken = broken;
  }

  get players(): number {
    return Object.keys(this.data.players).length;
  }

  /** The stored entry for a player id. For tests and maintenance. */
  entry(id: string): PlayerEntry | undefined {
    return this.data.players[id];
  }

  /** A failed write leaves reads available and allows a later submission to retry. */
  get ready(): boolean {
    return !this.broken && !this.writeFailed;
  }

  /** Queue the entire update, including the capacity check and the choice of personal bests. */
  submit(s: ScoreSubmission, at: number): Promise<boolean> {
    if (this.broken) return Promise.reject(new Error('score file unreadable'));
    const next = this.writing.then(() => this.commit(s, at));
    this.writing = next.then(
      () => undefined,
      () => {
        this.writeFailed = true;
      },
    );
    return next;
  }

  private async commit(s: ScoreSubmission, at: number): Promise<boolean> {
    const previous = this.data.players[s.player.id];
    if (!previous && this.players >= this.maxPlayers) return false;
    const when = new Date(at).toISOString();
    // Other players and existing bests are immutable. Copy the two maps we update.
    const entry: PlayerEntry = {
      name: s.player.name,
      updatedAt: when,
      best: { ...previous?.best },
      achievements: { ...previous?.achievements },
    };
    for (const board of BOARD_IDS) {
      const value = s.records[board];
      if (value === undefined) continue;
      const key = boardKey(board, s.game.difficulty, s.game.speed);
      const old = entry.best[key];
      if (!old || better(board, value, old.value))
        entry.best[key] = { value, gameId: s.game.id, at: when };
    }
    for (const id of s.achievements) entry.achievements[id] ??= when;
    const candidate: ScoreFile = {
      format: this.data.format,
      players: { ...this.data.players, [s.player.id]: entry },
    };
    const dir = dirname(this.path);
    const temp = join(dir, `.${SCORES_FILE}.tmp`);
    await mkdir(dir, { recursive: true });
    await writeFile(temp, `${JSON.stringify(candidate)}\n`);
    await rename(temp, this.path);
    this.data = candidate;
    this.cache.clear();
    this.writeFailed = false;
    return true;
  }

  /** The top entries of every board at one difficulty and speed, and achievement counts. */
  standings(difficulty: Difficulty, speed: Speed, top = 10): Standings {
    const cacheKey = `${difficulty}|${speed}|${String(top)}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;
    const players = Object.values(this.data.players);
    const boards = BOARD_IDS.map((id) => {
      const key = boardKey(id, difficulty, speed);
      const entries: { name: string; best: Best }[] = [];
      for (const p of players) {
        const best = p.best[key];
        if (best) entries.push({ name: p.name, best });
      }
      entries.sort((a, b) =>
        a.best.value === b.best.value
          ? a.best.at.localeCompare(b.best.at)
          : better(id, a.best.value, b.best.value)
            ? -1
            : 1,
      );
      return {
        id,
        rows: entries
          .slice(0, top)
          .map((e, i) => ({ rank: i + 1, name: e.name, value: e.best.value })),
      };
    });
    const achievements = ACHIEVEMENT_IDS.map((id) => ({
      id,
      earned: players.filter((p) => p.achievements[id] !== undefined).length,
    }));
    const standings = { difficulty, speed, boards, achievements, founders: players.length };
    this.cache.set(cacheKey, standings);
    return standings;
  }
}

/** Reads `?difficulty=&speed=`; anything unknown falls back to Steady at ×1. */
export function readQuery(search: string): { difficulty: Difficulty; speed: Speed } {
  const q = new URLSearchParams(search);
  const difficulty = q.get('difficulty');
  const speed = q.get('speed');
  return {
    difficulty: has(SCORES.difficulties, difficulty) ? difficulty : 'standard',
    speed: has(SCORES.speeds, speed) ? speed : 'x1',
  };
}
