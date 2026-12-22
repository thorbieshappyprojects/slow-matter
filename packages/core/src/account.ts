import type { Content } from '@slow-matter/content';
import { cloneState } from './clone';
import { fail, type CommandResult } from './errors';
import { schedule } from './events';
import { startWork, updateResearchEnd, workView } from './work';
import { floorToNumber, product } from './fraction';
import { nextResearchLevel, researchCost } from './research';
import type { AccountState, Evidence, GameState, Receipt } from './state';
import { valueOf } from './units';

/**
 * The founder's account at the Assay (GAME_DESIGN.md section 3, 2.1). Notes are paid in on
 * delivery at the exit and kept here, out of reach of raids and of the break with Lambda. Each
 * payment in or out leaves a receipt. Research licences bought from the Houses are kept here until
 * the level they cover starts. Evidence of the founder's dealings with the Houses is recorded here
 * from the start, for the pacts that follow the break (docs/story/HOUSE_PACTS.md).
 */

const HOUR = 3600;

export function emptyAccount(): AccountState {
  return { notes: 0, earned: 0, receipts: [], licences: {}, evidence: [] };
}

/** The account of a game, also one saved before accounts existed. Mutates to add it. */
export function accountOf(draft: GameState): AccountState {
  draft.account ??= emptyAccount();
  return draft.account;
}

/** The account for reading; a save from before it reads as empty. */
export function readAccount(state: GameState): AccountState {
  return state.account ?? emptyAccount();
}

/** Pays notes in or out and keeps the receipt. `earned` counts toward the Fortune. Mutates. */
export function settleNotes(
  draft: GameState,
  content: Content,
  receipt: Omit<Receipt, 'id' | 'time'>,
  earned = false,
): void {
  const account = accountOf(draft);
  account.notes += receipt.notes;
  if (earned && receipt.notes > 0) account.earned += receipt.notes;
  account.receipts = [
    { id: `n${String(draft.nextId++)}`, time: draft.time, ...receipt },
    ...account.receipts,
  ].slice(0, content.notes.receiptsKept);
}

/** Records a dealing a House can cite later; one per action, House and place. Mutates. */
export function recordEvidence(draft: GameState, evidence: Omit<Evidence, 'time'>): void {
  const list = accountOf(draft).evidence;
  const same = (e: Evidence) =>
    e.house === evidence.house &&
    e.action === evidence.action &&
    e.target?.system === evidence.target?.system &&
    e.target?.slot === evidence.target?.slot;
  const kept = list.filter((e) => !same(e));
  accountOf(draft).evidence = [
    ...kept,
    {
      ...evidence,
      ...(evidence.target ? { target: { ...evidence.target } } : {}),
      time: draft.time,
    },
  ];
}

/** Orrel's passage for a cargo, in notes: a share of its value, halved once Anik's record is known. */
export function passageNotes(
  cargo: { metal: number; crystal: number },
  content: Content,
  state?: GameState,
): number {
  const anik = state?.campaign.milestones.includes('lead:anik:orders') === true;
  return floorToNumber(
    product(
      valueOf({ ...cargo, fuel: 0 }, content),
      content.notes.passageShare,
      anik ? content.leads.rewards.orrelPassageShare : { num: 1, den: 1 },
    ),
  );
}

/** The founder's fee for carrying Mara's lot: a share of its value. */
export function freightFee(content: Content): number {
  return floorToNumber(
    product(
      valueOf({ metal: content.leads.lotMetal, crystal: 0, fuel: 0 }, content),
      content.notes.freightFeeShare,
    ),
  );
}

// ---------------------------------------------------------------------------------------------
// Research licences

/** The House that sells licences for this research, if any. */
export function licenceSeller(content: Content, research: string): string | null {
  for (const [house, list] of Object.entries(content.notes.licence.sellers))
    if (list.includes(research)) return house;
  return null;
}

/** Whether a House sells now: Lambda while the charter stands, the others while not at war. */
export function houseSells(state: GameState, house: string): boolean {
  if (house === 'lambda') return state.charter.standing !== 'broken';
  const war = state.houses.houses[house]?.war;
  return !war || war.ended;
}

/** The level a licence for this research would cover: the first one not yet started. */
export function licenceLevel(state: GameState, research: string): number {
  const queued = state.research.queue
    .filter((q) => q.research === research && q.startedAt === null)
    .map((q) => q.level);
  return queued.length > 0 ? Math.min(...queued) : nextResearchLevel(state, research);
}

export interface LicenceOffer {
  house: string;
  level: number;
  price: number;
  /** Why it cannot be bought now, or null. */
  blocker: 'notSold' | 'houseClosed' | 'licenceHeld' | 'maxLevel' | 'insufficientNotes' | null;
}

/** What a licence for this research would cost now, from whom, for which level. */
export function licenceOffer(
  state: GameState,
  research: string,
  content: Content,
): LicenceOffer | null {
  const house = licenceSeller(content, research);
  const r = content.researchById[research];
  if (!house || !r) return null;
  const level = licenceLevel(state, research);
  const max = r.maxLevel ?? Infinity;
  // Vale remembers who read Neri's receipt: its licences cost less after it (leads that pay).
  const goodwill =
    house === 'vale' && state.campaign.milestones.includes('lead:neri:receipt')
      ? content.leads.rewards.valeLicenceShare
      : { num: 1, den: 1 };
  const price =
    level > max
      ? 0
      : floorToNumber(
          product(
            valueOf(researchCost(content, research, level), content),
            content.notes.licence.priceShare,
            goodwill,
          ),
        );
  const blocker =
    level > max
      ? 'maxLevel'
      : !houseSells(state, house)
        ? 'houseClosed'
        : readAccount(state).licences[research]
          ? 'licenceHeld'
          : readAccount(state).notes < price
            ? 'insufficientNotes'
            : null;
  return { house, level, price, blocker };
}

/** Buys a licence: notes out now, the designs at the lab after the delivery time. */
export function buyLicence(state: GameState, research: string, content: Content): CommandResult {
  const offer = licenceOffer(state, research, content);
  if (!offer) return fail('unknownResearch');
  if (offer.blocker === 'insufficientNotes') return fail('insufficientNotes');
  if (offer.blocker === 'maxLevel') return fail('maxLevel');
  if (offer.blocker) return fail('licenceUnavailable');
  const draft = cloneState(state);
  const arrivesAt = draft.time + Math.round(content.notes.licence.deliveryHours * HOUR);
  accountOf(draft).licences[research] = { house: offer.house, level: offer.level, arrivesAt };
  settleNotes(draft, content, {
    kind: 'licence',
    notes: -offer.price,
    party: offer.house,
    research,
    level: offer.level,
  });
  schedule(draft, { kind: 'licenceArrives', time: arrivesAt, research });
  return { ok: true, state: draft };
}

/**
 * The designs reach the lab. If the level is already under way, it is shortened now by the share
 * it would have saved; otherwise the licence waits for the level to start. Mutates.
 */
export function licenceArrives(draft: GameState, research: string, content: Content): void {
  const licence = accountOf(draft).licences[research];
  if (!licence) return;
  licence.arrivesAt = null;
  // The level it was bought for finished on the lab's own time: the designs serve the next one.
  if (licence.level <= (draft.research.levels[research] ?? 0))
    licence.level = licenceLevel(draft, research);
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'licenceArrived',
    research,
    level: licence.level,
    house: licence.house,
  });
  const running = draft.research.queue.find(
    (q) => q.research === research && q.level === licence.level && q.startedAt !== null,
  );
  if (running && running.startedAt !== null && running.endsAt !== null) {
    const work = (running.work ??= startWork(
      running.endsAt - running.startedAt,
      1000,
      running.startedAt,
    ));
    const reduced = floorToNumber(product(work.baseSeconds, content.notes.licence.timeFactor));
    work.remaining -= (work.baseSeconds - reduced) * 1000;
    work.baseSeconds = reduced;
    updateResearchEnd(draft, running, draft.time + workView(work, draft.time).seconds);
    Reflect.deleteProperty(accountOf(draft).licences, research);
  }
}

/** Previewing a level must not consume its licence. */
export function researchWithLicence(
  state: GameState,
  research: string,
  level: number,
  seconds: number,
  content: Content,
): number {
  const licence = state.account?.licences[research];
  if (!licence || licence.level !== level || licence.arrivesAt !== null) return seconds;
  return floorToNumber(product(seconds, content.notes.licence.timeFactor));
}

/** Research time for a level as it starts: halved by a delivered licence, which is used up. Mutates. */
export function licensedSeconds(
  draft: GameState,
  research: string,
  level: number,
  seconds: number,
  content: Content,
): number {
  const adjusted = researchWithLicence(draft, research, level, seconds, content);
  if (adjusted !== seconds) Reflect.deleteProperty(accountOf(draft).licences, research);
  return adjusted;
}
