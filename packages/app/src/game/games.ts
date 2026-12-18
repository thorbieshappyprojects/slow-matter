import { Capacitor } from '@capacitor/core';
import { decodeSave, NewerSaveError, type GameState } from '@slow-matter/core';
import { capacitorFiles, deleteSaveFile } from './capacitorFiles';
import { FIRST_GAME_FILES, type SaveNames } from './fileSaveStore';
import { ACTIVE_KEY, activeGame, keyOf } from './gameSlot';
import { t } from '../i18n';

export { activeGame } from './gameSlot';

/**
 * Several games on one device (Settings, Games). Each game has its own save; the first keeps the
 * names from before the Games list (`slow-matter.save`, `save.json`), so a save from an earlier
 * build is game 1. Which game is open is a device choice kept in the browser; opening another
 * reloads the app into it. Games pause on switching by default. A game left running catches up when opened.
 */

const RETURN_KEY = 'slow-matter.returnGame';
const INFO_KEY = 'slow-matter.games';

/** Browser keys that belong to one game: inbox and dispatch marks, the export date, fleet orders. */
const PER_GAME_LOCAL = [
  'slow-matter.inboxSeen',
  'slow-matter.dispatchSeen',
  'slow-matter.exportedAt',
  'slow-matter.lastMission',
];
const PER_GAME_SESSION = ['slow-matter.fleetDraft'];

function local(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function session(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function gameIds(max: number): string[] {
  return Array.from({ length: max }, (_, i) => String(i + 1));
}

export function saveKeyOf(id: string): string {
  return keyOf('slow-matter.save', id);
}

export function saveFilesOf(id: string): SaveNames {
  if (id === '1') return FIRST_GAME_FILES;
  return {
    main: `save-g${id}.json`,
    backup: `save-g${id}.bak.json`,
    temp: `save-g${id}.tmp.json`,
  };
}

interface Info {
  name?: string;
  playedAt?: number;
  /** Came from a save file: its scores are not published (game/scores.ts). */
  imported?: boolean;
  /** False: the game runs on while another is played. Absent or true: it pauses (2026-12-14). */
  pauseWhileClosed?: boolean;
  /** Paused by switching away, not by the player: unpaused when opened again. */
  autoPaused?: boolean;
}

function readInfo(): Record<string, Info> {
  try {
    const raw = local()?.getItem(INFO_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, Info>) : {};
  } catch {
    return {};
  }
}

function writeInfo(info: Record<string, Info>): void {
  try {
    local()?.setItem(INFO_KEY, JSON.stringify(info));
  } catch {
    // Storage off: names and dates hold for this visit only.
  }
}

/** The name the player gave a game, if any. */
export function gameName(id: string): string | null {
  return readInfo()[id]?.name ?? null;
}

/** A game's name in lists and notifications: the player's, or "Game 2". */
export function gameLabel(id: string): string {
  return gameName(id) ?? t('games.defaultName', { number: id });
}

export function renameGame(id: string, name: string): void {
  const info = readInfo();
  const trimmed = name.trim().slice(0, 40);
  const entry: Info = { ...info[id] };
  if (trimmed) entry.name = trimmed;
  else Reflect.deleteProperty(entry, 'name');
  info[id] = entry;
  writeInfo(info);
}

/** The open game was opened now: for the "last opened" line in the Games list. */
export function markPlayed(): void {
  const info = readInfo();
  const id = activeGame();
  info[id] = { ...info[id], playedAt: Date.now() };
  writeInfo(info);
}

/** Marks a game as imported from a file, or clears the mark for a new game in that place. */
export function markImported(id: string, imported: boolean): void {
  const info = readInfo();
  const entry: Info = { ...info[id] };
  if (imported) entry.imported = true;
  else Reflect.deleteProperty(entry, 'imported');
  info[id] = entry;
  writeInfo(info);
}

export function isImported(id: string): boolean {
  return readInfo()[id]?.imported === true;
}

/** Whether this game pauses while another game is open. On unless the player turned it off. */
export function pausesWhileClosed(id: string): boolean {
  return readInfo()[id]?.pauseWhileClosed !== false;
}

export function setPausesWhileClosed(id: string, on: boolean): void {
  const info = readInfo();
  info[id] = { ...info[id], pauseWhileClosed: on };
  writeInfo(info);
}

/** Marks or clears that the game was paused by switching away from it. */
export function markAutoPaused(id: string, on: boolean): void {
  const info = readInfo();
  const entry: Info = { ...info[id] };
  if (on) entry.autoPaused = true;
  else Reflect.deleteProperty(entry, 'autoPaused');
  info[id] = entry;
  writeInfo(info);
}

export function wasAutoPaused(id: string): boolean {
  return readInfo()[id]?.autoPaused === true;
}

export function playedAt(id: string): number | null {
  return readInfo()[id]?.playedAt ?? null;
}

/** Opens a game: the app reloads into it. `returnTo` is where Back on a new game's screen leads. */
export function openGame(id: string, returnTo?: string): void {
  const s = local();
  if (!s) throw new Error('Storage unavailable');
  s.setItem(ACTIVE_KEY, id);
  if (returnTo) s.setItem(RETURN_KEY, returnTo);
  else s.removeItem(RETURN_KEY);
  window.location.reload();
}

/** The game to go back to from an empty game's new-game screen, if the player came from one. */
export function returnGame(): string | null {
  return local()?.getItem(RETURN_KEY) ?? null;
}

/** The saves of every game, wherever this device keeps them. */
export interface Shelf {
  /** A game's main or recovery copy. Only a genuinely missing file is null. */
  read(id: string, backup?: boolean): Promise<string | null>;
  remove(id: string): Promise<void>;
}

function forgetKeys(id: string): void {
  local()?.removeItem('slow-matter.scoresSent.' + id);
  for (const base of PER_GAME_LOCAL) local()?.removeItem(keyOf(base, id));
  for (const base of PER_GAME_SESSION) session()?.removeItem(keyOf(base, id));
  const info = readInfo();
  Reflect.deleteProperty(info, id);
  writeInfo(info);
}

const browserShelf: Shelf = {
  read(id, backup = false) {
    const s = local();
    if (!s) return Promise.reject(new Error('Storage unavailable'));
    return Promise.resolve(s.getItem(saveKeyOf(id) + (backup ? '.bak' : '')));
  },
  remove(id) {
    const key = saveKeyOf(id);
    const storage = local();
    if (!storage) return Promise.reject(new Error('Storage unavailable'));
    storage.removeItem(key + '.bak');
    storage.removeItem(key);
    forgetKeys(id);
    return Promise.resolve();
  },
};

const phoneShelf: Shelf = {
  async read(id, backup = false) {
    const names = saveFilesOf(id);
    if (!backup) return capacitorFiles.read(names.main);
    return (await capacitorFiles.read(names.backup)) ?? capacitorFiles.read(names.temp);
  },
  async remove(id) {
    const names = saveFilesOf(id);
    for (const name of [names.temp, names.backup, names.main]) await deleteSaveFile(name);
    forgetKeys(id);
  },
};

export function shelf(): Shelf {
  return Capacitor.isNativePlatform() ? phoneShelf : browserShelf;
}

/** One game on this device, as its save has it. `state` is null when the save cannot be read. */
export interface SavedGame {
  id: string;
  state: GameState | null;
  /** The wall time (ms) at which game time stood at `state.time`. */
  anchor: number | null;
}

export async function savedGames(max: number): Promise<SavedGame[]> {
  const out: SavedGame[] = [];
  for (const id of gameIds(max)) {
    let present = false;
    let slot: SavedGame | null = null;
    for (const backup of [false, true]) {
      const text = await shelf().read(id, backup);
      if (text === null) continue;
      present = true;
      try {
        const file = decodeSave(text);
        slot = { id, state: file.state, anchor: file.wall?.anchor ?? null };
        break;
      } catch (error) {
        if (error instanceof NewerSaveError) break;
        /* Try the recovery copy before declaring a slot unreadable. */
      }
    }
    if (present) out.push(slot ?? { id, state: null, anchor: null });
  }
  return out;
}

/** The first game number with no save, or null when every place is taken. */
export async function freeGame(max: number): Promise<string | null> {
  const taken = new Set((await savedGames(max)).map((g) => g.id));
  return gameIds(max).find((id) => !taken.has(id) && id !== activeGame()) ?? null;
}
