import { cloneState } from './clone';
import { expect, it } from 'vitest';
import { advance } from './advance';
import {
  collectionForecast,
  collectionSpendingRisk,
  collectionTransport,
} from './collectionForecast';
import { newGame } from './newGame';
import { content, home, must } from './testing';
import { attentionList } from './views';
import type { GameState } from './state';

const hour = 3600;
const pickupAt = content.charter.periodDays * 24 * hour;
const zero = { metal: 0, crystal: 0 };

function billed(hours = 24, notes = 0) {
  const s = newGame(22, content);
  s.time = pickupAt - hours * hour;
  s.events = s.events.filter((e) => e.kind === 'collectionPickup');
  for (const stock of Object.values(home(s).stocks)) {
    delete stock.reserve;
    stock.amount = 0;
    stock.since = s.time;
  }
  s.charter.manifest = {
    at: pickupAt - 24 * hour,
    pickupAt,
    notes: { royalty: notes, loan: 0 },
    lines: [
      { planetId: 'p1', royalty: { ...zero, metal: 520 }, loan: { ...zero }, loaded: { ...zero } },
    ],
  };
  return must(s, { type: 'setReserve', percent: 0 });
}
function other(s: GameState) {
  const p = home(cloneState(s));
  p.id = 'p2';
  p.homeworld = false;
  p.slot++;
  p.stocks.metal.amount = 5000;
  p.stocks.crystal.amount = 5000;
  p.stocks.fuel.amount = 5000;
  p.ships = { freighter: 1 };
  s.planets.p2 = p;
  return p;
}
function forecast(s: GameState) {
  const f = collectionForecast(s, content);
  if (!f) throw new Error('Missing forecast');
  return f;
}
it('recommends a sufficient reserve and stops raising alarms on a filling pad', () => {
  const s = billed();
  const first = forecast(s);
  expect(first.current.rate).toBe(50);
  expect(first.current.latest).toBe(pickupAt - 12 * hour);
  expect(attentionList(s, content).some((a) => a.kind === 'collectionShort')).toBe(true);
  const ready = must(s, { type: 'setReserve', percent: first.current.rate ?? null });
  const f = forecast(ready);
  expect(f.current.covered).toBe(false);
  expect(f.current.onTrack).toBe(true);
  expect(attentionList(ready, content).some((a) => a.kind === 'collectionShort')).toBe(false);
  expect(advance(ready, pickupAt, content).charter.delivered.royalty).toBe(f.current.expected);
});
it('distinguishes what will be paid, what can be loaded and what must be imported', () => {
  const s = billed(1);
  home(s).stocks.metal.amount = 500;
  const { current: r } = forecast(s);
  expect(r.expected).toBe(0);
  expect(r.load.metal).toBe(500);
  expect(r.additional.metal).toBe(160);
  expect(r.possible).toBe(404);
  const loaded = must(s, { type: 'makeUpDelivery', planetId: 'p1' });
  expect(advance(loaded, pickupAt, content).charter.delivered.royalty).toBe(r.withStores);
  const filled = must(s, { type: 'fillReserve' });
  expect(advance(filled, pickupAt, content).charter.delivered.royalty).toBe(r.possible);
});
it('includes locked notes at face value and treats exactly half as safe from the fleet', () => {
  expect(forecast(billed(1, 520)).current.critical).toBe(false);
  const s = billed(1, 519);
  s.account.notes = 50000;
  expect(forecast(s).current.critical).toBe(true);
  expect(forecast(s).current.minimum).toBe(520);
  const rescue = forecast(billed(1)).current.rescue;
  expect(rescue).toEqual({ metal: 300, crystal: 0 });
  const minimum = billed(1);
  home(minimum).stocks.metal.amount = rescue?.metal ?? 0;
  const paid = advance(must(minimum, { type: 'fillReserve' }), pickupAt, content);
  expect(paid.charter.delivered.royalty).toBe(260);
});
it('compares working ports only before billing and leaves savings in place during preview', () => {
  const s = billed();
  other(s);
  expect(forecast(s).alternatives).toHaveLength(0);
  s.charter.manifest = null;
  s.charter.payFromNotes = false;
  home(s).mined = { metal: 9000, crystal: 2000 };
  const before = cloneState(s);
  expect(forecast(s).better?.id).toBe('p2');
  expect(s).toEqual(before);
  const moved = must(s, { type: 'setPickupPlanet', planetId: 'p2' });
  expect(forecast(moved).current.onTrack).toBe(true);
});
it('prepares a valid shipment without launching and only credits timely outbound cargo once', () => {
  const s = billed(4);
  other(s);
  const before = cloneState(s);
  const f = forecast(s);
  const trip = collectionTransport(s, content, f);
  if (!trip) throw new Error('Missing supply trip');
  expect(s).toEqual(before);
  expect(trip.command.cargo.metal).toBe(f.current.additional.metal);
  expect(trip.departBy + trip.seconds).toBe(pickupAt - 1);
  const sent = must(s, trip.command);
  const incoming = forecast(sent);
  expect(incoming.current.additional.metal).toBe(0);
  expect(incoming.current.expected).toBe(0);
  expect(collectionTransport(sent, content, incoming)).toBeUndefined();
  const flight = Object.values(sent.fleets)[0];
  if (!flight) throw new Error('Missing transport');
  flight.arriveAt = pickupAt;
  expect(forecast(sent).current.inbound).toEqual(zero);
  flight.arriveAt--;
  flight.phase = 'returning';
  expect(forecast(sent).current.inbound).toEqual(zero);
});
it('keeps quiet about harmless spending and warns all levels about losing the minimum', () => {
  const s = billed(1);
  home(s).stocks.metal.amount = 720;
  for (const level of ['low', 'medium', 'high'] as const) {
    s.settings.guidance = level;
    expect(collectionSpendingRisk(s, content, 'p1', zero)).toBeUndefined();
    expect(collectionSpendingRisk(s, content, 'p1', { ...zero, metal: 600 })?.critical).toBe(true);
  }
  s.settings.guidance = 'low';
  expect(collectionSpendingRisk(s, content, 'p1', { ...zero, metal: 120 })).toBeUndefined();
  s.settings.guidance = 'high';
  expect(collectionSpendingRisk(s, content, 'p1', { ...zero, metal: 120 })?.critical).toBe(false);
});

it('counts available stores automatically at billing but leaves later deposits for manual loading', () => {
  const s = newGame(22, content);
  s.events = s.events.filter(
    (e) => e.kind === 'collectionPickup' || e.kind === 'collectionManifest',
  );
  const p = home(s);
  s.charter.payFromNotes = false;
  p.mined = { metal: 1000, crystal: 1000 };
  for (const key of ['metal', 'crystal'] as const) {
    p.stocks[key].ratePerHour = 0;
    p.stocks[key].amount = 1000;
  }
  const off = must(s, { type: 'setReserve', percent: 0 });
  const f = forecast(off);
  expect(f.current.reserveOnly).toBe(false);
  expect(f.current.onTrack).toBe(true);
  expect(f.current.covered).toBe(false);
  const loaded = advance(off, pickupAt - 3600, content);
  expect(forecast(loaded).plan.secured).toBe(f.current.expected);
  const after = billed(1);
  home(after).stocks.metal.amount = 1000;
  expect(forecast(after).current.onTrack).toBe(false);
  expect(forecast(after).current.load.metal).toBe(720);
});
it('does not propose overriding a deliberate refusal or a broken charter', () => {
  const s = billed(1);
  other(s);
  s.charter.refusePickup = true;
  const f = forecast(s);
  expect(collectionTransport(s, content, f)).toBeUndefined();
  expect(attentionList(s, content).some((a) => a.kind === 'collectionShort')).toBe(false);
  s.charter.standing = 'broken';
  expect(collectionForecast(s, content)).toBeUndefined();
});
