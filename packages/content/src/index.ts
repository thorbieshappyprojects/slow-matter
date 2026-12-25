import { z } from 'zod';
import en from '../locales/en.json';
import buildingsJson from '../data/buildings.json';
import economyJson from '../data/economy.json';
import planetsJson from '../data/planets.json';
import settingsJson from '../data/settings.json';
import researchJson from '../data/research.json';
import shipsJson from '../data/ships.json';
import defencesJson from '../data/defences.json';
import travelJson from '../data/travel.json';
import combatJson from '../data/combat.json';
import piratesJson from '../data/pirates.json';
import tradersJson from '../data/traders.json';
import housesJson from '../data/houses.json';
import correspondenceJson from '../data/correspondence.json';
import glossaryJson from '../data/glossary.json';
import charterJson from '../data/charter.json';
import exportsJson from '../data/exports.json';
import notesJson from '../data/notes.json';
import leadsJson from '../data/leads.json';
import eventsJson from '../data/events.json';
import {
  buildingSchema,
  combatSchema,
  defenceSchema,
  economySchema,
  piratesSchema,
  tradersSchema,
  housesSchema,
  correspondenceSchema,
  glossarySchema,
  charterSchema,
  exportsSchema,
  notesSchema,
  leadsSchema,
  eventsSchema,
  researchSchema,
  shipSchema,
  travelSchema,
  localeSchema,
  planetsSchema,
  settingsSchema,
  type Building,
  type Combat,
  type Defence,
  type Economy,
  type Pirates,
  type Traders,
  type Houses,
  type Correspondence,
  type Glossary,
  type Charter,
  type Exports,
  type Notes,
  type Leads,
  type Events,
  type Research,
  type Ship,
  type Travel,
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
  readonly research: readonly Research[];
  readonly researchById: Readonly<Record<string, Research>>;
  readonly ships: readonly Ship[];
  readonly shipsById: Readonly<Record<string, Ship>>;
  readonly defences: readonly Defence[];
  readonly defencesById: Readonly<Record<string, Defence>>;
  readonly travel: Travel;
  readonly combat: Combat;
  readonly pirates: Pirates;
  readonly traders: Traders;
  readonly houses: Houses;
  readonly correspondence: Correspondence;
  readonly glossary: Glossary;
  readonly charter: Charter;
  readonly exports: Exports;
  readonly notes: Notes;
  readonly leads: Leads;
  readonly events: Events;
}

export interface RawContent {
  locale: unknown;
  buildings: unknown;
  economy: unknown;
  planets: unknown;
  settings: unknown;
  research: unknown;
  ships: unknown;
  defences: unknown;
  travel: unknown;
  combat: unknown;
  pirates: unknown;
  traders: unknown;
  houses: unknown;
  correspondence: unknown;
  glossary: unknown;
  charter: unknown;
  exports: unknown;
  notes: unknown;
  leads: unknown;
  events: unknown;
}

export const bundledContent: RawContent = {
  locale: en,
  buildings: buildingsJson,
  economy: economyJson,
  planets: planetsJson,
  settings: settingsJson,
  research: researchJson,
  ships: shipsJson,
  defences: defencesJson,
  travel: travelJson,
  combat: combatJson,
  pirates: piratesJson,
  traders: tradersJson,
  houses: housesJson,
  correspondence: correspondenceJson,
  glossary: glossaryJson,
  charter: charterJson,
  exports: exportsJson,
  notes: notesJson,
  leads: leadsJson,
  events: eventsJson,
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
  const research = parse(problems, 'data/research.json', z.array(researchSchema), raw.research);
  const ships = parse(problems, 'data/ships.json', z.array(shipSchema), raw.ships);
  const defences = parse(problems, 'data/defences.json', z.array(defenceSchema), raw.defences);
  const travel = parse(problems, 'data/travel.json', travelSchema, raw.travel);
  const combat = parse(problems, 'data/combat.json', combatSchema, raw.combat);
  const pirates = parse(problems, 'data/pirates.json', piratesSchema, raw.pirates);
  const traders = parse(problems, 'data/traders.json', tradersSchema, raw.traders);
  const houses = parse(problems, 'data/houses.json', housesSchema, raw.houses);
  const correspondence = parse(
    problems,
    'data/correspondence.json',
    correspondenceSchema,
    raw.correspondence,
  );
  const glossary = parse(problems, 'data/glossary.json', glossarySchema, raw.glossary);
  const charter = parse(problems, 'data/charter.json', charterSchema, raw.charter);
  const exportsData = parse(problems, 'data/exports.json', exportsSchema, raw.exports);
  const notes = parse(problems, 'data/notes.json', notesSchema, raw.notes);
  const leads = parse(problems, 'data/leads.json', leadsSchema, raw.leads);
  const events = parse(problems, 'data/events.json', eventsSchema, raw.events);
  if (
    !locale ||
    !buildings ||
    !economy ||
    !planets ||
    !settings ||
    !research ||
    !ships ||
    !defences ||
    !travel ||
    !combat ||
    !pirates ||
    !traders ||
    !houses ||
    !correspondence ||
    !glossary ||
    !charter ||
    !exportsData ||
    !notes ||
    !leads ||
    !events
  ) {
    throw new ContentError(problems);
  }

  function index<T extends { id: string }>(file: string, items: readonly T[]): Record<string, T> {
    const byId: Record<string, T> = {};
    for (const item of items) {
      if (item.id in byId) problems.push(`${file}: duplicate id "${item.id}"`);
      byId[item.id] = item;
    }
    return byId;
  }
  const buildingsById = index('data/buildings.json', buildings);
  const researchById = index('data/research.json', research);
  const shipsById = index('data/ships.json', ships);
  const defencesById = index('data/defences.json', defences);
  for (const id of Object.keys(shipsById)) {
    if (id in defencesById) problems.push(`data/ships.json: "${id}" is also a defence id`);
  }
  const checkRequirements = (
    file: string,
    ownerId: string,
    req: { buildings?: Record<string, number>; research: Record<string, number> },
  ) => {
    for (const b of Object.keys(req.buildings ?? {})) {
      if (!(b in buildingsById))
        problems.push(`${file}: ${ownerId} requires unknown building "${b}"`);
    }
    for (const r of Object.keys(req.research)) {
      if (!(r in researchById))
        problems.push(`${file}: ${ownerId} requires unknown research "${r}"`);
    }
  };
  for (const b of buildings) checkRequirements('data/buildings.json', b.id, b.requires);
  checkRequirements('data/economy.json', 'startResearch', { research: economy.startResearch });
  for (const r of research) {
    checkRequirements('data/research.json', r.id, r.requires);
    r.levels?.forEach((l, i) => {
      checkRequirements('data/research.json', `${r.id} level ${String(i + 1)}`, l.requires);
    });
    if (r.levels && r.levels.length !== r.maxLevel)
      problems.push(
        `data/research.json: ${r.id} lists ${String(r.levels.length)} levels, max ${String(r.maxLevel ?? 0)}`,
      );
    if (!(`research.${r.id}.name` in locale))
      problems.push(`locales/en.json: missing "research.${r.id}.name"`);
    if (!(`research.${r.id}.description` in locale))
      problems.push(`locales/en.json: missing "research.${r.id}.description"`);
  }
  for (const [file, units] of [
    ['data/ships.json', ships],
    ['data/defences.json', defences],
  ] as const) {
    for (const u of units) {
      checkRequirements(file, u.id, u.requires);
      for (const key of [`unit.${u.id}.name`, `unit.${u.id}.description`]) {
        if (!(key in locale)) problems.push(`locales/en.json: missing "${key}"`);
      }
    }
  }
  const unitIds = (c: Record<string, unknown>) => Object.keys(c);
  for (const t of pirates.raidTiers) {
    for (const u of unitIds(t.composition))
      if (!(u in shipsById)) problems.push(`data/pirates.json: unknown ship "${u}"`);
  }
  for (const t of pirates.baseTiers) {
    for (const u of unitIds(t.defences))
      if (!(u in defencesById)) problems.push(`data/pirates.json: unknown defence "${u}"`);
    if (t.shipComposition > pirates.raidTiers.length)
      problems.push(`data/pirates.json: tier ${String(t.tier)} ship composition out of range`);
  }
  if (traders.convoyIntervalHoursMin > traders.convoyIntervalHoursMax)
    problems.push('data/traders.json: convoy interval minimum above maximum');
  if (traders.contractRewardMinPercent > traders.contractRewardMaxPercent)
    problems.push('data/traders.json: contract reward minimum above maximum');
  for (const u of Object.keys(houses.composition))
    if (!(u in shipsById)) problems.push(`data/houses.json: unknown ship "${u}"`);
  for (const tier of houses.defenceTiers)
    for (const u of Object.keys(tier.defences))
      if (!(u in defencesById)) problems.push(`data/houses.json: unknown defence "${u}"`);
  for (const b of [...houses.capturedBuildings, ...houses.capturedStorage.buildings])
    if (!(b in buildingsById)) problems.push(`data/houses.json: unknown building "${b}"`);
  const maxLevel = houses.colonyLevels.length;
  if (houses.colonyLevels.some((l, i) => l.level !== i + 1))
    problems.push('data/houses.json: colony levels must be listed 1, 2, 3, ...');
  for (const h of houses.houses) {
    for (const c of h.colonies)
      if (!(`houseColony.${c.name}` in locale))
        problems.push(`locales/en.json: missing "houseColony.${c.name}"`);
    if (h.colonies.some((c) => c.level > maxLevel))
      problems.push(`data/houses.json: house ${h.id} has a colony level above ${String(maxLevel)}`);
    if (!(`house.${h.id}.name` in locale))
      problems.push(`locales/en.json: missing "house.${h.id}.name"`);
  }
  for (const n of [...planets.colonyNames, ...planets.icyColonyNames])
    if (!(`colonyName.${n}` in locale)) problems.push(`locales/en.json: missing "colonyName.${n}"`);
  for (const n of traders.convoyNames)
    if (!(`convoy.${n}` in locale)) problems.push(`locales/en.json: missing "convoy.${n}"`);
  for (let r = 1; r <= planets.systems / Math.max(1, planets.systemsPerRegion); r++)
    if (!(`region.${String(r)}.name` in locale))
      problems.push(`locales/en.json: missing "region.${String(r)}.name"`);
  for (const l of leads.order) {
    if (!(`lead.${l.id}.name` in locale))
      problems.push(`locales/en.json: missing "lead.${l.id}.name"`);
    for (const step of l.steps)
      if (!(`lead.${l.id}.${step}` in locale))
        problems.push(`locales/en.json: missing "lead.${l.id}.${step}"`);
  }
  for (const term of glossary.terms)
    if (!(`term.${term}.name` in locale) || !(`term.${term}.text` in locale))
      problems.push(`locales/en.json: missing the term "${term}"`);
  // The chart covers every system once, in order, and names known Houses.
  let nextSystem = 1;
  for (const run of houses.territory) {
    if (run.from !== nextSystem || run.to < run.from)
      problems.push(
        `data/houses.json: territory must cover systems in order from ${String(nextSystem)}`,
      );
    nextSystem = run.to + 1;
    if (!houses.houses.some((h) => h.id === run.house))
      problems.push(`data/houses.json: territory names unknown house "${run.house}"`);
  }
  if (nextSystem !== planets.systems + 1)
    problems.push(`data/houses.json: territory must end at system ${String(planets.systems)}`);
  for (const h of houses.houses) {
    for (const c of h.colonies) {
      if (c.system > planets.systems)
        problems.push(`data/houses.json: ${c.name} lies beyond system ${String(planets.systems)}`);
      if (!(`houseColony.${c.name}` in locale))
        problems.push(`locales/en.json: missing "houseColony.${c.name}"`);
    }
    for (const key of [`house.${h.id}.name`, `letter.from.${h.id}`])
      if (!(key in locale)) problems.push(`locales/en.json: missing "${key}"`);
  }
  if (!houses.houses.some((h) => h.id === houses.charterHouse))
    problems.push(`data/houses.json: unknown charter house "${houses.charterHouse}"`);
  if (!('garrisonShip' in shipsById)) problems.push('data/ships.json: no garrisonShip');
  if (pirates.baseTiers.some((t, i) => t.tier !== i + 1))
    problems.push('data/pirates.json: base tiers must be listed 1, 2, 3, ...');
  for (const b of buildings) {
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
  return {
    locale,
    buildings,
    buildingsById,
    economy,
    planets,
    settings,
    research,
    researchById,
    ships: ships.filter((s) => !s.houseOnly),
    shipsById,
    defences,
    defencesById,
    travel,
    combat,
    pirates,
    traders,
    houses,
    correspondence,
    glossary,
    charter,
    exports: exportsData,
    notes,
    leads,
    events,
  };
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
