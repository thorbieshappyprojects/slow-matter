import type { Content } from '@slow-matter/content';
import { readAccount, recordEvidence, settleNotes } from './account';
import { cloneState } from './clone';
import { fail, type CommandResult } from './errors';
import { schedule, unschedule } from './events';
import { floorToNumber, product } from './fraction';
import { houseStrength } from './houses';
import { sendLetter } from './letters';
import { compose } from './map';
import { empireDayValue } from './empireValue';
import type { Fleet, GameState, Pact, UnitCounts } from './state';
import { addCounts, cleanCounts } from './units';

/**
 * House pacts after the sponsor break (docs/story/HOUSE_PACTS.md, GAME_DESIGN.md 11.2, 3.0).
 * When Lambda's sponsorship ends, Quench, Vale and Orrel each put an offer on the next courier. A
 * House at war sends ceasefire terms; a House the founder has dealt with offers a pact that cites
 * the dealing; a stranger gets a qualifying job, and its pact follows the next export. The Assay
 * records every term.
 *
 * - Quench: a loaned escort for one independent run and working access to Forge while the treaty
 *   holds (it counts as the yard for the Independent Charter). Owes: a share of the notes of the
 *   next independent exports, and no armed ships of the founder in Forge's system.
 * - Vale: a reserve tanker for one run (the export's flight fuel comes back on dispatch). Owes: a
 *   share of the next exports' notes for expedition fuel, and no fuel sold at a disputed port.
 * - Orrel: a berth in its convoy for one export dispatched within a window: its patrols let it
 *   through and its escort stands with the cargo at Lambda's interception. Owes: hold space left
 *   for its consignment. A missed window loses the berth.
 */

export const PACT_HOUSES = ['quench', 'vale', 'orrel'] as const;

const HOUR = 3600;
const DAY = 86_400;

export function pactsOf(state: GameState): Record<string, Pact> {
  return state.campaign.pacts;
}

function draftPacts(draft: GameState): Record<string, Pact> {
  return draft.campaign.pacts;
}

const active = (state: GameState, house: string): Pact | null => {
  const p = pactsOf(state)[house];
  return p?.status === 'active' ? p : null;
};

/** Quench's treaty holds: Forge serves the founder's route though Quench owns it. */
export function forgeByTreaty(state: GameState): boolean {
  return active(state, 'quench')?.kind === 'pact';
}

/** At the break: the courier with the three offers is on its way, once. Mutates. */
export function pactsOnBreak(draft: GameState, content: Content): void {
  if (draft.campaign.milestones.includes('pacts:courier')) return;
  draft.campaign.milestones = [...draft.campaign.milestones, 'pacts:courier'];
  const at = draft.time + content.houses.pacts.courierHours * HOUR;
  schedule(draft, { kind: 'pactCourier', time: at });
}

/** The kind of offer a House sends now: terms if at war, a pact if it knows the founder, else a job. */
function offerKind(state: GameState, house: string): { kind: Pact['kind']; evidence?: string } {
  const war = state.houses.houses[house]?.war;
  if (war && !war.ended) return { kind: 'ceasefire' };
  const known = state.account.evidence
    .filter((e) => e.house === house && e.action !== 'siteCaptured')
    .sort((a, b) => b.time - a.time)[0];
  return known ? { kind: 'pact', evidence: known.action } : { kind: 'job' };
}

/** The courier arrives: each House's offer, as a letter and on the Pacts panel. Mutates. */
export function pactCourier(draft: GameState, content: Content): void {
  const pacts = draftPacts(draft);
  const deadline = draft.time + content.houses.pacts.answerDays * DAY;
  for (const house of PACT_HOUSES) {
    if (draft.houses.houses[house]?.war?.finalOutcome === 'exiled') continue;
    if (pacts[house]) continue;
    const { kind, evidence } = offerKind(draft, house);
    const price =
      kind === 'ceasefire'
        ? floorToNumber(product(empireDayValue(draft, content), content.houses.pacts.ceasefireDays))
        : undefined;
    pacts[house] = {
      house,
      kind,
      status: 'offered',
      arrivesAt: draft.time,
      deadline,
      ...(evidence ? { evidence } : {}),
      ...(price !== undefined ? { price } : {}),
    };
    sendLetter(
      draft,
      content,
      house,
      `pact.${kind}`,
      { figure: price ?? 0, ...(evidence ? { extra: `pact.evidence.${evidence}` } : {}) },
      false,
    );
    schedule(draft, { kind: 'pactDeadline', time: deadline, house });
  }
}

/** An offer not answered in time lapses. Mutates. */
export function pactDeadline(draft: GameState, house: string): void {
  const p = draftPacts(draft)[house];
  if (p?.status === 'offered' && draft.time >= p.deadline) p.status = 'expired';
  if (p?.status === 'active' && p.windowEnds !== undefined && draft.time >= p.windowEnds)
    p.status = 'expired';
}

export interface AnswerPact {
  type: 'answerPact';
  house: string;
  accept: boolean;
}

/** The founder accepts or declines an offer. Ceasefire terms are paid in notes at once. */
export function answerPact(state: GameState, cmd: AnswerPact, content: Content): CommandResult {
  const p = pactsOf(state)[cmd.house];
  if (p?.status !== 'offered' || state.time >= p.deadline) return fail('unknownPact');
  if (
    cmd.accept &&
    p.kind !== 'ceasefire' &&
    Object.values(state.hostiles).some((h) => h.house === cmd.house && h.demand === 'lastStand')
  )
    return fail('unknownPact');
  if (cmd.accept && (offerKind(state, cmd.house).kind === 'ceasefire') !== (p.kind === 'ceasefire'))
    return fail('unknownPact');
  if (cmd.accept && p.kind === 'ceasefire' && readAccount(state).notes < (p.price ?? 0))
    return fail('insufficientNotes');
  const draft = cloneState(state);
  const mine = draftPacts(draft)[cmd.house] as Pact;
  unschedule(draft, (e) => e.kind === 'pactDeadline' && e.house === cmd.house);
  if (!cmd.accept) {
    mine.status = 'declined';
    return { ok: true, state: draft };
  }
  const c = content.houses.pacts;
  if (mine.kind === 'ceasefire') {
    settleNotes(draft, content, { kind: 'service', notes: -(mine.price ?? 0), party: cmd.house });
    const war = draft.houses.houses[cmd.house]?.war;
    if (war) war.ended = true;
    const record = draft.houses.houses[cmd.house];
    if (record?.expedition === 'away') record.expedition = 'recalled';
    // Any takeover the House has under way stands down with the terms.
    for (const h of Object.values(draft.hostiles))
      if (h.kind === 'conquest' && h.house === cmd.house)
        Reflect.deleteProperty(draft.hostiles, h.id);
    unschedule(
      draft,
      (e) =>
        (e.kind === 'conquestStage' || e.kind === 'hostileArrive') &&
        draft.hostiles[e.hostileId] === undefined,
    );
    mine.status = 'fulfilled';
    recordEvidence(draft, { house: cmd.house, action: 'demandMet' });
  } else {
    mine.status = 'active';
    if (mine.kind === 'pact' && (cmd.house === 'quench' || cmd.house === 'vale'))
      mine.loadsLeft = c.loads;
    if (mine.kind === 'pact' && cmd.house === 'orrel') {
      mine.windowEnds = draft.time + c.orrelWindowHours * HOUR;
      schedule(draft, { kind: 'pactDeadline', house: cmd.house, time: mine.windowEnds });
    }
  }
  sendLetter(draft, content, cmd.house, `pact.accepted.${mine.kind}`, {}, false);
  return { ok: true, state: draft };
}

/** The escort a House lends: a share of its strength, in its usual mix. */
function escortFor(state: GameState, content: Content): UnitCounts {
  const value = floorToNumber(
    product(houseStrength(state, content), content.houses.pacts.escortShare),
  );
  const ships = cleanCounts(compose(content.houses.composition, Math.max(1, value), content));
  // A small House still sends one hull of its first class.
  if (Object.keys(ships).length === 0) {
    const first = Object.keys(content.houses.composition)[0];
    if (first) ships[first] = 1;
  }
  return ships;
}

/** What an independent export dispatched now gets from the pacts in force. */
export interface PactSupport {
  escort: UnitCounts;
  convoy: boolean;
  fuelBack: boolean;
  /** Orrel's consignment: the share of the hold left free for it. */
  holdShare: number;
}

export function pactSupport(state: GameState, content: Content): PactSupport {
  const escort: UnitCounts = {};
  const quench = active(state, 'quench');
  if (quench?.kind === 'pact' && !quench.spent) addCounts(escort, escortFor(state, content));
  const orrel = active(state, 'orrel');
  const convoy =
    orrel?.kind === 'pact' && orrel.windowEnds !== undefined && state.time < orrel.windowEnds;
  if (convoy) addCounts(escort, escortFor(state, content));
  const vale = active(state, 'vale');
  const share = content.houses.pacts.orrelHoldShare;
  return {
    escort: cleanCounts(escort),
    convoy,
    fuelBack: vale?.kind === 'pact' && !vale.spent,
    holdShare: convoy ? share.num / share.den : 0,
  };
}

// A load only owes the offers it sailed under. Returning or lost ships free their reservation.
function availableTerms(state: GameState): Record<string, number> {
  const terms: Record<string, number> = {};
  for (const house of PACT_HOUSES) {
    const p = active(state, house);
    if (!p) continue;
    const reserved = Object.values(state.fleets).filter(
      (f) => f.phase === 'outbound' && f.export?.terms?.[house] === p.arrivesAt,
    ).length;
    if (reserved < (p.kind === 'job' ? 1 : (p.loadsLeft ?? 0))) terms[house] = p.arrivesAt;
  }
  return terms;
}

export function pactDeductions(
  state: GameState,
  proceeds: number,
  content: Content,
  terms = availableTerms(state),
) {
  const c = content.houses.pacts;
  const charge = (house: 'quench' | 'vale') => {
    const p = active(state, house);
    if (!p || p.kind !== 'pact' || !p.loadsLeft || terms[house] !== p.arrivesAt) return 0;
    return floorToNumber(
      product(proceeds, house === 'quench' ? c.quenchLoadShare : c.valeLoadShare),
    );
  };
  return { quench: charge('quench'), vale: charge('vale') };
}

/** An independent export leaves under the pacts in force: escort, convoy, tanker. Mutates. */
export function pactsOnDispatch(
  draft: GameState,
  fleet: Fleet,
  flightFuel: number,
  content: Content,
): void {
  if (fleet.export?.buyer !== 'independent') return;
  fleet.export.terms = availableTerms(draft);
  const support = pactSupport(draft, content);
  if (Object.keys(support.escort).length > 0) fleet.export.escort = support.escort;
  if (support.convoy) {
    fleet.export.convoy = true;
    const orrel = draftPacts(draft).orrel;
    if (orrel) orrel.status = 'fulfilled';
    unschedule(
      draft,
      (e) => e.kind === 'interception' && e.fleetId === fleet.id && e.house === 'orrel',
    );
  }
  const quench = draftPacts(draft).quench;
  if (quench?.status === 'active' && quench.kind === 'pact') quench.spent = true;
  const vale = draftPacts(draft).vale;
  if (support.fuelBack && vale) {
    vale.spent = true;
    const origin = draft.planets[fleet.origin];
    if (origin) origin.stocks.fuel.amount += flightFuel;
  }
}

/** An independent export delivered: Quench and Vale take their share of the notes. Mutates. */
export function pactsOnDelivery(
  draft: GameState,
  proceeds: number,
  content: Content,
  terms: Record<string, number>,
) {
  const charges = pactDeductions(draft, proceeds, content, terms);
  for (const house of ['quench', 'vale'] as const) {
    const p = draftPacts(draft)[house];
    if (p?.status !== 'active' || p.kind !== 'pact' || !p.loadsLeft) continue;
    if (terms[house] !== p.arrivesAt) continue;
    const due = charges[house];
    if (due > 0) settleNotes(draft, content, { kind: 'service', notes: -due, party: house });
    p.loadsLeft -= 1;
    if (p.loadsLeft <= 0) {
      p.status = 'fulfilled';
      sendLetter(draft, content, house, 'pact.fulfilled', {}, false);
    }
  }
  // A job done: the House that set it sends its pact on the next courier.
  for (const house of PACT_HOUSES) {
    const p = draftPacts(draft)[house];
    if (p?.status !== 'active' || p.kind !== 'job' || terms[house] !== p.arrivesAt) continue;
    p.status = 'fulfilled';
    recordEvidence(draft, { house, action: 'exportDelivered' });
    Reflect.deleteProperty(draftPacts(draft), house);
    if (!draft.events.some((e) => e.kind === 'pactCourier'))
      schedule(draft, {
        kind: 'pactCourier',
        time: draft.time + content.houses.pacts.courierHours * HOUR,
      });
  }
  return charges;
}

/**
 * Breaches, checked as the game runs: Quench's treaty ends if the founder keeps armed ships in
 * Forge's system; Vale's contract ends if the founder sells fuel at a disputed port. Mutates.
 */
export function pactBreaches(draft: GameState, content: Content): void {
  for (const house of PACT_HOUSES) {
    const p = pactsOf(draft)[house];
    if (
      p &&
      (draft.houses.houses[house]?.war?.finalOutcome === 'exiled' ||
        (p.kind !== 'ceasefire' &&
          Object.values(draft.hostiles).some((h) => h.demand === 'lastStand' && h.house === house)))
    ) {
      if (p.status === 'offered' || p.status === 'active') p.status = 'expired';
      continue;
    }
    if (
      p?.status === 'offered' &&
      (offerKind(draft, house).kind === 'ceasefire') !== (p.kind === 'ceasefire')
    ) {
      unschedule(draft, (e) => e.kind === 'pactDeadline' && e.house === house);
      Reflect.deleteProperty(draftPacts(draft), house);
      if (!draft.events.some((e) => e.kind === 'pactCourier'))
        schedule(draft, {
          kind: 'pactCourier',
          time: draft.time + content.houses.pacts.courierHours * HOUR,
        });
    }
    if (p?.status === 'active' && p.windowEnds !== undefined && p.windowEnds <= draft.time)
      p.status = 'expired';
  }
  const quench = active(draft, 'quench');
  if (quench?.kind === 'pact') {
    const forge = Object.values(draft.houses.colonies).find(
      (c) => c.nameKey === 'houseColony.forge',
    );
    const armed = Object.values(draft.planets).some(
      (p) =>
        forge &&
        p.system === forge.system &&
        !p.occupation &&
        Object.entries(p.ships).some(([id, n]) => n > 0 && content.shipsById[id]?.armed === true),
    );
    if (armed) breach(draft, 'quench', content);
  }
}

/** Vale's contract: a fuel sale at a disputed port breaks it. Mutates. */
export function pactsOnFuelSale(draft: GameState, content: Content): void {
  if (active(draft, 'vale')?.kind === 'pact') breach(draft, 'vale', content);
}

function breach(draft: GameState, house: string, content: Content): void {
  const p = draftPacts(draft)[house];
  if (!p) return;
  p.status = 'breached';
  sendLetter(draft, content, house, 'pact.breached', {}, false);
}

/** Allied ships in an interception: they take losses first and go home after. */
export function splitAllied(escort: UnitCounts | undefined, lost: UnitCounts): UnitCounts {
  const own: UnitCounts = {};
  for (const [id, n] of Object.entries(lost)) {
    const allied = escort?.[id] ?? 0;
    const left = Math.max(0, n - allied);
    if (left > 0) own[id] = left;
  }
  return own;
}
