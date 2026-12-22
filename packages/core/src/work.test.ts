import { describe, expect, it } from 'vitest';
import { licenceArrives } from './account';
import { advance } from './advance';
import { buildSeconds, planetEconomy, recompute, settle } from './economy';
import { restoreGame } from './restoreGame';
import { worldEventCounter } from './rng';
import { decodeSave, encodeSave, SaveError } from './save';
import type { GameState } from './state';
import { content, home, must, peaceful, withBuildings } from './testing';
import { researchOptions, unitOptions } from './views';
import { workRate, workView } from './work';

function world(power = 1) {
  return peaceful(
    withBuildings({ shipyard: 1, researchLab: 1, solarArray: power }, 100000, {
      research: { keelCutting: 1 },
    }),
  );
}

function power(s: GameState, level: number) {
  const p = home(s);
  settle(p, s.time);
  p.buildings.solarArray = level;
  recompute(s, p, content);
}

function orders(s: GameState) {
  const research = must(s, { type: 'queueResearch', planetId: 'p1', research: 'energySystems' });
  return must(research, { type: 'orderUnits', planetId: 'p1', unit: 'interceptor', count: 2 });
}

describe('emergency power', () => {
  it('keeps both Kit briefings out of the random event count', () => {
    const s = world(0);
    home(s).buildings.metalMine = 2;
    const next = orders(s);
    expect(next.inbox.filter((r) => r.kind === 'letter' && r.sender === 'kit')).toHaveLength(2);
    // The research and the yard order use ids. The two letters must not shift event choices.
    expect(worldEventCounter(next)).toBe(s.nextId + 2);
    next.inbox = [];
    expect(worldEventCounter(next)).toBe(s.nextId + 2);
  });

  it('finishes a Solar Array at the ordinary speed and restores both queues immediately', () => {
    const s = must(orders(world(0)), {
      type: 'queueBuilding',
      planetId: 'p1',
      building: 'solarArray',
    });
    const end = home(s).queue[0]?.endsAt ?? 0;
    expect(end).toBe(291);
    const online = advance(s, end, content);
    expect(home(online).shipyard[0]?.nextAt).toBe(347);
    expect(online.research.queue[0]?.endsAt).toBe(347);
    expect(home(advance(s, 635, content)).ships.interceptor).toBe(2);
  });

  it('scales with the uncovered share, with no extra demand or penalty to building work', () => {
    expect([0, 250, 500, 750, 1000].map((n) => workRate(n, content))).toEqual([
      800, 850, 900, 950, 1000,
    ]);
    const s = world(0);
    const p = home(s);
    expect(planetEconomy(s, p, content)).toMatchObject({ energyDemand: 0, workRatePermille: 800 });
    const cost = { metal: 500, crystal: 500, fuel: 0 };
    const time = buildSeconds(s, p, cost, content);
    expect(
      researchOptions(s, p, content).find((r) => r.research === 'energySystems')?.seconds,
    ).toBe(360);
    expect(unitOptions(s, p, content, 'ship').find((u) => u.unit === 'interceptor')?.seconds).toBe(
      360,
    );
    expect(
      unitOptions(s, p, content, 'defence').find((u) => u.unit === 'flakBattery')?.seconds,
    ).toBe(169);
    const started = orders(s);
    expect(home(started).shipyard[0]?.nextAt).toBe(360);
    expect(started.research.queue[0]?.endsAt).toBe(360);
    power(s, 1);
    expect(buildSeconds(s, p, cost, content)).toBe(time);
    p.buildings.metalMine = 6;
    recompute(s, p, content);
    const econ = planetEconomy(s, p, content);
    expect(econ.workRatePermille).toBeGreaterThan(800);
    expect(econ.workRatePermille).toBeLessThan(1000);
    expect(econ.workRatePermille).toBe(workRate(econ.energyFactorPermille, content));
  });

  it('changes only the remaining work, once per power transition, including offline', () => {
    let s = advance(orders(world()), 88, content);
    power(s, 0);
    // Both tasks take 288 full-power seconds. 200 remain, now taking 250.
    expect(home(s).shipyard[0]?.nextAt).toBe(338);
    expect(s.research.queue[0]?.endsAt).toBe(338);
    s = advance(s, 188, content);
    power(s, 1);
    power(s, 0);
    power(s, 1);
    expect(home(s).shipyard[0]?.nextAt).toBe(308);
    expect(s.research.queue[0]?.endsAt).toBe(308);
    expect(
      s.events
        .filter((e) => e.kind === 'researchComplete' || e.kind === 'unitBuilt')
        .map((e) => e.time),
    ).toEqual([308, 308]);
    expect(
      s.inbox.filter((r) => r.kind === 'letter' && r.letter === 'emergencyPower'),
    ).toHaveLength(1);
    const split = advance(advance(s, 308, content), 596, content);
    expect(split).toEqual(advance(s, 596, content));
    expect(home(split).ships.interceptor).toBe(2);
    expect(split.research.levels.energySystems).toBe(1);
  });

  it('waits for the accumulator to empty before slowing both queues', () => {
    const s = world(0);
    const p = home(s);
    p.buildings.metalMine = 10;
    p.buildings.accumulator = 1;
    p.energyStore = { amount: 10, capacity: 1300, ratePerHour: 0, since: 0 };
    recompute(s, p, content);
    const started = orders(s);
    const empty = started.events.find((e) => e.kind === 'energyStoreEmpty')?.time ?? 0;
    expect(empty).toBeGreaterThan(0);
    expect(started.research.queue[0]?.endsAt).toBe(288);
    expect(home(started).shipyard[0]?.nextAt).toBe(288);
    const depleted = advance(started, empty, content);
    const end = empty + Math.ceil((288 - empty) / 0.8);
    expect(depleted.research.queue[0]?.endsAt).toBe(end);
    expect(home(depleted).shipyard[0]?.nextAt).toBe(end);
    expect(advance(started, end, content)).toEqual(advance(depleted, end, content));
  });

  it('carries fractional work through a batch of defences', () => {
    const s = must(world(0), { type: 'orderUnits', planetId: 'p1', unit: 'flakBattery', count: 8 });
    const work = home(s).shipyard[0]?.work;
    if (!work) throw new Error('Missing clock');
    expect(workView(work, 0, 8).seconds).toBe(1350);
    expect(home(advance(s, 1349, content)).defences.flakBattery).toBe(7);
    expect(home(advance(s, 1350, content)).defences.flakBattery).toBe(8);
  });

  it('round trips a working queue and rejects a corrupt work rate', () => {
    const s = advance(orders(world(0)), 115, content);
    const loaded = decodeSave(encodeSave({ format: 'slow-matter-save', state: s })).state;
    restoreGame(loaded, content);
    expect(advance(loaded, 720, content)).toEqual(advance(s, 720, content));
    const work = loaded.research.queue[0]?.work;
    if (!work) throw new Error('Missing clock');
    work.rate = 0;
    expect(() => decodeSave(encodeSave({ format: 'slow-matter-save', state: loaded }))).toThrow(
      SaveError,
    );
  });

  it('preserves progress in older saves and applies a licence to the original work', () => {
    const first = world();
    first.account = { notes: 100000, earned: 100000, receipts: [], licences: {}, evidence: [] };
    const s = advance(
      orders(must(first, { type: 'buyLicence', research: 'energySystems' })),
      40,
      content,
    );
    const lab = s.research.queue[0],
      yard = home(s).shipyard[0];
    if (!lab || !yard) throw new Error('Missing queues');
    delete lab.work;
    delete yard.work;
    home(s).buildings.solarArray = 0;
    restoreGame(s, content);
    restoreGame(s, content);
    expect(lab.endsAt).toBe(350);
    expect(yard.nextAt).toBe(350);
    const next = advance(s, 90, content);
    licenceArrives(next, 'energySystems', content);
    // 40 normal + 40 emergency seconds done, 64 of the licensed 144 remain.
    expect(next.research.queue[0]?.endsAt).toBe(170);
    power(next, 1);
    expect(next.research.queue[0]?.endsAt).toBe(154);
    expect(home(next).shipyard[0]?.nextAt).toBe(298);
  });
});
