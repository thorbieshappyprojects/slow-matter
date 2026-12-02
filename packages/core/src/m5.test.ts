import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand } from './commands';
import { cloneState } from './clone';
import { resourcesAt, unprotectedAt } from './economy';
import { forecast, notificationPlan } from './forecast';
import { baseStock, defenceValue, empireDayValue, pirateStrength } from './pirates';
import { content, home, must, peaceful, withBuildings } from './testing';
import { attentionList, battleForecast, hostileViews, lootForecast, planetThreat } from './views';
import type { GameState, Report } from './state';

const DAY = 86_400;
const HOUR = 3600;
const none = { metal: 0, crystal: 0, fuel: 0 };

/** A productive homeworld with a large unprotected stock: a pirate target once raids begin. */
function richTarget(): GameState {
  return withBuildings(
    { solarArray: 26, metalMine: 20, crystalMine: 18, fuelRefinery: 14 },
    400_000,
  );
}

const reports = (s: GameState, kind: Report['kind']) => s.inbox.filter((r) => r.kind === kind);

/** Advances in six-hour steps until the first raid warning. */
function untilWarning(start: GameState): GameState {
  let s = start;
  while (Object.keys(s.hostiles).length === 0) {
    if (s.time > 30 * DAY) throw new Error('no raid within 30 days');
    s = advance(s, s.time + 6 * HOUR, content);
  }
  return s;
}

describe('pirate raids on the player', () => {
  it('target a planet once its unprotected stock passes a quarter of its storage, at any speed', () => {
    // Storage 1.1M of each (6.06M as value): the line is about 1.5M of unprotected value. No mines,
    // so the stock stays where it is set.
    const buildings = { solarArray: 10, metalDepot: 8, crystalDepot: 8, fuelTank: 8 };
    for (const gameSpeed of ['x1', 'x20']) {
      const lean = withBuildings(buildings, 200_000, { gameSpeed });
      expect(reports(advance(lean, 8 * DAY, content), 'raidWarning')).toEqual([]);
      const full = withBuildings(buildings, 1_000_000, { gameSpeed });
      expect(reports(untilWarning(full), 'raidWarning')).toHaveLength(1);
    }
  });

  it('warn at least ten hours ahead, take only unprotected stock, and never touch buildings', () => {
    let s = untilWarning(richTarget());
    const warning = reports(s, 'raidWarning')[0];
    if (warning?.kind !== 'raidWarning') throw new Error('expected a raid warning');
    // Standard: 12 hours.
    expect(warning.arriveAt - warning.time).toBe(12 * HOUR);
    expect(warning.time).toBeGreaterThan(3 * DAY);
    const buildings = { ...home(s).buildings };

    const before = advance(s, warning.arriveAt, content);
    // Stock just before the battle: same instant, so production is identical.
    const unprotected = unprotectedAt(s, home(s), content, warning.arriveAt);
    const have = resourcesAt(home(s), warning.arriveAt);
    s = before;
    const battle = reports(s, 'battle').at(-1);
    if (battle?.kind !== 'battle') throw new Error('expected a battle');
    expect(battle.outcome).toBe('attacker');
    expect(battle.planetId).toBe('p1');
    for (const r of ['metal', 'crystal', 'fuel'] as const) {
      expect(battle.loot[r]).toBeLessThanOrEqual(unprotected[r]);
      expect(resourcesAt(home(s), s.time)[r]).toBe(have[r] - battle.loot[r]);
    }
    expect(battle.loot.metal + battle.loot.crystal + battle.loot.fuel).toBeGreaterThan(0);
    expect(home(s).buildings).toEqual(buildings);
    expect(s.hostiles).toEqual({});
  });

  it('call off when the defence outgrows the raid before arrival', () => {
    let s = untilWarning(richTarget());
    const hostile = Object.values(s.hostiles)[0];
    if (!hostile) throw new Error('expected a hostile');
    const strong = cloneState(s);
    home(strong).defences = { heavyLance: 400 };
    s = advance(strong, hostile.arriveAt, content);
    expect(reports(s, 'raidCalledOff')).toHaveLength(1);
    expect(reports(s, 'battle')).toHaveLength(0);
  });

  it('never raid a planet defended above the deterrence line', () => {
    const s = cloneState(richTarget());
    home(s).defences = { plasmaBattery: 2000 };
    const later = advance(s, 10 * DAY, content);
    expect(reports(later, 'raidWarning')).toHaveLength(0);
    const threat = planetThreat(later, home(later), content);
    expect(threat.defenceValue).toBeGreaterThan(threat.deterrenceLine);
    expect(defenceValue(home(later), content)).toBe(threat.defenceValue);
  });

  it('send nothing during the raid-free days, then ramp up', () => {
    const s = richTarget();
    expect(pirateStrength(s, 3, content, 3 * DAY - 1)).toBe(0);
    expect(pirateStrength(s, 3, content, 3 * DAY)).toBe(0);
    const half = pirateStrength(s, 3, content, Math.round(8.5 * DAY));
    const full = pirateStrength(s, 3, content, 14 * DAY);
    expect(half).toBeGreaterThan(0);
    expect(full).toBeGreaterThan(half);
    expect(pirateStrength(s, 3, content, 20 * DAY)).toBe(full);
    expect(reports(advance(s, 3 * DAY, content), 'raidWarning')).toHaveLength(0);
  });

  it('reveal more of an incoming fleet with a higher Sensor Array', () => {
    const blind = untilWarning(richTarget());
    expect(hostileViews(blind)[0]).toMatchObject({ size: null, types: null, ships: null });
    const s = cloneState(richTarget());
    home(s).buildings.sensorArray = 5;
    const seen = untilWarning(s);
    const view = hostileViews(seen)[0];
    expect(view?.ships).not.toBeNull();
    // Five more hours of warning.
    expect((view?.arriveAt ?? 0) - (view?.warnedAt ?? 0)).toBe(17 * HOUR);
  });
});

describe('the attention list', () => {
  it('puts an inbound raid first, then exposure, storage, and idle queues', () => {
    const quiet = withBuildings({ solarArray: 10 }, 1000);
    expect(attentionList(quiet, content).map((r) => r.kind)).toEqual(['idle', 'researchIdle']);
    const s = untilWarning(richTarget());
    const kinds = attentionList(s, content).map((r) => r.kind);
    expect(kinds[0]).toBe('hostile');
    expect(kinds).toContain('storage');
    expect(kinds.indexOf('hostile')).toBeLessThan(kinds.indexOf('idle'));
  });
});

describe('the breaker threat view', () => {
  it('says early, quiet, exposed or deterred, by the same rules the pirate check uses', () => {
    const buildings = {
      solarArray: 18,
      metalMine: 16,
      metalDepot: 8,
      crystalDepot: 8,
      fuelTank: 8,
    };
    const early = cloneState(withBuildings(buildings, 1_000_000));
    expect(planetThreat(early, home(early), content).state).toBe('early');

    const at = (stock: number, defences: Record<string, number> = {}) => {
      const s = cloneState(withBuildings(buildings, stock));
      s.time = 10 * DAY;
      home(s).defences = defences;
      return planetThreat(s, home(s), content);
    };
    expect(at(200_000).state).toBe('quiet');
    const open = at(1_000_000);
    expect(open.state).toBe('exposed');
    expect(open.stockPercent).toBeGreaterThanOrEqual(100);
    expect(open.defencePercent).toBe(0);
    const guarded = at(1_000_000, { flakBattery: 4000 });
    expect(guarded.state).toBe('deterred');
    expect(guarded.defencePercent).toBeGreaterThan(100);
  });
});

describe('raiding pirate bases', () => {
  it('a yard holds its tier stock, or four hours of the empire output when that is more', () => {
    const poor = cloneState(peaceful(withBuildings({})));
    const base = Object.values(poor.pirates.bases).find((b) => b.tier === 1);
    if (!base) throw new Error('no tier 1 base');
    expect(baseStock(poor, base, content)).toEqual(base.stock);

    const rich = cloneState(
      peaceful(withBuildings({ metalMine: 30, crystalMine: 28, fuelRefinery: 25, solarArray: 35 })),
    );
    const stock = baseStock(rich, base, content);
    const value = stock.metal + stock.crystal * 1.5 + stock.fuel * 3;
    const fourHours = (empireDayValue(rich, content) * 4) / 24;
    expect(value).toBeGreaterThan(base.stock.metal * 10);
    expect(value).toBeGreaterThan(fourHours - 10);
    expect(value).toBeLessThanOrEqual(fourHours);
  });

  it('a won raid loots, leaves debris, destroys the base, and it returns a tier higher', () => {
    let s = cloneState(peaceful(withBuildings({}, 200_000, { research: { sensors: 2 } })));
    const base = Object.values(s.pirates.bases).find((b) => b.tier === 1);
    if (!base) throw new Error('no tier 1 base');
    home(s).ships = { cruiser: 40, freighter: 2 };
    const target = { system: base.system, slot: base.slot };
    s = must(s, {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'raid',
      target,
      ships: { cruiser: 40, freighter: 2 },
      cargo: none,
      throttle: 100,
    });
    const fleetId = Object.keys(s.fleets)[0] ?? '';
    s = advance(s, s.fleets[fleetId]?.arriveAt ?? 0, content);
    const battle = reports(s, 'battle')[0];
    if (battle?.kind !== 'battle') throw new Error('expected a battle');
    expect(battle.outcome).toBe('attacker');
    expect(battle.baseDestroyed).toBe(true);
    expect(battle.loot.metal).toBe(Math.floor(base.stock.metal / 2));
    // The broken yard's cradles hold a keel with this world's own closed charter.
    expect(s.inbox.filter((r) => r.kind === 'letter' && r.letter === 'yardBroken')).toMatchObject([
      { sender: 'log', planetId: 'p1' },
    ]);
    expect(s.pirates.bases[base.id]?.destroyedAt).toBe(s.time);
    expect(s.debris[`${String(base.system)}:${String(base.slot)}`]).toBeDefined();

    s = advance(s, s.fleets[fleetId]?.returnAt ?? 0, content);
    expect(reports(s, 'fleetReturned')[0]).toMatchObject({ cargo: battle.loot });
    s = advance(s, s.time + 5 * DAY, content);
    expect(s.pirates.bases[base.id]).toMatchObject({ tier: 2, generation: 2, destroyedAt: null });
    // A yard in a surveyed system coming back is noted once.
    const returned = s.inbox.some((r) => r.kind === 'letter' && r.letter === 'yardReturned');
    expect(returned).toBe(s.discovered.includes(base.system));
  });

  it('a fleet that nobody survives is logged, and a survey that finds a yard explains breakers', () => {
    let s = cloneState(
      peaceful(
        withBuildings({}, 200_000, { research: { sensors: 2, shallowDrive: 2, logistics: 1 } }),
      ),
    );
    const base = Object.values(s.pirates.bases).find((b) => b.tier === 1);
    if (!base) throw new Error('no tier 1 base');
    s.discovered = s.discovered.filter((n) => n !== base.system);
    home(s).ships = { interceptor: 1, probe: 1 };
    const target = { system: base.system, slot: base.slot };
    s = must(s, {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'probe',
      target,
      ships: { probe: 1 },
      cargo: none,
      throttle: 100,
    });
    s = must(s, {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'raid',
      target,
      ships: { interceptor: 1 },
      cargo: none,
      throttle: 100,
    });
    s = advance(s, s.time + DAY, content);
    const log = s.inbox.flatMap((r) => (r.kind === 'letter' && r.sender === 'log' ? [r] : []));
    expect(log.find((l) => l.letter === 'firstYard')).toMatchObject({ target });
    expect(log.find((l) => l.letter === 'fleetLost')).toMatchObject({ target });
  });

  it('salvagers collect a debris field up to their cargo', () => {
    let s = cloneState(peaceful(withBuildings({}, 200_000)));
    const at = { system: home(s).system, slot: home(s).slot === 9 ? 8 : 9 };
    s.debris[`${String(at.system)}:${String(at.slot)}`] = { metal: 30_000, crystal: 20_000 };
    home(s).ships = { salvager: 2 };
    s = must(s, {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'salvage',
      target: at,
      ships: { salvager: 2 },
      cargo: none,
      throttle: 100,
    });
    s = advance(s, s.time + 2 * DAY, content);
    // 40,000 cargo for 50,000 debris, split in proportion.
    expect(reports(s, 'salvaged')[0]).toMatchObject({
      collected: { metal: 24_000, crystal: 16_000 },
    });
    expect(s.debris[`${String(at.system)}:${String(at.slot)}`]).toEqual({
      metal: 6000,
      crystal: 4000,
    });
  });

  it('salvagers collect the debris over their own planet', () => {
    let s = cloneState(peaceful(withBuildings({}, 200_000)));
    const at = { system: home(s).system, slot: home(s).slot };
    const key = `${String(at.system)}:${String(at.slot)}`;
    s.debris[key] = { metal: 3000, crystal: 2000 };
    home(s).ships = { salvager: 1 };
    s = must(s, {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'salvage',
      target: at,
      ships: { salvager: 1 },
      cargo: none,
      throttle: 100,
    });
    s = advance(s, s.time + DAY, content);
    expect(reports(s, 'salvaged')[0]).toMatchObject({ collected: { metal: 3000, crystal: 2000 } });
    expect(s.debris[key]).toBeUndefined();
    expect(home(s).ships.salvager).toBe(1);
  });

  it('other missions still cannot target the planet they start from', () => {
    const s = cloneState(peaceful(withBuildings({}, 200_000)));
    home(s).ships = { courier: 1 };
    const r = applyCommand(
      s,
      {
        type: 'sendFleet',
        origin: 'p1',
        mission: 'transport',
        target: { system: home(s).system, slot: home(s).slot },
        ships: { courier: 1 },
        cargo: none,
        throttle: 100,
      },
      content,
    );
    expect(r.ok ? null : r.error).toBe('targetIsOrigin');
  });

  it('the battle forecast uses the latest probe report with the spread at 100%', () => {
    const s = cloneState(peaceful(withBuildings({})));
    const base = Object.values(s.pirates.bases)[0];
    if (!base) throw new Error('no base');
    const target = { system: base.system, slot: base.slot };
    expect(battleForecast(s, { cruiser: 10 }, target, content)).toBeNull();
    s.intel[`${String(base.system)}:${String(base.slot)}`] = {
      time: 0,
      target,
      detail: 5,
      stock: base.stock,
      ships: base.ships,
      defences: base.defences,
      research: 0,
    };
    expect(battleForecast(s, { cruiser: 40 }, target, content)?.outcome).toBe('attacker');
  });

  it('the loot forecast is half the reported stock, cut to the cargo space', () => {
    const s = cloneState(peaceful(withBuildings({})));
    const target = { system: 9, slot: 9 };
    expect(lootForecast(s, target, 1000, content)).toBeNull();
    s.intel['9:9'] = {
      time: 0,
      target,
      detail: 0,
      stock: { metal: 6000, crystal: 2400, fuel: 800 },
      ships: null,
      defences: null,
      research: null,
    };
    expect(lootForecast(s, target, 10_000, content)).toEqual({
      loot: { metal: 3000, crystal: 1200, fuel: 400 },
      capped: false,
    });
    expect(lootForecast(s, target, 2300, content)).toEqual({
      loot: { metal: 1500, crystal: 600, fuel: 200 },
      capped: true,
    });
  });
});

describe('forecast', () => {
  it('is exactly what happens if the player does nothing', () => {
    const s = richTarget();
    const predicted = forecast(s, 7 * DAY, content);
    const actual = advance(s, 7 * DAY, content).inbox.slice(s.inbox.length);
    expect(predicted.map((p) => p.report)).toStrictEqual(actual);
    expect(predicted.some((p) => p.hostile)).toBe(true);
  });

  it('is empty while paused', () => {
    const s = must(richTarget(), { type: 'pause' });
    expect(forecast(s, 7 * DAY, content)).toEqual([]);
  });

  it('plans notifications with hostile items first under the limit', () => {
    const items = forecast(richTarget(), 14 * DAY, content);
    const plan = notificationPlan(items, 3);
    expect(plan).toHaveLength(3);
    const hostile = items.filter((i) => i.hostile).slice(0, 3);
    expect(plan.filter((i) => i.hostile).length).toBe(Math.min(3, hostile.length));
    expect([...plan].sort((a, b) => a.time - b.time)).toEqual(plan);
  });
});
