import { advance, type Content, type GameState } from '@slow-matter/core';

/** Game state plus the wall-clock time (ms) at which game time equals `state.time`. */
export interface Clocked {
  state: GameState;
  anchor: number;
}

/**
 * Wall clock to game time (ARCHITECTURE.md section 6). Game time advances by the whole seconds
 * elapsed since the anchor. The remainder stays on the anchor, so nothing drifts.
 * - A clock that moves backwards adds nothing: the anchor resets to now.
 * - Paused is a freeze: the anchor follows the wall clock, so paused time never counts.
 */
export function catchUp(clocked: Clocked, wallNow: number, content: Content): Clocked {
  const { state, anchor } = clocked;
  if (state.settings.paused || wallNow < anchor) return { state, anchor: wallNow };
  const seconds = Math.floor((wallNow - anchor) / 1000);
  if (seconds === 0) return clocked;
  return {
    state: advance(state, state.time + seconds, content, 'snapshot'),
    anchor: anchor + seconds * 1000,
  };
}
