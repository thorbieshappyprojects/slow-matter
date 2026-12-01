import { translate } from '@slow-matter/content';
import { contentWith, readAdmin } from './admin';

/** The game's content, with any admin overrides from this browser applied. */
export const content = contentWith(readAdmin());

/** Every player-facing string goes through here (ARCHITECTURE.md section 5). */
export function t(key: string, params?: Readonly<Record<string, string | number>>): string {
  return translate(content.locale, key, params);
}

export const buildingName = (id: string) => t(`building.${id}.name`);

/** A unit's name for a count: "1 Striker", "2 Strikers". */
export const unitName = (id: string, count = 1) =>
  t(count === 1 ? `unit.${id}.name` : `unit.${id}.plural`);
