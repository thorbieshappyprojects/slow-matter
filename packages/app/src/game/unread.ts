import { useSyncExternalStore } from 'react';
import type { GameState, Report } from '@slow-matter/core';
import { gameKey } from './gameSlot';

/**
 * What the player has seen in the inbox, per game: the newest report and the newest letter they
 * had in view. Kept in the browser, not in the game state (USABILITY_PLAN.md: no new state).
 */
const KEY = gameKey('slow-matter.inboxSeen');
const listeners = new Set<() => void>();

interface Seen {
  seed: number;
  reports: number;
  letters: number;
}

const seq = (r: Report) => Number(r.id.slice(1));
const latest = (reports: readonly Report[]) => Math.max(0, ...reports.map(seq));

function raw(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function write(seen: Seen): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(seen));
  } catch {
    // Storage off: unread marks last for this visit only.
  }
  for (const l of listeners) l();
}

function seenFor(state: GameState, text: string | null): Seen {
  const saved = text ? (JSON.parse(text) as Partial<Seen>) : null;
  if (saved?.seed === state.seed && typeof saved.reports === 'number')
    return { seed: state.seed, reports: saved.reports, letters: saved.letters ?? 0 };
  // A game this browser has not seen: everything so far counts as read.
  const letters = state.inbox.filter((r) => r.kind === 'letter');
  const reports = state.inbox.filter((r) => r.kind !== 'letter');
  return { seed: state.seed, reports: latest(reports), letters: latest(letters) };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Unread reports and letters, and the newest seen of each, kept up to date. */
export function useUnread(state: GameState) {
  const text = useSyncExternalStore(subscribe, raw);
  const seen = seenFor(state, text);
  const reports = state.inbox.filter((r) => r.kind !== 'letter' && seq(r) > seen.reports).length;
  const letters = state.inbox.filter((r) => r.kind === 'letter' && seq(r) > seen.letters).length;
  return { reports, letters, seen };
}

/** Marks everything of one kind up to now as seen. */
export function markSeen(state: GameState, kind: 'reports' | 'letters'): void {
  const seen = seenFor(state, raw());
  const items = state.inbox.filter((r) => (kind === 'letters') === (r.kind === 'letter'));
  const newest = latest(items);
  if (newest <= seen[kind]) return;
  write({ ...seen, [kind]: newest });
}

export { seq as reportSeq };
