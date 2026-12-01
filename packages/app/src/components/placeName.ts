import type { Coordinates, GameState } from '@slow-matter/core';
import { placeLabel } from './reportText';

/** "Serac (21:6)" for a named place, the coordinates alone for anything else. */
export function placeName(state: GameState, c: Coordinates): string {
  return placeLabel(state, c);
}
