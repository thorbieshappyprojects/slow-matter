import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand } from './commands';
import { cloneState } from './clone';
import { makePlanet } from './colonies';
import { recompute, resourcesAt } from './economy';
import { mapSlot } from './map';
import { usedFleetSlots } from './modifiers';
import { planRoute, type UpdateRoute } from './routes';
import { decodeSave, encodeSave } from './save';
import type { Fleet, GameState } from './state';
import { content, home, must, peaceful, withBuildings } from './testing';
import { cargoCapacity } from './travel';
import { resourceRates } from './views';

const HOUR = 3600;

/** The homeworld with freighters and stock, and a colony in the same system. */
function twoPlanets(stock = 200_000): GameState {
  const s = cloneState(peaceful(withBuildings({ shipyard: 4 }, stock)));
  const p1 = home(s);
  p1.ships = { freighter: 4, probe: 1 };
  let slot = 1;
  while (slot === p1.slot || mapSlot(s, content, { system: p1.system, slot }).kind !== 'planet')
    slot++;
  const p2 = makePlanet(
    'p2',
    { system: p1.system, slot, fields: 200, trait: null },
    false,
    0,
    content,
    { metal: 0, crystal: 0, fuel: 0 },
  );
  // The repeated-trip tests need a destination that can receive several freighters.
  p2.buildings.metalDepot = 6;
  p2.buildings.crystalDepot = 6;
  s.planets.p2 = p2;
  recompute(s, p2, content);
  return s;
}

const start = (
  s: GameState,
  reserve = { metal: 50_000, crystal: 50_000, fuel: 0 },
  carry: ('metal' | 'crystal' | 'fuel')[] = ['metal', 'crystal'],
) =>
  must(s, {
    type: 'startRoute',
    origin: 'p1',
    destination: 'p2',
    ships: { freighter: 2 },
    reserve,
    carry,
    throttle: 100,
  });

const colony = (s: GameState) => {
  const p = s.planets.p2;
  if (!p) throw new Error('no colony');
  return p;
};

const routeOf = (s: GameState): Fleet => {
  const f = Object.values(s.fleets).find((x) => x.route);
  if (!f) throw new Error('no route');
  return f;
};

it('automates existing civilian routes when Standing Orders reaches the unlock level', () => {
  const s = start(twoPlanets());
  expect(usedFleetSlots(s, content)).toBe(1);
  s.research.levels.logistics = content.travel.automatedRoutesLevel;
  expect(usedFleetSlots(s, content)).toBe(0);
  expect(routeOf(s).phase).toBe('outbound');
});

describe('trade routes', () => {
  it('reports pickup, fusion and route burn once without spending any more stock', () => {
    const s = twoPlanets(8000);
    const p = home(s);
    Object.assign(p.buildings, {
      solarArray: 18,
      metalMine: 10,
      crystalMine: 8,
      fuelRefinery: 7,
      fusionPlant: 1,
    });
    recompute(s, p, content);
    const ore = must(s, { type: 'setCollectionPayment', fromNotes: false });
    const reserved = must(ore, { type: 'setReserve', percent: 28 });
    const flying = start(reserved, { metal: 2000, crystal: 2000, fuel: 0 });
    const port = home(flying);
    const before = resourcesAt(port, flying.time);
    const rates = resourceRates(flying, port, content);
    expect(rates.metal.percent).toBe(28);
    expect(rates.metal.net).toBe(Math.round(rates.metal.gross * 0.72));
    expect(rates.metal.pickup).toBe(rates.metal.gross - rates.metal.net);
    const f = rates.fuel;
    expect(f.fusion).toBeGreaterThan(0);
    expect(f.routes).toBeGreaterThan(0);
    expect(f.net).toBe(f.gross - f.fusion - f.routes);
    expect(resourceRates(flying, colony(flying), content).fuel.routes).toBe(0);
    expect(resourcesAt(port, flying.time)).toEqual(before);
  });

  it('reserves inbound room by resource, waits without fuel burn, and resumes when the yard expands', () => {
    const s = twoPlanets();
    const p = colony(s);
    p.buildings.metalDepot = 0;
    p.buildings.crystalDepot = 0;
    p.buildings.shipyard = 2;
    p.stocks.crystal.amount = 30_000;
    recompute(s, p, content);
    const outbound = start(s);
    const first = routeOf(outbound);
    expect(first.cargo).toEqual({ metal: 30_000, crystal: 0, fuel: 0 });
    const second = start(outbound);
    const idle = Object.values(second.fleets).find((f) => f.id !== first.id);
    expect(idle?.phase).toBe('docked');
    expect(idle?.route?.fuelBurned).toBe(0);
    const burn = resourceRates(outbound, home(outbound), content).fuel.routes;
    expect(burn).toBeGreaterThan(0);
    expect(resourceRates(second, home(second), content).fuel.routes).toBe(burn);
    expect(resourcesAt(home(second), 0).fuel).toBe(resourcesAt(home(outbound), 0).fuel);
    const docked = advance(outbound, first.arriveAt * 2, content);
    expect(routeOf(docked).phase).toBe('docked');
    expect(resourceRates(docked, home(docked), content).fuel.routes).toBe(0);
    expect(routeOf(docked).route?.fuelBurned).toBe(first.route?.fuelBurned);
    const dest = colony(docked);
    dest.buildings.shipyard = 3;
    recompute(docked, dest, content);
    const resumed = advance(docked, docked.time + content.travel.routeWaitMinutes * 60, content);
    expect(routeOf(resumed).phase).toBe('outbound');
    expect(routeOf(resumed).cargo.crystal).toBe(10_000);
    expect(routeOf(resumed).cargo.metal).toBeLessThanOrEqual(10_000);
  });

  it('keeps the paid trip intact across an edit and reload, using the new orders at the next loading', () => {
    const s = start(twoPlanets(), { metal: 0, crystal: 0, fuel: 0 }, ['metal']);
    const first = routeOf(s);
    const secondPlan = planRoute(s, content, home(s), colony(s), first.ships, 50);
    const reserve = { metal: 0, crystal: 199_900, fuel: 0 };
    const edited = must(s, {
      type: 'updateRoute',
      fleetId: first.id,
      reserve,
      carry: ['crystal'],
      throttle: 50,
    });
    expect(edited.events).toEqual(s.events);
    expect(edited.planets).toEqual(s.planets);
    expect(routeOf(edited)).toMatchObject({
      ...first,
      throttle: 50,
      route: { ...first.route, carry: ['crystal'], reserve },
    });
    expect(first.route?.carry).toEqual(['metal']);
    const saved = decodeSave(encodeSave({ format: 'slow-matter-save', state: edited })).state;
    const returning = advance(saved, first.arriveAt, content);
    expect(routeOf(returning).returnAt).toBe(first.arriveAt * 2);
    expect(routeOf(returning).route?.delivered).toEqual(first.cargo);
    const next = advance(returning, first.arriveAt * 2, content);
    const shuttle = routeOf(next);
    expect(shuttle.id).toBe(first.id);
    expect(shuttle.cargo).toEqual({ metal: 0, crystal: 100, fuel: 0 });
    expect(shuttle.arriveAt).toBe(next.time + secondPlan.seconds);
    expect(shuttle.route?.fuelBurned).toBe((first.route?.fuelBurned ?? 0) + secondPlan.fuel);
    expect(shuttle.route?.trips).toBe(1);
    expect(shuttle.route?.startedAt).toBe(first.route?.startedAt);
    expect(next.inbox.some((r) => r.kind === 'routeEnded')).toBe(false);
  });

  it('accepts edits on the return leg and while waiting without adding departures', () => {
    const s = start(twoPlanets());
    const first = routeOf(s);
    const returning = advance(s, first.arriveAt, content);
    const cmd = {
      type: 'updateRoute' as const,
      fleetId: first.id,
      carry: ['metal' as const],
      reserve: { metal: 500_000, crystal: 0, fuel: 0 },
    };
    const waiting = advance(must(returning, cmd), first.arriveAt * 2, content);
    expect(routeOf(waiting).phase).toBe('docked');
    const edited = must(waiting, { ...cmd, reserve: { ...cmd.reserve, metal: 0 } });
    expect(edited.events).toEqual(waiting.events);
    const next = advance(edited, edited.time + content.travel.routeWaitMinutes * 60, content);
    expect(routeOf(next).phase).toBe('outbound');
    expect(routeOf(next).cargo.metal).toBeGreaterThan(0);
    expect(routeOf(next).throttle).toBe(first.throttle);
  });

  it('refuses invalid settings, missing routes and edits after End route', () => {
    const s = start(twoPlanets());
    const cmd = {
      type: 'updateRoute' as const,
      fleetId: routeOf(s).id,
      carry: ['metal' as const],
      reserve: { metal: 10, crystal: 0, fuel: 0 },
    };
    for (const [changes, error] of [
      [{ carry: [] }, 'nothingToCarry'],
      [{ reserve: { ...cmd.reserve, metal: -1 } }, 'invalidAmount'],
      [{ throttle: 101 }, 'invalidThrottle'],
      [{ fleetId: 'missing' }, 'unknownFleet'],
    ] satisfies [Partial<UpdateRoute>, string][]) {
      expect(applyCommand(s, { ...cmd, ...changes }, content)).toEqual({ ok: false, error });
    }
    const stopping = must(s, { type: 'endRoute', fleetId: cmd.fleetId });
    expect(applyCommand(stopping, cmd, content)).toEqual({ ok: false, error: 'routeEnding' });
  });

  it('load the surplus above the reserve, up to the cargo space, and pay fuel at departure', () => {
    const s0 = twoPlanets();
    const fuelBefore = resourcesAt(home(s0), 0).fuel;
    const s = start(s0);
    const f = routeOf(s);
    const cap = cargoCapacity(s, content, { freighter: 2 });
    const plan = planRoute(s, content, home(s), colony(s), { freighter: 2 }, 100);
    expect(home(s).ships).toEqual({ freighter: 2, probe: 1 });
    expect(f.phase).toBe('outbound');
    // 150,000 of each above the reserve is more than the holds take: shared half and half.
    expect(f.cargo.metal + f.cargo.crystal).toBeLessThanOrEqual(cap);
    expect(f.cargo.metal).toBe(Math.floor((150_000 * cap) / 300_000));
    expect(resourcesAt(home(s), s.time).fuel).toBe(fuelBefore - plan.fuel);
    expect(f.route?.fuelBurned).toBe(plan.fuel);
  });

  it('deliver trip after trip without a report each time, and count what they move', () => {
    const origin = twoPlanets();
    // An origin reserve prevents loading, but still needs storage against cargo loss.
    home(origin).buildings.metalDepot = 2;
    home(origin).buildings.crystalDepot = 2;
    recompute(origin, home(origin), content);
    let s = start(origin);
    const reportsBefore = s.inbox.length;
    s = advance(s, 12 * HOUR, content);
    const route = routeOf(s).route;
    if (!route) throw new Error('no route');
    expect(route.trips).toBeGreaterThan(1);
    const there = resourcesAt(colony(s), s.time);
    expect(there.metal).toBeGreaterThanOrEqual(route.delivered.metal);
    expect(route.delivered.metal + route.delivered.crystal).toBeGreaterThan(0);
    // The origin keeps its reserve.
    expect(resourcesAt(home(s), s.time).metal).toBeGreaterThanOrEqual(50_000);
    const routine = s.inbox
      .slice(reportsBefore)
      .filter((r) => r.kind === 'fleetArrived' || r.kind === 'fleetReturned');
    expect(routine).toEqual([]);
  });

  it('wait at the origin with nothing to carry, burning no fuel, and go when there is', () => {
    const s0 = twoPlanets(40_000);
    let s = start(s0);
    expect(routeOf(s).phase).toBe('docked');
    expect(routeOf(s).route?.fuelBurned).toBe(0);
    expect(s.events.some((e) => e.kind === 'routeDepart')).toBe(true);
    // A delivery lifts the stock above the reserve: the shuttle goes at its next look.
    const lifted = cloneState(s);
    home(lifted).stocks.metal.amount = 120_000;
    s = advance(lifted, s.time + content.travel.routeWaitMinutes * 60, content);
    expect(routeOf(s).phase).toBe('outbound');
  });

  it('end after the current trip: the ships come home and the inbox says what was moved', () => {
    let s = start(twoPlanets());
    s = must(s, { type: 'endRoute', fleetId: routeOf(s).id });
    expect(routeOf(s).route?.stopping).toBe(true);
    s = advance(s, s.time + 2 * HOUR, content);
    expect(Object.values(s.fleets).some((f) => f.route)).toBe(false);
    expect(home(s).ships).toEqual({ freighter: 4, probe: 1 });
    const ended = s.inbox.find((r) => r.kind === 'routeEnded');
    expect(ended).toMatchObject({ kind: 'routeEnded', reason: 'ended', trips: 1 });
  });

  it('hold a fleet slot, and refuse a route with nothing to carry or no second planet', () => {
    const s = twoPlanets();
    expect(
      applyCommand(
        s,
        {
          type: 'startRoute',
          origin: 'p1',
          destination: 'p2',
          ships: { freighter: 1 },
          reserve: { metal: 0, crystal: 0, fuel: 0 },
          carry: [],
          throttle: 100,
        },
        content,
      ),
    ).toEqual({ ok: false, error: 'nothingToCarry' });
    expect(
      applyCommand(
        s,
        {
          type: 'startRoute',
          origin: 'p1',
          destination: 'p1',
          ships: { freighter: 1 },
          reserve: { metal: 0, crystal: 0, fuel: 0 },
          carry: ['metal'],
          throttle: 100,
        },
        content,
      ),
    ).toEqual({ ok: false, error: 'targetIsOrigin' });
    const running = start(s);
    expect(Object.keys(running.fleets)).toHaveLength(1);
  });
});
