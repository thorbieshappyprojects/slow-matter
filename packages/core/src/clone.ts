import type { GameState } from './state';

/**
 * Reports are append-only snapshots. Share past reports, copy the list before appending, and
 * deep-copy mutable game data. Long campaigns otherwise serialise years of mail every tick.
 */
export function cloneState(state: GameState): GameState {
  const draft = JSON.parse(JSON.stringify({ ...state, inbox: [] })) as GameState;
  draft.inbox = state.inbox.slice();
  return draft;
}
