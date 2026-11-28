import type { GameState } from './state';

/** State is plain JSON, so a JSON round trip is a full deep copy. Public functions clone once, then mutate the draft. */
export function cloneState(state: GameState): GameState {
  return JSON.parse(JSON.stringify(state)) as GameState;
}
