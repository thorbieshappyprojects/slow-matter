import type { Content } from '@slow-matter/content';
import type { GameState, GameTime, RecordsState } from './state';

/**
 * Records and achievements (GAME_DESIGN.md section 11.2f, since 2026-12-13): what a founder may
 * publish to the Scores page on playslowmatter.com. Most are read straight from the state; the few
 * the state forgets (the most worlds at once, the largest export, raids beaten off) are counted
 * here as they happen. An achievement, once earned, is kept with the time it was earned.
 */

const DAY = 86_400;

/** The boards on the Scores page, in its order. `lower` boards rank the smallest value first. */
export const BOARDS = [
  { id: 'independentCharterDays', lower: true },
  { id: 'flagshipDays', lower: true },
  { id: 'metalMine', lower: false },
  { id: 'crystalMine', lower: false },
  { id: 'fuelRefinery', lower: false },
  { id: 'shipyard', lower: false },
  { id: 'seamStudies', lower: false },
  { id: 'worlds', lower: false },
  { id: 'outputPerDay', lower: false },
  { id: 'largestExport', lower: false },
  { id: 'fortune', lower: false },
] as const;
export type BoardId = (typeof BOARDS)[number]['id'];

export const ACHIEVEMENTS = [
  'houseFounded',
  'paidInFull',
  'neverShort',
  'ownBottom',
  'lotEighteen',
  'passagePaid',
  'longHaul',
  'yardAndExit',
  'noQuarter',
  'held',
  'threeHouses',
  'brutalCharter',
  'wide',
  'flagship',
  'flagshipBy30',
  'records',
] as const;
export type Achievement = (typeof ACHIEVEMENTS)[number];

export function initialRecords(): RecordsState {
  return {
    flagshipAt: null,
    maxWorlds: 1,
    maxOutputPerDay: 0,
    largestExport: 0,
    raidsBeaten: 0,
    takeoversBeaten: 0,
    passageDelivered: false,
    shortEarly: false,
    earned: {},
  };
}

/** The records of a game, also of one saved before they existed. Mutates to add them. */
export function recordsOf(draft: GameState): RecordsState {
  draft.campaign.records ??= initialRecords();
  return draft.campaign.records;
}

/** The records for reading; a save from before them reads as a fresh start. */
export function readRecords(state: GameState): RecordsState {
  return state.campaign.records ?? initialRecords();
}

const held = (state: GameState) => Object.values(state.planets).filter((p) => !p.occupation);

const highest = (state: GameState, building: string) =>
  Math.max(0, ...held(state).map((p) => p.buildings[building] ?? 0));

const flagshipBuilt = (state: GameState) =>
  held(state).some((p) => (p.ships.flagship ?? 0) > 0) ||
  Object.values(state.fleets).some((f) => (f.ships.flagship ?? 0) > 0);

function reached(state: GameState, r: RecordsState, id: Achievement, content: Content): boolean {
  const ending = state.campaign.ending?.kind;
  const worlds = held(state);
  switch (id) {
    case 'houseFounded':
      // Founded when a crew accepts the founder's first Assay-backed charter (founding.ts).
      return state.campaign.houseName !== undefined;
    case 'paidInFull':
      return state.charter.principal <= 0 && state.charter.standing !== 'broken';
    case 'neverShort':
      return state.charter.period >= 4 && !r.shortEarly;
    case 'ownBottom':
      return state.campaign.milestones.includes('ownFreighter');
    case 'lotEighteen':
      return state.campaign.milestones.includes('lead:mara:lot');
    case 'passagePaid':
      return r.passageDelivered;
    case 'longHaul':
      return Object.values(state.fleets).some(
        (f) => f.route && state.time - f.route.startedAt >= 7 * DAY,
      );
    case 'yardAndExit': {
      const names = new Set(worlds.map((p) => p.nameKey));
      return names.has('houseColony.forge') && names.has('houseColony.registry');
    }
    case 'noQuarter':
      return r.raidsBeaten >= 10;
    case 'held':
      return r.takeoversBeaten >= 1;
    case 'threeHouses': {
      const from = new Set(worlds.map((p) => p.takenFrom));
      return from.has('orrel') && from.has('vale') && from.has('quench');
    }
    case 'brutalCharter':
      return ending === 'independent' && state.settings.difficulty === 'brutal';
    case 'wide':
      return r.maxWorlds >= 20;
    case 'flagship':
      return r.flagshipAt !== null;
    case 'flagshipBy30':
      return r.flagshipAt !== null && r.flagshipAt < 30 * DAY;
    case 'records':
      return content.leads.order.every((l) =>
        l.steps.every((s) => state.campaign.milestones.includes(`lead:${l.id}:${s}`)),
      );
  }
}

/**
 * After every event and command: the running maximums, the flagship's day, and any achievement
 * newly reached. Mutates.
 */
export function recordsCheck(draft: GameState, content: Content): void {
  const r = recordsOf(draft);
  const worlds = held(draft);
  if (draft.campaign.ending?.kind === 'independent')
    r.bestFortune = Math.max(r.bestFortune ?? 0, draft.account?.earned ?? 0);
  r.maxWorlds = Math.max(r.maxWorlds, worlds.length);
  let perHour = 0;
  for (const p of worlds)
    perHour +=
      p.stocks.metal.ratePerHour + p.stocks.crystal.ratePerHour + p.stocks.fuel.ratePerHour;
  r.maxOutputPerDay = Math.max(r.maxOutputPerDay, Math.floor(perHour * 24));
  if (r.flagshipAt === null && flagshipBuilt(draft)) r.flagshipAt = draft.time;
  for (const id of ACHIEVEMENTS) {
    if (r.earned[id] !== undefined) continue;
    if (reached(draft, r, id, content)) r.earned[id] = draft.time;
  }
}

/** The values for each board this game has a value for. Days are game days, one decimal. */
export function boardValues(state: GameState): Partial<Record<BoardId, number>> {
  const r = readRecords(state);
  const days = (t: GameTime) => Math.round((t / DAY) * 10) / 10;
  const ending = state.campaign.ending;
  const out: Partial<Record<BoardId, number>> = {
    metalMine: highest(state, 'metalMine'),
    crystalMine: highest(state, 'crystalMine'),
    fuelRefinery: highest(state, 'fuelRefinery'),
    shipyard: highest(state, 'shipyard'),
    seamStudies: state.research.levels.extraction ?? 0,
    worlds: r.maxWorlds,
    outputPerDay: r.maxOutputPerDay,
  };
  if (r.largestExport > 0) out.largestExport = r.largestExport;
  if (r.flagshipAt !== null) out.flagshipDays = days(r.flagshipAt);
  if (ending?.kind === 'independent') {
    out.independentCharterDays = days(ending.at);
    // The Fortune opens with independence: lifetime earnings in notes, imports netted (2.1).
    out.fortune = Math.max(r.bestFortune ?? 0, state.account?.earned ?? 0);
  }
  return out;
}
