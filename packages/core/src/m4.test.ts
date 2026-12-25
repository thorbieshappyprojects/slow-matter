import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand, type Command } from './commands';
import { cloneState } from './clone';
import { planetEconomy, recompute, resourcesAt, settle } from './economy';
import { baseAt } from './map';
import { defaultTarget, missionAccepts, probePurpose, targetBlocker } from './fleets';
import {
  researchOptions,
  researchOutcome,
  siteEffects,
  systemView,
  unitMatchups,
  unitOptions,
} from './views';
import { content, home, must, peaceful, withBuildings } from './testing';
import { distance, fleetSpeed, fuelCost, isqrt, travelSeconds } from './travel';
import type { GameState, Planet } from './state';

const send = (
  s: GameState,
  cmd: Omit<Extract<Command, { type: 'sendFleet' }>, 'type' | 'origin' | 'cargo' | 'throttle'> &
    Partial<Extract<Command, { type: 'sendFleet' }>>,
) =>
  applyCommand(
    s,
    {
      type: 'sendFleet',
      origin: 'p1',
      cargo: { metal: 0, crystal: 0, fuel: 0 },
      throttle: 100,
      ...cmd,
    },
    content,
  );

/** A second player planet in the home system, for transport and station. */
function withColony(state: GameState): GameState {
  const s = cloneState(state);
  const p1 = home(s);
  const slot = p1.slot === 1 ? 2 : 1;
  const colony: Planet = {
    ...(JSON.parse(JSON.stringify(p1)) as Planet),
    id: 'p2',
    homeworld: false,
    slot,
    buildings: { anchorStation: 1 },
    ships: {},
    defences: {},
    shipyard: [],
    queue: [],
  };
  for (const stock of Object.values(colony.stocks)) stock.amount = 0;
  s.planets.p2 = colony;
  settle(colony, s.time);
  recompute(s, colony, content);
  return s;
}

describe('research', () => {
  it('needs a lab, takes the cost from the planet, and applies everywhere when done', () => {
    let s = peaceful(withBuildings({ solarArray: 20, metalMine: 10 }));
    expect(
      applyCommand(s, { type: 'queueResearch', planetId: 'p1', research: 'extraction' }, content),
    ).toEqual({
      ok: false,
      error: 'requirementsNotMet',
    });
    s = peaceful(
      withBuildings({ solarArray: 20, metalMine: 10, researchLab: 5 }, 1_000_000, {
        research: { energySystems: 4 },
      }),
    );
    const before = planetEconomy(s, home(s), content).ratePerHour.metal;
    s = must(s, { type: 'queueResearch', planetId: 'p1', research: 'extraction' });
    const item = s.research.queue[0];
    expect(item).toMatchObject({
      research: 'extraction',
      level: 1,
      cost: { metal: 3000, crystal: 6000, fuel: 1500 },
    });
    // 3600 x 9000 / (5000 x (1 + 5)) = 1080 s.
    expect(item?.endsAt).toBe(1080);
    s = advance(s, 1080, content);
    expect(s.research.levels.extraction).toBe(1);
    const after = planetEconomy(s, home(s), content).ratePerHour.metal;
    expect(after - 40).toBe(Math.floor(((before - 40) * 102) / 100));
  });

  it('runs one at a time with a queue of three for the whole empire', () => {
    let s = peaceful(withBuildings({ researchLab: 3 }));
    for (const r of ['energySystems', 'logistics', 'hullCapacity'])
      s = must(s, { type: 'queueResearch', planetId: 'p1', research: r });
    expect(
      applyCommand(s, { type: 'queueResearch', planetId: 'p1', research: 'sensors' }, content),
    ).toEqual({
      ok: false,
      error: 'researchQueueFull',
    });
    expect(s.research.queue.map((q) => q.startedAt !== null)).toEqual([true, false, false]);
    expect(
      researchOptions(s, home(s), content).find((o) => o.research === 'sensors')?.blocker,
    ).toBe('researchQueueFull');
  });
});

describe('fusion plant', () => {
  it('burns fuel; when the stock runs out it throttles to what fuel income sustains', () => {
    let s = peaceful(
      withBuildings({ fusionPlant: 10, fuelRefinery: 2, solarArray: 1, metalMine: 10 }, 0, {
        research: { energySystems: 3 },
      }),
    );
    s.planets.p1 = {
      ...home(s),
      stocks: { ...home(s).stocks, fuel: { ...home(s).stocks.fuel, amount: 5000 } },
    };
    const draft = cloneState(s);
    settle(home(draft), 0);
    recompute(draft, home(draft), content);
    s = draft;
    const fuel = home(s).stocks.fuel;
    expect(fuel.ratePerHour).toBeLessThan(0);
    const depleted = s.events.find((e) => e.kind === 'fuelDepleted');
    expect(depleted?.time).toBe(Math.ceil((5000 * 3600) / -fuel.ratePerHour));

    s = advance(s, (depleted?.time ?? 0) + 3600, content);
    const p = home(s);
    expect(p.fusionThrottle).not.toBeNull();
    expect(p.stocks.fuel.ratePerHour).toBeGreaterThanOrEqual(0);
    expect(resourcesAt(p, s.time).fuel).toBeGreaterThanOrEqual(0);
    expect(planetEconomy(s, p, content).energySupply).toBeGreaterThan(30);
  });
});

describe('shipyard', () => {
  it('pays the next order once the stock covers it, after the order before it finishes', () => {
    let s = peaceful(
      withBuildings({ shipyard: 1, metalMine: 10, solarArray: 12 }, 5000, {
        research: { keelCutting: 1 },
      }),
    );
    s = must(s, { type: 'orderUnits', planetId: 'p1', unit: 'interceptor', count: 2 });
    // Queued behind a running order and not covered yet: it waits for the stock.
    s = must(s, { type: 'orderUnits', planetId: 'p1', unit: 'interceptor', count: 1 });
    expect(home(s).shipyard[1]?.paid).toBe(false);
    s = advance(s, 6 * 3600, content);
    expect(home(s).ships).toEqual({ courier: 1, interceptor: 3 });
    expect(home(s).shipyard).toEqual([]);
  });

  it('builds units one at a time and refunds the rest on cancel', () => {
    let s = peaceful(
      withBuildings({ shipyard: 1, solarArray: 1 }, 100_000, { research: { keelCutting: 1 } }),
    );
    s = must(s, { type: 'orderUnits', planetId: 'p1', unit: 'interceptor', count: 3 });
    // 3600 x 3200 / (20000 x 2) = 288 s per unit.
    expect(home(s).shipyard[0]).toMatchObject({ unitSeconds: 288, nextAt: 288 });
    s = advance(s, 600, content);
    expect(home(s).ships).toEqual({ courier: 1, interceptor: 2 });
    const order = home(s).shipyard[0];
    s = must(s, { type: 'cancelOrder', planetId: 'p1', orderId: order?.id ?? '' });
    // Paid 7,200 / 2,400 for three; the third was in progress: half back.
    expect(resourcesAt(home(s), s.time)).toMatchObject({
      metal: 100_000 - 7200 + 1200,
      crystal: 100_000 - 2400 + 400,
    });
  });

  it('enforces one screen per planet and requirements', () => {
    let s = peaceful(withBuildings({ shipyard: 2 }, 100_000, { research: { coolingSystems: 2 } }));
    expect(
      applyCommand(
        s,
        { type: 'orderUnits', planetId: 'p1', unit: 'coldScreen', count: 2 },
        content,
      ),
    ).toEqual({ ok: false, error: 'limitReached' });
    s = must(s, { type: 'orderUnits', planetId: 'p1', unit: 'coldScreen', count: 1 });
    expect(
      unitOptions(s, home(s), content, 'defence').find((o) => o.unit === 'coldScreen'),
    ).toMatchObject({ max: 0, blocker: 'limitReached' });
    expect(
      applyCommand(
        s,
        { type: 'orderUnits', planetId: 'p1', unit: 'battleship', count: 1 },
        content,
      ),
    ).toEqual({ ok: false, error: 'requirementsNotMet' });
  });
});

describe('travel', () => {
  // GAME_DESIGN.md section 4, travel table, no drive research.
  it.each([
    ['probe', 23, 36, 56, 90],
    ['interceptor', 34, 65, 114, 198],
    ['battleship', 38, 77, 138, 240],
    ['freighter', 45, 96, 174, 312],
  ])('%s: %i min, %i min, %i min, %i min', (ship, same, next, ten, end) => {
    const s = withBuildings({});
    const speed = fleetSpeed(s, content, { [ship]: 1 });
    const minutes = (a: { system: number; slot: number }, b: { system: number; slot: number }) =>
      travelSeconds(s, content, distance(a, b, content), speed, 100) / 60;
    // The design table rounds to minutes or tenths of hours.
    expect(minutes({ system: 1, slot: 1 }, { system: 1, slot: 5 })).toBeCloseTo(same, -0.5);
    expect(minutes({ system: 1, slot: 1 }, { system: 2, slot: 1 })).toBeCloseTo(next, -1);
    expect(Math.abs(minutes({ system: 1, slot: 1 }, { system: 11, slot: 1 }) - ten)).toBeLessThan(
      4,
    );
    expect(Math.abs(minutes({ system: 1, slot: 1 }, { system: 40, slot: 1 }) - end)).toBeLessThan(
      4,
    );
  });

  it('uses an exact integer square root', () => {
    for (const n of [0n, 1n, 2n, 15n, 16n, 17n, 10n ** 30n, 10n ** 30n - 1n]) {
      const r = isqrt(n);
      expect(r * r <= n && (r + 1n) * (r + 1n) > n).toBe(true);
    }
  });

  it('fuel scales with the square of the throttle and falls with Trim', () => {
    const s = withBuildings({});
    expect(fuelCost(s, content, { interceptor: 10 }, 400, 100)).toBe(40);
    expect(fuelCost(s, content, { interceptor: 10 }, 400, 50)).toBe(10);
    const cold = withBuildings({}, 0, { research: { trim: 5 } });
    expect(fuelCost(cold, content, { interceptor: 10 }, 400, 100)).toBe(34);
  });

  it('a ship held back by a slower one burns less, never below a quarter', () => {
    const s = withBuildings({});
    // Alone: Dreadnought 100 x 2 = 200, Interceptors 2 x 10 x 2 = 40.
    expect(fuelCost(s, content, { dreadnought: 1 }, 400, 100)).toBe(200);
    // Together at the Dreadnought's 180: the Interceptors run at 180 / 420, held at half: a quarter.
    expect(fuelCost(s, content, { dreadnought: 1, interceptor: 10 }, 400, 100)).toBe(210);
    // A Battleship (280) with a Dreadnought (180) runs at 64%: 45 x 2 x 0.4096 = 37.
    expect(fuelCost(s, content, { dreadnought: 1, battleship: 1 }, 400, 100)).toBe(237);
  });
});

describe('fleets', () => {
  const armed = (s: GameState, ships: Record<string, number>) => {
    const c = cloneState(s);
    home(c).ships = { ...ships };
    return c;
  };

  it('probes survey a system and come back, paying fuel both ways at departure', () => {
    let s = armed(peaceful(withBuildings({}, 100_000, { research: { sensors: 2 } })), { probe: 1 });
    const target = { system: home(s).system + 1, slot: 3 };
    expect(systemView(s, target.system, content).discovered).toBe(false);
    const fuelBefore = resourcesAt(home(s), 0).fuel;
    s = must(s, {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'probe',
      target,
      ships: { probe: 1 },
      cargo: { metal: 0, crystal: 0, fuel: 0 },
      throttle: 100,
    });
    const fleet = Object.values(s.fleets)[0];
    expect(fuelBefore - resourcesAt(home(s), 0).fuel).toBe(
      2 * fuelCost(s, content, { probe: 1 }, distance(home(s), target, content), 100),
    );
    s = advance(s, fleet?.arriveAt ?? 0, content);
    expect(systemView(s, target.system, content).discovered).toBe(true);
    expect(s.inbox.find((r) => r.kind === 'systemSurveyed')).toMatchObject({
      kind: 'systemSurveyed',
      system: target.system,
    });
    s = advance(s, s.fleets[fleet?.id ?? '']?.returnAt ?? 0, content);
    expect(home(s).ships).toEqual({ probe: 1 });
    expect(s.fleets).toEqual({});

    // Surveyed now: a slot with nothing to read is refused, a yard or holding still reads.
    const empty = [1, 2, 3, 4, 5, 6, 7, 8, 9].find(
      (slot) => probePurpose(s, { system: target.system, slot }, content) === null,
    );
    expect(empty).toBeDefined();
    expect(
      send(s, { mission: 'probe', target: { ...target, slot: empty ?? 1 }, ships: { probe: 1 } }),
    ).toEqual({ ok: false, error: 'nothingToProbe' });
  });

  it('a site shows what its distance from the star does to output', () => {
    expect(siteEffects(content, 1, null)).toEqual({ solar: 40, refinery: -40, trait: {} });
    expect(siteEffects(content, 9, 'oreRich')?.trait).toEqual({ metal: 35 });
    expect(siteEffects(content, 5, null, true)).toEqual({ solar: 0, refinery: 0, trait: {} });
  });

  it('probing a pirate base reports what the sensors reveal', () => {
    let s = armed(peaceful(withBuildings({}, 100_000, { research: { sensors: 3 } })), { probe: 4 });
    const base = Object.values(s.pirates.bases).find((b) => b.tier === 1);
    if (!base) throw new Error('no tier 1 base');
    const target = { system: base.system, slot: base.slot };
    s = must(s, {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'probe',
      target,
      ships: { probe: 4 },
      cargo: { metal: 0, crystal: 0, fuel: 0 },
      throttle: 100,
    });
    s = advance(s, Object.values(s.fleets)[0]?.arriveAt ?? 0, content);
    const intel = s.intel[`${String(base.system)}:${String(base.slot)}`];
    // Sensors 3 - base sensors 0 + 4 probes / 2 = 5: everything.
    expect(intel).toMatchObject({
      detail: 5,
      stock: base.stock,
      ships: base.ships,
      defences: base.defences,
    });
  });

  it('transport delivers and returns; station leaves ships at the target', () => {
    let s = armed(
      peaceful(withColony(withBuildings({}, 100_000, { research: { logistics: 1 } }))),
      {
        freighter: 1,
        interceptor: 2,
      },
    );
    const p2 = s.planets.p2 as Planet;
    const target = { system: p2.system, slot: p2.slot };
    s = must(s, {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'transport',
      target,
      ships: { freighter: 1 },
      cargo: { metal: 20_000, crystal: 5000, fuel: 0 },
      throttle: 100,
    });
    s = advance(s, Object.values(s.fleets)[0]?.arriveAt ?? 0, content);
    expect(s.inbox.at(-1)).toMatchObject({
      kind: 'fleetArrived',
      cargo: { metal: 20_000, crystal: 5000, fuel: 0 },
    });
    // Delivered on top of the colony's base income during the flight.
    const delivered = resourcesAt(s.planets.p2 as Planet, s.time).metal;
    expect(delivered).toBeGreaterThanOrEqual(20_000);
    expect(delivered - 20_000).toBeLessThanOrEqual(Math.ceil((60 * s.time) / 3600));
    s = must(s, {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'station',
      target,
      ships: { interceptor: 2 },
      cargo: { metal: 0, crystal: 0, fuel: 0 },
      throttle: 50,
    });
    const station = Object.values(s.fleets).find((f) => f.mission === 'station');
    s = advance(
      s,
      Math.max(...Object.values(s.fleets).map((f) => f.returnAt ?? f.arriveAt)),
      content,
    );
    expect(s.planets.p2?.ships).toEqual({ interceptor: 2 });
    expect(home(s).ships).toEqual({ freighter: 1 });
    expect(station?.throttle).toBe(50);
  });

  it('names what a unit beats and loses to, from the matchup tables', () => {
    expect(unitMatchups('interceptor', content)).toEqual({
      strong: ['lancer', 'siegeShip'],
      weak: ['cruiser', 'battleship', 'dreadnought'],
    });
    // Siege Ships break every defence but the Plasma Battery.
    expect(unitMatchups('plasmaBattery', content).weak).toEqual([]);
    expect(unitMatchups('flakBattery', content).weak).toEqual(['siegeShip']);
  });

  it('research cards state the effect now and after the next level', () => {
    const s = withBuildings({}, 100_000, { research: { logistics: 2, energySystems: 3 } });
    expect(researchOutcome(s, 'logistics', content)).toEqual([
      { type: 'fleetSlots', detail: null, now: 5, next: 6 },
    ]);
    expect(researchOutcome(s, 'energySystems', content)).toMatchObject([
      { type: 'fusionOutput', now: 9, next: 12 },
      { type: 'solarOutput', now: 3, next: 4 },
    ]);
    expect(researchOutcome(s, 'depth', content)).toMatchObject([
      { type: 'speed', detail: null, now: 0, next: 25 },
    ]);
  });

  it('offers a valid default target per mission, and probes take probes only', () => {
    const s = peaceful(withBuildings({}, 100_000));
    const p = home(s);
    const probe = defaultTarget(s, content, p, 'probe');
    expect(probe).not.toBeNull();
    if (probe) {
      expect(s.discovered.includes(probe.system)).toBe(false);
      expect(targetBlocker(s, content, p, 'probe', probe)).toBeNull();
    }
    const raid = defaultTarget(s, content, p, 'raid');
    if (raid) expect(targetBlocker(s, content, p, 'raid', raid)).toBeNull();
    // One planet: nowhere to transport to, nothing to salvage.
    expect(defaultTarget(s, content, p, 'transport')).toBeNull();
    expect(defaultTarget(s, content, p, 'salvage')).toBeNull();
    expect(missionAccepts('probe', 'probe')).toBe(true);
    expect(missionAccepts('probe', 'colonyShip')).toBe(false);
    expect(missionAccepts('transport', 'colonyShip')).toBe(true);
  });

  it('validates missions, fleet slots, cargo, and fuel', () => {
    const s = armed(peaceful(withBuildings({}, 100_000)), {
      interceptor: 5,
      probe: 2,
      freighter: 1,
    });
    const base = Object.values(s.pirates.bases)[0];
    const at = { system: base?.system ?? 1, slot: base?.slot ?? 1 };
    expect(send(s, { mission: 'probe', target: at, ships: { probe: 1, interceptor: 1 } })).toEqual({
      ok: false,
      error: 'probesOnly',
    });
    expect(send(s, { mission: 'raid', target: at, ships: { freighter: 1 } })).toEqual({
      ok: false,
      error: 'missionNeedsArmedShips',
    });
    expect(
      send(s, { mission: 'raid', target: { system: 1, slot: 1 }, ships: { interceptor: 1 } }).ok,
    ).toBe(baseAt(s, { system: 1, slot: 1 }) !== undefined);
    expect(send(s, { mission: 'raid', target: at, ships: { interceptor: 9 } })).toEqual({
      ok: false,
      error: 'notEnoughShips',
    });
    expect(send(s, { mission: 'transport', target: at, ships: { freighter: 1 } })).toEqual({
      ok: false,
      error: 'invalidTarget',
    });
    expect(send(s, { mission: 'salvage', target: at, ships: { interceptor: 1 } })).toEqual({
      ok: false,
      error: 'missionNeedsSalvager',
    });
    expect(
      send(s, { mission: 'raid', target: at, ships: { interceptor: 1 }, throttle: 40 }),
    ).toEqual({ ok: false, error: 'invalidThrottle' });
    // Three fleet slots before Logistics.
    let one = s;
    for (let i = 0; i < content.travel.baseFleetSlots; i++) {
      one = must(one, {
        type: 'sendFleet',
        origin: 'p1',
        mission: 'raid',
        target: at,
        ships: { interceptor: 1 },
        cargo: { metal: 0, crystal: 0, fuel: 0 },
        throttle: 100,
      });
    }
    expect(send(one, { mission: 'raid', target: at, ships: { interceptor: 1 } })).toEqual({
      ok: false,
      error: 'fleetSlotsFull',
    });
    const poor = cloneState(s);
    home(poor).stocks.fuel.amount = 0;
    expect(send(poor, { mission: 'raid', target: at, ships: { interceptor: 1 } })).toEqual({
      ok: false,
      error: 'insufficientFuel',
    });
  });

  it('a recalled fleet takes as long to come back as it has flown', () => {
    let s = armed(peaceful(withBuildings({}, 100_000)), { interceptor: 1 });
    const base = Object.values(s.pirates.bases)[0];
    s = must(s, {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'raid',
      target: { system: base?.system ?? 1, slot: base?.slot ?? 1 },
      ships: { interceptor: 1 },
      cargo: { metal: 0, crystal: 0, fuel: 0 },
      throttle: 100,
    });
    s = advance(s, 600, content);
    const id = Object.keys(s.fleets)[0] ?? '';
    s = must(s, { type: 'recallFleet', fleetId: id });
    expect(s.fleets[id]).toMatchObject({ phase: 'returning', returnAt: 1200 });
    expect(applyCommand(s, { type: 'recallFleet', fleetId: id }, content)).toEqual({
      ok: false,
      error: 'notRecallable',
    });
    s = advance(s, 1200, content);
    expect(home(s).ships).toEqual({ interceptor: 1 });
  });
});
