import { loadContent, translate } from '@slow-matter/content';

export const content = loadContent();

/** Every player-facing string goes through here (ARCHITECTURE.md section 5). */
export function t(key: string, params?: Readonly<Record<string, string | number>>): string {
  return translate(content.locale, key, params);
}

export const buildingName = (id: string) => t(`building.${id}.name`);
