import { readAccount, settleNotes } from './account';
import type { Content, Ratio } from '@slow-matter/content';
import { takeLoot } from './battle';
import { cloneState } from './clone';
import { fail, type CommandResult } from './errors';
import { schedule, unschedule } from './events';
import { launchRecovery } from './houses';
import { reservedAt, amountAt } from './stock';
import { difficultyOf, recompute, resourcesAt, settle, scheduleAffordable } from './economy';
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
 * Below the minimum payment, Lambda launches a recovery fleet immediately.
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
 * The manifest, a day before pickup: each producing world's due is set aside on its pad as far as
 * its stock allows. What rolled forward from the last pickup is due at the charter world. Mutates.
 */
export function collectionManifest(
  draft: GameState,
  _event: EventOf<'collectionManifest'>,
  content: Content,
): void {
  if (draft.charter.standing === 'broken') return;
  reconcileLoan(draft, content);
  releaseReserves(draft);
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
  // Carried debt is already included on the charter world's open line.
  return m
    ? m.lines.reduce((n, l) => n + pairValue(l.loan, content), m.notes?.loan ?? 0)
    : pairValue(ch.carried.loan, content);
}
function pendingLoanValue(state: GameState, content: Content): number {
  return committed(state.charter, content) + pairValue(state.charter.arrears.loan, content);
}

/** Repair overlapping claims in saves written before loan arrears counted against the cap. */
export function reconcileLoan(draft: GameState, content: Content): void {
  const ch = draft.charter;
  if (ch.standing === 'broken') return;
  let room = ch.principal;
  if (ch.manifest) {
    const notes = ch.manifest.notes;
    if (notes) {
      if (notes.loan > room)
        settleNotes(draft, content, { kind: 'released', notes: notes.loan - room });
      notes.loan = Math.min(room, notes.loan);
      room -= notes.loan;
    }
    for (const line of ch.manifest.lines) {
      const adjusted = within(line.loan, room, content);
      room -= pairValue(adjusted, content);
      if (pairValue(adjusted, content) === pairValue(line.loan, content)) continue;
      line.loan = adjusted;
      const p = draft.planets[line.planetId];
      if (!p?.pad) continue;
      const keep = min(p.pad, scaleUp(add(line.royalty, adjusted), oreCredit(draft, content)));
      const excess = sub(p.pad, keep);
      settle(p, draft.time);
      p.stocks.metal.amount += excess.metal;
      p.stocks.crystal.amount += excess.crystal;
      p.pad = keep;
      line.loaded = keep;
      recompute(draft, p, content);
    }
  } else {
    ch.carried.loan = within(ch.carried.loan, room, content);
    room -= pairValue(ch.carried.loan, content);
  }
  ch.arrears.loan = within(ch.arrears.loan, room, content);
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
  reconcileLoan(draft, content);
  const manifest = ch.manifest;
  ch.period += 1;
  scheduleCollection(draft, content);
  if (!manifest) return;
  packSavings(draft);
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
  reconcileLoan(draft, content);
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
    packSavings(draft, p);
    delete draft.charter.refusePickup;
  }
  reconcileLoan(draft, content);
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
  if (draft.charter.standing === 'good' || cargo <= 0) return { metal: 0, crystal: 0, fuel: 0 };
  if (draft.charter.manifest) packSavings(draft, planet);
  const pad = planet.pad ?? pair();
  if (isZero(pad)) return { metal: 0, crystal: 0, fuel: 0 };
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
  reconcileLoan(draft, content);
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
  d.delivered.loan += l.value;
  d.principal = Math.max(0, d.principal - l.value);
  settleNotes(draft, content, { kind: 'collection', notes: -spent });
  if (isZero(add(d.arrears.royalty, d.arrears.loan)) && d.standing === 'suspended') {
    d.standing = 'good';
    d.shortStreak = 0;
  }
  return { ok: true, state: draft };
}

const ORE = ['metal', 'crystal'] as const;

function savings(p: Planet, now: number): Pair {
  return { metal: reservedAt(p.stocks.metal, now), crystal: reservedAt(p.stocks.crystal, now) };
}

function pledged(p: Planet | undefined, now: number): Pair {
  return p && !p.occupation ? add(p.pad ?? pair(), savings(p, now)) : pair();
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
export function releaseReserves(draft: GameState): void {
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
    if (changed) scheduleAffordable(draft, p);
  }
  unschedule(draft, (e) => e.kind === 'collectionWarning');
}

/** A deposit made after the bill goes straight to the pad, even on an offline advance. */
function packSavings(draft: GameState, world?: Planet): void {
  for (const p of world ? [world] : Object.values(draft.planets)) {
    if (!ORE.some((r) => p.stocks[r].reserve)) continue;
    settle(p, draft.time);
    if (!p.occupation) p.pad = pledged(p, draft.time);
    for (const r of ORE) delete p.stocks[r].reserve;
    scheduleAffordable(draft, p);
  }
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
    const packed = scale(saved, credit);
    const royalty = min(packed, l.royalty);
    secured += pairValue(royalty, content) + pairValue(min(sub(packed, royalty), l.loan), content);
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
      rows.push({ planetId: p.id, required, saved, gap, latest, withoutStores, onTrack });
  }
  return { rows, safe, percent, pickupAt, bill, notes, secured };
}

export type ReserveOrder =
  | { type: 'setReserve'; percent: number | null }
  | { type: 'fillReserve' }
  | { type: 'refusePickup'; refuse: boolean };

export function reserveOrder(state: GameState, order: ReserveOrder): CommandResult {
  if (state.charter.standing === 'broken') return fail('nothingToMakeUp');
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
    if (changed) scheduleAffordable(draft, p);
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
