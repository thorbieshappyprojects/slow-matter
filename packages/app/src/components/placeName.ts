import type { Coordinates, GameState } from '@slow-matter/core';
import { formatCoords } from '../format';
import { t } from '../i18n';
import { planetName } from './reportText';

/** "Serac (21:6)" for a named place, the coordinates alone for anything else. */
export function placeName(state: GameState, c: Coordinates): string {
  const coords = formatCoords(c);
  const own = Object.values(state.planets).find((p) => p.system === c.system && p.slot === c.slot);
  if (own) return `${planetName(state, own.id)} (${coords})`;
  const holding = Object.values(state.houses.colonies).find(
    (h) => h.system === c.system && h.slot === c.slot,
  );
  if (holding) return `${t(holding.nameKey)} (${coords})`;
  return coords;
}
