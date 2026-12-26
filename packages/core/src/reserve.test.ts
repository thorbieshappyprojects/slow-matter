import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand } from './commands';
import { collectionReserve, releaseReserves, updateReserve } from './collection';
import { lootPad } from './collectionPad';
import { affordableAt, resourcesAt, settle } from './economy';
import { breakCharter } from './exports';
import { schedule } from './events';
import { newGame } from './newGame';
import { decodeSave, encodeSave } from './save';
import { reservedAt } from './stock';
import { content, home, must } from './testing';

const hour = 3600;
const day = 24 * hour;
const week = content.charter.periodDays * day;
const zero = { metal: 0, crystal: 0 };
function start() {
  const s = newGame(22, { ...content, charter: { ...content.charter, startingNotes: 0 } });
  s.events = s.events.filter(
    (e) => e.kind === 'collectionManifest' || e.kind === 'collectionPickup',
  );
  return s;
}
function billed(royalty: number, period = 1, notes = 0) {
  const s = start();
  releaseReserves(s, content);
  s.charter.period = period - 1;
  s.charter.reservePercent = 0;
  const pickupAt = period * week;
  s.time = pickupAt - day;
  s.events = [];
  schedule(s, { kind: 'collectionPickup', time: pickupAt });
  for (const stock of Object.values(home(s).stocks)) {
    stock.amount = 0;
    stock.since = s.time;
  }
  s.charter.manifest = {
    at: s.time,
    pickupAt,
    notes: { royalty: notes, loan: 0 },
    lines: [
      {
        planetId: 'p1',
        royalty: { metal: royalty, crystal: 0 },
        loan: { ...zero },
        loaded: { ...zero },
      },
    ],
  };
  return s;
}
describe('Collection Reserve', () => {
  it('starts on Auto, splits gross output once and releases the unbilled balance on request', () => {
    let s = start();
    expect(collectionReserve(s, content).percent).toBe(28);
    const before = resourcesAt(home(s), 0);
    s = must(s, { type: 'setReserve', percent: 10 });
    s = advance(s, hour, content);
    expect(reservedAt(home(s).stocks.metal, s.time)).toBe(6);
    expect(resourcesAt(home(s), s.time).metal).toBe(before.metal + 54);
    expect(home(s).stocks.fuel.reserve).toBeUndefined();
    s = must(s, { type: 'setReserve', percent: 50 });
    s = advance(s, 2 * hour, content);
    expect(reservedAt(home(s).stocks.metal, s.time)).toBe(36);
    s = must(s, { type: 'setReserve', percent: 0 });
    expect(resourcesAt(home(s), s.time).metal).toBe(before.metal + 120);
    expect(home(s).mined?.metal).toBe(120);
    expect(home(s).stocks.metal.reserve).toBeUndefined();
    expect(applyCommand(s, { type: 'setReserve', percent: 101 }, content).ok).toBe(false);
    expect(applyCommand(s, { type: 'setReserve', percent: 0.5 }, content).ok).toBe(false);
    s.charter.principal = 0;
    s = must(s, { type: 'setReserve', percent: null });
    expect(collectionReserve(s, content).percent).toBe(14);
  });
  it('does not raise the target when moving existing ore into the reserve or reloading', () => {
    const s = must(advance(start(), hour, content), { type: 'setReserve', percent: 10 });
    const before = collectionReserve(s, content);
    const full = must(s, { type: 'fillReserve' });
    const bank = collectionReserve(full, content);
    expect(bank.bill).toEqual(before.bill);
    expect(bank.secured).toEqual(before.bill);
    const loaded = decodeSave(encodeSave({ format: 'slow-matter-save', state: full })).state;
    expect(collectionReserve(loaded, content)).toEqual(bank);
    expect(resourcesAt(home(loaded), loaded.time)).toEqual(resourcesAt(home(full), full.time));
    expect(advance(loaded, week, content).charter.shortStreak).toBe(0);
  });
  it('bills both worlds at one port and releases the reserve on a charter break', () => {
    let s = start();
    const second = home(start());
    second.id = 'p2';
    second.homeworld = false;
    second.slot = 6;
    s.planets.p2 = second;
    second.stocks.metal.amount += 250;
    const initial = second.stocks.metal.amount;
    s = must(s, { type: 'setReserve', percent: 50 });
    s = advance(s, hour, content);
    const plan = collectionReserve(s, content);
    expect(plan.rows.map((r) => r.saved.metal)).toEqual([30]);
    expect(plan.rows[0]?.planetId).toBe('p1');
    expect(s.planets.p2 && resourcesAt(s.planets.p2, s.time).metal).toBe(initial + 60);
    breakCharter(s, content);
    expect(s.planets.p2?.stocks.metal.amount).toBe(initial + 60);
    expect(s.planets.p2?.mined?.metal).toBe(60);
    expect(home(s).stocks.metal.reserve).toBeUndefined();
    expect(
      s.events.some((e) => e.kind === 'collectionWarning' || e.kind === 'collectionPickup'),
    ).toBe(false);
  });

  it('collects only from the chosen port and locks the choice at billing', () => {
    let s = start();
    const p = home(start());
    p.id = 'p2';
    p.homeworld = false;
    p.slot = 6;
    s.planets.p2 = p;
    s = must(s, { type: 'setPickupPlanet', planetId: 'p2' });
    s = advance(s, week - day, content);
    expect(s.charter.manifest?.lines.map((l) => l.planetId)).toEqual(['p2']);
    expect(home(s).pad?.metal ?? 0).toBe(0);
    expect(s.planets.p2?.pad?.metal).toBeGreaterThan(0);
    expect(applyCommand(s, { type: 'setPickupPlanet', planetId: 'p1' }, content).ok).toBe(false);
  });
  it('applies available notes only once and a refusal leaves them in the account', () => {
    const s = start();
    s.account = { notes: 50_000, earned: 0, receipts: [], evidence: [], licences: {} };
    const pay = must(s, { type: 'setCollectionPayment', fromNotes: true });
    const plan = collectionReserve(pay, content);
    expect(plan.notes).toBe(plan.bill);
    expect(home(pay).stocks.metal.reserve).toBeUndefined();
    const paid = advance(pay, week, content);
    expect(paid.account.notes).toBe(
      50_000 - paid.charter.delivered.royalty - paid.charter.delivered.loan,
    );
    const skip = advance(must(pay, { type: 'refusePickup', refuse: true }), week, content);
    expect(skip.account.notes).toBe(50_000);
    expect(skip.charter.delivered).toEqual({ royalty: 0, loan: 0 });
  });

  it.each([5, 28, 75, 100])(
    'schedules spending on the first affordable second at %i%%',
    (percent) => {
      const s = must(start(), { type: 'setReserve', percent });
      const p = home(s);
      settle(p, 7 * 60);
      const cost = { metal: p.stocks.metal.amount + 80, crystal: 0, fuel: 0 };
      const at = affordableAt(p, cost, 7 * 60);
      if (!at) throw new Error('No wake-up');
      expect(resourcesAt(p, at - 1).metal).toBeLessThan(cost.metal);
      expect(resourcesAt(p, at).metal).toBe(cost.metal);
    },
  );
  it('keeps split fractions across saves', () => {
    let s = start();
    expect(home(s).stocks.metal.reserve?.saved).toBe(0);
    s = advance(s, 7 * 60, content);
    settle(home(s), s.time);
    expect(home(s).stocks.metal.reserve?.fraction).toBe(96);
    const loaded = decodeSave(encodeSave({ format: 'slow-matter-save', state: s })).state;
    expect(advance(loaded, week, content).charter).toEqual(advance(s, week, content).charter);
  });
  it('warns six hours before the last fresh-ore start and caps catch-up at the exact manifest', () => {
    let s = billed(520);
    const at = s.time;
    updateReserve(s, content);
    const line = collectionReserve(s, content).rows[0];
    expect(line?.required.metal).toBe(720);
    expect(line?.latest).toBe(at + 12 * hour);
    const warn = s.events.find((e) => e.kind === 'collectionWarning');
    expect(warn?.time).toBe(at + 6 * hour);
    s = advance(s, at + 6 * hour, content);
    expect(
      s.inbox.filter((r) => r.kind === 'letter' && r.letter === 'collectionLastCall'),
    ).toHaveLength(1);
    s = must(s, { type: 'fillReserve' });
    expect(collectionReserve(s, content).rows[0]?.saved.metal).toBe(360);
    expect(resourcesAt(home(s), s.time).metal).toBe(0);
    s = advance(s, at + 13 * hour, content);
    expect(collectionReserve(s, content).secured).toBe(520);
    expect(resourcesAt(home(s), s.time).metal).toBe(60);
    s = advance(s, week, content);
    expect(s.charter.delivered.royalty).toBe(520);
    expect(s.charter.shortStreak).toBe(0);
    expect(collectionReserve(s, content).percent).toBe(0);
  });
  it('distinguishes a recoverable gap from one requiring imports without repeating warnings', () => {
    const s = billed(1100);
    home(s).stocks.metal.amount = 100;
    updateReserve(s, content);
    expect(s.inbox.some((r) => r.kind === 'letter' && r.letter === 'collectionStock')).toBe(true);
    home(s).stocks.metal.amount = 0;
    updateReserve(s, content);
    updateReserve(s, content);
    expect(
      s.inbox.filter((r) => r.kind === 'letter' && r.letter === 'collectionLate'),
    ).toHaveLength(1);
  });
  it('can reverse a refusal, or refuse a single pickup even with stocked depots', () => {
    const s = advance(start(), day, content);
    const refused = must(s, { type: 'refusePickup', refuse: true });
    expect(collectionReserve(refused, content).secured).toBe(0);
    const resumed = must(refused, { type: 'refusePickup', refuse: false });
    expect(advance(resumed, week, content).charter.shortStreak).toBe(0);
    const unpaid = advance(refused, week, content);
    expect(unpaid.charter.delivered).toEqual({ royalty: 0, loan: 0 });
    expect(unpaid.charter.refusePickup).toBeUndefined();
    expect(Object.values(unpaid.hostiles).some((h) => h.demand === 'collectionDefault')).toBe(true);
  });
  it('treats a new deposit on an unguarded pad as loot', () => {
    const s = must(billed(520), { type: 'setReserve', percent: 100 });
    s.charter.standing = 'suspended';
    s.time += hour;
    expect(lootPad(s, home(s), { num: 1, den: 1 }, 100, content).metal).toBe(60);
    expect(collectionReserve(s, content).secured).toBe(0);
  });
});
describe('Lambda recovery', () => {
  it.each([1, 2])('uses actual credit including notes and a strict half on pickup %i', (period) => {
    for (const paid of [49, 50, 51]) {
      const s = billed(80, period, 20);
      home(s).pad = { metal: Math.ceil(((paid - 20) * 10000) / 7225), crystal: 0 };
      const next = advance(s, week * period, content);
      expect(next.charter.delivered.royalty).toBe(paid);
      expect(next.charter.carried.royalty.metal).toBe(100 - paid);
      const fleet = Object.values(next.hostiles).find((h) => h.demand === 'collectionDefault');
      if (paid >= 50)
        expect(next.inbox.some((r) => r.kind === 'letter' && r.letter === 'shortPayment')).toBe(
          true,
        );
      if (paid < 50)
        expect(fleet).toMatchObject({
          stage: 'launched',
          target: 'p1',
          tribute: null,
          arriveAt: week * period + day,
        });
      else expect(fleet).toBeUndefined();
    }
  });
  it('never sends a fleet for an empty bill', () => {
    expect(Object.values(advance(billed(0), week, content).hostiles)).toHaveLength(0);
  });
  it('resolves a real battle that ends an undefended game but can be won', () => {
    const s = billed(80);
    expect(advance(s, week + day, content).campaign.ending?.kind).toBe('charterWorldLost');
    home(s).defences = { flakBattery: 1000 };
    expect(advance(s, week + day, content).campaign.ending).toBeNull();
  });
});
