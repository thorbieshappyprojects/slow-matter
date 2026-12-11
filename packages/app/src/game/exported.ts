import { gameKey } from './gameSlot';

/**
 * When the player last exported a save, kept in the browser. Until the first export it counts from
 * the first time this browser saw the game, so a new player is not nagged at once.
 */
const KEY = gameKey('slow-matter.exportedAt');

export function exportedAt(): number {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return Number(raw);
    const now = Date.now();
    localStorage.setItem(KEY, String(now));
    return now;
  } catch {
    return Date.now();
  }
}

export function markExported(): void {
  try {
    localStorage.setItem(KEY, String(Date.now()));
  } catch {
    // Storage off: the prompt comes back next visit.
  }
}

/** Whether it is time to suggest an export. */
export function exportDue(hours: number): boolean {
  return Date.now() - exportedAt() >= hours * 3_600_000;
}
