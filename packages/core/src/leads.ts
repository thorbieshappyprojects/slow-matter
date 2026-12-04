import type { GameState } from './state';

/** Mara's lot eighteen can be carried: Mara has been met, and the lot is not yet delivered. */
export function lotReady(state: GameState): boolean {
  const m = state.campaign.milestones;
  return m.includes('lead:mara:meeting') && !m.includes('lead:mara:lot');
}
