/**
 * Which game is open on this device (games.ts), and the browser keys that belong to it. Kept apart
 * from games.ts so screens can use it without the phone's file access.
 */

export const ACTIVE_KEY = 'slow-matter.campaign.activeGame';

/** The open game. Game 1 until another is chosen. */
export function activeGame(): string {
  try {
    const id = window.localStorage.getItem(ACTIVE_KEY);
    return id !== null && /^[1-9]\d*$/.test(id) ? id : '1';
  } catch {
    return '1';
  }
}

/** Every campaign slot has its own browser keys. */
export function keyOf(base: string, id: string): string {
  return `${base}.campaign.g${id}`;
}

/** A browser key for something the open game keeps outside its save. */
export function gameKey(base: string): string {
  return keyOf(base, activeGame());
}
