import type { Content } from '@slow-matter/content';
import { dayValue, difficultyOf, planetEconomy } from './economy';
import { floorToNumber, product } from './fraction';
import { mapSlot } from './map';
import { keelsRecoverable } from './views';
import { schedule } from './events';
import { randomUint32 } from './rng';
import { sandboxOf } from './state';
import type {
  ActStart,
  Contract,
  Coordinates,
  EventOf,
  GameState,
  PlanetId,
  StoryState,
} from './state';

/**
 * The story layer (CAMPAIGN.md section 2): beats sent once per save, through the inbox. A beat that
 * answers something the player did arrives at once; one that waits for a day is spaced at least
 * the spacing apart from the last. Acts follow their gates. Nothing here touches play.
 */

const DAY = 86_400;
const HOUR = 3600;
const LOG = 'log';
/** Entry numbers start here: the instruments were logging before the founder woke. */
const FIRST_ENTRY = 200;

export interface BeatDetail {
  planetId?: PlanetId;
  target?: Coordinates;
  /** A number the text shows, such as a percentage. */
  figure?: number;
  /** A second number the text shows. */
  figure2?: number;
  /**
   * A variant of the beat's text, appended to its key: the same beat, told for another route
   * (the act 3 and act 5 fallbacks). Only for beats delivered at once.
   */
  variant?: string;
}

export function initialStory(): StoryState {
  return {
    act: 1,
    sent: [],
    // A day before the start, so the first spaced beat is not held back.
    lastStoryDelivery: -DAY,
    // Item 1 opens with the briefing.
    openItems: { 1: 'open' },
    closedBy: {},
    terms: [],
    records: [],
    cardsShown: [],
    entry: FIRST_ENTRY,
    actBegan: {},
  };
}

function beatOf(content: Content, id: string) {
  return content.correspondence.story.beats.find((b) => b.id === id);
}

/** The next instrument entry number. From the skip day, one entry in so many takes two numbers. */
function nextEntry(draft: GameState, content: Content, skip = false): number {
  const s = content.correspondence.story.logSkip;
  let n = draft.story.entry + 1;
  // In the Open Seam the numbers stop skipping (CAMPAIGN.md section 12).
  const open = sandboxOf(draft) === 'raise';
  const skips =
    !open &&
    (skip ||
      (draft.time >= s.fromDay * DAY && randomUint32(draft.seed, 'story', n) % s.oneIn === 0));
  if (skips) n += 1;
  draft.story.entry = n;
  return n;
}

/** Puts a beat in the inbox now, and opens, closes, and records what it names. Mutates. */
function deliver(draft: GameState, content: Content, id: string, detail: BeatDetail): void {
  const beat = beatOf(content, id);
  if (!beat) return;
  const entry = beat.sender === LOG ? nextEntry(draft, content, id === 'logGap') : null;
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'letter',
    sender: beat.sender,
    letter: `${id}${detail.variant ?? ''}`,
    planetId: detail.planetId ?? null,
    target: detail.target ? { ...detail.target } : null,
    period: null,
    entry,
    figure: detail.figure ?? null,
    ...(detail.figure2 !== undefined ? { figure2: detail.figure2 } : {}),
  });
  for (const n of beat.opens)
    if (draft.story.openItems[n] !== 'closed') draft.story.openItems[n] = 'open';
  for (const n of beat.closes) closeItem(draft, n, id);
  for (const term of beat.terms)
    if (!draft.story.terms.includes(term)) draft.story.terms.push(term);
}

export function closeItem(draft: GameState, n: number, by: string): void {
  if (draft.story.openItems[n] === 'closed') return;
  draft.story.openItems[n] = 'closed';
  draft.story.closedBy[n] = by;
}

/**
 * Sends a story beat once. Returns quietly if it was sent, or is not a beat. Mutates.
 * An "action" beat arrives at once and does not move the spacing clock.
 */
export function storyBeat(
  draft: GameState,
  content: Content,
  id: string,
  detail: BeatDetail = {},
): void {
  const beat = beatOf(content, id);
  if (!beat || draft.story.sent.includes(id)) return;
  draft.story.sent = [...draft.story.sent, id];
  if (beat.trigger === 'action') {
    deliver(draft, content, id, detail);
    return;
  }
  const spacing = content.correspondence.story.spacingHours * HOUR;
  const at = Math.max(draft.time, draft.story.lastStoryDelivery + spacing);
  draft.story.lastStoryDelivery = at;
  if (at <= draft.time) {
    deliver(draft, content, id, detail);
    return;
  }
  schedule(draft, {
    kind: 'storyBeat',
    time: at,
    beat: id,
    planetId: detail.planetId ?? null,
    target: detail.target ? { ...detail.target } : null,
  });
}

/** Sends a beat once at a set time, outside the spacing. Mutates. */
export function storyBeatAt(
  draft: GameState,
  content: Content,
  id: string,
  at: number,
  detail: BeatDetail = {},
): void {
  if (!beatOf(content, id) || draft.story.sent.includes(id)) return;
  draft.story.sent = [...draft.story.sent, id];
  schedule(draft, {
    kind: 'storyBeat',
    time: Math.max(draft.time, at),
    beat: id,
    planetId: detail.planetId ?? null,
    target: detail.target ? { ...detail.target } : null,
  });
}

/** Event handler: a spaced beat comes due. */
export function storyBeatDue(
  draft: GameState,
  event: EventOf<'storyBeat'>,
  content: Content,
): void {
  deliver(draft, content, event.beat, {
    ...(event.planetId ? { planetId: event.planetId } : {}),
    ...(event.target ? { target: event.target } : {}),
  });
}

/** Where a day beat happens: the charter world, or a place drawn from the story stream. */
function placeFor(draft: GameState, content: Content, beat: string): BeatDetail {
  const home = Object.values(draft.planets).find((p) => p.homeworld);
  if (beat === 'stability') {
    const { systemsPerRegion, slotsPerSystem } = content.planets;
    // Somewhere in the Drift, the second region.
    const system = systemsPerRegion + 1 + (randomUint32(draft.seed, 'story', 1) % systemsPerRegion);
    const slot = 1 + (randomUint32(draft.seed, 'story', 2) % slotsPerSystem);
    return { target: { system, slot } };
  }
  return home ? { planetId: home.id } : {};
}

/** When the first strike came, if it has. A save being migrated may not have the Vigil yet. */
function firstStrike(state: { vigil?: { firstStrikeAt: number | null } }): number | null {
  return state.vigil?.firstStrikeAt ?? null;
}

/** The act the gates allow now, one step past the current at most per call (CAMPAIGN.md section 3). */
function gatedAct(draft: GameState, content: Content): number {
  const d = difficultyOf(draft, content);
  const colonies = Object.values(draft.planets).some((p) => !p.homeworld);
  const act = draft.story.act;
  switch (act) {
    case 1:
      return colonies || draft.story.sent.includes('firstColony') ? 2 : 1;
    case 2:
      // The note always comes, by the yard or by the fallback day: the act follows it (S12).
      return draft.story.sent.includes('carriedNote') ? 3 : 2;
    case 3:
      return draft.time >= d.conquestStartDay * DAY ? 4 : 3;
    case 4:
      // The first strike launched at the player, or the sighting on the fallback day (S12).
      return firstStrike(draft) !== null || draft.story.sent.includes('stillPassing') ? 5 : 4;
    case 5:
      // The four lower Lambda records, and the floor after conquest start.
      return ['tally', 'proof', 'seal', 'standard'].every((r) => draft.story.records.includes(r)) &&
        draft.time >= (d.conquestStartDay + d.commitmentFloorDays) * DAY
        ? 6
        : 5;
    default:
      // After: set when an ending is played out.
      return act;
  }
}

/**
 * After every event and command: day beats that have come due, beats with several triggers, and
 * the act gates. Mutates.
 */
export function storyCheck(draft: GameState, content: Content): void {
  for (const beat of content.correspondence.story.beats) {
    if (beat.trigger === 'day' && beat.day !== undefined && draft.time >= beat.day * DAY)
      storyBeat(draft, content, beat.id, placeFor(draft, content, beat.id));
  }
  carriedNote(draft, content);
  introductions(draft, content);
  sighting(draft, content);
  afterProof(draft, content);
  for (
    let next = gatedAct(draft, content);
    next > draft.story.act;
    next = gatedAct(draft, content)
  ) {
    draft.story.act = next;
    draft.story.actBegan = { ...draft.story.actBegan, [next]: actCause(draft, next) };
    // The Factor forgets, in three beats and no more (S11).
    if (next === 4) storyBeat(draft, content, 'factorRepeat');
    if (next === 5) storyBeat(draft, content, 'factorTwice');
  }
  if (
    draft.story.act >= 6 &&
    draft.time >= content.correspondence.factor.reliefDay * DAY &&
    draft.story.sent.includes('factorTwice')
  )
    storyBeat(draft, content, 'factorRelief');
}

/**
 * A Chair that gives notice introduces itself first (STORY_PLAN.md 1.6): its introduction beat
 * comes on its day, with the second holding, or a set time before its notice, whichever is first.
 */
function introductions(draft: GameState, content: Content): void {
  const d = difficultyOf(draft, content);
  const before = content.correspondence.story.introBeforeNoticeDays;
  const holdings = Object.values(draft.planets).filter((p) => !p.homeworld).length;
  for (const notice of content.correspondence.conquestNotices) {
    if (!notice.introducedBy) continue;
    const due = (d.conquestStartDay - notice.daysBefore - before) * DAY;
    if (holdings >= 2 || draft.time >= due) storyBeat(draft, content, notice.introducedBy);
  }
}

/** When a beat reached the inbox, or null if it has not yet. */
export function deliveredAt(state: GameState, beat: string): number | null {
  const letter = state.inbox.find((r) => r.kind === 'letter' && r.letter === beat);
  return letter ? letter.time : null;
}

/** Whether a beat has reached the player: sent, and not still waiting for its delivery time. */
export function beatArrived(state: GameState, beat: string): boolean {
  return (
    state.story.sent.includes(beat) &&
    !state.events.some((e) => e.kind === 'storyBeat' && e.beat === beat)
  );
}

/**
 * The locale key of the act's aim, under the day counter. Act 1 names the capped bore only once
 * the first works have found it.
 */
export function aimKey(state: GameState): string {
  const act = state.story.act;
  if (act === 1 && !beatArrived(state, 'firstBuild')) return 'aim.1.before';
  return `aim.${String(act)}`;
}

/** What opened an act, read the moment it begins (STORY_PLAN.md 1.5). */
function actCause(draft: GameState, act: number): ActStart {
  const at = (cause: string, target: Coordinates | null = null): ActStart => ({
    time: draft.time,
    cause,
    target,
  });
  switch (act) {
    case 2: {
      const first = Object.values(draft.planets)
        .filter((p) => !p.homeworld)
        .sort(
          (a, b) => a.foundedAt - b.foundedAt || Number(a.id.slice(1)) - Number(b.id.slice(1)),
        )[0];
      return first ? at('anchorSet', { system: first.system, slot: first.slot }) : at('day');
    }
    case 3:
      return draft.story.sent.includes('carriedNote') ? at('note') : at('day');
    case 4:
      return at('reviews');
    case 5: {
      if (firstStrike(draft) === null) return at('day');
      const warned = [...draft.inbox].reverse().find((r) => r.kind === 'vigilWarning');
      const planet = warned && 'planetId' in warned ? draft.planets[warned.planetId] : undefined;
      return at('floor', planet ? { system: planet.system, slot: planet.slot } : null);
    }
    case 6:
      return at('records');
    default:
      return at('ending');
  }
}

/** The return as value: so many days of the empire's production (CAMPAIGN.md section 4). */
export function returnFigure(empireDayValue: number, content: Content): number {
  return content.correspondence.story.returnDays * empireDayValue;
}

/** The player has seen an act's chapter card. */
export function seeChapter(state: GameState, act: number): GameState {
  if (state.story.cardsShown.includes(act)) return state;
  return { ...state, story: { ...state.story, cardsShown: [...state.story.cardsShown, act] } };
}

/** The empire's production per day, as value. Kept here so the story needs no import cycle. */
function empirePerDay(draft: GameState, content: Content): number {
  return Object.values(draft.planets)
    .filter((p) => !p.occupation)
    .reduce((sum, p) => sum + dayValue(planetEconomy(draft, p, content).ratePerHour, content), 0);
}

/**
 * A record recovered from a house colony, the first time the player wins a battle there. It is
 * filed under Records, reported, and closes or opens items. Returns whether it is new. Mutates.
 */
export function grantRecord(
  draft: GameState,
  content: Content,
  record: string,
  at: Coordinates,
): boolean {
  const def = content.correspondence.story.records.find((r) => r.id === record);
  if (!def || draft.story.records.includes(record)) return false;
  draft.story.records = [...draft.story.records, record];
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'letter',
    sender: 'record',
    letter: record,
    planetId: null,
    target: { ...at },
    period: null,
    entry: null,
    figure: null,
  });
  for (const n of def.opens)
    if (draft.story.openItems[n] !== 'closed') draft.story.openItems[n] = 'open';
  for (const n of def.closes) closeItem(draft, n, record);
  // Proof releases the withheld lab work: hours credited to research, now and then later.
  if (record === 'proof') {
    creditResearch(draft, content.correspondence.story.proofCreditHours * HOUR);
    // The Factor's one public mistake, corrected (S11).
    if (draft.story.sent.includes('factorOldWorks')) storyBeat(draft, content, 'factorAmended');
    wellsAfterProof(draft, content);
  }
  return true;
}

/** Takes research time off the research in progress, and keeps the rest for what follows. */
function creditResearch(draft: GameState, seconds: number): void {
  draft.story.researchCredit = (draft.story.researchCredit ?? 0) + seconds;
  // The research under way that ends first takes the credit.
  const head = draft.research.queue
    .filter((q) => q.endsAt !== null)
    .sort((a, b) => (a.endsAt ?? 0) - (b.endsAt ?? 0))[0];
  if (head?.endsAt !== null && head?.endsAt !== undefined) {
    const take = Math.min(draft.story.researchCredit, Math.max(0, head.endsAt - draft.time));
    head.endsAt -= take;
    draft.story.researchCredit -= take;
    for (const e of draft.events)
      if (e.kind === 'researchComplete' && e.itemId === head.id) e.time = head.endsAt;
    draft.events.sort((a, b) => a.time - b.time || a.seq - b.seq);
  }
}

/** For research that starts now: how many of its seconds the Proof credit pays. Mutates. */
export function useResearchCredit(draft: GameState, seconds: number): number {
  const credit = draft.story.researchCredit ?? 0;
  if (credit <= 0) return 0;
  const take = Math.min(credit, seconds);
  draft.story.researchCredit = credit - take;
  return take;
}

/** The first yard broken starts the clock for the carried note. Mutates. */
export function noteYardBroken(draft: GameState): void {
  draft.story.yardBrokenAt ??= draft.time;
}

/**
 * The carried note (CAMPAIGN.md section 6): a day after the first broken yard, from day 8. It posts
 * a consignment of fuel to a meeting point in the Drift, with no expiry and no payment. Mutates.
 */
function carriedNote(draft: GameState, content: Content): void {
  const m = content.correspondence.story.meeting;
  const broken = draft.story.yardBrokenAt;
  if (draft.story.sent.includes('carriedNote')) return;
  // By the yard, a day after it broke; or, with no yard broken, on the fallback day (S12).
  const fallback = content.correspondence.story.act3FallbackDay * DAY;
  const byYard =
    broken !== undefined &&
    draft.time >= broken + m.afterYardBrokenHours * HOUR &&
    draft.time >= m.floorDay * DAY;
  const byFallback = broken === undefined && draft.time >= fallback;
  if (!byYard && !byFallback) return;
  const { systemsPerRegion, slotsPerSystem } = content.planets;
  const first = (m.region - 1) * systemsPerRegion + 1;
  // An empty slot in the Drift, drawn from the story stream.
  let target: Coordinates | null = null;
  for (let i = 0; i < 200 && !target; i++) {
    const c = {
      system: first + (randomUint32(draft.seed, 'story', 100 + 2 * i) % systemsPerRegion),
      slot: 1 + (randomUint32(draft.seed, 'story', 101 + 2 * i) % slotsPerSystem),
    };
    const taken =
      mapSlot(draft, content, c).kind !== 'empty' ||
      Object.values(draft.pirates.bases).some((b) => b.system === c.system && b.slot === c.slot);
    if (!taken) target = c;
  }
  if (!target) return;
  if (!draft.discovered.includes(target.system))
    draft.discovered = [...draft.discovered, target.system];
  const fuelWeight = content.economy.valueWeights.fuel;
  const fuel = Math.max(
    m.minFuel,
    floorToNumber(
      product(empirePerDay(draft, content), m.fuelDays, {
        num: fuelWeight.den,
        den: fuelWeight.num,
      }),
    ),
  );
  const contract: Contract = {
    id: `k${String(draft.nextId++)}`,
    resource: 'fuel',
    amount: fuel,
    reward: { resource: 'fuel', amount: 0 },
    target,
    offeredAt: draft.time,
    deadline: Number.MAX_SAFE_INTEGER,
    special: 'meeting',
  };
  draft.traders.contracts = [...draft.traders.contracts, contract];
  storyBeat(draft, content, 'carriedNote', { target });
  storyBeat(draft, content, 'carriedNoteText', {
    target,
    ...(byFallback ? { variant: 'Drift' } : {}),
  });
  storyBeat(draft, content, 'handwriting');
}

/** The meeting consignment is delivered: the dispatch, the notebook, breakers set back. Mutates. */
export function meetingHeld(draft: GameState, content: Content, at: Coordinates): void {
  storyBeat(draft, content, 'meeting', { target: at });
  if (!draft.story.records.includes('notebook1'))
    draft.story.records = [...draft.story.records, 'notebook1'];
  // Breakers in the Gallery are set back as if a yard had been broken there.
  draft.pirates.destroyed.push({
    region: content.correspondence.story.meeting.breakerRegion,
    at: draft.time,
  });
}

/**
 * A finding of Seam Studies (STORY_PLAN.md 7.3): one instrument entry per completed level, in the
 * founder's words, or, from a set level on and once Proof is held, from the closed file. Mutates.
 */
export function logFinding(draft: GameState, content: Content, research: string, level: number) {
  const f = content.correspondence.story.findings;
  if (research !== f.field || level < 1 || level > f.count) return;
  const fromFile = level >= f.fileFromLevel && draft.story.records.includes('proof');
  const home = Object.values(draft.planets).find((p) => p.homeworld);
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'letter',
    sender: LOG,
    letter: `${fromFile ? 'findingFile' : 'finding'}${String(level)}`,
    planetId: home?.id ?? null,
    target: null,
    period: null,
    entry: nextEntry(draft, content),
    figure: null,
  });
}

/**
 * Act 5 on the fallback day without a strike (S12): contacts cross one of the founder's systems
 * and do not turn. No battle, no loss, no hostile arrival. The floor and the crews' word come with
 * it, and the second note twelve hours later. Mutates.
 */
function sighting(draft: GameState, content: Content): void {
  if (draft.story.act !== 4 || firstStrike(draft) !== null) return;
  if (draft.story.sent.includes('stillPassing')) return;
  const d = difficultyOf(draft, content);
  const story = content.correspondence.story;
  const due = (d.conquestStartDay + d.firstStrikeDays + story.act5AfterFirstStrikesDays) * DAY;
  if (draft.time < due) return;
  const planets = Object.values(draft.planets)
    .filter((p) => !p.occupation)
    .sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
  const at = planets[randomUint32(draft.seed, 'story', 300) % Math.max(1, planets.length)];
  const target = at ? { system: at.system, slot: at.slot } : undefined;
  const where = target ? { target } : {};
  storyBeat(draft, content, 'stillPassing', where);
  storyBeat(draft, content, 'floorDropping', { ...where, variant: 'Passing' });
  storyBeat(draft, content, 'stillSeen', { ...where, variant: 'Passing' });
  storyBeatAt(draft, content, 'secondNote', draft.time + content.vigil.secondNoteHours * HOUR);
}

/**
 * After Proof, the first battle in which a hull thawed, on either side, is read again with its
 * own numbers (S13). Mutates.
 */
function afterProof(draft: GameState, content: Content): void {
  if (!draft.story.records.includes('proof') || draft.story.sent.includes('afterProof')) return;
  const proofAt = draft.inbox.find(
    (r) => r.kind === 'letter' && r.sender === 'record' && r.letter === 'proof',
  )?.time;
  if (proofAt === undefined) return;
  for (const r of draft.inbox) {
    if (r.kind !== 'battle' || r.time < proofAt) continue;
    const k = keelsRecoverable(draft, r, content);
    if (k.hulls === 0) continue;
    storyBeat(draft, content, 'afterProof', {
      target: r.location,
      figure: k.hulls,
      figure2: k.keels,
    });
    return;
  }
}

/**
 * After Proof, once: the Light Wells in service and the ore they have thawed (sealed S10). At
 * Proof if a well stands, or with the first well built after it. Mutates.
 */
export function wellsAfterProof(draft: GameState, content: Content): void {
  if (!draft.story.records.includes('proof') || draft.story.sent.includes('wellsAfterProof'))
    return;
  const wells = Object.values(draft.planets).reduce(
    (n, p) => n + ((p.buildings.fusionPlant ?? 0) > 0 ? 1 : 0),
    0,
  );
  if (wells === 0) return;
  storyBeat(draft, content, 'wellsAfterProof', {
    figure: wells,
    figure2: oreThawed(draft, content),
  });
}

/** Tonnes of ore the Light Wells have thawed to date: a view over the fuel they burned (S10). */
export function oreThawed(state: GameState, content: Content, planetId?: string): number {
  const per = content.correspondence.story.lightWell.fuelPerTonne;
  let fuel = 0;
  for (const p of Object.values(state.planets)) {
    if (planetId !== undefined && p.id !== planetId) continue;
    const w = p.wellFuel;
    if (!w) continue;
    fuel += w.total + Math.floor((w.perHour * (state.time - w.since)) / 3600);
  }
  return Math.floor(fuel / per);
}
