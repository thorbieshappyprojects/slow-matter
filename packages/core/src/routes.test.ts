import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand } from './commands';
import { cloneState } from './clone';
import { makePlanet } from './colonies';
import { recompute, resourcesAt } from './economy';
import { mapSlot } from './map';
import { planRoute } from './routes';
import type { Fleet, GameState } from './state';
import { content, home, must, peaceful, withBuildings } from './testing';
import { cargoCapacity } from './travel';

const HOUR = 3600;

/** The homeworld with freighters and stock, and a colony in the same system. */
function twoPlanets(stock = 200_000): GameState {
  const s = cloneState(peaceful(withBuildings({ shipyard: 4 }, stock)));
  const p1 = home(s);
  p1.ships = { freighter: 4, probe: 1 };
  let slot = 1;
  while (
    slot === p1.slot ||
    mapSlot(s.seed, content, { system: p1.system, slot }).kind !== 'planet'
  )
    slot++;
  const p2 = makePlanet(
    'p2',
    { system: p1.system, slot, fields: 200, trait: null },
    false,
    0,
    content,
    { metal: 0, crystal: 0, fuel: 0 },
  );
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

describe('trade routes', () => {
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
    let s = start(twoPlanets());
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
