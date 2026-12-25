import type { Content } from '@slow-matter/content';
import type { Coordinates, CorrespondenceState, GameState, PlanetId } from './state';

/**
 * Correspondence: letters from the Houses and the Assay. Business letters (every conquest stage) are
 * always sent at once. Flavour letters keep a polite interval per sender: one that would come sooner
 * is not sent (the classes in correspondence.json).
 */

const DAY = 86_400;

export function initialCorrespondence(): CorrespondenceState {
  return { lastSent: {}, occasions: [] };
}

export interface LetterDetail {
  planetId?: PlanetId;
  target?: Coordinates;
  period?: number;
  /** A number the text shows. */
  figure?: number;
  /** A second line from the same sender. */
  extra?: string;
  /** A second number the text shows. */
  figure2?: number;
}

/** Whether a letter waits for the interval: flavour letters do, business letters never. */
export function isFlavour(content: Content, letter: string): boolean {
  return content.correspondence.letters[letter] !== 'business';
}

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
    figure: detail.figure ?? null,
    extra: detail.extra ?? null,
    ...(detail.figure2 ? { figure2: detail.figure2 } : {}),
  });
  return true;
}

/** Research explanations and requested guidance must not postpone other mail from Kit. */
export function sendKitNote(
  draft: GameState,
  content: Content,
  letter: string,
  detail: LetterDetail = {},
): void {
  const last = draft.correspondence.lastSent.kit;
  sendLetter(draft, content, 'kit', letter, detail, false);
  if (last === undefined) Reflect.deleteProperty(draft.correspondence.lastSent, 'kit');
  else draft.correspondence.lastSent.kit = last;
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

/** The House that holds the charter. */
export function charterHouse(content: Content): string {
  return content.houses.charterHouse;
}
