import { RESOURCES, type Content } from '@slow-matter/content';
import { nextColonyNameKey } from './colonies';
import { payWaiting } from './commands';
import { recompute, recomputeAll, settle } from './economy';
import { startNextResearch } from './research';
import { scheduleFlare } from './flares';
import { scheduleSample, takeSample } from './history';
import { initialHouses, updateExposure } from './houses';
import { initialCorrespondence, scheduleStatement } from './letters';
import { setUpHouses, setUpSeam } from './newGame';
import { initialTraders, scheduleTraders } from './traders';
import { SCHEMA_VERSION, type GameState, type HostileFleet, type Planet } from './state';
import { initialVigil, scheduleVigil } from './vigil';
import { initialStory, storyCheck } from './story';

/**
 * One save is one JSON document: the game state plus the client's wall-clock bookkeeping
 * (ARCHITECTURE.md section 14). Clients without a wall clock, such as the CLI, omit `wall`.
 */
export interface SaveFile {
  format: 'slow-matter-save';
  state: GameState;
  wall?: { anchor: number; marks?: WallMark[] };
}

/**
 * One fixed point between game time and the real clock, kept by the client: at real time `real`
 * (ms) the game stood at `time`, and from there it ran `rate` game seconds per real second (0 while
 * paused). The client adds one at every pause, unpause, and clock-rate change, so it can tell the
 * real time of any game time. Data only: core never reads a clock.
 */
export interface WallMark {
  time: number;
  real: number;
  rate: number;
}

function wallMarks(raw: unknown): WallMark[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const marks: WallMark[] = [];
  for (const m of raw as unknown[]) {
    if (typeof m !== 'object' || m === null) return undefined;
    const { time, real, rate } = m as Record<string, unknown>;
    if (
      typeof time !== 'number' ||
      typeof real !== 'number' ||
      typeof rate !== 'number' ||
      !Number.isFinite(time) ||
      !Number.isFinite(real) ||
      !Number.isFinite(rate) ||
      rate < 0
    )
      return undefined;
    marks.push({ time, real, rate });
  }
  return marks;
}

export class SaveError extends Error {
  override name = 'SaveError';
}

/**
 * Migrations run in sequence: entry i upgrades a schema i + 1 state to schema i + 2.
 * An old save must always load, so entries are only ever appended.
 */
const DAY = 86_400;

type Migration = (state: Record<string, unknown>, content: Content) => Record<string, unknown>;

const MIGRATIONS: readonly Migration[] = [
  // 1 -> 2: research queue, shipyard, fleets, the map, and pirates (milestones 4 and 5).
  (raw, content) => {
    const state = raw as unknown as GameState;
    for (const planet of Object.values(state.planets) as Partial<Planet>[]) {
      planet.ships ??= {};
      planet.defences ??= {};
      planet.shipyard ??= [];
      planet.fusionThrottle ??= null;
    }
    state.research.queue = [];
    state.fleets = {};
    state.hostiles = {};
    state.discovered = [];
    state.pirates = { bases: {}, lastRaid: {}, destroyed: [] };
    state.debris = {};
    state.intel = {};
    const home = Object.values(state.planets).find((p) => p.homeworld);
    if (home) setUpSeam(state, content, home.system);
    return state as unknown as Record<string, unknown>;
  },
  // 2 -> 3: colonies, mercenaries, and traders (milestone 6).
  (raw, content) => {
    const state = raw as unknown as GameState;
    for (const planet of Object.values(state.planets) as Partial<Planet>[]) {
      planet.mercenaries ??= [];
      planet.foundedAt ??= 0;
    }
    state.traders = initialTraders();
    scheduleTraders(state, content);
    return state as unknown as Record<string, unknown>;
  },
  // 3 -> 4: houses, exposure, and occupation (milestone 7).
  (raw, content) => {
    const state = raw as unknown as GameState;
    for (const planet of Object.values(state.planets) as Partial<Planet>[]) {
      planet.exposedSince ??= null;
      planet.occupation ??= null;
    }
    for (const h of Object.values(state.hostiles) as Partial<HostileFleet>[]) {
      h.house ??= null;
      h.stage ??= null;
      h.tribute ??= null;
    }
    state.houses = initialHouses(content);
    const home = Object.values(state.planets).find((p) => p.homeworld);
    if (home) setUpHouses(state, content, home.system);
    // Correspondence arrives in schema 5; exposure may already want to write.
    state.correspondence = initialCorrespondence();
    updateExposure(state, content);
    return state as unknown as Record<string, unknown>;
  },
  // 4 -> 5: names from STORY.md, house ids, correspondence.
  (raw, content) => {
    const state = raw as unknown as GameState;
    const ids: Record<string, string> = { first: 'lambda', far: 'quench' };
    const rename = (id: string) => ids[id] ?? id;
    // House ids appear wherever a house is named: rewrite them all in one pass.
    const walk = (value: unknown): unknown => {
      if (Array.isArray(value)) return value.map(walk);
      if (value === null || typeof value !== 'object') return value;
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value)) {
        out[k] = k === 'house' && typeof v === 'string' ? rename(v) : walk(v);
      }
      return out;
    };
    const s = walk(state) as GameState;
    const houses: GameState['houses']['houses'] = {};
    for (const [id, record] of Object.entries(s.houses.houses)) {
      houses[rename(id)] = { ...record, id: rename(id) };
    }
    s.houses.houses = houses;
    for (const colony of Object.values(s.houses.colonies)) {
      const entry = content.houses.houses
        .find((h) => h.id === colony.house)
        ?.colonies.find((c) => c.level === colony.level);
      colony.nameKey = `houseColony.${entry?.name ?? ''}`;
    }
    s.nextColonyName = 0;
    for (const planet of Object.values(s.planets).sort(
      (a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)),
    )) {
      planet.name = null;
      planet.nameKey = planet.homeworld ? 'planet.homeworld' : nextColonyNameKey(s, content);
    }
    if (s.traders.convoy)
      s.traders.convoy.nameKey = `convoy.${content.traders.convoyNames[0] ?? ''}`;
    for (const r of s.inbox)
      if (r.kind === 'convoyArrived') r.convoy = `convoy.${content.traders.convoyNames[0] ?? ''}`;
    s.correspondence = initialCorrespondence();
    s.correspondence.occasions = ['charter'];
    const days = content.correspondence.statementDays * 86_400;
    scheduleStatement(s, content, Math.floor(s.time / days) + 1);
    return s as unknown as Record<string, unknown>;
  },
  // 5 -> 6: production history for the dashboard.
  (raw, content) => {
    const state = raw as unknown as GameState;
    state.history = [];
    takeSample(state, content);
    scheduleSample(state, content);
    return state as unknown as Record<string, unknown>;
  },
  // 6 -> 7: queue items may wait unpaid. Everything queued before was paid.
  (raw) => {
    const state = raw as unknown as GameState;
    for (const planet of Object.values(state.planets))
      for (const item of planet.queue as Partial<GameState['planets'][string]['queue'][number]>[])
        item.paid ??= true;
    return state as unknown as Record<string, unknown>;
  },
  // 7 -> 8: research may wait unpaid too. Everything queued before was paid.
  (raw) => {
    const state = raw as unknown as GameState;
    for (const item of state.research.queue as Partial<GameState['research']['queue'][number]>[])
      item.paid ??= true;
    return state as unknown as Record<string, unknown>;
  },
  // 8 -> 9: shipyard orders may wait unpaid. Every order placed before was paid.
  (raw) => {
    const state = raw as unknown as GameState;
    for (const planet of Object.values(state.planets))
      for (const order of planet.shipyard as Partial<
        GameState['planets'][string]['shipyard'][number]
      >[])
        order.paid ??= true;
    return state as unknown as Record<string, unknown>;
  },
  // 9 -> 10: an item too big for storage no longer holds its queue. Queues stuck behind one before
  // this rule start moving at once.
  nudgeQueues,
  // 10 -> 11: a planet's payment alarm could be lost when the shared research queue moved, leaving
  // an affordable item waiting for good. Queues stuck that way start moving at once.
  nudgeQueues,
  // 11 -> 12: depots and tanks hold more (10,000 x 1.8^L). Capacity is rewritten from the buildings,
  // and anything that now fits is paid.
  nudgeQueues,
  // 12 -> 13: the story layer. Beats already sent as log entries count as sent; day beats whose day
  // has passed are marked sent without being delivered; the act follows the gates, and only the
  // current act's chapter card is still to be seen.
  (raw, content) => {
    const state = raw as unknown as GameState;
    const story = initialStory();
    const occasions = state.correspondence.occasions;
    for (const beat of content.correspondence.story.beats) {
      const past = beat.trigger === 'day' && beat.day !== undefined && state.time >= beat.day * DAY;
      if (!occasions.includes(`log:${beat.id}`) && !past) continue;
      story.sent.push(beat.id);
      for (const n of beat.opens) story.openItems[n] = 'open';
      for (const term of beat.terms) if (!story.terms.includes(term)) story.terms.push(term);
    }
    if (state.time >= content.correspondence.statementDays * DAY) story.openItems[6] = 'open';
    story.entry += state.inbox.filter((r) => r.kind === 'letter' && r.sender === 'log').length;
    state.story = story;
    storyCheck(state, content);
    state.story.cardsShown = Array.from({ length: state.story.act - 1 }, (_, i) => i + 1);
    return state as unknown as Record<string, unknown>;
  },
  // 13 -> 14: the carried note follows the first broken yard. Yards broken before the clock was
  // kept are found in the inbox.
  (raw) => {
    const state = raw as unknown as GameState;
    const first = state.inbox.find(
      (r) => r.kind === 'battle' && r.baseDestroyed && r.attacker.owner === 'player',
    );
    if (first && state.story.yardBrokenAt === undefined) state.story.yardBrokenAt = first.time;
    return state as unknown as Record<string, unknown>;
  },
  // 14 -> 15: the Vigil (step 7b). A save past its first times gets its events now.
  (raw, content) => {
    const state = raw as unknown as GameState;
    state.vigil = initialVigil();
    scheduleVigil(state, content);
    return state as unknown as Record<string, unknown>;
  },
  // 15 -> 16: the finale (step 7c): the Commitment step, the choice, the last operation.
  (raw) => {
    const state = raw as unknown as GameState;
    state.vigil = { ...initialVigil(), ...state.vigil };
    return state as unknown as Record<string, unknown>;
  },
  // 16 -> 17: story wave 1 (STORY_PLAN.md 1.5). What opened each act is kept from now on; acts
  // begun before are left without a cause, and cards already seen stay seen.
  (raw) => {
    const state = raw as unknown as GameState;
    state.story = { ...state.story, actBegan: { ...state.story.actBegan } };
    return state as unknown as Record<string, unknown>;
  },
  // 17 -> 18: story wave 2 (STORY_PLAN.md 6.1). Stay fees are booked from now on.
  (raw) => {
    const state = raw as unknown as GameState;
    state.correspondence = { ...state.correspondence, stayFees: 0 };
    return state as unknown as Record<string, unknown>;
  },
  // 18 -> 19: story wave 3, the research tree (STORY_PLAN.md 7 and 11).
  (raw, content) => migrateResearchTree(raw as unknown as GameState, content),
  // 19 -> 20: story wave 6 (STORY_PLAN.md 10 and 11). The save keeps the map it was made with
  // (version 1: the old trait table and yard tiers); no damages booked yet; flares from now on;
  // the Light Wells' fuel is counted from now.
  (raw, content) => {
    const state = raw as unknown as GameState;
    state.mapVersion = 1;
    state.correspondence = { ...state.correspondence, damages: 0 };
    for (const p of Object.values(state.planets))
      p.wellFuel = { perHour: 0, since: state.time, total: 0 };
    recomputeAll(state, content);
    if (!state.events.some((e) => e.kind === 'solarFlare'))
      scheduleFlare(state, content, state.time);
    return state as unknown as Record<string, unknown>;
  },
];

/** Fields removed in wave 3. */
const OLD_FIELDS = ['shallowDrive', 'deepDrive', 'abyssalDrive', 'cargoEngineering', 'cryogenics'];

/**
 * Wave 3: the three drives become Keel Cutting and Depth, Cargo Engineering and Cryogenics become
 * Trim. Keel Cutting is the highest grade whose old requirement was met, so every hull a save could
 * order it still can; Depth is set so no ship flies slower; Trim takes the higher of the two. A
 * queued item of a removed field is refunded in full. Mutates and returns the state.
 */
export function migrateResearchTree(state: GameState, content: Content): Record<string, unknown> {
  const levels = state.research.levels;
  const shallow = levels.shallowDrive ?? 0;
  const deep = levels.deepDrive ?? 0;
  const abyssal = levels.abyssalDrive ?? 0;
  const grade =
    abyssal >= 7
      ? 9
      : abyssal >= 5
        ? 8
        : abyssal >= 2 || deep >= 6
          ? 7
          : deep >= 4
            ? 6
            : shallow >= 4 || deep >= 2
              ? 4
              : shallow >= 3
                ? 3
                : shallow >= 2
                  ? 2
                  : 1;
  // Old drive bonuses were 10, 20 and 30% per level; Depth gives its own rate to every ship.
  const rate =
    content.researchById.depth?.effects.find((e) => e.type === 'speed')?.percentPerLevel ?? 15;
  // A save that could order the Lancer (Abyssal Drive 4) keeps it: Depth at least its gate.
  const lancerDepth = abyssal >= 4 ? (content.shipsById.lancer?.requires.research.depth ?? 0) : 0;
  const depth = Math.max(
    lancerDepth,
    Math.ceil(Math.max(shallow * 10, deep * 20, abyssal * 30) / rate),
  );
  const trim = Math.max(levels.cargoEngineering ?? 0, levels.cryogenics ?? 0);
  for (const id of OLD_FIELDS) Reflect.deleteProperty(levels, id);
  levels.keelCutting = Math.max(levels.keelCutting ?? 0, grade);
  if (depth > 0) levels.depth = Math.max(levels.depth ?? 0, depth);
  if (trim > 0) levels.trim = Math.max(levels.trim ?? 0, trim);
  const removed = state.research.queue.filter((q) => OLD_FIELDS.includes(q.research));
  for (const item of removed) {
    const planet = state.planets[item.planetId];
    if (planet && item.paid) {
      settle(planet, state.time);
      for (const r of RESOURCES) planet.stocks[r].amount += item.cost[r];
    }
  }
  const ids = new Set(removed.map((q) => q.id));
  state.research.queue = state.research.queue.filter((q) => !ids.has(q.id));
  state.events = state.events.filter((e) => !(e.kind === 'researchComplete' && ids.has(e.itemId)));
  recomputeAll(state, content);
  startNextResearch(state, content);
  return state as unknown as Record<string, unknown>;
}

function nudgeQueues(raw: Record<string, unknown>, content: Content): Record<string, unknown> {
  const state = raw as unknown as GameState;
  for (const id of Object.keys(state.planets).sort()) {
    const planet = state.planets[id];
    if (!planet || planet.occupation) continue;
    settle(planet, state.time);
    recompute(state, planet, content);
    payWaiting(state, planet, content);
  }
  return state as unknown as Record<string, unknown>;
}

export function encodeSave(file: SaveFile): string {
  return JSON.stringify(file);
}

/** Parses a save and migrates it to the current schema. Throws SaveError for anything that is not a save. */
export function decodeSave(text: string, content: Content): SaveFile {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SaveError('not valid JSON');
  }
  if (
    typeof raw !== 'object' ||
    raw === null ||
    (raw as { format?: unknown }).format !== 'slow-matter-save'
  ) {
    throw new SaveError('not a Slow Matter save');
  }
  const file = raw as { state?: unknown; wall?: unknown };
  if (typeof file.state !== 'object' || file.state === null)
    throw new SaveError('save has no state');
  let state = file.state as Record<string, unknown>;
  const version = state.schemaVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new SaveError('save has no schema version');
  }
  if (version > SCHEMA_VERSION) {
    throw new SaveError(
      `save is from a newer version (schema ${String(version)}, this build reads ${String(SCHEMA_VERSION)})`,
    );
  }
  for (let v = version; v < SCHEMA_VERSION; v++) {
    const migrate = MIGRATIONS[v - 1];
    if (!migrate) throw new SaveError(`no migration from schema ${String(v)}`);
    state = { ...migrate(state, content), schemaVersion: v + 1 };
  }
  const wall = file.wall as { anchor?: unknown; marks?: unknown } | undefined;
  const anchor = wall?.anchor;
  // Unreadable marks are dropped, not fatal: the client starts a new timeline from the anchor.
  const marks = wallMarks(wall?.marks);
  return {
    format: 'slow-matter-save',
    state: state as unknown as GameState,
    ...(typeof anchor === 'number' && Number.isFinite(anchor)
      ? { wall: marks ? { anchor, marks } : { anchor } }
      : {}),
  };
}
