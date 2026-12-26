import {
  type Pair,
  pair,
  add,
  isZero,
  packSavings,
  sub,
  pledged,
  ORE,
  savings,
} from './collectionPad';
import type { Ratio, Content } from '@slow-matter/content';
import { floorToNumber, product } from './fraction';
import type { GameState, CharterState, Planet, CollectionLine, EventOf, PlanetId } from './state';
import { difficultyOf, settle, resourcesAt, recompute, scheduleAffordable } from './economy';
import { schedule, unschedule } from './events';
import { readAccount, settleNotes } from './account';
import { creditLoan } from './passage';
import { leadsOnPickup } from './leads';
import { sendLetter } from './letters';
import { recordsOf } from './records';
import { launchRecovery } from './houses';
import { type CommandResult, fail } from './errors';
import { cloneState } from './clone';
import { amountAt, reservedAt } from './stock';
import { syncCargoArea } from './cargoArea';

/**
 * The weekly collection (GAME_DESIGN.md section 11.6, docs/story wave 4). Each world counts what it
 * mines. A day before pickup the manifest combines dues at the selected port and packs local
 * ore. The
 * receipt credits the royalty first, then the loan. A shortfall rolls forward once; what is still
 * short after that is arrears, paid only by a make-up delivery. Two short pickups in a row bring
 * the clerk's demand, and Lambda stops guarding the pads until the arrears are paid.
 * Below the minimum payment, Lambda launches a recovery fleet immediately.
 */

const HOUR = 3600;
const DAY = 86_400;
const CLERK = 'clerk';
const min = (a: Pair, b: Pair): Pair => ({
  metal: Math.min(a.metal, b.metal),
  crystal: Math.min(a.crystal, b.crystal),
});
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
  return pairValue(ch.arrears.royalty, content) + pairValue(ch.arrears.loan, content);
}

/** Value at the fixed signing prices: the economy's value weights. */
export function pairValue(a: Pair, content: Content): number {
  const w = content.economy.valueWeights;
  return floorToNumber(product(a.metal, w.metal)) + floorToNumber(product(a.crystal, w.crystal));
}

export function initialCharter(content: Content): CharterState {
  return {
    standing: 'good',
    fare: 'conditional',
    principal: content.charter.loanPrincipal,
    startingNotes: content.charter.startingNotes,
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
  mined: Pair,
  commit: boolean,
): { royalty: Pair; loan: Pair } {
  const c = content.charter;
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
  loan = within(loan, loanRoom.value, content);
  loanRoom.value -= pairValue(loan, content);
  // The mining is counted as claimed whether or not the loan still needed it.
  if (commit)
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

/** Same rounding, loan cap, carried debt and cross-world note allocation for preview and billing. */
function assess(draft: GameState, content: Content, cutoff: number, commit: boolean) {
  const loanRoom = {
    value: Math.max(0, draft.charter.principal - pendingLoanValue(draft, content)),
  };
  const dues: { planet: Planet; royalty: Pair; loan: Pair }[] = [];
  const home = charterWorld(draft);
  const safe = safeReservePercent(draft, content);
  for (const planet of sortedPlanets(draft)) {
    const due = planet.occupation
      ? { royalty: pair(), loan: pair() }
      : dueFor(
          draft,
          planet,
          content,
          loanRoom,
          commit
            ? (planet.mined ?? pair())
            : forecastMining(
                planet,
                draft.time,
                cutoff,
                safe,
                draft.charter.claimed[planet.id]?.royalty,
                content.charter.royaltyShare,
              ),
          commit,
        );
    const extra =
      home && planet.id === home.id ? draft.charter.carried : { royalty: pair(), loan: pair() };
    const royalty = add(due.royalty, extra.royalty);
    // Do not create a credit by combining two separately rounded crystal bills.
    const loan = within(
      add(due.loan, extra.loan),
      pairValue(due.loan, content) + pairValue(extra.loan, content),
      content,
    );
    if (isZero(add(royalty, loan))) continue;
    dues.push({ planet, royalty, loan });
  }
  // Notes first, at face value (2.1): royalty, then loan. They leave the account now.
  const billRoyalty = dues.reduce((n, d) => n + pairValue(d.royalty, content), 0);
  const billLoan = dues.reduce((n, d) => n + pairValue(d.loan, content), 0);
  // Keep the original mining assessments and loan cap, but collect from one port.
  // Limit each merged pair to the sum of its separately rounded signing values.
  const selected = draft.charter.pickupPlanet && draft.planets[draft.charter.pickupPlanet];
  const port = selected && !selected.occupation ? selected : home;
  if (port && dues.length) {
    const royalty = within(
      dues.reduce((sum, d) => add(sum, d.royalty), pair()),
      billRoyalty,
      content,
    );
    const loan = within(
      dues.reduce((sum, d) => add(sum, d.loan), pair()),
      billLoan,
      content,
    );
    dues.splice(0, dues.length, { planet: port, royalty, loan });
  }
  const notes = { royalty: 0, loan: 0 };
  if (!draft.charter.refusePickup && draft.charter.payFromNotes !== false) {
    const have = Math.max(0, readAccount(draft).notes);
    notes.royalty = Math.min(have, billRoyalty);
    notes.loan = Math.min(have - notes.royalty, billLoan);
    if (commit && notes.royalty + notes.loan > 0)
      settleNotes(draft, content, { kind: 'collection', notes: -(notes.royalty + notes.loan) });
  }
  // What notes leave unpaid goes on the pads in ore, credited at Lambda's ore price.
  // Allocate face-value notes once, in stable planet order. Separate rounding on every
  // planet used to lose the last note of a small principal.
  const remaining = { ...notes };
  function unpaid(part: Pair, kind: 'royalty' | 'loan'): Pair {
    const bill = pairValue(part, content);
    const rest = within(part, Math.max(0, bill - remaining[kind]), content);
    remaining[kind] = Math.max(0, remaining[kind] - (bill - pairValue(rest, content)));
    return rest;
  }
  const credit = oreCredit(draft, content);
  const lines: CollectionLine[] = [];
  for (const d of dues) {
    const royalty = unpaid(d.royalty, 'royalty');
    const loan = unpaid(d.loan, 'loan');
    const total = add(royalty, loan);
    const loaded =
      !commit || draft.charter.refusePickup || d.planet.occupation || isZero(total)
        ? pair()
        : loadPad(draft, d.planet, scaleUp(total, credit), content);
    lines.push({ planetId: d.planet.id, royalty, loan, loaded });
  }
  return { lines, notes };
}

/**
 * Fix the bill and the single pickup location one day before collection. Mutates.
 */
export function collectionManifest(
  draft: GameState,
  _event: EventOf<'collectionManifest'>,
  content: Content,
): void {
  if (draft.charter.standing === 'broken') return;
  releaseReserves(draft, content);
  const { lines, notes } = assess(draft, content, draft.time, true);
  const credit = oreCredit(draft, content);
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

// Keep the ore mix where possible, then spend the rounding remainder on whole units.
function within(amount: Pair, room: number, content: Content): Pair {
  const value = pairValue(amount, content);
  if (room <= 0) return pair();
  if (value <= room) return pair(amount);
  const result = scale(amount, { num: room, den: value });
  for (const key of ['metal', 'crystal'] as const) {
    const weight = content.economy.valueWeights[key];
    const budget = room - pairValue({ ...result, [key]: 0 }, content);
    result[key] = Math.min(amount[key], Math.floor(((budget + 1) * weight.den - 1) / weight.num));
  }
  // An odd credit can fall between two whole crystal quantities. Carry just that
  // remainder as metal at the one-note signing price so a partial payment is exact.
  const metal = content.economy.valueWeights.metal;
  if (metal.num === metal.den) result.metal += room - pairValue(result, content);
  return result;
}

function committed(ch: CharterState, content: Content): number {
  const m = ch.manifest;
  // Carried debt is included in the open manifest.
  return m
    ? m.lines.reduce((n, l) => n + pairValue(l.loan, content), m.notes?.loan ?? 0)
    : pairValue(ch.carried.loan, content);
}
function pendingLoanValue(state: GameState, content: Content): number {
  return committed(state.charter, content) + pairValue(state.charter.arrears.loan, content);
}

// Separately rounded crystal debts can gain a note when merged at pickup.
function capRollover(ch: CharterState, content: Content): void {
  ch.carried.loan = within(ch.carried.loan, ch.principal, content);
  ch.arrears.loan = within(
    ch.arrears.loan,
    ch.principal - pairValue(ch.carried.loan, content),
    content,
  );
  if (ch.standing === 'suspended' && !arrearsValue(ch, content)) {
    ch.standing = 'good';
    ch.shortStreak = 0;
  }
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
  packSavings(draft, content);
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
    // The part carried from the previous period is now overdue at the selected port.
    {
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
  creditLoan(draft, loanValue, content);
  capRollover(ch, content);
  leadsOnPickup(draft);
  const billed =
    (manifest.notes?.royalty ?? 0) +
    (manifest.notes?.loan ?? 0) +
    manifest.lines.reduce(
      (sum, line) => sum + pairValue(line.royalty, content) + pairValue(line.loan, content),
      0,
    );
  const paid = royaltyValue + loanValue;
  const recovery = paid * 100 < billed * content.charter.defaultMinimumPercent;
  delete ch.fillReserve;
  delete ch.refusePickup;
  delete ch.reserveWarned;
  if (ch.period === 1 && paid > 0 && paid === billed)
    sendLetter(draft, content, 'lambda', 'captainFirstPickup');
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
  if (short && !recovery && ch.shortStreak === 1) {
    sendLetter(
      draft,
      content,
      CLERK,
      'shortPayment',
      { period: ch.period, figure: paid, figure2: billed },
      false,
    );
  }
  if (recovery && home && !home.occupation && !draft.campaign.ending) {
    sendLetter(
      draft,
      content,
      'kit',
      'collectionDefault',
      { period: ch.period, figure: paid, figure2: billed },
      false,
    );
    launchRecovery(draft, home, billed, content);
  }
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
    ? sub(scaleUp(add(line.royalty, line.loan), credit), pledged(planet, state.time))
    : pair();
  const owed = add(
    ch.arrears.royalty,
    within(ch.arrears.loan, ch.principal - committed(ch, content), content),
  );
  const want = add(
    { metal: Math.max(0, padShort.metal), crystal: Math.max(0, padShort.crystal) },
    owed,
  );
  if (isZero(want)) return fail('nothingToMakeUp');
  const draft = cloneState(state);
  const p = draft.planets[planet.id] as Planet;
  if (line) {
    packSavings(draft, content, p);
    delete draft.charter.refusePickup;
  }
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
    creditLoan(draft, loanValue, content);
    recompute(draft, p, content);
  }
  if (isZero(add(d.arrears.royalty, d.arrears.loan)) && d.standing === 'suspended') {
    d.standing = 'good';
    d.shortStreak = 0;
  }
  return { ok: true, state: draft };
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
  pads: { planetId: PlanetId; required: Pair; loaded: Pair }[];
  /** Worlds whose pad is short of their manifest line now. */
  short: { planetId: PlanetId; missing: Pair }[];
}

export function charterView(state: GameState, content: Content): CharterView {
  const c = content.charter;
  const ch = state.charter;
  const nextPickupAt = (ch.period + 1) * c.periodDays * DAY;
  const pads = (ch.manifest?.lines ?? []).map((l) => ({
    planetId: l.planetId,
    required: scaleUp(add(l.royalty, l.loan), oreCredit(state, content)),
    loaded: pledged(state.planets[l.planetId], state.time),
  }));
  const short = pads.flatMap((l) => {
    const missing = sub(l.required, l.loaded);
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
    pads,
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
  const payPart = (part: Pair) => {
    const bill = pairValue(part, content);
    // Keep an exact, non-negative *balance*. A broken crystal unit can leave
    // one credit in metal even when the original bill was all crystal.
    const rest = within(part, Math.max(0, bill - budget), content);
    const value = bill - pairValue(rest, content);
    budget -= value;
    return { rest, value };
  };
  const r = payPart(d.arrears.royalty);
  const l = payPart(d.arrears.loan);
  const spent = r.value + l.value;
  if (spent <= 0) return fail('insufficientNotes');
  d.arrears = { royalty: r.rest, loan: l.rest };
  d.delivered.royalty += r.value;
  creditLoan(draft, l.value, content);
  settleNotes(draft, content, { kind: 'collection', notes: -spent });
  if (isZero(add(d.arrears.royalty, d.arrears.loan)) && d.standing === 'suspended') {
    d.standing = 'good';
    d.shortStreak = 0;
  }
  return { ok: true, state: draft };
}

/** Full production until billing is a ceiling. Stopped mines and full stores can lower the bill. */
function forecastMining(
  p: Planet,
  now: number,
  cutoff: number,
  safe: number,
  claimed: Pair | undefined,
  royalty: Ratio,
): Pair {
  const mined = pair(p.mined);
  for (const r of ORE) {
    const s = p.stocks[r];
    const pending =
      Math.max(0, amountAt(s, now) - s.amount) + reservedAt(s, now) - (s.reserve?.saved ?? 0);
    const output = (t: number) =>
      Math.floor((Math.max(0, t - s.since) * Math.max(0, s.ratePerHour)) / HOUR);
    // Estimate how much more can be mined until the depot and reserve are both full.
    // Moving ore between them must not inflate the estimate. For N future units:
    // N <= depot room + (unbilled + N) * safe / 100 - already reserved.
    const billed = royalty.num ? Math.floor(((claimed?.[r] ?? 0) * royalty.den) / royalty.num) : 0;
    const unbilled = Math.max(0, mined[r] - billed);
    const room = s.capacity - s.amount - (s.reserve?.saved ?? 0);
    const capacity = Math.ceil((100 * room + safe * unbilled) / Math.max(1, 100 - safe));
    mined[r] += Math.max(pending, Math.min(capacity, output(cutoff)));
  }
  return mined;
}

/** Release unpledged ore once before billing or if the charter ends. */
export function releaseReserves(draft: GameState, content: Content): void {
  for (const p of Object.values(draft.planets)) {
    settle(p, draft.time);
    let changed = false;
    for (const r of ORE) {
      const s = p.stocks[r];
      if (!s.reserve) continue;
      s.amount += s.reserve.saved;
      delete s.reserve;
      changed = true;
    }
    if (changed) {
      syncCargoArea(draft, p, content);
      scheduleAffordable(draft, p, content);
    }
  }
  unschedule(draft, (e) => e.kind === 'collectionWarning');
}

export function safeReservePercent(state: GameState, content: Content): number {
  const c = content.charter;
  const price = oreCredit(state, content);
  const a = c.royaltyShare;
  const b = c.loanShare;
  const loan = state.charter.principal > 0 ? b.num : 0;
  return Math.min(
    100,
    Math.ceil((100 * (a.num * b.den + loan * a.den) * price.den) / (a.den * b.den * price.num)),
  );
}

export interface ReserveLine {
  dues: Pick<CollectionLine, 'royalty' | 'loan'>;
  planetId: PlanetId;
  required: Pair;
  saved: Pair;
  /** Amount that could not be covered even if the remaining free stores were committed now. */
  gap: Pair;
  /** Latest time at the current gross rates, including free supplies. */
  latest: number;
  withoutStores: number;
  /** Whether the selected share alone will fill the current target. */
  onTrack: boolean;
}

/** Credit each commodity and each part of the bill with the same rounding as pickup. */
export function collectionCredit(
  ore: Pair,
  dues: ReserveLine['dues'],
  credit: Ratio,
  content: Content,
) {
  const packed = scale(ore, credit);
  const royalty = min(packed, dues.royalty);
  return pairValue(royalty, content) + pairValue(min(sub(packed, royalty), dues.loan), content);
}

export function collectionReserve(state: GameState, content: Content) {
  const ch = state.charter;
  const pickupAt = (ch.period + 1) * content.charter.periodDays * DAY;
  const cutoff = pickupAt - content.charter.manifestHoursBefore * HOUR;
  const safe = safeReservePercent(state, content);
  const percent = ch.refusePickup ? 0 : ch.fillReserve ? 100 : (ch.reservePercent ?? safe);
  const credit = oreCredit(state, content);
  const plan = ch.manifest ?? assess(state, content, cutoff, false);
  const notes = (plan.notes?.loan ?? 0) + (plan.notes?.royalty ?? 0);
  let bill = notes;
  let secured = notes;
  const rows: ReserveLine[] = [];
  for (const l of plan.lines) {
    bill += pairValue(l.royalty, content) + pairValue(l.loan, content);
    const p = state.planets[l.planetId];
    if (!p) continue;
    const required = scaleUp(add(l.royalty, l.loan), credit);
    const saved = ch.manifest ? pledged(p, state.time) : savings(p, state.time);
    secured += collectionCredit(saved, l, credit, content);
    const free = resourcesAt(p, state.time);
    const gap = pair();
    let latest = pickupAt;
    let withoutStores = pickupAt;
    let onTrack = true;
    for (const r of ORE) {
      const need = Math.max(0, required[r] - saved[r]);
      if (!need) continue;
      const rate = p.occupation ? 0 : Math.max(0, p.stocks[r].ratePerHour);
      withoutStores = Math.min(
        withoutStores,
        rate > 0 ? pickupAt - Math.ceil((need * HOUR) / rate) : -1,
      );
      const future = Math.floor((rate * Math.max(0, pickupAt - state.time)) / HOUR);
      if (Math.floor((future * percent) / 100) < need) onTrack = false;
      gap[r] = Math.max(0, need - (p.occupation ? 0 : free[r]));
      if (gap[r] > 0)
        latest = Math.min(latest, rate > 0 ? pickupAt - Math.ceil((gap[r] * HOUR) / rate) : -1);
    }
    if (!isZero(required))
      rows.push({
        planetId: p.id,
        dues: { royalty: l.royalty, loan: l.loan },
        required,
        saved,
        gap,
        latest,
        withoutStores,
        onTrack,
      });
  }
  const selected = ch.pickupPlanet && state.planets[ch.pickupPlanet];
  const port =
    ch.manifest?.lines[0]?.planetId ??
    (selected && !selected.occupation ? selected.id : charterWorld(state)?.id);
  return { rows, safe, percent, pickupAt, bill, notes, secured, port };
}

export type ReserveOrder =
  | { type: 'setPickupPlanet'; planetId: PlanetId }
  | { type: 'setReserve'; percent: number | null }
  | { type: 'fillReserve' }
  | { type: 'refusePickup'; refuse: boolean };

export function reserveOrder(state: GameState, order: ReserveOrder): CommandResult {
  if (state.charter.standing === 'broken') return fail('nothingToMakeUp');
  if (order.type === 'setPickupPlanet') {
    const p = state.planets[order.planetId];
    if (!p) return fail('unknownPlanet');
    if (p.occupation) return fail('planetOccupied');
    if (state.charter.manifest) return fail('nothingToMakeUp');
    const draft = cloneState(state);
    draft.charter.pickupPlanet = p.id;
    return { ok: true, state: draft };
  }
  if (order.type === 'refusePickup' && state.charter.manifest) return fail('nothingToMakeUp');
  if (
    order.type === 'setReserve' &&
    order.percent !== null &&
    (!Number.isInteger(order.percent) || order.percent < 0 || order.percent > 100)
  )
    return fail('invalidAmount');
  const draft = cloneState(state);
  const ch = draft.charter;
  delete ch.fillReserve;
  delete ch.refusePickup;
  if (order.type === 'setReserve') {
    if (order.percent === null) delete ch.reservePercent;
    else ch.reservePercent = order.percent;
  } else if (order.type === 'fillReserve') ch.fillReserve = true;
  else if (order.refuse) ch.refusePickup = true;
  return { ok: true, state: draft };
}

/** Refresh limits at rule changes, never on a UI tick. Retain the previous split up to now. */
export function updateReserve(draft: GameState, content: Content): void {
  const ch = draft.charter;
  if (ch.standing === 'broken' || draft.campaign.ending) return;
  const plan = collectionReserve(draft, content);
  const rows = new Map(plan.rows.map((r) => [r.planetId, r]));
  for (const p of Object.values(draft.planets)) {
    if (p.occupation) continue;
    const row = rows.get(p.id);
    let changed = false;
    for (const r of ORE) {
      const s = p.stocks[r];
      const target = Math.max(0, (row?.required[r] ?? 0) - (ch.manifest ? (p.pad?.[r] ?? 0) : 0));
      const b = s.reserve;
      const limit = plan.percent === 0 ? (ch.manifest ? reservedAt(s, draft.time) : 0) : target;
      if (!limit && !b) continue;
      if (
        b &&
        b.target === limit &&
        b.percent === plan.percent &&
        !(ch.fillReserve && s.amount > 0 && b.saved < limit)
      )
        continue;
      if (!changed) settle(p, draft.time);
      changed = true;
      const held = b?.saved ?? 0;
      const next = Math.min(limit, held + (ch.fillReserve ? s.amount : 0));
      s.amount += held - next;
      if (limit > 0)
        s.reserve = {
          saved: next,
          target: limit,
          percent: plan.percent,
          fraction: b?.fraction ?? 0,
        };
      else delete s.reserve;
    }
    if (changed) {
      syncCargoArea(draft, p, content);
      scheduleAffordable(draft, p, content);
    }
  }
  reserveReminder(draft, content, plan);
}

/** One last-call letter per collection, plus a correction if a shortage becomes unavoidable. */
function reserveReminder(
  draft: GameState,
  content: Content,
  plan: ReturnType<typeof collectionReserve>,
): void {
  const ch = draft.charter;
  const existing = draft.events.find((e) => e.kind === 'collectionWarning');
  const risk = plan.rows
    .filter((r) => !r.onTrack && !draft.planets[r.planetId]?.occupation)
    .sort(
      (a, b) =>
        Number(b.latest < draft.time) - Number(a.latest < draft.time) ||
        a.withoutStores - b.withoutStores ||
        a.latest - b.latest,
    )[0];
  const at = risk ? risk.withoutStores - content.charter.reserveWarningHours * HOUR : null;
  if (existing && (existing.time !== at || ch.refusePickup))
    unschedule(draft, (e) => e.kind === 'collectionWarning');
  if (!risk || at === null || ch.refusePickup || ch.reserveWarned === 'late') return;
  if (at > draft.time) {
    if (!ch.reserveWarned && existing?.time !== at)
      schedule(draft, { kind: 'collectionWarning', time: at });
    return;
  }
  const late = risk.latest < draft.time;
  if (!late && ch.reserveWarned) return;
  ch.reserveWarned = late ? 'late' : 'soon';
  const letter = late
    ? 'collectionLate'
    : risk.withoutStores < draft.time
      ? 'collectionStock'
      : 'collectionLastCall';
  sendLetter(
    draft,
    content,
    'kit',
    letter,
    {
      period: ch.period + 1,
      planetId: risk.planetId,
      figure: risk.gap.metal,
      figure2: risk.gap.crystal,
    },
    false,
  );
}
