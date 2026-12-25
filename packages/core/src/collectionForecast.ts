import type { Content } from '@slow-matter/content';
import { collectionCredit, collectionReserve, oreCredit, type ReserveLine } from './collection';
import { add, isZero, ORE, pair, type Pair } from './collectionPad';
import { reservedAt } from './stock';
import { resourcesAt } from './economy';
import { fleetBlocker, planFleet, type SendFleet } from './fleets';
import type { GameState, Planet, UnitCounts } from './state';

type Reserve = ReturnType<typeof collectionReserve>;
const HOUR = 3600;
export const reserveRates = [0, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100] as const;
const amounts = (f: (r: keyof Pair) => number): Pair => ({
  metal: f('metal'),
  crystal: f('crystal'),
});
const missing = (need: Pair, have: Pair) => amounts((r) => Math.max(0, need[r] - have[r]));
const limited = (need: Pair, have: Pair) => amounts((r) => Math.min(need[r], have[r]));
function projectedOre(p: Planet, seconds: number) {
  return amounts((r) =>
    Math.floor((Math.max(0, p.stocks[r].ratePerHour) * Math.max(0, seconds)) / HOUR),
  );
}

/** Only cargo already in flight counts. A return leg, quotation or planned route is not a delivery. */
function deliveries(s: GameState, port: Planet, by: number, manifestAt: number) {
  let inbound = pair(),
    beforeBilling = pair();
  let lastArrival = 0;
  for (const f of Object.values(s.fleets)) {
    if (
      f.phase !== 'outbound' ||
      f.arriveAt >= by ||
      f.target.system !== port.system ||
      f.target.slot !== port.slot ||
      (f.mission !== 'transport' && f.mission !== 'station') ||
      isZero(f.cargo)
    )
      continue;
    inbound = add(inbound, f.cargo);
    if (f.arriveAt < manifestAt) beforeBilling = add(beforeBilling, f.cargo);
    lastArrival = Math.max(lastArrival, f.arriveAt);
  }
  return { inbound, beforeBilling, lastArrival };
}

/** Forecast the same empire assessment at a candidate port, without moving any ore.
 * New production is shown at today's rate. Ordinary free stock is only automatically
 * packed at billing. Once billed, unreserved deliveries may need a manual load. */
function projectPickup(
  s: GameState,
  c: Content,
  plan: Reserve,
  line: ReserveLine,
  port: Planet,
  spend: Pair = pair(),
) {
  const fixed = !!s.charter.manifest;
  const manifestAt = plan.pickupAt - c.charter.manifestHoursBefore * HOUR;
  const required = line.required;
  const current = port.id === line.planetId;
  const saved = current ? line.saved : pair();
  const stock = resourcesAt(port, s.time);
  const free = amounts((r) => (port.occupation ? 0 : Math.max(0, stock[r] - spend[r])));
  const production = port.occupation ? pair() : projectedOre(port, plan.pickupAt - s.time);
  const { inbound, beforeBilling, lastArrival } = deliveries(s, port, plan.pickupAt, manifestAt);
  const need = missing(required, saved);
  const load = limited(need, free);
  const share = (percent: number) => amounts((r) => Math.floor((production[r] * percent) / 100));
  const defaultSplit = share(plan.percent);
  const split = amounts((r) => {
    const stock = port.stocks[r];
    return current && fixed && !port.occupation && stock.reserve?.percent === plan.percent
      ? reservedAt(stock, plan.pickupAt) - reservedAt(stock, s.time)
      : defaultSplit[r];
  });
  const diverted = limited(need, split);
  const local = add(saved, free);
  const available = add(local, inbound);
  const potential = add(available, production);
  const additional = missing(required, potential);
  const withStock = add(available, split);
  const stillNeeded = missing(required, withStock);
  const reserveOnly = isZero(missing(need, split));
  const before = fixed ? pair() : projectedOre(port, manifestAt - s.time);
  // Before billing the unreserved part of new output can fill the stores up to capacity.
  const atBilling = amounts((r) =>
    Math.min(
      Math.max(0, port.stocks[r].capacity - free[r]),
      before[r] - Math.floor((before[r] * plan.percent) / 100),
    ),
  );
  const automatic = s.charter.refusePickup
    ? saved
    : s.charter.fillReserve
      ? potential
      : fixed
        ? add(saved, split)
        : add(add(add(local, split), atBilling), beforeBilling);
  const credit = oreCredit(s, c);
  const value = (ore: Pair) =>
    plan.notes + (port.occupation ? 0 : collectionCredit(ore, line.dues, credit, c));
  const expected = value(automatic);
  const possible = value(potential);
  const withStores = value(withStock);
  const minimum = Math.ceil((plan.bill * c.charter.defaultMinimumPercent) / 100);
  // If even full local effort falls short of the safety threshold, give one
  // feasible ore mix for the minimum. Rounding is per commodity, as at pickup.
  let rescue: Pair | undefined;
  if (current && !port.occupation && possible < minimum && !s.charter.refusePickup) {
    const total = additional.metal + additional.crystal;
    const portion = (units: number) => amounts((r) => Math.ceil((additional[r] * units) / total));
    let low = 0,
      high = total;
    while (low + 1 < high) {
      const mid = Math.floor((low + high) / 2);
      if (value(add(potential, portion(mid))) >= minimum) high = mid;
      else low = mid;
    }
    if (total > 0) rescue = portion(high);
  }
  const gap = missing(required, automatic);
  const rates = [...new Set<number>([...reserveRates, plan.safe, plan.percent])].sort(
    (a, b) => a - b,
  );
  const rate = rates.find((n) => isZero(missing(need, share(n))));

  const latest = ORE.reduce((time, r) => {
    const remaining = Math.max(0, need[r] - free[r] - inbound[r]);
    const perHour = port.stocks[r].ratePerHour;
    return remaining
      ? Math.min(time, perHour > 0 ? plan.pickupAt - Math.ceil((remaining * HOUR) / perHour) : -1)
      : time;
  }, plan.pickupAt);
  return {
    id: port.id,
    required,
    saved,
    free,
    production,
    diverted,
    inbound,
    lastArrival,
    additional,
    rate,
    load,
    stillNeeded,
    reserveOnly,
    latest,
    expected,
    possible,
    withStores,
    minimum,
    rescue,
    gap,
    onTrack: expected >= plan.bill,
    critical: expected < minimum,
    covered: current && (fixed ? plan.secured : value(saved)) >= plan.bill,
    occupied: !!port.occupation,
  };
}
export type PickupProjection = ReturnType<typeof projectPickup>;

export function collectionForecast(s: GameState, c: Content, existing?: Reserve) {
  if (s.charter.standing === 'broken' || s.campaign.ending) return;
  const plan = existing ?? collectionReserve(s, c);
  const line = plan.rows[0];
  const port = line && s.planets[line.planetId];
  if (!line || !port) return;
  const current = projectPickup(s, c, plan, line, port);
  const alternatives =
    s.charter.manifest || s.charter.refusePickup
      ? []
      : Object.values(s.planets)
          .filter((p) => !p.occupation && p.id !== port.id)
          .map((p) => projectPickup(s, c, plan, line, p))
          .sort(
            (a, b) =>
              b.possible - a.possible ||
              b.expected - a.expected ||
              (a.rate ?? 101) - (b.rate ?? 101),
          );
  const best = alternatives[0];
  const better =
    best &&
    (best.possible > current.possible ||
      (best.possible === current.possible && best.expected > current.expected))
      ? best
      : undefined;
  return { plan, current, alternatives, better, port };
}
export type CollectionForecast = NonNullable<ReturnType<typeof collectionForecast>>;

/** Try available cargo hulls, including mixed loads and a slower fuel-saving departure.
 * Never propose an invalid command or a flight arriving on the pickup tick. */
export function collectionTransport(s: GameState, c: Content, forecast: CollectionForecast) {
  const { current, port, plan } = forecast;
  if (current.occupied || s.charter.refusePickup || isZero(current.additional)) return;
  const target = { system: port.system, slot: port.slot };
  const options: {
    command: SendFleet;
    seconds: number;
    fuel: number;
    departBy: number;
    amount: number;
  }[] = [];
  for (const p of Object.values(s.planets)) {
    if (p.id === port.id || p.occupation) continue;
    const stock = resourcesAt(p, s.time);
    const available = limited(current.additional, stock);
    if (isZero(available)) continue;
    const types = Object.keys(p.ships).filter((id) => p.ships[id] && c.shipsById[id]?.freight);
    for (const first of types) {
      const ships: UnitCounts = {};
      let space = 0;
      const total = available.metal + available.crystal;
      for (const id of [first, ...types.filter((k) => k !== first)]) {
        const draft = {
          mission: 'transport' as const,
          target,
          throttle: 100,
          cargo: { ...available, fuel: 0 },
        };
        const each = planFleet(s, c, p, { ...draft, ships: { [id]: 1 } }).cargoCapacity;
        if (!each) continue;
        const count = Math.min(p.ships[id] ?? 0, Math.ceil((total - space) / each));
        if (count <= 0) break;
        ships[id] = count;
        const capacity = planFleet(s, c, p, { ...draft, ships }).cargoCapacity;
        space = capacity;
        for (const throttle of [100, 90, 80, 70, 60, 50]) {
          const forCount = (n: number) =>
            planFleet(s, c, p, { ...draft, ships: { ...ships, [id]: n }, throttle });
          let affordable = count;
          let route = forCount(count);
          if (route.fuel > stock.fuel) {
            let lo = 0,
              hi = count;
            while (lo + 1 < hi) {
              const mid = Math.floor((lo + hi) / 2);
              if (forCount(mid).fuel <= stock.fuel) lo = mid;
              else hi = mid;
            }
            if (!lo) continue;
            affordable = lo;
            route = forCount(lo);
          }
          const departBy = plan.pickupAt - route.seconds - 1;
          if (departBy < s.time) break;
          const amount = Math.min(total, route.cargoCapacity);
          const metal = Math.floor((amount * available.metal) / total);
          const command: SendFleet = {
            ...draft,
            type: 'sendFleet',
            origin: p.id,
            ships: { ...ships, [id]: affordable },
            cargo: { metal, crystal: amount - metal, fuel: 0 },
            throttle,
          };
          if (!fleetBlocker(s, c, command)) {
            options.push({ command, seconds: route.seconds, fuel: route.fuel, departBy, amount });
            if (affordable === count) break;
          }
        }
      }
    }
  }
  return options.sort((a, b) => b.amount - a.amount || a.seconds - b.seconds || a.fuel - b.fuel)[0];
}

/** Compare available supplies before and after paying an order. No queue is advanced. */
export function collectionSpendingRisk(s: GameState, c: Content, id: string, cost: Pair) {
  if (s.charter.standing === 'broken' || s.charter.refusePickup || s.campaign.ending) return;
  if (isZero(cost)) return;
  const plan = collectionReserve(s, c);
  const line = plan.rows[0],
    p = s.planets[id];
  if (!line || line.planetId !== id || !p || line.onTrack || p.occupation) return;
  const before = projectPickup(s, c, plan, line, p);
  const after = projectPickup(s, c, plan, line, p, cost);
  const exposed =
    after.possible < before.possible ||
    after.withStores < before.withStores ||
    after.expected < before.expected;
  if (!exposed) return;
  const critical =
    after.expected < after.minimum &&
    (after.possible < after.minimum ||
      after.withStores < after.minimum ||
      after.expected < before.expected);
  if (s.settings.guidance === 'low' && !critical) return;
  if (
    s.settings.guidance === 'medium' &&
    !critical &&
    after.possible >= plan.bill &&
    after.withStores >= plan.bill
  )
    return;
  return {
    critical,
    gap: isZero(after.stillNeeded) ? after.gap : after.stillNeeded,
    additional: after.additional,
  };
}
