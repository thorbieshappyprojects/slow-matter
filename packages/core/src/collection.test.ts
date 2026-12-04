import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { cloneState } from './clone';
import { lootPad, pairValue } from './collection';
import { recompute, settle } from './economy';
import { newGame } from './newGame';
import type { GameState, Report } from './state';
import { content, home, must } from './testing';

const HOUR = 3600;
const DAY = 86_400;
const c = content.charter;

/** A new game with collections but without raids, traders or flares. */
function calm(): GameState {
  const s = cloneState(newGame(3, content));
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

/** Empties the charter world's metal and crystal now. */
function spendAll(s: GameState): GameState {
  const d = cloneState(s);
  const p = home(d);
  settle(p, d.time);
  p.stocks.metal.amount = 0;
  p.stocks.crystal.amount = 0;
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
    expect(s.charter.principal).toBe(receipt?.principal);
    expect(home(s).pad).toEqual({ metal: 0, crystal: 0 });
    expect(s.charter.shortStreak).toBe(0);
    expect(s.charter.standing).toBe('good');
  });

  it('rolls a shortfall forward once, then books arrears and the clerk demands a plan', () => {
    const week = c.periodDays * DAY;
    const before = (n: number) => n * week - c.manifestHoursBefore * HOUR - 1;
    // Empty stock just before each of the first two manifests: nothing can be packed.
    let s = spendAll(advance(calm(), before(1), content));
    s = advance(s, week, content);
    expect(reports(s, 'collectionReceipt')[0]?.carried).toBeGreaterThan(0);
    expect(s.charter.shortStreak).toBe(1);
    expect(s.charter.standing).toBe('good');

    s = spendAll(advance(s, before(2), content));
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
    expect(lootPad(s, p, share, 10_000)).toEqual({ metal: 0, crystal: 0, fuel: 0 });
    s.charter.standing = 'suspended';
    expect(lootPad(s, p, share, 10_000)).toEqual({ metal: 500, crystal: 500, fuel: 0 });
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
