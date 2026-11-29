import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand } from './commands';
import { newGame } from './newGame';
import { levelCost, planetEconomy, resourcesAt } from './economy';
import { affordableAt, buildOptions } from './views';
import { content, home, must, peaceful, queue, withBuildings } from './testing';
import type { Content } from '@slow-matter/content';

const start = () => peaceful(newGame(42, content));

describe('new game', () => {
  it('starts with the founder loan, Anchor Station 1, and base income', () => {
    const s = start();
    const p = home(s);
    expect(p.homeworld).toBe(true);
    expect(p.slot).toBe(5);
    expect(p.fields).toBe(230);
    expect(p.system).toBeGreaterThanOrEqual(17);
    expect(p.system).toBeLessThanOrEqual(24);
    expect(p.buildings).toEqual({ anchorStation: 1 });
    expect(resourcesAt(p, 0)).toEqual({ metal: 2500, crystal: 1500, fuel: 500 });
    expect(resourcesAt(p, 3600)).toEqual({ metal: 2540, crystal: 1520, fuel: 510 });
    expect(planetEconomy(s, p, content).capacity).toEqual({
      metal: 10_000,
      crystal: 10_000,
      fuel: 10_000,
    });
  });

  it('places the homeworld by seed, the same way every time', () => {
    expect(home(newGame(7, content)).system).toBe(home(newGame(7, content)).system);
    const systems = new Set(
      Array.from({ length: 50 }, (_, seed) => home(newGame(seed, content)).system),
    );
    expect(systems.size).toBeGreaterThan(4);
  });
});

describe('construction', () => {
  it('takes resources when queued and raises the level when the timer ends', () => {
    let s = queue(start(), 'metalMine');
    expect(resourcesAt(home(s), 0)).toEqual({ metal: 2420, crystal: 1480, fuel: 500 });
    expect(home(s).queue[0]).toMatchObject({
      building: 'metalMine',
      level: 1,
      startedAt: 0,
      endsAt: 72,
    });

    s = advance(s, 71, content);
    expect(home(s).buildings.metalMine).toBeUndefined();
    s = advance(s, 72, content);
    expect(home(s).buildings.metalMine).toBe(1);
    expect(home(s).queue).toEqual([]);
    expect(s.inbox).toEqual([
      {
        kind: 'buildComplete',
        id: 'r2',
        time: 72,
        planetId: 'p1',
        building: 'metalMine',
        level: 1,
      },
    ]);
  });

  it('a mine without energy produces nothing; with a Solar Array it runs at full rate', () => {
    let s = advance(queue(start(), 'metalMine'), 72, content);
    expect(home(s).stocks.metal.ratePerHour).toBe(40);
    s = advance(queue(s, 'solarArray'), 72 + 93, content);
    expect(home(s).buildings.solarArray).toBe(1);
    expect(home(s).stocks.metal.ratePerHour).toBe(40 + 66);
  });

  it('works through the queue one item at a time, timing each item when it starts', () => {
    let s = queue(queue(start(), 'assemblyWorks'), 'metalMine');
    expect(home(s).queue.map((q) => q.startedAt)).toEqual([0, null]);
    const assemblyDone = home(s).queue[0]?.endsAt ?? 0;
    s = advance(s, assemblyDone, content);
    // Metal Mine 1 starts now, with Assembly Works 1: 3600 x 100 / (5000 x 2) = 36 s.
    expect(home(s).queue[0]).toMatchObject({
      building: 'metalMine',
      startedAt: assemblyDone,
      endsAt: assemblyDone + 36,
    });
  });

  it('queues successive levels at rising cost', () => {
    const s = queue(queue(start(), 'metalMine'), 'metalMine');
    expect(home(s).queue.map((q) => [q.level, q.cost.metal])).toEqual([
      [1, 80],
      [2, 108],
    ]);
  });

  it('limits the queue to 4 + Anchor Station level items', () => {
    let s = start();
    for (let i = 0; i < 5; i++) s = queue(s, 'metalMine');
    expect(
      applyCommand(s, { type: 'queueBuilding', planetId: 'p1', building: 'solarArray' }, content),
    ).toEqual({
      ok: false,
      error: 'queueFull',
    });
  });

  it('rejects unmet requirements, missing resources, and unknown targets', () => {
    const s = start();
    const tryQueue = (building: string, planetId = 'p1') =>
      applyCommand(s, { type: 'queueBuilding', planetId, building }, content);
    expect(tryQueue('shipyard')).toEqual({ ok: false, error: 'requirementsNotMet' });
    expect(tryQueue('fusionPlant')).toEqual({ ok: false, error: 'requirementsNotMet' });
    expect(tryQueue('anchorStation')).toEqual({ ok: false, error: 'insufficientResources' });
    expect(tryQueue('nope')).toEqual({ ok: false, error: 'unknownBuilding' });
    expect(tryQueue('metalMine', 'p9')).toEqual({ ok: false, error: 'unknownPlanet' });
  });

  it('enforces maximum level and building fields', () => {
    const anchor = content.buildingsById.anchorStation;
    if (!anchor) throw new Error('missing anchorStation');
    const capped: Content = {
      ...content,
      buildingsById: { ...content.buildingsById, anchorStation: { ...anchor, maxLevel: 1 } },
    };
    expect(
      applyCommand(
        start(),
        { type: 'queueBuilding', planetId: 'p1', building: 'anchorStation' },
        capped,
      ),
    ).toEqual({
      ok: false,
      error: 'maxLevel',
    });

    const tiny: Content = {
      ...content,
      planets: { ...content.planets, homeworld: { ...content.planets.homeworld, fields: 2 } },
    };
    const s = queue(newGame(1, tiny), 'metalMine');
    expect(
      applyCommand(s, { type: 'queueBuilding', planetId: 'p1', building: 'solarArray' }, tiny),
    ).toEqual({
      ok: false,
      error: 'noFreeFields',
    });
  });

  it('refunds 100% before work starts and 50% after, then starts the next item', () => {
    let s = queue(queue(start(), 'crystalMine'), 'metalMine');
    const [active, waiting] = home(s).queue;
    if (!active || !waiting) throw new Error('expected two items');

    s = must(s, { type: 'cancelBuilding', planetId: 'p1', itemId: waiting.id });
    expect(resourcesAt(home(s), 0)).toEqual({ metal: 2440, crystal: 1465, fuel: 500 });

    s = advance(s, 10, content);
    s = must(s, { type: 'cancelBuilding', planetId: 'p1', itemId: active.id });
    // 60 / 35 paid, 30 / 17 back, plus 10 seconds of base income (0 after rounding down).
    expect(resourcesAt(home(s), 10)).toEqual({ metal: 2470, crystal: 1482, fuel: 500 });
    expect(home(s).queue).toEqual([]);
    expect(s.events).toEqual([]);
  });

  it('cancelling the active item starts the next one at once', () => {
    let s = queue(queue(start(), 'crystalMine'), 'metalMine');
    const active = home(s).queue[0];
    if (!active) throw new Error('expected an item');
    s = must(advance(s, 30, content), {
      type: 'cancelBuilding',
      planetId: 'p1',
      itemId: active.id,
    });
    expect(home(s).queue[0]).toMatchObject({
      building: 'metalMine',
      startedAt: 30,
      endsAt: 30 + 72,
    });
    expect(s.events.map((e) => e.time)).toEqual([102]);
  });

  it('only the highest queued level of a building can be cancelled', () => {
    const s = queue(queue(start(), 'metalMine'), 'metalMine');
    const first = home(s).queue[0];
    if (!first) throw new Error('expected an item');
    expect(
      applyCommand(s, { type: 'cancelBuilding', planetId: 'p1', itemId: first.id }, content),
    ).toEqual({
      ok: false,
      error: 'cancelHigherLevelFirst',
    });
    expect(
      applyCommand(s, { type: 'cancelBuilding', planetId: 'p1', itemId: 'q99' }, content),
    ).toEqual({
      ok: false,
      error: 'unknownQueueItem',
    });
  });

  it('stops production at capacity', () => {
    const s = advance(queue(start(), 'metalMine'), 400 * 3600, content);
    expect(resourcesAt(home(s), s.time).metal).toBe(10_000);
  });

  it('keeps stock above capacity, but produces nothing more while above it', () => {
    // Deliveries and loot can exceed capacity. withBuildings stands in for a delivery here.
    let s = withBuildings({ solarArray: 5, metalMine: 5 }, 20_000);
    s = queue(s, 'metalMine');
    const item = home(s).queue[0];
    if (!item) throw new Error('expected an item');
    s = must(s, { type: 'cancelBuilding', planetId: 'p1', itemId: item.id });
    const after = 20_000 - item.cost.metal + Math.floor(item.cost.metal / 2);
    expect(resourcesAt(home(s), s.time).metal).toBe(after);
    expect(resourcesAt(home(s), s.time + 24 * 3600).metal).toBe(after);
  });

  it('build options report cost, time, and the reason an option is blocked', () => {
    const options = buildOptions(start(), home(start()), content);
    expect(options.find((o) => o.building === 'metalMine')).toEqual({
      building: 'metalMine',
      level: 0,
      nextLevel: 1,
      cost: { metal: 80, crystal: 20, fuel: 0 },
      seconds: 72,
      blocker: null,
    });
    expect(options.find((o) => o.building === 'shipyard')?.blocker).toBe('requirementsNotMet');
  });
});

describe('pause', () => {
  it('freezes the game: time does not advance and only unpause is accepted', () => {
    let s = must(queue(start(), 'metalMine'), { type: 'pause' });
    expect(advance(s, 1_000_000, content)).toBe(s);
    expect(
      applyCommand(s, { type: 'queueBuilding', planetId: 'p1', building: 'solarArray' }, content),
    ).toEqual({
      ok: false,
      error: 'paused',
    });
    expect(applyCommand(s, { type: 'pause' }, content)).toEqual({
      ok: false,
      error: 'alreadyPaused',
    });

    s = must(s, { type: 'unpause' });
    expect(s.time).toBe(0);
    expect(home(s).queue[0]?.endsAt).toBe(72);
    expect(applyCommand(s, { type: 'unpause' }, content)).toEqual({
      ok: false,
      error: 'notPaused',
    });
  });
});

describe('advance', () => {
  it('rejects going backwards or fractional time', () => {
    const s = advance(start(), 100, content);
    expect(() => advance(s, 99, content)).toThrow(RangeError);
    expect(() => advance(s, 100.5, content)).toThrow(RangeError);
  });

  it('handles a week away in one call', () => {
    let s = start();
    for (const b of ['solarArray', 'metalMine', 'crystalMine', 'solarArray', 'metalMine'])
      s = queue(s, b);
    s = advance(s, 7 * 24 * 3600, content);
    expect(home(s).queue).toEqual([]);
    expect(s.inbox).toHaveLength(5);
  });
});

describe('affordableAt', () => {
  it('is the first second a cost can be queued', () => {
    // Anchor Station 2 costs 10,000 / 20,000 / 5,000: more crystal than capacity.
    const s = start();
    const p = home(s);
    expect(affordableAt(p, { metal: 3000, crystal: 0, fuel: 0 }, 0)).toBe(
      Math.ceil((500 * 3600) / 40),
    );
    expect(affordableAt(p, { metal: 100, crystal: 100, fuel: 100 }, 0)).toBe(0);
    expect(affordableAt(p, { metal: 0, crystal: 20_000, fuel: 0 }, 0)).toBeNull();
  });

  it('matches what queueBuilding accepts', () => {
    // Empty stock, base income only: 80 metal at 40/h takes 7,200 s, 20 crystal at 20/h takes 3,600 s.
    const s = withBuildings({}, 0);
    const at = affordableAt(home(s), levelCost(content, 'metalMine', 1), 0);
    expect(at).toBe(7200);
    const tryAt = (time: number) =>
      applyCommand(
        advance(s, time, content),
        { type: 'queueBuilding', planetId: 'p1', building: 'metalMine' },
        content,
      ).ok;
    expect(tryAt(7199)).toBe(false);
    expect(tryAt(7200)).toBe(true);
  });
});
