import type { StoryState } from './state';

/** The story layer of 2.0 starts empty: the Terms list. Later waves add collections and leads. */
export function initialStory(): StoryState {
  return { terms: [] };
}
