import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand } from './commands';
import { cloneState } from './clone';
import { schedule } from './events';
import { makePlanet } from './colonies';
import { recompute, resourcesAt } from './economy';
import {
  colonySensors,
  conquestThreshold,
  equipColony,
  garrisonAt,
  updateExposure,
} from './houses';
import { mapSlot, regionOf } from './map';
import { content, home, must, withBuildings } from './testing';
import { exposureView, hostileViews } from './views';
import type { Coordinates, GameState, HostileFleet, HouseColony, Planet, Report } from './state';

const HOUR = 3600;
const DAY = 86_400;
const none = { metal: 0, crystal: 0, fuel: 0 };

const reports = (s: GameState, kind: Report['kind']) => s.inbox.filter((r) => r.kind === kind);
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

function freePlanet(s: GameState, system: number): Coordinates {
  for (let slot = 1; slot <= content.planets.slotsPerSystem; slot++) {
    const c = { system, slot };
    if (mapSlot(s.seed, content, c).kind !== 'planet') continue;
    if (Object.values(s.planets).some((p) => p.system === system && p.slot === slot)) continue;
    if (Object.values(s.houses.colonies).some((h) => h.system === system && h.slot === slot))
      continue;
    return c;
  }
  throw new Error(`no free planet in system ${String(system)}`);
}

/**
 * A productive homeworld and an undefended, productive colony in the home system. Only house checks
 * run: no pirates, convoys, or contracts.
 */
function withColony(colonyDefences: Record<string, number> = {}): GameState {
  const s = cloneState(
    withBuildings({ solarArray: 20, metalMine: 16, crystalMine: 14, fuelRefinery: 10 }, 300_000, {
      research: { anchorTheory: 3 },
    }),
  );
  s.events = s.events.filter(
    (e) => e.kind !== 'pirateCheck' && e.kind !== 'convoyArrive' && e.kind !== 'contractOffer',
  );
  const c = freePlanet(s, home(s).system);
  const site = mapSlot(s.seed, content, c);
  if (site.kind !== 'planet') throw new Error('not a planet');
  const colony = makePlanet('p2', { ...c, fields: 400, trait: site.trait }, false, 0, content, {
    metal: 50_000,
    crystal: 50_000,
    fuel: 20_000,
  });
  colony.buildings = { ...colony.buildings, solarArray: 16, metalMine: 14, crystalMine: 12 };
  colony.defences = colonyDefences;
  s.planets.p2 = colony;
  recompute(s, colony, content);
  updateExposure(s, content);
  return s;
}

const colonyOf = (s: GameState) => s.planets.p2 as Planet;
const conquest = (s: GameState) => Object.values(s.hostiles).find((h) => h.kind === 'conquest');

function untilConquest(start: GameState): GameState {
  let s = start;
  while (!conquest(s)) {
    if (s.time > 40 * DAY) throw new Error('no conquest within 40 days');
    s = advance(s, s.time + 12 * HOUR, content);
  }
  return s;
}

describe('house colonies', () => {
  it('sit in their house region on free planets, lowest levels nearest the player', () => {
    const s = withColony();
    const homeSystem = home(s).system;
    for (const house of content.houses.houses) {
      const colonies = Object.values(s.houses.colonies).filter((c) => c.house === house.id);
      expect(colonies.map((c) => c.level).sort((a, b) => a - b)).toEqual(
        house.colonies.map((c) => c.level).sort((a, b) => a - b),
      );
      for (const c of colonies) {
        const name = house.colonies.find((x) => x.level === c.level)?.name;
        expect(c.nameKey).toBe(`houseColony.${name ?? ''}`);
      }
      for (const c of colonies) {
        expect(regionOf(c.system, content)).toBe(house.region);
        expect(mapSlot(s.seed, content, c).kind).toBe('planet');
      }
      const byDistance = [...colonies].sort(
        (a, b) => Math.abs(a.system - homeSystem) - Math.abs(b.system - homeSystem),
      );
      expect(byDistance.map((c) => c.level)).toEqual(
        [...byDistance.map((c) => c.level)].sort((a, b) => a - b),
      );
    }
  });

  it('are generated from their level and stay the same until it changes', () => {
    const s = withColony();
    const colony = Object.values(s.houses.colonies)[0] as HouseColony;
    const again = copy(colony);
    equipColony(again, content);
    expect(again).toEqual(colony);
    expect(colonySensors(1)).toBe(1);
    expect(colonySensors(10)).toBe(6);
  });
});

describe('exposure', () => {
  it('runs while defence is below the threshold and restarts when it rises above', () => {
    let s = withColony();
    const view = exposureView(s, colonyOf(s), content);
    expect(view?.threshold).toBe(conquestThreshold(s, colonyOf(s), content));
    expect(view?.exposedFor).toBe(0);
    s = advance(s, 72 * HOUR, content);
    expect(exposureView(s, colonyOf(s), content)?.exposed).toBe(true);
    // Enough defence stops the clock at once.
    const defended = cloneState(s);
    colonyOf(defended).defences = { heavyLance: 400 };
    updateExposure(defended, content);
    expect(exposureView(defended, colonyOf(defended), content)?.exposedFor).toBeNull();
    expect(exposureView(s, home(s), content)).toBeNull();
  });
});

describe('conquest', () => {
  it('begins on the conquest start day, warns in stages, and occupies an undefended colony', () => {
    let s = untilConquest(withColony());
    const h = conquest(s) as HostileFleet;
    const W = h.arriveAt - h.warnedAt;
    expect(h.warnedAt).toBeGreaterThanOrEqual(14 * DAY);
    expect(W).toBe(48 * HOUR);
    expect(h.target).toBe('p2');
    expect(h.stage).toBe('scouts');
    expect(reports(s, 'conquestScouts')).toHaveLength(1);
    // Nothing to see before launch.
    expect(hostileViews(s)[0]?.size).toBeNull();

    s = advance(s, h.warnedAt + W / 4, content);
    expect(conquest(s)?.stage).toBe('ultimatum');
    const tribute = conquest(s)?.tribute;
    expect(tribute?.metal).toBeGreaterThan(0);

    s = advance(s, h.warnedAt + W / 2, content);
    const launched = conquest(s) as HostileFleet;
    expect(launched.stage).toBe('launched');
    expect(launched.tribute?.metal).toBe((tribute?.metal ?? 0) * 2);
    expect(launched.ships.garrisonShip).toBeGreaterThanOrEqual(1);

    const buildings = { ...colonyOf(s).buildings };
    s = advance(s, h.arriveAt, content);
    const p = colonyOf(s);
    expect(p.occupation?.house).toBe(h.house);
    expect(p.buildings).toEqual(buildings);
    expect(p.defences).toEqual({});
    expect(resourcesAt(p, s.time)).toEqual(none);
    expect(reports(s, 'planetOccupied')).toHaveLength(1);
    // The anchor is dark: no production and no commands.
    expect(resourcesAt(p, s.time + DAY)).toEqual(none);
    expect(
      applyCommand(s, { type: 'queueBuilding', planetId: 'p2', building: 'metalMine' }, content),
    ).toEqual({ ok: false, error: 'planetOccupied' });
    expect(home(s).occupation).toBeNull();
  });

  it('stands down at the ultimatum if the colony is no longer below the threshold', () => {
    let s = untilConquest(withColony());
    const h = conquest(s) as HostileFleet;
    const defended = cloneState(s);
    colonyOf(defended).defences = { heavyLance: 400 };
    s = advance(defended, h.warnedAt + (h.arriveAt - h.warnedAt) / 4, content);
    expect(conquest(s)).toBeUndefined();
    const stood = reports(s, 'conquestStoodDown')[0];
    expect(stood?.kind === 'conquestStoodDown' && stood.reason).toBe('defended');
  });

  it('can be paid off from the colony stock, then the colony is safe from that house for days', () => {
    let s = untilConquest(withColony());
    const h = conquest(s) as HostileFleet;
    expect(applyCommand(s, { type: 'payTribute', hostileId: h.id }, content)).toEqual({
      ok: false,
      error: 'noTributeYet',
    });
    s = advance(s, h.warnedAt + (h.arriveAt - h.warnedAt) / 4, content);
    const tribute = conquest(s)?.tribute ?? none;
    // Tribute comes from the colony's own stock, so ship enough there first.
    s = cloneState(s);
    for (const st of Object.values(colonyOf(s).stocks)) st.amount = 2_000_000;
    const before = resourcesAt(colonyOf(s), s.time);
    s = must(s, { type: 'payTribute', hostileId: h.id });
    expect(conquest(s)).toBeUndefined();
    expect(resourcesAt(colonyOf(s), s.time).metal).toBe(before.metal - tribute.metal);
    const house = s.houses.houses[h.house ?? ''];
    expect(house?.safeUntil.p2).toBe(s.time + 5 * DAY);
    // Tribute buys safety from that house only. The other house may still come.
    const later = advance(s, s.time + 5 * DAY - 1, content);
    const fromSame = reports(later, 'conquestScouts').filter(
      (r) => r.kind === 'conquestScouts' && r.house === h.house,
    );
    expect(fromSame).toHaveLength(1);
  });

  it('never targets the homeworld', () => {
    const s = cloneState(withColony());
    Reflect.deleteProperty(s.planets, 'p2');
    const later = advance(s, 30 * DAY, content);
    expect(reports(later, 'conquestScouts')).toHaveLength(0);
  });

  it('never warns less than 24 hours ahead, even on Brutal', () => {
    const base = withColony();
    const s = cloneState(base);
    s.settings.difficulty = 'brutal';
    const later = untilConquest(s);
    const h = conquest(later) as HostileFleet;
    expect(h.arriveAt - h.warnedAt).toBeGreaterThanOrEqual(24 * HOUR);
  });
});

/** An occupied colony, a strong retaking fleet at the homeworld. */
function occupied(): GameState {
  let s = untilConquest(withColony());
  const h = conquest(s) as HostileFleet;
  s = advance(s, h.arriveAt, content);
  if (!colonyOf(s).occupation) throw new Error('not occupied');
  const strong = cloneState(s);
  home(strong).ships = { dreadnought: 400, garrisonShip: 2, probe: 5 };
  home(strong).stocks.fuel.amount = 5_000_000;
  return strong;
}

function send(
  s: GameState,
  mission: 'occupy' | 'raid' | 'probe',
  target: Coordinates,
  ships: Record<string, number>,
) {
  return applyCommand(
    s,
    { type: 'sendFleet', origin: 'p1', mission, target, ships, cargo: none, throttle: 100 },
    content,
  );
}

function arrive(s: GameState): GameState {
  const fleet = Object.values(s.fleets)[0];
  if (!fleet) throw new Error('no fleet');
  return advance(s, fleet.arriveAt, content);
}

describe('occupation and retaking', () => {
  it('the garrison grows 5% a day up to double', () => {
    const s = occupied();
    const occ = colonyOf(s).occupation;
    if (!occ) throw new Error('not occupied');
    const [id, n] = Object.entries(occ.original).find(([, k]) => k >= 20) ?? ['', 0];
    if (!id) return;
    expect(garrisonAt(occ, occ.since + 10 * DAY, content)[id]).toBe(Math.floor(n * 1.5));
    expect(garrisonAt(occ, occ.since + 40 * DAY, content)[id]).toBe(n * 2);
  });

  it('an Occupy mission retakes the colony with its buildings and an empty stock', () => {
    const s0 = occupied();
    const target = { system: colonyOf(s0).system, slot: colonyOf(s0).slot };
    expect(send(s0, 'occupy', target, { dreadnought: 10 })).toEqual({
      ok: false,
      error: 'missionNeedsGarrisonShip',
    });
    const buildings = { ...colonyOf(s0).buildings };
    const sent = send(s0, 'occupy', target, { dreadnought: 400, garrisonShip: 1 });
    if (!sent.ok) throw new Error(sent.error);
    const s = arrive(sent.state);
    const p = colonyOf(s);
    expect(p.occupation).toBeNull();
    expect(p.buildings).toEqual(buildings);
    expect(p.ships.garrisonShip).toBeUndefined();
    expect(p.ships.dreadnought).toBeGreaterThan(0);
    expect(reports(s, 'planetRetaken')).toHaveLength(1);
    // Production resumes.
    expect(resourcesAt(p, s.time + HOUR).metal).toBeGreaterThan(0);
  });

  it('fleets heading for an occupied colony turn back, and fleets from it go to the homeworld', () => {
    const s0 = occupied();
    const target = { system: colonyOf(s0).system, slot: colonyOf(s0).slot };
    expect(
      applyCommand(
        s0,
        {
          type: 'sendFleet',
          origin: 'p1',
          mission: 'station',
          target,
          ships: { probe: 1 },
          cargo: none,
          throttle: 100,
        },
        content,
      ),
    ).toEqual({ ok: false, error: 'planetOccupied' });
    // A fleet that left the colony before it fell returns to the homeworld.
    const away = cloneState(s0);
    away.fleets.f999 = {
      id: 'f999',
      mission: 'transport',
      origin: 'p2',
      target: { system: 1, slot: 1 },
      ships: { freighter: 2 },
      cargo: { metal: 100, crystal: 0, fuel: 0 },
      throttle: 100,
      departAt: away.time - 10,
      arriveAt: away.time - 5,
      returnAt: away.time + 5,
      phase: 'returning',
    };
    schedule(away, { kind: 'fleetReturn', time: away.time + 5, fleetId: 'f999' });
    const back = advance(away, away.time + 5, content);
    expect(home(back).ships.freighter).toBe(2);
  });
});

describe('the player against house colonies', () => {
  function nearest(s: GameState): HouseColony {
    const homeSystem = home(s).system;
    return Object.values(s.houses.colonies).sort(
      (a, b) => Math.abs(a.system - homeSystem) - Math.abs(b.system - homeSystem),
    )[0] as HouseColony;
  }

  function strong(): GameState {
    const s = cloneState(withColony({ heavyLance: 2000 }));
    home(s).ships = { dreadnought: 600, garrisonShip: 1, freighter: 40, probe: 6 };
    home(s).stocks.fuel.amount = 5_000_000;
    s.discovered = Array.from({ length: 40 }, (_, i) => i + 1);
    return s;
  }

  it('probes report on them by their sensors', () => {
    const s0 = strong();
    const colony = nearest(s0);
    const sent = send(s0, 'probe', colony, { probe: 6 });
    if (!sent.ok) throw new Error(sent.error);
    const s = arrive(sent.state);
    const intel = s.intel[`${String(colony.system)}:${String(colony.slot)}`];
    expect(intel?.stock).toEqual(colony.stock);
  });

  it('a raid takes loot, turns the house hostile, and the colony refits after 5 days', () => {
    const s0 = strong();
    const colony = nearest(s0);
    const sent = send(s0, 'raid', colony, { dreadnought: 600, freighter: 40 });
    if (!sent.ok) throw new Error(sent.error);
    const s = arrive(sent.state);
    const battle = reports(s, 'battle').at(-1);
    if (battle?.kind !== 'battle') throw new Error('no battle');
    expect(battle.outcome).toBe('attacker');
    expect(battle.defender.owner).toBe('house');
    expect(battle.loot.metal).toBeGreaterThan(0);
    expect(s.houses.houses[colony.house]?.hostileUntil).toBe(s.time + 5 * DAY);
    const raided = s.houses.colonies[colony.id];
    expect(raided?.raidedAt).toBe(s.time);
    const refit = advance(s, s.time + 5 * DAY, content);
    expect(refit.houses.colonies[colony.id]).toEqual(colony);
  });

  it('a first win at a holding recovers its record, once, and closes its open items', () => {
    const s0 = strong();
    const colony = nearest(s0);
    const record = colony.nameKey.split('.').at(-1) ?? '';
    const sent = send(s0, 'raid', colony, { dreadnought: 600, freighter: 40 });
    if (!sent.ok) throw new Error(sent.error);
    const s = arrive(sent.state);
    expect(s.story.records).toEqual([record]);
    const filed = s.inbox.filter((r) => r.kind === 'letter' && r.sender === 'record');
    expect(filed).toHaveLength(1);
    const def = content.correspondence.story.records.find((r) => r.id === record);
    for (const n of def?.closes ?? []) expect(s.story.openItems[n]).toBe('closed');
  });

  it('Occupy takes a house colony as a developed planet, inside the colony limit', () => {
    const s0 = strong();
    const colony = nearest(s0);
    const sent = send(s0, 'occupy', colony, { dreadnought: 600, garrisonShip: 1 });
    if (!sent.ok) throw new Error(sent.error);
    const s = arrive(sent.state);
    const taken = Object.values(s.planets).find(
      (p) => p.system === colony.system && p.slot === colony.slot,
    );
    if (!taken) throw new Error('not taken');
    const mines = 10 + 2 * colony.level;
    expect(taken.buildings.metalMine).toBe(mines);
    expect(taken.buildings.solarArray).toBe(mines);
    expect(s.houses.colonies[colony.id]).toBeUndefined();
    expect(reports(s, 'colonyCaptured')).toHaveLength(1);

    const limited = cloneState(s0);
    limited.research.levels.anchorTheory = 1;
    expect(send(limited, 'occupy', colony, { dreadnought: 600, garrisonShip: 1 })).toEqual({
      ok: false,
      error: 'colonyLimitReached',
    });
  });
});
