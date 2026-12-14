import { bundledContent, validateContent, type Content } from '@slow-matter/content';
import { TEST_MODE } from './testMode';

/**
 * Admin settings for playtesting: overrides applied on top of the bundled content data, kept in
 * this browser only. They change what the rules allow, not any saved game, and take effect after
 * a reload. Hidden from the navigation; reached through Settings or #admin. The overrides apply
 * only in test mode.
 */
export interface AdminConfig {
  buildQueueBaseSlots?: number;
  researchQueueSlots?: number;
  /** Game speed ids offered on the New Game screen. Absent: the normal ones, plus test speeds in test mode. */
  gameSpeeds?: string[];
}

const KEY = 'slow-matter.admin';

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function readAdmin(): AdminConfig {
  // A release build has no admin page, so overrides left in storage do nothing there.
  if (!TEST_MODE) return {};
  const text = storage()?.getItem(KEY);
  if (!text) return {};
  try {
    const raw = JSON.parse(text) as unknown;
    return typeof raw === 'object' && raw !== null ? raw : {};
  } catch {
    return {};
  }
}

export function writeAdmin(config: AdminConfig): void {
  storage()?.setItem(KEY, JSON.stringify(config));
}

export function clearAdmin(): void {
  storage()?.removeItem(KEY);
}

/** The bundled content with the admin overrides, validated like the original. Falls back on error. */
export function contentWith(config: AdminConfig): Content {
  const economy = bundledContent.economy as Record<string, unknown>;
  try {
    return validateContent({
      ...bundledContent,
      economy: {
        ...economy,
        ...(config.buildQueueBaseSlots === undefined
          ? {}
          : { buildQueueBaseSlots: config.buildQueueBaseSlots }),
        ...(config.researchQueueSlots === undefined
          ? {}
          : { researchQueueSlots: config.researchQueueSlots }),
      },
    });
  } catch {
    return validateContent(bundledContent);
  }
}

/** The speeds the New Game screen offers. */
export function offeredSpeeds(content: Content, config: AdminConfig): string[] {
  const all = content.settings.gameSpeeds;
  if (config.gameSpeeds) {
    const chosen = all.filter((s) => config.gameSpeeds?.includes(s.id)).map((s) => s.id);
    if (chosen.length > 0) return chosen;
  }
  return all.filter((s) => TEST_MODE || !s.test).map((s) => s.id);
}
