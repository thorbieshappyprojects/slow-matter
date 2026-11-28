import type { Content } from '@slow-matter/content';
import { cloneState } from './clone';
import { completeBuild } from './commands';
import type { GameState, GameTime } from './state';

/**
 * Processes every event at or before t in (time, seq) order and returns the new state at time t.
 * advance(advance(s, t1), t2) equals advance(s, t2). While paused, game time is frozen and the
 * state is returned unchanged.
 */
export function advance(state: GameState, t: GameTime, content: Content): GameState {
  if (!Number.isInteger(t)) throw new RangeError(`game time must be an integer, got ${String(t)}`);
  if (t < state.time)
    throw new RangeError(`cannot advance backwards from ${String(state.time)} to ${String(t)}`);
  if (state.settings.paused) return state;

  const draft = cloneState(state);
  for (
    let event = draft.events[0];
    event !== undefined && event.time <= t;
    event = draft.events[0]
  ) {
    draft.events.shift();
    draft.time = event.time;
    switch (event.kind) {
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- more event kinds arrive in later milestones
      case 'buildComplete':
        completeBuild(draft, event, content);
        break;
    }
  }
  draft.time = t;
  return draft;
}
