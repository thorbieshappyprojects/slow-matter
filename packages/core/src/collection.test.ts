import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { cloneState } from './clone';
import { collectionReserve, pairValue } from './collection';
import { lootPad } from './collectionPad';
import { recompute, settle } from './economy';
import { newGame } from './newGame';
import type { GameState, Report } from './state';
import { content, home, must } from './testing';

const HOUR = 3600;
const DAY = 86_400;
const c = content.charter;

/** A new game with collections but without raids, traders or flares. */
function calm(): GameState {
  const s = cloneState(newGame(3, { ...content, charter: { ...c, startingNotes: 0 } }));
  s.events = s.events.filter(
    (e) =>
      e.kind === 'collectionManifest' ||
      e.kind === 'collectionPickup' ||
      e.kind === 'sample' ||
      e.kind === 'buildComplete',
  );
  return s;
}

const reports = <K extends Report['kind']>(s: GameState, kind: K) =>
  s.inbox.filter((r): r is Extract<Report, { kind: K }> => r.kind === kind);

/** Keep a partial payment and leave the rest short. */
function spendPart(s: GameState): GameState {
  const d = cloneState(s);
  const p = home(d);
  settle(p, d.time);
  // Meet the 50% minimum but leave a balance on both commodities.
  const due = collectionReserve(d, content).rows[0]?.required;
  if (!due) throw new Error('Missing bill');
  p.stocks.metal.amount = Math.ceil(due.metal * 0.52);
  p.stocks.crystal.amount = Math.ceil(due.crystal * 0.52);
  recompute(d, p, content);
  return d;
}

describe('the weekly collection', () => {
  it('packs the royalty and loan share a day ahead and credits them at pickup', () => {
    const manifestAt = c.periodDays * DAY - c.manifestHoursBefore * HOUR;
    let s = advance(calm(), manifestAt, content);
    const mined = home(s).mined ?? { metal: 0, crystal: 0 };
    expect(mined.metal).toBeGreaterThan(0);
    const manifest = reports(s, 'collectionManifest')[0];
    const line = manifest?.lines[0];
    expect(line?.planetId).toBe('p1');
    // A tenth each, rounded down, of what the charter world mined.
    expect(line?.royalty.metal).toBe(Math.floor(mined.metal / 10));
    expect(line?.loan.crystal).toBe(Math.floor(mined.crystal / 10));
    expect(home(s).pad).toEqual(line?.loaded);

    s = advance(s, c.periodDays * DAY, content);
    const receipt = reports(s, 'collectionReceipt')[0];
    expect(receipt?.royaltyValue).toBe(
      pairValue(line?.royalty ?? { metal: 0, crystal: 0 }, content),
    );
    expect(receipt?.principal).toBe(c.loanPrincipal - (receipt?.loanValue ?? 0));
    // The captain signs her first note at the first pickup.
    expect(s.inbox.some((r) => r.kind === 'letter' && r.letter === 'captainFirstPickup')).toBe(
      true,
    );
    expect(s.charter.principal).toBe(receipt?.principal);
    expect(home(s).pad).toEqual({ metal: 0, crystal: 0 });
    expect(s.charter.shortStreak).toBe(0);
    expect(s.charter.standing).toBe('good');
  });

  it('rolls a shortfall forward once, then books arrears and the clerk demands a plan', () => {
    const week = c.periodDays * DAY;
    const before = (n: number) => n * week - c.manifestHoursBefore * HOUR - 1;
    const start = must(calm(), { type: 'setReserve', percent: 0 });
    let s = spendPart(advance(start, before(1), content));
    s = advance(s, week, content);
    expect(reports(s, 'collectionReceipt')[0]?.carried).toBeGreaterThan(0);
    expect(s.charter.shortStreak).toBe(1);
    expect(s.charter.standing).toBe('good');

    s = spendPart(advance(s, before(2), content));
    s = advance(s, 2 * week, content);
    expect(s.charter.shortStreak).toBe(2);
    expect(s.charter.standing).toBe('suspended');
    expect(reports(s, 'collectionReceipt')[1]?.arrears).toBeGreaterThan(0);
    expect(s.inbox.some((r) => r.kind === 'letter' && r.letter === 'repaymentPlan')).toBe(true);

    // A make-up delivery from a stocked world pays the arrears and restores the standing.
    const stocked = cloneState(s);
    const p = home(stocked);
    settle(p, stocked.time);
    p.stocks.metal.amount = 9_000;
    p.stocks.crystal.amount = 9_000;
    recompute(stocked, p, content);
    const paid = must(stocked, { type: 'makeUpDelivery', planetId: 'p1' });
    expect(paid.charter.arrears).toEqual({
      royalty: { metal: 0, crystal: 0 },
      loan: { metal: 0, crystal: 0 },
    });
    expect(paid.charter.standing).toBe('good');
    expect(paid.charter.principal).toBeLessThan(s.charter.principal);
  });

  it('leaves the pad to raiders only while Lambda does not guard it', () => {
    const s = cloneState(calm());
    const p = home(s);
    p.pad = { metal: 1_000, crystal: 1_000 };
    const share = { num: 1, den: 2 };
    expect(lootPad(s, p, share, 10_000, content)).toEqual({ metal: 0, crystal: 0, fuel: 0 });
    s.charter.standing = 'suspended';
    expect(lootPad(s, p, share, 10_000, content)).toEqual({ metal: 500, crystal: 500, fuel: 0 });
    expect(p.pad).toEqual({ metal: 500, crystal: 500 });
  });

  it('refuses a make-up delivery when nothing is owed', () => {
    expect(
      (() => {
        try {
          must(calm(), { type: 'makeUpDelivery', planetId: 'p1' });
          return 'ok';
        } catch (e) {
          return (e as Error).message;
        }
      })(),
    ).toContain('nothingToMakeUp');
  });
});

describe('collections in notes or ore (2.1)', () => {
  const manifestAt = c.periodDays * DAY - c.manifestHoursBefore * HOUR;
  const withNotes = (notes: number) => {
    const s = calm();
    s.account = { notes, earned: notes, receipts: [], licences: {}, evidence: [] };
    return s;
  };

  it('take ore at Lambda credit price when there are no notes', () => {
    const s = advance(calm(), manifestAt, content);
    const line = reports(s, 'collectionManifest')[0]?.lines[0];
    const due = pairValue(
      { metal: (line?.royalty.metal ?? 0) + (line?.loan.metal ?? 0), crystal: 0 },
      content,
    );
    // Steady: 85% of 85% per unit of value, so the pad holds more metal than is due.
    expect(home(s).pad?.metal).toBe(Math.ceil((due * 10_000) / 7_225));
  });

  it('take notes first, at face value, and leave the pads empty when notes cover the bill', () => {
    let s = advance(withNotes(1_000_000), manifestAt, content);
    const manifest = s.charter.manifest;
    const paid = (manifest?.notes?.royalty ?? 0) + (manifest?.notes?.loan ?? 0);
    expect(paid).toBeGreaterThan(0);
    expect(s.account.notes).toBe(1_000_000 - paid);
    expect(home(s).pad ?? { metal: 0, crystal: 0 }).toEqual({ metal: 0, crystal: 0 });
    s = advance(s, c.periodDays * DAY, content);
    const receipt = reports(s, 'collectionReceipt')[0];
    expect((receipt?.royaltyValue ?? 0) + (receipt?.loanValue ?? 0)).toBe(paid);
    expect(receipt?.carried).toBe(0);
  });

  it('split the bill: what the notes leave goes on the pads', () => {
    const s = advance(withNotes(50), manifestAt, content);
    expect(s.account.notes).toBe(0);
    expect(s.charter.manifest?.notes?.royalty).toBe(50);
    expect((home(s).pad?.metal ?? 0) + (home(s).pad?.crystal ?? 0)).toBeGreaterThan(0);
  });

  it('take ore only when the founder says so', () => {
    const s = must(withNotes(1_000_000), { type: 'setCollectionPayment', fromNotes: false });
    const after = advance(s, manifestAt, content);
    expect(after.account.notes).toBe(1_000_000);
    expect(home(after).pad?.metal ?? 0).toBeGreaterThan(0);
  });
});

it.each(['ore', 'notes'])('credits the last overdue note by %s', (mode) => {
  const s = calm();
  s.charter.principal = 1;
  s.charter.delivered.loan = c.loanPrincipal - 1;
  s.charter.arrears.loan = { metal: 1, crystal: 0 };
  s.account = { notes: 100000, earned: 0, receipts: [], evidence: [], licences: {} };
  const p = home(s);
  const result = must(
    s,
    mode === 'ore' ? { type: 'makeUpDelivery', planetId: p.id } : { type: 'payArrearsNotes' },
  );
  expect(result.charter.principal).toBe(0);
  expect(result.charter.fare).toBe('earned');
  expect(reports(result, 'letter').filter((r) => r.letter === 'fareEarned')).toHaveLength(1);
  expect(result.charter.delivered.loan).toBe(c.loanPrincipal);
  expect(result.charter.arrears.loan).toEqual({ metal: 0, crystal: 0 });
  expect(result.account.notes).toBe(mode === 'ore' ? 100000 : 99999);
  expect(p.stocks.metal.amount - home(result).stocks.metal.amount).toBeLessThanOrEqual(2);
  expect(p.stocks.crystal.amount - home(result).stocks.crystal.amount).toBeLessThanOrEqual(2);
});

it('keeps overdue debt separate from escrow through the final collection', () => {
  const s = calm();
  s.charter.principal = 51;
  s.charter.delivered.loan = c.loanPrincipal - 51;
  s.charter.arrears.loan = { metal: 50, crystal: 0 };
  s.account = { notes: 100000, earned: 0, receipts: [], evidence: [], licences: {} };
  const open = advance(s, c.periodDays * DAY - c.manifestHoursBefore * HOUR, content);
  expect(open.charter.manifest?.notes?.loan).toBe(1);
  const paid = must(open, { type: 'payArrearsNotes' });
  expect(paid.charter.principal).toBe(1);
  expect(paid.charter.fare).toBe('conditional');
  const final = advance(paid, c.periodDays * DAY, content);
  expect(final.charter.principal).toBe(0);
  expect(final.charter.fare).toBe('earned');
  expect(final.charter.delivered.loan).toBe(c.loanPrincipal);
});

it('conserves a crystal bill through every partial note payment', () => {
  for (let crystal = 1; crystal <= 9; crystal++) {
    const initial = { metal: 0, crystal };
    const value = pairValue(initial, content);
    for (let notes = 1; notes <= value; notes++) {
      const s = calm();
      s.charter.arrears.loan = initial;
      s.charter.principal = value;
      s.account = { notes, earned: 0, receipts: [], evidence: [], licences: {} };
      const next = must(s, { type: 'payArrearsNotes' });
      const rest = next.charter.arrears.loan;
      expect(rest.metal).toBeGreaterThanOrEqual(0);
      expect(rest.crystal).toBeGreaterThanOrEqual(0);
      expect(pairValue(rest, content)).toBe(value - notes);
      expect(next.charter.principal).toBe(value - notes);
      expect(next.account.notes).toBe(0);
    }
  }
});
