import { useSyncExternalStore } from 'react';
import type { GameState, Report } from '@slow-matter/core';
import { gameKey } from './gameSlot';
import { reportGroup } from './reportGroup';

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
const latest = (reports: readonly Report[]) => reports.reduce((n, r) => Math.max(n, seq(r)), 0);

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
  try {
    const saved = text ? (JSON.parse(text) as Partial<Seen>) : null;
    if (saved?.seed === state.seed && typeof saved.reports === 'number')
      return {
        seed: state.seed,
        reports: saved.reports,
        letters: typeof saved.letters === 'number' ? saved.letters : 0,
      };
  } catch {
    /* Missing read marks must not hide mail or prevent opening the game. */
  }
  return { seed: state.seed, reports: 0, letters: 0 };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Unread reports and letters, and the newest seen of each, kept up to date. */
export function useUnread(state: GameState) {
  const text = useSyncExternalStore(subscribe, raw, () => null);
  const seen = seenFor(state, text);
  const counts = { reports: 0, letters: 0 };
  for (const r of state.inbox) {
    const group = reportGroup(r);
    if (group !== 'history' && seq(r) > seen[group]) counts[group]++;
  }
  return { ...counts, seen };
}

/** Marks everything of one kind up to now as seen. */
export function markSeen(state: GameState, kind: 'reports' | 'letters'): void {
  const seen = seenFor(state, raw());
  const items = state.inbox.filter((r) => reportGroup(r) === kind);
  const newest = latest(items);
  if (newest <= seen[kind]) return;
  write({ ...seen, [kind]: newest });
}

export { seq as reportSeq };
