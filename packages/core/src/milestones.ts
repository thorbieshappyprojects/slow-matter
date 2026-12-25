import type { GameState } from './state';

/** Marks a milestone once. Mutates. */
export function markMilestone(draft: GameState, id: string): void {
  if (!draft.campaign.milestones.includes(id))
    draft.campaign.milestones = [...draft.campaign.milestones, id];
}
