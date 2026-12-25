import { describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from './save';
import { pactCourier } from './pacts';
import { reviewExpeditions } from './houses';
import { advance } from './advance';
import { applyCommand } from './commands';
import { cloneState } from './clone';
import { schedule } from './events';
import { colonyCount, makePlanet } from './colonies';
import { planetEconomy, recompute, resourcesAt } from './economy';
import {
  beginConquest,
  colonySensors,
  equipColony,
  garrisonAt,
  powerLevel,
  warGoal,
} from './houses';
import { mapSlot } from './map';
import { content, home, must, withBuildings } from './testing';
import { hostileViews } from './views';
import type { Coordinates, GameState, HostileFleet, HouseColony, Planet, Report } from './state';

const HOUR = 3600;
const DAY = 86_400;
const none = { metal: 0, crystal: 0, fuel: 0 };

const reports = (s: GameState, kind: Report['kind']) => s.inbox.filter((r) => r.kind === kind);
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

function freePlanet(s: GameState, system: number): Coordinates {
  for (let slot = 1; slot <= content.planets.slotsPerSystem; slot++) {
    const c = { system, slot };
    if (mapSlot(s, content, c).kind !== 'planet') continue;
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
  const site = mapSlot(s, content, c);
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
  return s;
}

const colonyOf = (s: GameState) => s.planets.p2 as Planet;
const conquest = (s: GameState) => Object.values(s.hostiles).find((h) => h.kind === 'conquest');

/** On the conquest start day, Quench begins a takeover of the colony. */
function untilConquest(start: GameState): GameState {
  const s = cloneState(advance(start, 14 * DAY, content));
  if (!beginConquest(s, content, 'quench', 'p2')) throw new Error('no conquest');
  return s;
}

describe('house colonies', () => {
  it('sit on their system of the sector chart, on free planets, never at home', () => {
    const s = withColony();
    const homeSystem = home(s).system;
    expect(homeSystem).toBe(content.planets.homeSystem);
    for (const house of content.houses.houses) {
      const colonies = Object.values(s.houses.colonies).filter((c) => c.house === house.id);
      expect(colonies).toHaveLength(house.colonies.length);
      for (const c of colonies) {
        const entry = house.colonies.find((x) => `houseColony.${x.name}` === c.nameKey);
        expect(entry?.level).toBe(c.level);
        // On its own system when that system has a free planet, else the nearest that has one.
        expect(Math.abs(c.system - (entry?.system ?? 0))).toBeLessThanOrEqual(2);
        expect(c.system).not.toBe(homeSystem);
        expect(mapSlot(s, content, c).kind).toBe('planet');
      }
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

describe('conquest', () => {
  it('warns in stages and occupies an undefended colony', () => {
    let s = untilConquest(withColony());
    const h = conquest(s) as HostileFleet;
    const W = h.arriveAt - h.warnedAt;
    expect(h.warnedAt).toBeGreaterThanOrEqual(14 * DAY);
    expect(W).toBe(48 * HOUR);
    expect(h.target).toBe('p2');
    expect(h.stage).toBe('scouts');
    expect(reports(s, 'conquestScouts')).toHaveLength(1);
    // Nothing to see before launch.
    expect(hostileViews(s, content)[0]?.size).toBeNull();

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
    // Tribute buys safety from that house: it cannot begin again while it lasts.
    expect(beginConquest(cloneState(s), content, h.house ?? '', 'p2')).toBeNull();
  });

  it('never targets the homeworld', () => {
    const s = cloneState(withColony());
    expect(beginConquest(s, content, 'quench', 'p1')).toBeNull();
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
  breakCharter = false,
) {
  return applyCommand(
    s,
    {
      type: 'sendFleet',
      origin: 'p1',
      mission,
      target,
      ships,
      cargo: none,
      throttle: 100,
      breakCharter,
    },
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

  it('a captured planet powers its own mines at every House level and on every slot', () => {
    const s = withBuildings({});
    for (const slot of [1, 5, 9])
      for (const level of [1, 5, 10]) {
        const mines = 10 + 2 * level;
        const p = makePlanet(
          'p9',
          { system: 3, slot, fields: 200, trait: null },
          false,
          0,
          content,
        );
        for (const b of content.houses.capturedBuildings) p.buildings[b] = mines;
        p.buildings.solarArray = powerLevel(s, p, content, mines);
        const econ = planetEconomy(s, p, content);
        expect(econ.energySupply).toBeGreaterThanOrEqual(econ.energyDemand);
        // The lowest level that does it.
        p.buildings.solarArray -= 1;
        const less = planetEconomy(s, p, content);
        expect(less.energySupply < less.energyDemand || p.buildings.solarArray < mines).toBe(true);
      }
  });

  it('Occupy takes a house colony as a holding: no outpost place, nothing built there', () => {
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
    // The arrays are sized for its sun: the mines run at full rate, with no power to spare.
    const econ = planetEconomy(s, taken, content);
    expect(econ.energySupply).toBeGreaterThanOrEqual(econ.energyDemand);
    expect(taken.buildings.solarArray).toBe(powerLevel(s, taken, content, mines));
    expect(s.houses.colonies[colony.id]).toBeUndefined();
    expect(reports(s, 'colonyCaptured')).toHaveLength(1);

    // The House left its stores: level 2, level 3 for its larger places.
    const stores = colony.level >= 6 ? 3 : 2;
    expect(taken.buildings.fuelTank).toBe(stores);
    expect(taken.buildings.metalDepot).toBe(stores);
    expect(taken.takenFrom).toBe(colony.house);

    // A capture is war: the House means to take two worlds for the one it lost.
    expect(s.houses.houses[colony.house]?.war).toMatchObject({ captured: 1, taken: 0 });
    expect(reports(s, 'colonyCaptured')[0]).toMatchObject({ goal: 2 });

    // Three days on, at its next check, the House moves on this world first.
    const before = advance(s, s.time + 3 * DAY - 1, content);
    expect(Object.values(before.hostiles).some((h) => h.target === taken.id)).toBe(false);
    const after = advance(s, s.time + 3 * DAY + 12 * HOUR, content);
    const retake = Object.values(after.hostiles).find((h) => h.target === taken.id);
    expect(retake?.kind).toBe('conquest');
    expect(retake?.house).toBe(colony.house);
    expect(retake?.demand).toBe('retake');

    // Kept as a holding of its House: it needs no outpost place, and nothing is built there.
    expect(taken.holding).toBe(colony.house);
    expect(colonyCount(s)).toBe(colonyCount(s0));
    expect(
      applyCommand(
        s,
        { type: 'queueBuilding', planetId: taken.id, building: 'metalMine' },
        content,
      ),
    ).toEqual({ ok: false, error: 'holdingNoBuild' });

    // A full outpost limit does not stop the Occupy.
    const limited = cloneState(s0);
    limited.research.levels.anchorTheory = 0;
    expect(send(limited, 'occupy', colony, { dreadnought: 600, garrisonShip: 1 }).ok).toBe(true);

    // Made an outpost only with a free place; then it builds like any other.
    const full = cloneState(s);
    full.research.levels.anchorTheory = colonyCount(s);
    expect(applyCommand(full, { type: 'developHolding', planetId: taken.id }, content)).toEqual({
      ok: false,
      error: 'colonyLimitReached',
    });
    const room = cloneState(s);
    room.research.levels.anchorTheory = colonyCount(s) + 1;
    const developed = applyCommand(room, { type: 'developHolding', planetId: taken.id }, content);
    if (!developed.ok) throw new Error(developed.error);
    expect(developed.state.planets[taken.id]?.holding).toBeUndefined();
    const build = applyCommand(
      developed.state,
      { type: 'queueBuilding', planetId: taken.id, building: 'metalMine' },
      content,
    );
    expect(build.ok ? null : build.error).not.toBe('holdingNoBuild');
  });

  function capturePorts(count: number, house = 'orrel'): GameState {
    let s = strong();
    s.events = s.events.filter((e) => e.kind === 'houseCheck');
    home(s).ships = { dreadnought: 20000, garrisonShip: 400 };
    home(s).stocks.fuel.amount = 100_000_000;
    const worlds = Object.values(s.houses.colonies)
      .filter((p) => p.house === house)
      .reverse();
    for (const world of worlds.slice(0, count)) {
      const flight = send(
        s,
        'occupy',
        { system: world.system, slot: world.slot },
        { dreadnought: 1000, garrisonShip: 20 },
        house === 'lambda',
      );
      if (!flight.ok) throw new Error(flight.error);
      s = arrive(flight.state);
    }
    if (house === 'orrel') expect(s.houses.houses.orrel?.war?.captured).toBe(count);
    return s;
  }

  it.each(['lambda', 'orrel', 'quench', 'vale'])(
    'sends one armed carrier when %s loses its last holding',
    (house) => {
      const total = Object.values(strong().houses.colonies).filter((p) => p.house === house).length;
      const s = capturePorts(total, house);
      const alert = advance(s, s.time + 12 * HOUR, content);
      const fleets = Object.values(alert.hostiles).filter(
        (h) => h.demand === 'lastStand' && h.house === house,
      );
      expect(fleets).toHaveLength(1);
      expect(fleets[0]?.ships.earthCarrier).toBe(1);
      expect(alert.houses.houses[house]?.expedition).toBe('away');
      const next = advance(alert, alert.time + HOUR, content);
      expect(
        Object.values(next.hostiles).filter((h) => h.demand === 'lastStand' && h.house === house),
      ).toHaveLength(1);
    },
  );

  it('redirects the same carrier after reload and recalls it on paid ceasefire', () => {
    const s = capturePorts(4);
    s.charter.standing = 'broken';
    s.charter.fare = 'forfeited';
    const state = advance(s, s.time + 12 * HOUR, content);
    const alert = decodeSave(encodeSave({ format: 'slow-matter-save', state })).state;
    const h = conquest(alert);
    const old = h && alert.planets[h.target];
    if (!h || !old) throw new Error('no landing');
    delete old.takenFrom;
    reviewExpeditions(alert, content);
    expect(conquest(alert)?.target).not.toBe(old.id);
    expect(conquest(alert)?.id).toBe(h.id);
    alert.account.notes = 1e9;
    pactCourier(alert, content);
    const signed = must(alert, { type: 'answerPact', house: 'orrel', accept: true });
    expect(signed.houses.houses.orrel?.expedition).toBe('recalled');
    expect(conquest(advance(signed, h.arriveAt + DAY, content))).toBeUndefined();
  });

  it('keeps the first declaration, prefers exposed ports and commits even after reinforcement', () => {
    const s = capturePorts(2);
    const first = reports(s, 'colonyCaptured')[0];
    if (!first) throw new Error('no capture');
    expect(s.houses.houses.orrel?.war?.since).toBe(first.time);
    const ports = Object.values(s.planets).filter((p) => p.takenFrom === 'orrel');
    const weak = ports[1];
    if (!weak) throw new Error('no annex');
    weak.ships = {};
    const scouts = advance(s, first.time + 3 * DAY + 12 * HOUR, content);
    const h = conquest(scouts);
    expect(h?.target).toBe(weak.id);
    if (!h) throw new Error('no scouts');
    const target = scouts.planets[h.target];
    if (!target) throw new Error('no target');
    target.ships = { dreadnought: 900 };
    const launched = advance(scouts, h.arriveAt - 1, content);
    expect(conquest(launched)?.stage).toBe('launched');
    expect(reports(launched, 'conquestStoodDown')).toHaveLength(0);
    expect(s.inbox.some((r) => r.kind === 'battle' && r.stationed)).toBe(true);
    for (const sender of ['lambda', 'assay'])
      expect(s.inbox.some((r) => r.kind === 'letter' && r.sender === sender)).toBe(true);
  });

  it('commits one reserve fleet at the weakest lost port, restores a base on victory and goes into exile on defeat', () => {
    const s = capturePorts(4);
    expect(Object.values(s.houses.colonies).some((c) => c.house === 'orrel')).toBe(false);
    const last = Object.values(s.planets)
      .filter((p) => p.takenFrom === 'orrel')
      .at(-1);
    if (!last) throw new Error('no annex');
    last.ships = {};
    const alert = advance(s, s.time + 12 * HOUR, content);
    const h = conquest(alert);
    if (!h) throw new Error('no last stand');
    expect(h).toMatchObject({
      house: 'orrel',
      target: last.id,
      demand: 'lastStand',
      stage: 'launched',
      tribute: null,
    });
    expect(h.arriveAt - h.warnedAt).toBeGreaterThanOrEqual(DAY);
    expect(applyCommand(alert, { type: 'payTribute', hostileId: h.id }, content)).toMatchObject({
      ok: false,
    });
    const won = advance(alert, h.arriveAt, content);
    expect(won.planets[last.id]?.occupation?.house).toBe('orrel');
    expect(won.houses.houses.orrel?.war?.finalOutcome).toBe('regrouped');
    const next = advance(won, won.time + 3 * DAY + 12 * HOUR, content);
    expect(conquest(next)?.demand).toBe('retake');
    const reinforced = cloneState(alert);
    const defended = reinforced.planets[last.id];
    if (!defended) throw new Error('no target');
    defended.ships = { dreadnought: 1000 };
    const lost = advance(reinforced, h.arriveAt + 20 * DAY, content);
    expect(lost.houses.houses.orrel?.war).toMatchObject({ ended: true, finalOutcome: 'exiled' });
    expect(reports(lost, 'houseWarEnded')).toHaveLength(1);
    expect(reports(lost, 'conquestLaunched')).toHaveLength(1);
    expect(Object.values(lost.hostiles).some((f) => f.house === 'orrel')).toBe(false);
  });

  it('the war goal: two worlds per capture, no end from the third', () => {
    const war = { taken: 0, since: 0, ended: false };
    expect(warGoal({ ...war, captured: 1 }, content)).toBe(2);
    expect(warGoal({ ...war, captured: 2 }, content)).toBe(4);
    expect(warGoal({ ...war, captured: 3 }, content)).toBeNull();
  });

  it('a House at war stops once it has taken its goal, and moves no more', () => {
    const s0 = strong();
    const colony = nearest(s0);
    const sent = send(s0, 'occupy', colony, { dreadnought: 600, garrisonShip: 1 });
    if (!sent.ok) throw new Error(sent.error);
    const s = cloneState(arrive(sent.state));
    const taken = Object.values(s.planets).find(
      (p) => p.system === colony.system && p.slot === colony.slot,
    );
    const record = s.houses.houses[colony.house];
    if (!taken || !record?.war) throw new Error('not taken');
    // Undefended, and one world short of the goal.
    taken.ships = {};
    recompute(s, taken, content);
    record.war = { ...record.war, taken: 1 };

    let t = s;
    for (let day = 1; day <= 12 && !t.planets[taken.id]?.occupation; day++)
      t = advance(t, s.time + day * DAY, content);
    expect(t.planets[taken.id]?.occupation?.house).toBe(colony.house);
    expect(t.houses.houses[colony.house]?.war).toMatchObject({ taken: 2, ended: true });
    expect(reports(t, 'houseWarEnded')).toHaveLength(1);

    // A House at war counts worlds taken, never says how many it wants.
    expect(reports(t, 'colonyCaptured')[0]).toMatchObject({ goal: 2 });

    // Ended: no further takeover from that House.
    const later = advance(t, t.time + 10 * DAY, content);
    expect(
      Object.values(later.hostiles).some((h) => h.kind === 'conquest' && h.house === colony.house),
    ).toBe(false);
  });

  it('a war without end goes for the charter world last, and taking it ends the game', () => {
    const s = strong();
    const colony = nearest(s);
    const record = s.houses.houses[colony.house];
    if (!record) throw new Error('no house');
    record.war = { captured: 3, taken: 0, since: s.time - 4 * DAY, ended: false };
    // Before the third capture the charter world is no one's but Lambda's.
    const calm = cloneState(s);
    const calmRecord = calm.houses.houses[colony.house];
    if (calmRecord?.war) calmRecord.war.captured = 2;
    expect(beginConquest(calm, content, colony.house, 'p1')).toBeNull();
    // Other worlds come first.
    const first = advance(s, s.time + 12 * HOUR, content);
    const firstMove = Object.values(first.hostiles).find((h) => h.house === colony.house);
    expect(firstMove?.target).not.toBe('p1');
    // Now it is a target: the only world left.
    const last = cloneState(s);
    for (const p of Object.values(last.planets))
      if (!p.homeworld) p.occupation = { house: 'orrel', since: 0, original: {}, lost: {} };
    const next = advance(last, last.time + 12 * HOUR, content);
    const move = Object.values(next.hostiles).find((h) => h.house === colony.house);
    expect(move?.target).toBe('p1');
    expect(move?.demand).toBe('war');

    if (!move) throw new Error('no charter attack');
    const launched = advance(next, move.arriveAt - 1, content);
    expect(launched.hostiles[move.id]?.stage).toBe('launched');
    // Taken: the story ends at once, and orders reach no one.
    const lost = cloneState(s);
    home(lost).occupation = { house: colony.house, since: lost.time, original: {}, lost: {} };
    const after = advance(lost, lost.time + HOUR, content);
    expect(after.campaign.ending).toMatchObject({ kind: 'charterWorldLost', house: colony.house });
    expect(reports(after, 'campaignEnded')).toHaveLength(1);
    expect(applyCommand(after, { type: 'pause' }, content).ok).toBe(true);
    expect(
      applyCommand(
        after,
        { type: 'queueBuilding', planetId: 'p1', building: 'metalMine' },
        content,
      ),
    ).toEqual({ ok: false, error: 'campaignOver' });
  });
});
