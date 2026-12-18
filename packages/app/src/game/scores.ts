import { gameInfo, type Info } from './gameInfo';
import { Capacitor } from '@capacitor/core';
import { ACHIEVEMENTS, boardValues, readRecords, type GameState } from '@slow-matter/core';
import { content } from '../i18n';
import { TEST_MODE } from '../testMode';
import { activeGame, isImported } from './games';
import { clockRate } from './timeRate';

/**
 * Published scores (GAME_DESIGN.md section 11.2f). Off until the player turns them on in Settings
 * and picks a name. Then the game posts its records and achievements to the Scores page on
 * playslowmatter.com (packages/feedback/src/scores.ts) whenever they change, at most every few
 * minutes. Nothing else leaves the device: no save, no device details. The player number is made
 * here at random and only tells the server which entries to replace.
 *
 * Left out: test builds, test clock rates and speeds, and games imported from a file.
 */

const KEY = 'slow-matter.scores';
const SENT_KEY = 'slow-matter.scoresSent';
const RETRY_MS = 5 * 60_000;

export const NAME_MIN = 3;
export const NAME_MAX = 24;

export interface ScorePrefs {
  on: boolean;
  name: string;
  /** 32 hex characters, made once on this device. */
  playerId: string;
}

function local(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function newPlayerId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

let optedOut = false;
let pending: AbortController | null = null;

export function scorePrefs(): ScorePrefs {
  try {
    const raw = local()?.getItem(KEY);
    const p = raw ? (JSON.parse(raw) as Partial<ScorePrefs>) : {};
    const prefs: ScorePrefs = {
      on: !optedOut && p.on === true,
      name: typeof p.name === 'string' ? p.name : '',
      playerId:
        typeof p.playerId === 'string' && /^[0-9a-f]{32}$/.test(p.playerId) ? p.playerId : '',
    };
    if (prefs.on && !prefs.playerId) {
      prefs.playerId = newPlayerId();
      local()?.setItem(KEY, JSON.stringify(prefs));
    }
    return prefs;
  } catch {
    return { on: false, name: '', playerId: '' };
  }
}

export function setScorePrefs(prefs: ScorePrefs): ScorePrefs & { writeFailed?: boolean } {
  if (!prefs.on) {
    optedOut = true;
    pending?.abort();
  }
  const next = prefs.on && !prefs.playerId ? { ...prefs, playerId: newPlayerId() } : prefs;
  try {
    const storage = local();
    if (!storage) throw new Error('Storage unavailable');
    storage.setItem(KEY, JSON.stringify(next));
    optedOut = !prefs.on;
  } catch {
    // At quota, dropping the old consent can still succeed even if a write failed.
    optedOut = true;
    pending?.abort();
    try {
      local()?.removeItem(KEY);
    } catch {
      /* Publishing stays disabled for this session. */
    }
    if (!prefs.on) {
      try {
        if (local()?.getItem(KEY) === null) return { ...prefs, playerId: '' };
      } catch {
        /* Tell the player if consent could not be removed. */
      }
    }
    return { ...prefs, on: false, writeFailed: true };
  }
  return next;
}

/** A name the Scores page takes: letters, digits, spaces and . ' - _, 3 to 24 characters. */
export function cleanName(name: string): string | null {
  const trimmed = name.replace(/\s+/g, ' ').trim();
  if (trimmed.length < NAME_MIN || trimmed.length > NAME_MAX) return null;
  return /^[\p{L}\p{N} .'_-]+$/u.test(trimmed) ? trimmed : null;
}

const SPEEDS = new Set(['x0.5', 'x1', 'x2', 'x4']);

/** Why this game's scores stay on the device, or null when they may be published. */
export function notPublishedWhy(state: GameState): 'test' | 'speed' | 'imported' | null {
  if (TEST_MODE || clockRate() !== 1 || state.settings.testInstant || state.settings.assisted)
    return 'test';
  if (!SPEEDS.has(state.settings.gameSpeed)) return 'speed';
  if (!content.settings.difficulties.some((d) => d.id === state.settings.difficulty))
    return 'speed';
  if (isImported(activeGame())) return 'imported';
  return null;
}

async function buildInfo(): Promise<Info> {
  const fallback = { version: '2.1', build: Capacitor.getPlatform() };
  if (fallback.build !== 'ios') return fallback;
  return gameInfo.info().catch(() => fallback);
}

/** The submission as the Scores page takes it (packages/feedback/src/scores.ts). */
export function submission(state: GameState, prefs: ScorePrefs, info: Info) {
  const earned = readRecords(state).earned;
  return {
    format: 'slow-matter-scores' as const,
    player: { id: prefs.playerId, name: cleanName(prefs.name) ?? '' },
    app: info,
    game: {
      id: activeGame(),
      difficulty: state.settings.difficulty,
      speed: state.settings.gameSpeed,
    },
    records: boardValues(state),
    achievements: ACHIEVEMENTS.filter((a) => earned[a] !== undefined),
  };
}

let lastTry = 0;
let sending = false;

/** What was last sent for this game and name, so an unchanged state is not sent again. */
function sentKey(): string {
  return `${SENT_KEY}.${activeGame()}`;
}

/**
 * Posts the records and achievements if the player publishes, the game qualifies and something
 * changed since the last post. `force` sends now, from the Settings button. Resolves to whether a
 * post was stored; never throws.
 */
export async function publishScores(state: GameState, force = false): Promise<boolean> {
  const prefs = scorePrefs();
  if (!prefs.on || cleanName(prefs.name) === null || notPublishedWhy(state) !== null) return false;
  if (sending || (!force && Date.now() - lastTry < RETRY_MS)) return false;
  sending = true;
  const controller = new AbortController();
  pending = controller;
  const timeout = setTimeout(() => {
    controller.abort();
  }, 15000);
  try {
    const slot = activeGame();
    const body = submission(state, prefs, await buildInfo());
    const current = scorePrefs();
    if (
      !current.on ||
      current.name !== prefs.name ||
      current.playerId !== prefs.playerId ||
      activeGame() !== slot ||
      notPublishedWhy(state) !== null
    )
      return false;
    const signature = JSON.stringify([body.player, body.game, body.records, body.achievements]);
    if (!force && local()?.getItem(sentKey()) === signature) return false;
    lastTry = Date.now();
    const res = await fetch(content.settings.scoresUrl, {
      method: 'POST',
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok || activeGame() !== slot || !scorePrefs().on) return false;
    local()?.setItem(sentKey(), signature);
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
    sending = false;
    pending = null;
  }
}
