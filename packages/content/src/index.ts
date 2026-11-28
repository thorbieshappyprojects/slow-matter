import { z } from 'zod';
import en from '../locales/en.json';
import buildingsJson from '../data/buildings.json';
import economyJson from '../data/economy.json';
import planetsJson from '../data/planets.json';
import settingsJson from '../data/settings.json';
import {
  buildingSchema,
  economySchema,
  localeSchema,
  planetsSchema,
  settingsSchema,
  type Building,
  type Economy,
  type Planets,
  type Settings,
} from './schemas';

export * from './schemas';

/** A flat map of message keys to English text. All player-facing text lives here. */
export type Locale = Readonly<Record<string, string>>;

export interface Content {
  readonly locale: Locale;
  /** In display order. Iterate this, not a record, wherever order affects results. */
  readonly buildings: readonly Building[];
  readonly buildingsById: Readonly<Record<string, Building>>;
  readonly economy: Economy;
  readonly planets: Planets;
  readonly settings: Settings;
}

export interface RawContent {
  locale: unknown;
  buildings: unknown;
  economy: unknown;
  planets: unknown;
  settings: unknown;
}

export const bundledContent: RawContent = {
  locale: en,
  buildings: buildingsJson,
  economy: economyJson,
  planets: planetsJson,
  settings: settingsJson,
};

export class ContentError extends Error {
  constructor(readonly problems: readonly string[]) {
    super(`Invalid content:\n${problems.join('\n')}`);
    this.name = 'ContentError';
  }
}

function parse<T>(
  problems: string[],
  file: string,
  schema: z.ZodType<T>,
  data: unknown,
): T | undefined {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  for (const issue of result.error.issues) {
    problems.push(`${file}: ${issue.path.join('.') || '(root)'}: ${issue.message}`);
  }
  return undefined;
}

/** Validates raw content and checks references between files. Throws ContentError listing every problem. */
export function validateContent(raw: RawContent): Content {
  const problems: string[] = [];
  const locale = parse(problems, 'locales/en.json', localeSchema, raw.locale);
  const buildings = parse(problems, 'data/buildings.json', z.array(buildingSchema), raw.buildings);
  const economy = parse(problems, 'data/economy.json', economySchema, raw.economy);
  const planets = parse(problems, 'data/planets.json', planetsSchema, raw.planets);
  const settings = parse(problems, 'data/settings.json', settingsSchema, raw.settings);
  if (!locale || !buildings || !economy || !planets || !settings) throw new ContentError(problems);

  const buildingsById: Record<string, Building> = {};
  for (const b of buildings) {
    if (b.id in buildingsById) problems.push(`data/buildings.json: duplicate id "${b.id}"`);
    buildingsById[b.id] = b;
  }
  for (const b of buildings) {
    for (const req of Object.keys(b.requires.buildings)) {
      if (!(req in buildingsById))
        problems.push(`data/buildings.json: ${b.id} requires unknown building "${req}"`);
    }
    for (const key of [`building.${b.id}.name`, `building.${b.id}.description`]) {
      if (!(key in locale)) problems.push(`locales/en.json: missing "${key}"`);
    }
  }
  for (const key of Object.keys(economy.startBuildings)) {
    if (!(key in buildingsById))
      problems.push(`data/economy.json: unknown start building "${key}"`);
  }
  if (!settings.difficulties.some((d) => d.id === settings.defaultDifficulty)) {
    problems.push(`data/settings.json: unknown default difficulty "${settings.defaultDifficulty}"`);
  }
  if (!settings.gameSpeeds.some((s) => s.id === settings.defaultGameSpeed)) {
    problems.push(`data/settings.json: unknown default game speed "${settings.defaultGameSpeed}"`);
  }
  const slots = planets.slots.map((s) => s.slot);
  if (slots.join() !== Array.from({ length: planets.slotsPerSystem }, (_, i) => i + 1).join()) {
    problems.push('data/planets.json: slots must be listed 1 to slotsPerSystem in order');
  }
  if (planets.systems % planets.systemsPerRegion !== 0) {
    problems.push('data/planets.json: systems must divide evenly into regions');
  }

  if (problems.length > 0) throw new ContentError(problems);
  return { locale, buildings, buildingsById, economy, planets, settings };
}

let cached: Content | undefined;

export function loadContent(): Content {
  cached ??= validateContent(bundledContent);
  return cached;
}

/** Looks up a message and fills `{name}` placeholders. Falls back to the key so gaps are visible. */
export function translate(
  locale: Locale,
  key: string,
  params: Readonly<Record<string, string | number>> = {},
): string {
  const text = locale[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}
