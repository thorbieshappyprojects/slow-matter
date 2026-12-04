import type { Content } from '@slow-matter/content';
import { schedule } from './events';
import { dayValue, planetEconomy } from './economy';
import { returnFigure, storyBeat } from './story';
import type { Coordinates, CorrespondenceState, EventOf, GameState, PlanetId } from './state';

/**
 * Correspondence (STORY.md): letters from the Chairs and the Assay. They add character and have no
 * mechanical effect. Business letters (statements, notices, every conquest stage) are always sent at
 * once. Flavour letters keep a polite interval per sender: one that would come sooner is not sent
 * (STORY_PLAN.md 1.3, the classes in correspondence.json).
 */

const DAY = 86_400;

export function initialCorrespondence(): CorrespondenceState {
  return { lastSent: {}, occasions: [], stayFees: 0, damages: 0 };
}

export interface LetterDetail {
  planetId?: PlanetId;
  target?: Coordinates;
  period?: number;
  /** Statements: the return as value. */
  figure?: number;
  /** A second line from the same sender. */
  extra?: string;
  /** Statements: stay fees received in the period, as value. */
  fees?: number;
  /** A second number the text shows: on statements, the damages recorded. */
  figure2?: number;
}

/** Whether a letter waits for the interval: flavour letters do, business letters never. */
export function isFlavour(content: Content, letter: string): boolean {
  return content.correspondence.letters[letter] !== 'business';
}

/** The founder's own instruments. They are not a correspondent and keep no polite intervals. */
export const LOG_SENDER = 'log';

/**
 * Sends a letter. A flavour letter is not sent if the sender wrote too recently; `flavour` makes a
 * business letter flavour for this sending (a repeat). Returns whether it was sent. Mutates.
 */
export function sendLetter(
  draft: GameState,
  content: Content,
  sender: string,
  letter: string,
  detail: LetterDetail = {},
  flavour = isFlavour(content, letter),
): boolean {
  const last = draft.correspondence.lastSent[sender];
  if (
    flavour &&
    sender !== LOG_SENDER &&
    last !== undefined &&
    draft.time < last + content.correspondence.minDaysBetween * DAY
  )
    return false;
  draft.correspondence.lastSent[sender] = draft.time;
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'letter',
    sender,
    letter,
    planetId: detail.planetId ?? null,
    target: detail.target ? { ...detail.target } : null,
    period: detail.period ?? null,
    entry: null,
    figure: detail.figure ?? null,
    extra: detail.extra ?? null,
    ...(detail.fees ? { fees: detail.fees } : {}),
    ...(detail.figure2 ? { figure2: detail.figure2 } : {}),
  });
  return true;
}

/** A letter for an occasion that happens once per game, such as the first colony. Mutates. */
export function sendOnce(
  draft: GameState,
  content: Content,
  occasion: string,
  sender: string,
  letter: string,
  detail: LetterDetail = {},
): void {
  if (draft.correspondence.occasions.includes(occasion)) return;
  // The occasion is used only when its letter went out: a dropped flavour letter may come later.
  if (sendLetter(draft, content, sender, letter, detail))
    draft.correspondence.occasions = [...draft.correspondence.occasions, occasion];
}

/**
 * A story beat in the founder's log: once per game, the first time something happens. These pick
 * up the threads of the briefing (STORY.md, "Story in play"). Mutates.
 */
export function logOnce(
  draft: GameState,
  content: Content,
  beat: string,
  detail: LetterDetail = {},
): void {
  // Beats in the story table go through the story layer: once per save, numbered, spaced.
  if (content.correspondence.story.beats.some((b) => b.id === beat)) {
    storyBeat(draft, content, beat, {
      ...(detail.planetId ? { planetId: detail.planetId } : {}),
      ...(detail.target ? { target: detail.target } : {}),
    });
    return;
  }
  sendOnce(draft, content, `log:${beat}`, LOG_SENDER, beat, detail);
}

/** The charter world, where most beats are logged. */
export function charterWorld(draft: GameState) {
  return Object.values(draft.planets).find((p) => p.homeworld);
}

/** The house that holds the charter writes the statements. */
export function charterHouse(content: Content): string {
  return content.houses.charterHouse;
}

/** The charter letter now and the first statement a week later. */
export function startCorrespondence(draft: GameState, content: Content): void {
  const home = Object.values(draft.planets).find((p) => p.homeworld);
  sendOnce(draft, content, 'charter', charterHouse(content), 'charter', {
    ...(home ? { planetId: home.id } : {}),
  });
  scheduleStatement(draft, content, 1);
}

export function scheduleStatement(draft: GameState, content: Content, period: number): void {
  schedule(draft, {
    kind: 'statement',
    time: period * content.correspondence.statementDays * DAY,
    period,
  });
}

export function statement(draft: GameState, event: EventOf<'statement'>, content: Content): void {
  // Registry: the return is struck from the record, and statements stop.
  if (draft.story.records.includes('registry')) return;
  scheduleStatement(draft, content, event.period + 1);
  // The first statements each say a little more plainly why one world will not do.
  const letter =
    event.period <= content.correspondence.statementVariants
      ? `statement${String(event.period)}`
      : 'statement';
  const home = charterWorld(draft);
  // The return has a figure: so many days of what the founder's holdings make, read now.
  const perDay = Object.values(draft.planets)
    .filter((p) => !p.occupation)
    .reduce((sum, p) => sum + dayValue(planetEconomy(draft, p, content).ratePerHour, content), 0);
  sendLetter(draft, content, charterHouse(content), letter, {
    period: event.period,
    // Damages are added to the return they are recorded on.
    figure: returnFigure(perDay, content) + draft.correspondence.damages,
    ...(draft.story.records.includes('tally') ? { extra: 'statementReissue' } : {}),
    ...(home ? { planetId: home.id } : {}),
    // Where the stay fees went: received, and not applied to the return.
    ...(draft.correspondence.stayFees > 0 ? { fees: draft.correspondence.stayFees } : {}),
    // Damages recorded against the charter since the last statement (STORY_PLAN.md 10.1).
    ...(draft.correspondence.damages > 0 ? { figure2: draft.correspondence.damages } : {}),
  });
  draft.correspondence.stayFees = 0;
  draft.correspondence.damages = 0;
  // The first statement asks the question the rest of the game answers.
  if (event.period === 1) {
    if (draft.story.openItems[6] !== 'closed') draft.story.openItems[6] = 'open';
    for (const term of ['return', 'lien'])
      if (!draft.story.terms.includes(term)) draft.story.terms.push(term);
  }
}
