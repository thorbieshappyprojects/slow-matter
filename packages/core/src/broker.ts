import { HOUR } from './time';
import { type ResourceId, type Content, RESOURCES } from '@slow-matter/content';
import type { GameState, Planet, Pickup, EventOf } from './state';
import { staged, stockWithInbound, cargoLimits } from './cargoArea';
import { resourcesAt, settle, recompute } from './economy';
import { rivalOf } from './territory';
import { feePercent, exchangeQuote } from './exchange';
import { floorToNumber, product } from './fraction';
import { activePickup, retry, close } from './pickupStock';
import { type CommandResult, fail } from './errors';
import { cloneState } from './clone';
import { schedule } from './events';
import { settleNotes } from './account';
import { fuelSold } from './demands';

export type BrokerCommand =
  | {
      type: 'postOffer';
      planetId: string;
      sell: ResourceId;
      buy: ResourceId | 'notes';
      amount: number;
      minimum?: number;
    }
  | { type: 'cancelOffer'; order: string }
  | { type: 'acceptPickup'; order: string; voyage: string };
export function yardUse(s: GameState, p: Planet, r: ResourceId, c: Content) {
  const held = staged(s, p, r);
  const free = resourcesAt(p, s.time)[r];
  const total = stockWithInbound(s, p, r);
  const limits = cargoLimits(p, r, c);
  return {
    ...limits,
    staged: held,
    free,
    incoming: total - free - held,
    used: held + Math.max(0, total - held - p.stocks[r].capacity),
    exposed: free + held,
  };
}
export function valeRisk(s: GameState, p: Planet, c: Content) {
  return (
    !p.homeworld &&
    rivalOf(p.system, c) === 'vale' &&
    !!p.buildings.tradePort &&
    !!p.buildings.fuelRefinery &&
    s.houses.houses.vale?.war?.finalOutcome !== 'exiled'
  );
}
export function brokerQuote(
  s: GameState,
  p: Planet,
  sell: ResourceId,
  buy: Pickup['buy'],
  amount: number,
  c: Content,
  matching = false,
) {
  const rules = c.traders.broker;
  const fee = feePercent(s, p, c) + rules.handlingPercent;
  const w = c.economy.valueWeights;
  const factor = buy === 'notes' ? { num: 1, den: 1 } : { num: w[buy].den, den: w[buy].num };
  // Cap bids at signing value. Artificially raising demand with a swap cannot create a profitable round trip.
  const cap = floorToNumber(
    product(amount, w[sell], factor, { num: Math.max(0, 100 - fee), den: 100 }),
  );
  const receive =
    buy === 'notes'
      ? cap
      : Math.min(cap, exchangeQuote(s, p, sell, buy, amount, c, rules.handlingPercent).receive);
  const flight = rules.flightHours * HOUR;
  const at = Math.max(
    s.time + (matching ? 0 : rules.matchHours * HOUR),
    s.traders.convoysStoppedUntil,
  );
  const convoy = s.traders.convoy;
  const compatible =
    convoy?.planetId === p.id &&
    convoy.leaveAt > at + rules.matchHours * HOUR &&
    (buy === 'notes' || convoy.goods[buy] >= receive) &&
    !s.traders.pickups.some((o) => activePickup(o) && o.voyage?.convoy === convoy.id);
  return {
    fee,
    receive,
    eta: at + (compatible ? rules.matchHours * HOUR : flight),
    expires: s.time + rules.expiryHours * HOUR,
    convoy: compatible ? convoy : null,
    vale: sell === 'fuel' && valeRisk(s, p, c),
  };
}
// The largest offer that can leave this yard and unload at the current quote.
export function offerLimit(
  s: GameState,
  p: Planet,
  sell: ResourceId,
  buy: Pickup['buy'],
  c: Content,
) {
  const y = yardUse(s, p, sell, c);
  const capacity = c.traders.broker.capacity;
  let hi = Math.max(0, Math.min(capacity, y.free, y.yard - y.staged));
  if (buy === 'notes' || !hi) return hi;
  const dest = yardUse(s, p, buy, c);
  const available = Math.min(capacity, dest.receiving - dest.exposed - dest.incoming);
  let lo = 0;
  while (lo < hi) {
    const mid = Math.ceil((hi + lo) / 2);
    if (brokerQuote(s, p, sell, buy, mid, c).receive <= available) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}
function room(s: GameState, p: Planet, o: Pickup, n: number, c: Content) {
  if (o.buy === 'notes') return true;
  const y = yardUse(s, p, o.buy, c);
  return (
    y.staged +
      Math.max(
        0,
        y.free + y.incoming + (o.status === 'accepted' ? 0 : n) - p.stocks[o.buy].capacity,
      ) <=
    y.yard
  );
}
export function brokerCommand(state: GameState, cmd: BrokerCommand, c: Content): CommandResult {
  const s = cloneState(state);
  if (cmd.type === 'postOffer') {
    const { planetId, sell, buy, amount, minimum = 1 } = cmd;
    const p = s.planets[planetId];
    if (!p) return fail('unknownPlanet');
    if (p.occupation) return fail('planetOccupied');
    if (!RESOURCES.includes(sell) || (buy !== 'notes' && !RESOURCES.includes(buy)))
      return fail('unknownResource');
    if (sell === buy) return fail('sameResource');
    if (
      !Number.isSafeInteger(amount) ||
      amount <= 0 ||
      !Number.isSafeInteger(minimum) ||
      minimum < 1
    )
      return fail('invalidCount');
    const y = yardUse(s, p, sell, c);
    if (y.free < amount) return fail('insufficientResources');
    if (y.staged + amount > y.yard) return fail('yardSpace');
    const q = brokerQuote(s, p, sell, buy, amount, c);
    if (q.receive < 1) return fail('tradeTooSmall');
    if (Math.max(amount, buy === 'notes' ? 0 : q.receive) > c.traders.broker.capacity)
      return fail('yardSpace');
    if (s.time < s.traders.convoysStoppedUntil) return fail('routeClosed');
    const o: Pickup = {
      id: 'a' + String(s.nextId++),
      planetId,
      sell,
      buy,
      amount,
      initial: amount,
      minimum,
      posted: s.time,
      expires: q.expires,
      status: 'posted',
    };
    if (!room(s, p, o, q.receive, c)) return fail('yardSpace');
    settle(p, s.time);
    p.stocks[sell].amount -= amount;
    const history = s.traders.pickups.filter((x) => !activePickup(x)).slice(-20);
    s.traders.pickups = s.traders.pickups.filter((x) => activePickup(x) || history.includes(x));
    s.traders.pickups.push(o);
    retry(s, o, c, undefined);
    schedule(s, { kind: 'pickup', order: o.id, step: 'expire', time: o.expires });
    recompute(s, p, c);
  } else {
    const o = s.traders.pickups.find((x) => x.id === cmd.order && activePickup(x));
    if (!o) return fail('unknownOffer');
    if (cmd.type === 'cancelOffer') {
      if (o.status === 'accepted') return fail('committed');
      close(s, o, 'cancelled', c);
    } else {
      const p = s.planets[o.planetId],
        v = o.voyage;
      if (!p || p.occupation) return fail('planetOccupied');
      if (
        o.status !== 'matched' ||
        !v ||
        v.id !== cmd.voyage ||
        v.eta <= s.time ||
        v.approved !== (s.charter.standing !== 'broken') ||
        v.vale !== (o.sell === 'fuel' && valeRisk(s, p, c))
      )
        return fail('offerChanged');
      if (v.convoy && o.buy !== 'notes' && (s.traders.convoy?.goods[o.buy] ?? 0) < v.receive)
        return fail('offerChanged');
      if (!room(s, p, o, v.receive, c)) return fail('yardSpace');
      if (s.time < s.traders.convoysStoppedUntil) return fail('routeClosed');
      o.status = 'accepted';
    }
  }
  return { ok: true, state: s };
}
export function pickupEvent(s: GameState, e: EventOf<'pickup'>, c: Content) {
  const o = s.traders.pickups.find((x) => x.id === e.order && activePickup(x));
  if (!o) return;
  const p = s.planets[o.planetId];
  if (!p || p.occupation) {
    o.reason = 'occupied';
    close(s, o, 'failed', c);
    return;
  }
  if (e.step === 'expire') {
    close(s, o, 'expired', c);
    return;
  }
  if (s.time < s.traders.convoysStoppedUntil) {
    retry(s, o, c, 'closed');
    return;
  }
  const b = c.traders.broker;
  if (e.step === 'match') {
    if (o.status !== 'posted') return;
    const q = brokerQuote(s, p, o.sell, o.buy, o.amount, c, true);
    const convoy = q.convoy;
    const eta = q.eta;
    const names = Array.from({ length: b.carriers }, (_, i) => 'broker.ship.' + String(i + 1));
    const carrier =
      convoy?.nameKey ??
      names.find(
        (name) => !s.traders.pickups.some((x) => activePickup(x) && x.voyage?.carrier === name),
      );
    if (
      !carrier ||
      eta >= o.expires ||
      q.receive < o.minimum ||
      (o.buy !== 'notes' && q.receive > b.capacity) ||
      !room(s, p, o, q.receive, c)
    ) {
      retry(s, o, c, carrier ? 'terms' : 'missed');
      return;
    }
    o.status = 'matched';
    o.voyage = {
      id: 'v' + String(s.nextId++),
      carrier,
      ...(convoy ? { convoy: convoy.id } : {}),
      from: convoy ? p.system : c.planets.exitSystem,
      hold: b.capacity,
      inventory: o.buy === 'notes' ? 0 : q.receive,
      receive: q.receive,
      eta,
      fee: q.fee,
      approved: s.charter.standing !== 'broken',
      vale: q.vale,
    };
    schedule(s, { kind: 'pickup', order: o.id, step: 'visit', time: eta });
    return;
  }
  const v = o.voyage;
  if (!v || v.eta !== s.time) return;
  if (o.status !== 'accepted') {
    retry(s, o, c, 'missed');
    return;
  }
  if (
    v.approved !== (s.charter.standing !== 'broken') ||
    v.vale !== (o.sell === 'fuel' && valeRisk(s, p, c))
  ) {
    retry(s, o, c, 'terms');
    return;
  }
  const convoy = s.traders.convoy;
  if (
    v.convoy &&
    (!convoy || convoy.id !== v.convoy || convoy.planetId !== p.id || convoy.leaveAt <= s.time)
  ) {
    retry(s, o, c, 'missed');
    return;
  }
  if (!room(s, p, o, v.receive, c) || o.amount > v.hold) {
    retry(s, o, c, 'room');
    return;
  }
  if (o.buy !== 'notes') {
    if (v.inventory < v.receive || (v.convoy && convoy && convoy.goods[o.buy] < v.receive)) {
      retry(s, o, c, 'missed');
      return;
    }
    if (v.convoy && convoy) convoy.goods[o.buy] -= v.receive;
    v.inventory -= v.receive;
    settle(p, s.time);
    p.stocks[o.buy].amount += v.receive;
    const q = exchangeQuote(s, p, o.sell, o.buy, o.amount, c);
    for (const r of RESOURCES) s.traders.shifts[r] = { permille: q.shiftsAfter[r], since: s.time };
  }
  if (v.convoy && convoy) convoy.goods[o.sell] += o.amount;
  settleNotes(
    s,
    c,
    { kind: 'broker', order: o.id, notes: o.buy === 'notes' ? v.receive : 0, party: v.carrier },
    true,
  );
  if (o.sell === 'fuel') fuelSold(s, p, c);
  close(s, o, 'settled', c);
}
export function reviewPickups(s: GameState, c: Content) {
  for (const o of s.traders.pickups) {
    if (!activePickup(o)) continue;
    const p = s.planets[o.planetId];
    if (!p || p.occupation) {
      o.reason = 'occupied';
      close(s, o, 'failed', c);
      continue;
    }
    const v = o.voyage;
    if (!v) continue;
    if (s.time < s.traders.convoysStoppedUntil) retry(s, o, c, 'closed');
    else if (
      v.approved !== (s.charter.standing !== 'broken') ||
      v.vale !== (o.sell === 'fuel' && valeRisk(s, p, c))
    )
      retry(s, o, c, 'terms');
    else if (v.convoy && s.traders.convoy?.id !== v.convoy) retry(s, o, c, 'missed');
  }
}
