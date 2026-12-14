import { readAccount, settleNotes } from './account';
import type { Content, Ratio } from '@slow-matter/content';
import { takeLoot } from './battle';
import { cloneState } from './clone';
import { fail, type CommandResult } from './errors';
import { schedule } from './events';
import { difficultyOf, recompute, resourcesAt, settle } from './economy';
import { floorToNumber, product } from './fraction';
import { sendLetter } from './letters';
import { recordsOf } from './records';
import { leadsOnPickup } from './leads';
import type { CharterState, CollectionLine, EventOf, GameState, Planet, PlanetId } from './state';

/**
 * The weekly collection (GAME_DESIGN.md section 11.6, docs/story wave 4). Each world counts what it
 * mines. A day before each pickup the manifest sets aside the royalty and the loan share on that
 * world's pad, as far as its stock allows. At pickup the collection ship takes the pads, and the
 * receipt credits the royalty first, then the loan. A shortfall rolls forward once; what is still
 * short after that is arrears, paid only by a make-up delivery. Two short pickups in a row bring
 * the clerk's demand, and Lambda stops guarding the pads until the arrears are paid.
 */

const HOUR = 3600;
const DAY = 86_400;
const CLERK = 'clerk';

type Pair = { metal: number; crystal: number };
const pair = (p: Partial<Pair> = {}): Pair => ({ metal: p.metal ?? 0, crystal: p.crystal ?? 0 });
const add = (a: Pair, b: Pair): Pair => ({
  metal: a.metal + b.metal,
  crystal: a.crystal + b.crystal,
});
const sub = (a: Pair, b: Pair): Pair => ({
  metal: a.metal - b.metal,
  crystal: a.crystal - b.crystal,
});
const min = (a: Pair, b: Pair): Pair => ({
  metal: Math.min(a.metal, b.metal),
  crystal: Math.min(a.crystal, b.crystal),
});
const isZero = (a: Pair) => a.metal <= 0 && a.crystal <= 0;
const scale = (a: Pair, r: Ratio): Pair => ({
  metal: floorToNumber(product(a.metal, r)),
  crystal: floorToNumber(product(a.crystal, r)),
});
/** The smallest amounts that scale to at least `a`: for loading a pad that is credited at `r`. */
const scaleUp = (a: Pair, r: Ratio): Pair => ({
  metal: a.metal <= 0 ? 0 : Math.ceil((a.metal * r.den) / r.num),
  crystal: a.crystal <= 0 ? 0 : Math.ceil((a.crystal * r.den) / r.num),
});

/**
 * Lambda's credit for ore on a pad (2.1 wave 2), as a share of its signing value: its own export
 * price, the Assay quote less the fee, times `notes.json` oreCreditShare. Dues are counted in ore
 * at the signing value; ore on a pad pays them at this rate, notes at face value.
 */
export function oreCredit(state: GameState, content: Content): Ratio {
  const fee = 100 - difficultyOf(state, content).traderFeePercent;
  const share = content.notes.oreCreditShare;
  return { num: fee * share.num, den: 100 * share.den };
}

function arrearsValue(ch: CharterState, content: Content): number {
  return pairValue(add(ch.arrears.royalty, ch.arrears.loan), content);
}

/** Value at the fixed signing prices: the economy's value weights. */
export function pairValue(a: Pair, content: Content): number {
  const w = content.economy.valueWeights;
  return floorToNumber(product(a.metal, w.metal)) + floorToNumber(product(a.crystal, w.crystal));
}

export function initialCharter(content: Content): CharterState {
  return {
    standing: 'good',
    principal: content.charter.loanPrincipal,
    period: 0,
    manifest: null,
    carried: { royalty: pair(), loan: pair() },
    arrears: { royalty: pair(), loan: pair() },
    shortStreak: 0,
    delivered: { royalty: 0, loan: 0 },
    claimed: {},
  };
}

/** Schedules the next manifest and pickup. Mutates. */
export function scheduleCollection(draft: GameState, content: Content): void {
  const c = content.charter;
  const pickupAt = (draft.charter.period + 1) * c.periodDays * DAY;
  schedule(draft, {
    kind: 'collectionManifest',
    time: Math.max(draft.time, pickupAt - c.manifestHoursBefore * HOUR),
  });
  schedule(draft, { kind: 'collectionPickup', time: Math.max(draft.time, pickupAt) });
}

function charterWorld(draft: GameState): Planet | undefined {
  return Object.values(draft.planets).find((p) => p.homeworld);
}

function sortedPlanets(state: GameState): Planet[] {
  return Object.values(state.planets).sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
}

/** What a world owes for its mining since the last manifest: royalty, and the loan share capped. */
function dueFor(
  draft: GameState,
  planet: Planet,
  content: Content,
  loanRoom: { value: number },
): { royalty: Pair; loan: Pair } {
  const c = content.charter;
  const mined = planet.mined ?? pair();
  const claimed = draft.charter.claimed[planet.id] ?? { royalty: pair(), loan: pair() };
  const share = (n: number, s: Ratio) => floorToNumber(product(n, s));
  const royalty = {
    metal: Math.max(0, share(mined.metal, c.royaltyShare) - claimed.royalty.metal),
    crystal: Math.max(0, share(mined.crystal, c.royaltyShare) - claimed.royalty.crystal),
  };
  let loan = {
    metal: Math.max(0, share(mined.metal, c.loanShare) - claimed.loan.metal),
    crystal: Math.max(0, share(mined.crystal, c.loanShare) - claimed.loan.crystal),
  };
  // The loan share stops at what is still owed, counted at the signing prices.
  const value = pairValue(loan, content);
  if (value > loanRoom.value) {
    const scale = { num: loanRoom.value, den: Math.max(1, value) };
    loan = {
      metal: floorToNumber(product(loan.metal, scale)),
      crystal: floorToNumber(product(loan.crystal, scale)),
    };
  }
  loanRoom.value -= pairValue(loan, content);
  // The mining is counted as claimed whether or not the loan still needed it.
  draft.charter.claimed[planet.id] = {
    royalty: add(claimed.royalty, royalty),
    loan: {
      metal: share(mined.metal, c.loanShare),
      crystal: share(mined.crystal, c.loanShare),
    },
  };
  return { royalty, loan };
}

/** Moves up to `want` from the world's stock onto its pad. Returns what was moved. Mutates. */
function loadPad(draft: GameState, planet: Planet, want: Pair, content: Content): Pair {
  settle(planet, draft.time);
  const have = resourcesAt(planet, draft.time);
  const moved = min(want, { metal: Math.max(0, have.metal), crystal: Math.max(0, have.crystal) });
  planet.stocks.metal.amount -= moved.metal;
  planet.stocks.crystal.amount -= moved.crystal;
  planet.pad = add(planet.pad ?? pair(), moved);
  recompute(draft, planet, content);
  return moved;
}

/**
 * The manifest, a day before pickup: each producing world's due is set aside on its pad as far as
 * its stock allows. What rolled forward from the last pickup is due at the charter world. Mutates.
 */
export function collectionManifest(
  draft: GameState,
  _event: EventOf<'collectionManifest'>,
  content: Content,
): void {
  if (draft.charter.standing === 'broken') return;
  const loanRoom = {
    value: Math.max(0, draft.charter.principal - pendingLoanValue(draft, content)),
  };
  const dues: { planet: Planet; royalty: Pair; loan: Pair }[] = [];
  const home = charterWorld(draft);
  for (const planet of sortedPlanets(draft)) {
    settle(planet, draft.time);
    const due = planet.occupation
      ? { royalty: pair(), loan: pair() }
      : dueFor(draft, planet, content, loanRoom);
    const extra =
      home && planet.id === home.id ? draft.charter.carried : { royalty: pair(), loan: pair() };
    const royalty = add(due.royalty, extra.royalty);
    const loan = add(due.loan, extra.loan);
    if (isZero(add(royalty, loan))) continue;
    dues.push({ planet, royalty, loan });
  }
  // Notes first, at face value (2.1): royalty, then loan. They leave the account now.
  const billRoyalty = dues.reduce((n, d) => n + pairValue(d.royalty, content), 0);
  const billLoan = dues.reduce((n, d) => n + pairValue(d.loan, content), 0);
  const notes = { royalty: 0, loan: 0 };
  if (draft.charter.payFromNotes !== false) {
    const have = Math.max(0, readAccount(draft).notes);
    notes.royalty = Math.min(have, billRoyalty);
    notes.loan = Math.min(have - notes.royalty, billLoan);
    if (notes.royalty + notes.loan > 0)
      settleNotes(draft, content, { kind: 'collection', notes: -(notes.royalty + notes.loan) });
  }
  // What notes leave unpaid goes on the pads in ore, credited at Lambda's ore price.
  const left = (total: number, paid: number): Ratio =>
    total <= 0 ? { num: 0, den: 1 } : { num: total - paid, den: total };
  const credit = oreCredit(draft, content);
  const lines: CollectionLine[] = [];
  for (const d of dues) {
    const royalty = scale(d.royalty, left(billRoyalty, notes.royalty));
    const loan = scale(d.loan, left(billLoan, notes.loan));
    const total = add(royalty, loan);
    const loaded =
      d.planet.occupation || isZero(total)
        ? pair()
        : loadPad(draft, d.planet, scaleUp(total, credit), content);
    lines.push({ planetId: d.planet.id, royalty, loan, loaded });
  }
  const pickupAt = (draft.charter.period + 1) * content.charter.periodDays * DAY;
  draft.charter.manifest = { at: draft.time, pickupAt, lines, notes };
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'collectionManifest',
    period: draft.charter.period + 1,
    pickupAt,
    lines: lines.map((l) => ({ ...l })),
    notes: notes.royalty + notes.loan,
    short: lines.reduce((sum, l) => {
      const want = scaleUp(add(l.royalty, l.loan), credit);
      return add(sum, {
        metal: Math.max(0, want.metal - l.loaded.metal),
        crystal: Math.max(0, want.crystal - l.loaded.crystal),
      });
    }, pair()),
  });
}

/** Loan value already on pads or rolled forward, not yet credited. */
function pendingLoanValue(state: GameState, content: Content): number {
  const lines = state.charter.manifest?.lines ?? [];
  return (
    lines.reduce((n, l) => n + pairValue(l.loan, content), 0) +
    pairValue(state.charter.carried.loan, content)
  );
}

/**
 * Pickup: the collection ship takes every pad. The load pays the royalty first, then the loan.
 * New dues left unpaid roll forward once; dues that had already rolled become arrears. Mutates.
 */
export function collectionPickup(
  draft: GameState,
  _event: EventOf<'collectionPickup'>,
  content: Content,
): void {
  const ch = draft.charter;
  if (ch.standing === 'broken') return;
  const manifest = ch.manifest;
  ch.period += 1;
  scheduleCollection(draft, content);
  if (!manifest) return;
  const home = charterWorld(draft);
  const carriedBefore = ch.carried;
  let rollRoyalty = pair();
  let rollLoan = pair();
  let arrearsRoyalty = pair();
  let arrearsLoan = pair();
  // Notes set aside at the manifest pay first, at face value.
  let royaltyValue = manifest.notes?.royalty ?? 0;
  let loanValue = manifest.notes?.loan ?? 0;
  const credit = oreCredit(draft, content);
  const lines: CollectionLine[] = [];
  for (const line of manifest.lines) {
    const planet = draft.planets[line.planetId];
    // Ore on the pad pays its dues at Lambda's credit price.
    const pad = scale(planet && !planet.occupation ? (planet.pad ?? pair()) : pair(), credit);
    if (planet) planet.pad = pair();
    const royaltyPaid = min(pad, line.royalty);
    const loanPaid = min(sub(pad, royaltyPaid), line.loan);
    royaltyValue += pairValue(royaltyPaid, content);
    loanValue += pairValue(loanPaid, content);
    let royaltyShort = sub(line.royalty, royaltyPaid);
    let loanShort = sub(line.loan, loanPaid);
    // The part that had rolled forward already, at the charter world, is now arrears.
    if (home && line.planetId === home.id) {
      const oldR = min(royaltyShort, carriedBefore.royalty);
      const oldL = min(loanShort, carriedBefore.loan);
      arrearsRoyalty = add(arrearsRoyalty, oldR);
      arrearsLoan = add(arrearsLoan, oldL);
      royaltyShort = sub(royaltyShort, oldR);
      loanShort = sub(loanShort, oldL);
    }
    rollRoyalty = add(rollRoyalty, royaltyShort);
    rollLoan = add(rollLoan, loanShort);
    lines.push({
      planetId: line.planetId,
      royalty: royaltyPaid,
      loan: loanPaid,
      loaded: add(royaltyShort, loanShort),
    });
  }
  ch.manifest = null;
  ch.carried = { royalty: rollRoyalty, loan: rollLoan };
  ch.arrears = {
    royalty: add(ch.arrears.royalty, arrearsRoyalty),
    loan: add(ch.arrears.loan, arrearsLoan),
  };
  ch.delivered.royalty += royaltyValue;
  ch.delivered.loan += loanValue;
  ch.principal = Math.max(0, ch.principal - loanValue);
  leadsOnPickup(draft);
  // The captain's first signed note: the player meets her before any order she may carry.
  if (ch.period === 1) sendLetter(draft, content, 'lambda', 'captainFirstPickup');
  const short = !isZero(add(add(rollRoyalty, rollLoan), add(arrearsRoyalty, arrearsLoan)));
  ch.shortStreak = short ? ch.shortStreak + 1 : 0;
  if (short && ch.period <= 4) recordsOf(draft).shortEarly = true;
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'collectionReceipt',
    period: ch.period,
    lines,
    royaltyValue,
    loanValue,
    principal: ch.principal,
    carried: pairValue(add(rollRoyalty, rollLoan), content),
    arrears: arrearsValue(ch, content),
  });
  if (ch.shortStreak >= content.charter.shortPickupsForDemand && ch.standing === 'good') {
    ch.standing = 'suspended';
    sendLetter(draft, content, CLERK, 'repaymentPlan', {
      figure: arrearsValue(ch, content) + pairValue(add(rollRoyalty, rollLoan), content),
    });
  }
}

export interface MakeUpDelivery {
  type: 'makeUpDelivery';
  planetId: PlanetId;
}

/**
 * A make-up delivery from one world: first it tops up that world's pad to its manifest line, then
 * it pays arrears from what is left, credited at once. Paying off the arrears restores the
 * standing. Refused when there is nothing to make up there.
 */
export function makeUpDelivery(
  state: GameState,
  command: MakeUpDelivery,
  content: Content,
): CommandResult {
  const ch = state.charter;
  const planet = state.planets[command.planetId];
  if (!planet) return fail('unknownPlanet');
  if (ch.standing === 'broken') return fail('nothingToMakeUp');
  const line = ch.manifest?.lines.find((l) => l.planetId === planet.id);
  const credit = oreCredit(state, content);
  const padShort = line
    ? sub(scaleUp(add(line.royalty, line.loan), credit), planet.pad ?? pair())
    : pair();
  const owed = add(ch.arrears.royalty, ch.arrears.loan);
  const want = add(
    { metal: Math.max(0, padShort.metal), crystal: Math.max(0, padShort.crystal) },
    owed,
  );
  if (isZero(want)) return fail('nothingToMakeUp');
  const draft = cloneState(state);
  const p = draft.planets[planet.id] as Planet;
  const d = draft.charter;
  settle(p, draft.time);
  const have = resourcesAt(p, draft.time);
  if (have.metal <= 0 && have.crystal <= 0) return fail('insufficientResources');
  if (line)
    loadPad(
      draft,
      p,
      { metal: Math.max(0, padShort.metal), crystal: Math.max(0, padShort.crystal) },
      content,
    );
  settle(p, draft.time);
  const left = resourcesAt(p, draft.time);
  // Arrears are paid royalty first, then loan, in ore at Lambda's credit price; the loan part
  // comes off the principal.
  let room = scale({ metal: Math.max(0, left.metal), crystal: Math.max(0, left.crystal) }, credit);
  const royaltyPaid = min(d.arrears.royalty, room);
  room = sub(room, royaltyPaid);
  const loanPaid = min(d.arrears.loan, room);
  const paid = add(royaltyPaid, loanPaid);
  if (!isZero(paid)) {
    const ore = min(scaleUp(paid, credit), {
      metal: Math.max(0, left.metal),
      crystal: Math.max(0, left.crystal),
    });
    p.stocks.metal.amount -= ore.metal;
    p.stocks.crystal.amount -= ore.crystal;
    d.arrears = {
      royalty: sub(d.arrears.royalty, royaltyPaid),
      loan: sub(d.arrears.loan, loanPaid),
    };
    d.delivered.royalty += pairValue(royaltyPaid, content);
    const loanValue = pairValue(loanPaid, content);
    d.delivered.loan += loanValue;
    d.principal = Math.max(0, d.principal - loanValue);
    recompute(draft, p, content);
  }
  if (isZero(add(d.arrears.royalty, d.arrears.loan)) && d.standing === 'suspended') {
    d.standing = 'good';
    d.shortStreak = 0;
  }
  return { ok: true, state: draft };
}

/**
 * Breakers take a share of a pad only while Lambda does not guard it: after two short pickups, or
 * after the break. Returns what was taken. Mutates.
 */
export function lootPad(
  draft: GameState,
  planet: Planet,
  share: Ratio,
  cargo: number,
): { metal: number; crystal: number; fuel: number } {
  const pad = planet.pad ?? pair();
  if (draft.charter.standing === 'good' || cargo <= 0 || isZero(pad))
    return { metal: 0, crystal: 0, fuel: 0 };
  const taken = takeLoot({ ...pad, fuel: 0 }, share, cargo);
  planet.pad = sub(pad, taken);
  return taken;
}

/** The charter at a glance, for Home. */
export interface CharterView {
  standing: CharterState['standing'];
  principal: number;
  loanTotal: number;
  nextPickupAt: number;
  manifestAt: number;
  manifestOpen: boolean;
  carried: number;
  arrears: number;
  delivered: { royalty: number; loan: number };
  /** Worlds whose pad is short of their manifest line now. */
  short: { planetId: PlanetId; missing: Pair }[];
}

export function charterView(state: GameState, content: Content): CharterView {
  const c = content.charter;
  const ch = state.charter;
  const nextPickupAt = (ch.period + 1) * c.periodDays * DAY;
  const short = (ch.manifest?.lines ?? []).flatMap((l) => {
    const pad = state.planets[l.planetId]?.pad ?? pair();
    const missing = sub(scaleUp(add(l.royalty, l.loan), oreCredit(state, content)), pad);
    const m = { metal: Math.max(0, missing.metal), crystal: Math.max(0, missing.crystal) };
    return isZero(m) ? [] : [{ planetId: l.planetId, missing: m }];
  });
  return {
    standing: ch.standing,
    principal: ch.principal,
    loanTotal: c.loanPrincipal,
    nextPickupAt,
    manifestAt: nextPickupAt - c.manifestHoursBefore * HOUR,
    manifestOpen: ch.manifest !== null,
    carried: pairValue(add(ch.carried.royalty, ch.carried.loan), content),
    arrears: arrearsValue(ch, content),
    delivered: { ...ch.delivered },
    short,
  };
}

export interface SetCollectionPayment {
  type: 'setCollectionPayment';
  /** Pay collections from the Assay account first. */
  fromNotes: boolean;
}

/** Whether the next manifests take notes first or ore only (2.1). */
export function setCollectionPayment(
  state: GameState,
  command: SetCollectionPayment,
): CommandResult {
  const draft = cloneState(state);
  draft.charter.payFromNotes = command.fromNotes;
  return { ok: true, state: draft };
}

export interface PayArrearsNotes {
  type: 'payArrearsNotes';
}

/**
 * Arrears paid from the Assay account at face value, royalty first, then loan, as far as the
 * account covers them. Paying them off restores the standing (2.1).
 */
export function payArrearsNotes(
  state: GameState,
  _command: PayArrearsNotes,
  content: Content,
): CommandResult {
  const ch = state.charter;
  if (ch.standing === 'broken') return fail('nothingToMakeUp');
  const owed = arrearsValue(ch, content);
  if (owed <= 0) return fail('nothingToMakeUp');
  const have = readAccount(state).notes;
  if (have <= 0) return fail('insufficientNotes');
  const draft = cloneState(state);
  const d = draft.charter;
  let budget = have;
  const payPart = (part: Pair): { paid: Pair; value: number } => {
    const value = pairValue(part, content);
    if (value <= 0 || budget <= 0) return { paid: pair(), value: 0 };
    const share: Ratio = { num: Math.min(budget, value), den: value };
    const paid = value <= budget ? part : scale(part, share);
    const v = pairValue(paid, content);
    budget -= v;
    return { paid, value: v };
  };
  const r = payPart(d.arrears.royalty);
  const l = payPart(d.arrears.loan);
  const spent = r.value + l.value;
  if (spent <= 0) return fail('insufficientNotes');
  d.arrears = { royalty: sub(d.arrears.royalty, r.paid), loan: sub(d.arrears.loan, l.paid) };
  d.delivered.royalty += r.value;
  d.delivered.loan += l.value;
  d.principal = Math.max(0, d.principal - l.value);
  settleNotes(draft, content, { kind: 'collection', notes: -spent });
  if (isZero(add(d.arrears.royalty, d.arrears.loan)) && d.standing === 'suspended') {
    d.standing = 'good';
    d.shortStreak = 0;
  }
  return { ok: true, state: draft };
}
