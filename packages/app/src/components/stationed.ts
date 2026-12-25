import type { Planet } from '@slow-matter/core';
import { content } from '../i18n';

/** Ships at a planet in two counts: armed and unarmed (`armed` in ships.json). */
export function stationedCounts(planet: Planet): { armed: number; unarmed: number } {
  let armed = 0;
  let unarmed = 0;
  for (const ship of content.ships) {
    const n = planet.ships[ship.id] ?? 0;
    if (ship.armed) armed += n;
    else unarmed += n;
  }
  return { armed, unarmed };
}
