import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand, queueBlocker } from './commands';
import { researchBlocker } from './research';
import { newGame } from './newGame';
import { cloneState } from './clone';
import { levelCost, planetEconomy, recompute, resourcesAt } from './economy';
import { affordableAt, buildOptions, buildingOutcome } from './views';
import { content, home, must, peaceful, queue, withBuildings } from './testing';
import type { Content } from '@slow-matter/content';
import type { GameState } from './state';

const start = () => peaceful(newGame(42, content));

describe('new game', () => {
  it('starts with the founder loan, Anchor Station 1, and base income', () => {
    const s = start();
    const p = home(s);
    expect(p.homeworld).toBe(true);
    expect(p.slot).toBe(5);
    expect(p.fields).toBe(163);
    expect(p.system).toBeGreaterThanOrEqual(17);
    expect(p.system).toBeLessThanOrEqual(24);
    expect(p.buildings).toEqual({ anchorStation: 1 });
    expect(resourcesAt(p, 0)).toEqual({ metal: 7500, crystal: 4500, fuel: 1500 });
    expect(resourcesAt(p, 3600)).toEqual({ metal: 7560, crystal: 4530, fuel: 1515 });
    expect(planetEconomy(s, p, content).capacity).toEqual({
      metal: 10_000,
      crystal: 10_000,
      fuel: 10_000,
    });
  });

  it('places the homeworld on the proven claim of the sector chart, whatever the seed', () => {
    for (const seed of [1, 7, 42]) expect(home(newGame(seed, content)).system).toBe(20);
  });
});

describe('construction', () => {
  it('takes resources when queued and raises the level when the timer ends', () => {
    let s = queue(start(), 'metalMine');
    expect(resourcesAt(home(s), 0)).toEqual({ metal: 7275, crystal: 4425, fuel: 1500 });
    expect(home(s).queue[0]).toMatchObject({
      building: 'metalMine',
      level: 1,
      startedAt: 0,
      endsAt: 54,
    });

    s = advance(s, 53, content);
    const reportId = 'r' + String(s.nextId);
    expect(home(s).buildings.metalMine).toBeUndefined();
    s = advance(s, 54, content);
    expect(home(s).buildings.metalMine).toBe(1);
    expect(home(s).queue).toEqual([]);
    expect(s.inbox.filter((r) => r.kind !== 'letter')).toEqual([
      {
        kind: 'buildComplete',
        id: reportId,
        time: 54,
        planetId: 'p1',
        building: 'metalMine',
        level: 1,
      },
    ]);
  });

  it('a mine without energy produces nothing; with a Solar Array it runs at full rate', () => {
    let s = advance(queue(start(), 'metalMine'), 54, content);
    expect(home(s).stocks.metal.ratePerHour).toBe(60);
    s = advance(queue(s, 'solarArray'), 54 + 72, content);
    expect(home(s).buildings.solarArray).toBe(1);
    expect(home(s).stocks.metal.ratePerHour).toBe(60 + 80);
  });

  it('works through the queue one item at a time, timing each item when it starts', () => {
    let s = queue(queue(start(), 'assemblyWorks'), 'assemblyWorks');
    expect(home(s).queue.map((q) => q.startedAt)).toEqual([0, null]);
    const assemblyDone = home(s).queue[0]?.endsAt ?? 0;
    s = advance(s, assemblyDone, content);
    // Assembly Works 2 starts now, with level 1 throughput.
    expect(home(s).queue[0]).toMatchObject({
      building: 'assemblyWorks',
      startedAt: assemblyDone,
      endsAt: assemblyDone + 1923,
    });
  });

  it('queues successive levels at rising cost', () => {
    const s = queue(queue(start(), 'metalMine'), 'metalMine');
    expect(home(s).queue.map((q) => [q.level, q.cost.metal])).toEqual([
      [1, 225],
      [2, 270],
    ]);
  });

  it('limits the queue to 9 + Anchor Station level items', () => {
    let s = start();
    for (let i = 0; i < 10; i++) s = queue(s, 'metalMine');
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
    expect(tryQueue('nope')).toEqual({ ok: false, error: 'unknownBuilding' });
    expect(tryQueue('metalMine', 'p9')).toEqual({ ok: false, error: 'unknownPlanet' });
  });

  it('states what the next level changes: output, energy, payback, storage, speed, fields', () => {
    const s = withBuildings({ solarArray: 10, metalMine: 8, assemblyWorks: 1 });
    const p = home(s);
    const mine = buildingOutcome(s, p, 'metalMine', content);
    expect(mine.rateAfter.metal).toBeGreaterThan(mine.rateBefore.metal);
    expect(mine.paybackHours).toBeGreaterThan(0);
    // 20 levels built, and the next takes one more field.
    expect(mine.fieldsLeftAfter).toBe(planetEconomy(s, p, content).fieldsTotal - 21);
    const depot = buildingOutcome(s, p, 'metalDepot', content);
    expect(depot.capacityAfter.metal).toBeGreaterThan(depot.capacityBefore.metal);
    expect(depot.paybackHours).toBeNull();
    // Charter Assembly Works 1 to 2 increases throughput from 1,600 to 2,600.
    expect(buildingOutcome(s, p, 'assemblyWorks', content).fasterPercent).toBe(38);
    // Without energy to spare, a mine level can deepen the shortfall.
    const short = withBuildings({ metalMine: 12 });
    const deeper = buildingOutcome(short, home(short), 'metalMine', content);
    expect(deeper.energyFactorAfter).toBeLessThanOrEqual(deeper.energyFactorBefore);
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

  it('lets a field-adding building be queued when every field is taken', () => {
    const terraformer = content.buildingsById.terraformer;
    if (!terraformer) throw new Error('missing terraformer');
    const tiny: Content = {
      ...content,
      planets: { ...content.planets, homeworld: { ...content.planets.homeworld, fields: 2 } },
      buildingsById: {
        ...content.buildingsById,
        terraformer: { ...terraformer, requires: { buildings: {}, research: {} } },
      },
    };
    let s = queue(newGame(1, tiny), 'metalMine');
    s = must(s, { type: 'queueBuilding', planetId: 'p1', building: 'terraformer' }, tiny);
    expect(home(s).queue.map((q) => q.building)).toEqual(['metalMine', 'terraformer']);
    // Full again, and past full: the Terraformer may still follow, nothing else may.
    s = must(s, { type: 'queueBuilding', planetId: 'p1', building: 'terraformer' }, tiny);
    expect(
      applyCommand(s, { type: 'queueBuilding', planetId: 'p1', building: 'solarArray' }, tiny),
    ).toEqual({ ok: false, error: 'noFreeFields' });
  });

  it('refunds 100% before work starts and 50% after, then starts the next item', () => {
    let s = queue(queue(start(), 'crystalMine'), 'metalMine');
    const [active, waiting] = home(s).queue;
    if (!active || !waiting) throw new Error('expected two items');

    s = must(s, { type: 'cancelBuilding', planetId: 'p1', itemId: waiting.id });
    expect(resourcesAt(home(s), 0)).toEqual({ metal: 7335, crystal: 4380, fuel: 1500 });

    s = advance(s, 10, content);
    s = must(s, { type: 'cancelBuilding', planetId: 'p1', itemId: active.id });
    // 165 / 120 paid, 82 / 60 back, plus 10 seconds of base income (0 after rounding down).
    expect(resourcesAt(home(s), 10)).toEqual({ metal: 7417, crystal: 4440, fuel: 1500 });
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
      endsAt: 30 + 54,
    });
    expect(s.events.map((e) => e.time)).toEqual([84]);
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
      cost: { metal: 225, crystal: 75, fuel: 0 },
      seconds: 54,
      blocker: null,
      affordable: true,
      behindUnpaid: false,
      // 14 x 1 x (7 + 1) / 7, rounded down.
      energyDrawn: 16,
      energySupplied: 0,
      fuelBurned: 0,
    });
    // Solar Array 1: 33 x 1 x (7 + 1) / 7 at the homeworld's sun factor of 1.
    expect(options.find((o) => o.building === 'solarArray')).toMatchObject({
      energyDrawn: 0,
      energySupplied: 37,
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
    expect(home(s).queue[0]?.endsAt).toBe(54);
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
    expect(s.inbox.filter((r) => r.kind !== 'letter')).toHaveLength(5);
  });
});

describe('affordableAt', () => {
  it('is the first second a cost can be queued', () => {
    // Anchor Station 2 costs 10,000 / 20,000 / 5,000: more crystal than capacity.
    const s = start();
    const p = home(s);
    expect(affordableAt(p, { metal: 8000, crystal: 0, fuel: 0 }, 0)).toBe(
      Math.ceil((500 * 3600) / 60),
    );
    expect(affordableAt(p, { metal: 100, crystal: 100, fuel: 100 }, 0)).toBe(0);
    expect(affordableAt(p, { metal: 0, crystal: 20_000, fuel: 0 }, 0)).toBeNull();
  });

  it('is the moment an unpaid item starts', () => {
    // Empty stock, base income only: 225 metal at 60/h takes 13,500 s, 75 crystal at 30/h takes 9,000 s.
    const s = queue(peaceful(withBuildings({}, 0)), 'metalMine');
    const item = home(s).queue[0];
    expect(item).toMatchObject({ paid: false, startedAt: null });
    expect(affordableAt(home(s), levelCost(content, 'metalMine', 1), 0)).toBe(13_500);
    expect(home(advance(s, 13_499, content)).queue[0]?.startedAt).toBeNull();
    const started = advance(s, 13_500, content);
    expect(home(started).queue[0]).toMatchObject({ paid: true, startedAt: 13_500 });
    expect(resourcesAt(home(started), 13_500)).toEqual({ metal: 0, crystal: 37, fuel: 56 });
  });
});

describe('unaffordable items in the queue', () => {
  it('can be queued, wait at the head, and hold the items behind them', () => {
    let s = peaceful(withBuildings({}, 0));
    s = queue(s, 'metalMine');
    s = queue(s, 'crystalMine');
    expect(home(s).queue.map((q) => q.paid)).toEqual([false, false]);
    // The second item waits for the first even once it is affordable on its own.
    s = advance(s, 13_500, content);
    expect(home(s).queue.map((q) => q.startedAt !== null)).toEqual([true, false]);
  });

  it('make everything queued after them wait unpaid, so the queue pays in order', () => {
    let s = peaceful(withBuildings({}, 0));
    s = queue(s, 'metalMine');
    const p = cloneState(s);
    for (const st of Object.values(home(p).stocks)) st.amount = 50_000;
    recompute(p, home(p), content);
    // Rich now: the head starts first, then the new item pays.
    expect(home(queue(p, 'solarArray')).queue.map((q) => q.paid)).toEqual([true, true]);
    // Poor: with the head still waiting, a cheap item queued behind it waits too.
    const poor = cloneState(s);
    for (const st of Object.values(home(poor).stocks)) st.amount = 70;
    recompute(poor, home(poor), content);
    expect(home(queue(poor, 'solarArray')).queue.map((q) => q.paid)).toEqual([false, false]);
  });

  it('refund nothing when cancelled before they are paid', () => {
    let s = peaceful(withBuildings({}, 0));
    s = queue(s, 'metalMine');
    const before = resourcesAt(home(s), s.time);
    s = must(s, { type: 'cancelBuilding', planetId: 'p1', itemId: home(s).queue[0]?.id ?? '' });
    expect(resourcesAt(home(s), s.time)).toEqual(before);
    expect(s.events.some((e) => e.kind === 'queueAffordable')).toBe(false);
  });

  it('start at once when a delivery covers them', () => {
    let s = cloneState(queue(peaceful(withBuildings({}, 0)), 'metalMine'));
    const p = home(s);
    p.stocks.metal.amount += 500;
    p.stocks.crystal.amount += 500;
    recompute(s, p, content);
    s = advance(s, s.time, content);
    expect(home(s).queue[0]?.startedAt).toBe(s.time);
  });

  it('do not block the queue when storage is too small: the depot behind them goes first', () => {
    // Anchor Station 2 needs 20,000 crystal; the start depot holds 10,000.
    let s = queue(peaceful(withBuildings({}, 5000)), 'anchorStation');
    s = queue(s, 'anchorStation');
    s = queue(s, 'crystalDepot');
    expect(home(s).queue.map((q) => q.building)).toEqual([
      'crystalDepot',
      'anchorStation',
      'anchorStation',
    ]);
    expect(home(s).queue[0]?.startedAt).toBe(s.time);
    // Levels of one building keep their order.
    expect(
      home(s)
        .queue.slice(1)
        .map((q) => q.level),
    ).toEqual([2, 3]);
  });

  it('spends a shipment above capacity on a previously blocked mine exactly once', () => {
    const s = queue(peaceful(withBuildings({ metalMine: 21 }, 0)), 'metalMine');
    const p = home(s);
    expect(p.stocks.metal.capacity).toBe(10000);
    p.stocks.metal.amount = 10351;
    p.stocks.crystal.amount = 3450;
    recompute(s, p, content);
    const paid = home(advance(s, s.time, content));
    expect(paid.queue[0]).toMatchObject({ paid: true, startedAt: s.time });
    expect(resourcesAt(paid, s.time)).toMatchObject({ metal: 0, crystal: 0 });
  });

  it('stay queued with storage too small, until capacity grows', () => {
    // Anchor Station 2 needs 20,000 crystal; the start depot holds 10,000.
    let s = queue(peaceful(withBuildings({}, 0)), 'anchorStation');
    expect(home(s).queue[0]?.paid).toBe(false);
    expect(s.events.some((e) => e.kind === 'queueAffordable')).toBe(false);
    s = advance(s, 30 * 86_400, content);
    expect(home(s).queue[0]?.startedAt).toBeNull();
  });
});

describe('unaffordable research in the queue', () => {
  const research = (s: GameState, id: string) =>
    must(s, { type: 'queueResearch', planetId: 'p1', research: id });

  it('can be queued, is paid and started once the stock covers it', () => {
    let s = research(peaceful(withBuildings({ researchLab: 1 }, 0)), 'energySystems');
    expect(s.research.queue.map((q) => [q.paid, q.startedAt])).toEqual([[false, null]]);
    const due = s.events.find((e) => e.kind === 'queueAffordable');
    expect(due).toBeDefined();
    s = advance(s, due?.time ?? 0, content);
    expect(s.research.queue[0]).toMatchObject({ paid: true, startedAt: due?.time });
  });

  it('pays in order: research queued behind an unpaid head waits too', () => {
    let s = peaceful(withBuildings({ researchLab: 4 }, 0));
    s = research(s, 'energySystems');
    const p = cloneState(s);
    for (const st of Object.values(home(p).stocks)) st.amount = 900;
    recompute(p, home(p), content);
    // Enough for the head (800 crystal) is not enough for both: the head pays first.
    const after = research(p, 'heatProjection');
    expect(after.research.queue.map((q) => q.paid)).toEqual([true, false]);
    expect(after.research.queue[0]?.startedAt).toBe(after.time);
  });

  it('refunds nothing when cancelled before it is paid', () => {
    let s = research(peaceful(withBuildings({ researchLab: 1 }, 0)), 'energySystems');
    const before = resourcesAt(home(s), s.time);
    s = must(s, { type: 'cancelResearch', itemId: s.research.queue[0]?.id ?? '' });
    expect(resourcesAt(home(s), s.time)).toEqual(before);
    expect(s.events.some((e) => e.kind === 'queueAffordable')).toBe(false);
  });
});

describe('energy research and fusion fuel', () => {
  it('Energy Systems adds 1% Solar Array output per level', () => {
    const base = planetEconomy(
      withBuildings({ solarArray: 10 }),
      home(withBuildings({ solarArray: 10 })),
      content,
    );
    const s = withBuildings({ solarArray: 10 }, 0, { research: { energySystems: 5 } });
    const boosted = planetEconomy(s, home(s), content);
    // Rounded down once: within one of 5% more.
    expect(boosted.energySupply).toBeGreaterThanOrEqual(Math.floor(base.energySupply * 1.05) - 1);
    expect(boosted.energySupply).toBeLessThanOrEqual(Math.floor(base.energySupply * 1.05) + 1);
  });

  it('a Fusion Plant option shows the fuel its next level adds to the burn', () => {
    const s = withBuildings({ fuelRefinery: 5, fusionPlant: 2 }, 100_000, {
      research: { energySystems: 3 },
    });
    const fusion = buildOptions(s, home(s), content).find((o) => o.building === 'fusionPlant');
    expect(fusion?.fuelBurned).toBeGreaterThan(0);
    expect(fusion?.energySupplied).toBeGreaterThan(0);
    const mine = buildOptions(s, home(s), content).find((o) => o.building === 'metalMine');
    expect(mine?.fuelBurned).toBe(0);
  });
});

describe('one payment order per planet', () => {
  const yard = () =>
    peaceful(withBuildings({ shipyard: 2 }, 0, { research: { keelCutting: 2, sensors: 2 } }));
  const order = (s: GameState, count = 1) =>
    must(s, { type: 'orderUnits', planetId: 'p1', unit: 'probe', count });
  const give = (s: GameState, amounts: Partial<Record<'metal' | 'crystal' | 'fuel', number>>) => {
    const c = cloneState(s);
    for (const [r, n] of Object.entries(amounts)) home(c).stocks[r as 'metal'].amount += n;
    recompute(c, home(c), content);
    return advance(c, c.time, content);
  };

  it('shipyard orders the stock does not cover wait unpaid and start once it does', () => {
    let s = order(yard());
    expect(home(s).shipyard[0]).toMatchObject({ paid: false, unitSeconds: null });
    s = give(s, { crystal: 1000 });
    expect(home(s).shipyard[0]?.paid).toBe(true);
    expect(home(s).shipyard[0]?.unitSeconds).not.toBeNull();
    expect(resourcesAt(home(s), s.time).crystal).toBe(0);
  });

  it('pays across queues in the order things were queued', () => {
    let s = queue(yard(), 'metalMine');
    s = order(s);
    // Enough crystal for the probe, but the mine was queued first and still lacks metal.
    s = give(s, { crystal: 1000 });
    expect([home(s).queue[0]?.paid, home(s).shipyard[0]?.paid]).toEqual([false, false]);
    // The mine pays first; what is left no longer covers the probe.
    s = give(s, { metal: 230 });
    expect([home(s).queue[0]?.paid, home(s).shipyard[0]?.paid]).toEqual([true, false]);
    // Once the stock covers it, the probe pays and starts.
    s = give(s, { crystal: 5000 });
    expect(home(s).shipyard[0]?.paid).toBe(true);
  });

  it('an unpaid order refunds nothing when cancelled', () => {
    let s = order(yard(), 3);
    const before = resourcesAt(home(s), s.time);
    s = must(s, { type: 'cancelOrder', planetId: 'p1', orderId: home(s).shipyard[0]?.id ?? '' });
    expect(resourcesAt(home(s), s.time)).toEqual(before);
    expect(s.events.some((e) => e.kind === 'queueAffordable')).toBe(false);
  });
});

describe('fast game speeds', () => {
  it('give x10 and x20 games a construction queue of 20', () => {
    for (const [speed, slots] of [
      ['x1', 10],
      ['x10', 20],
      ['x20', 20],
    ] as const) {
      const s = withBuildings({}, 0, { gameSpeed: speed });
      expect(planetEconomy(s, home(s), content).queueSlots, speed).toBe(slots);
    }
  });
});

describe('admin: game speed', () => {
  it('changes the running game speed with stocks settled at the old rate', () => {
    let s = advance(peaceful(withBuildings({ metalMine: 5 }, 0)), 3600, content);
    const before = resourcesAt(home(s), s.time);
    const rate = planetEconomy(s, home(s), content).ratePerHour.metal;
    s = must(s, { type: 'setGameSpeed', gameSpeed: 'x10' });
    expect(resourcesAt(home(s), s.time)).toEqual(before);
    expect(planetEconomy(s, home(s), content).ratePerHour.metal).toBeGreaterThan(rate * 9);
    expect(applyCommand(s, { type: 'setGameSpeed', gameSpeed: 'x3' }, content)).toEqual({
      ok: false,
      error: 'unknownGameSpeed',
    });
  });
});

describe('last useful upgrade', () => {
  it.each(['calm', 'standard', 'hard', 'brutal'])(
    'allows the last benefit and blocks a redundant upgrade on %s',
    (difficulty) => {
      const cap = difficulty === 'calm' ? 9 : 10;
      const s = withBuildings({ researchLab: 4, sensorArray: 3, tradePort: cap - 1 }, 10000, {
        difficulty,
        research: { sensors: 10 },
      });
      const p = home(s);
      expect(queueBlocker(s, p, 'tradePort', content)).toBeNull();
      expect(queueBlocker(s, p, 'sensorArray', content)).toBeNull();
      expect(researchBlocker(s, p, 'sensors', content)).toBeNull();
      p.buildings.tradePort = cap;
      p.buildings.sensorArray = 4;
      s.research.levels.sensors = 11;
      expect(queueBlocker(s, p, 'tradePort', content)).toBe('maxLevel');
      expect(queueBlocker(s, p, 'sensorArray', content)).toBe('maxLevel');
      expect(researchBlocker(s, p, 'sensors', content)).toBe('maxLevel');
    },
  );
});

it.each([
  ['calm', 142, 10014],
  ['standard', 177, 12518],
  ['hard', 177, 12518],
  ['brutal', 203, 14395],
] as const)(
  'runs the starter queue at %s speed with the advertised durations',
  (difficulty, first, last) => {
    let state = newGame(251, content, { difficulty });
    const starters = ['solarArray', 'metalMine', 'crystalMine'];
    let forecast = 0;
    for (const id of [
      ...starters,
      ...starters,
      'solarArray',
      'fuelRefinery',
      'assemblyWorks',
      'assemblyWorks',
    ]) {
      const option = buildOptions(state, home(state), content).find((o) => o.building === id);
      expect(option?.affordable).toBe(true);
      forecast += option?.seconds ?? 0;
      state = queue(state, id);
    }
    expect(forecast).toBe(last);
    const done = advance(state, last, content);
    const builds = done.inbox.filter((r) => r.kind === 'buildComplete');
    expect(builds[2]?.time).toBe(first);
    expect(builds[9]?.time).toBe(last);
    expect(done).toEqual(advance(advance(state, first, content), last, content));
  },
);

it('limits starter parts to the charter world and consumes them even if the mine is dismantled', () => {
  const fresh = start();
  expect(
    buildOptions(fresh, { ...home(fresh), homeworld: false }, content).find(
      (o) => o.building === 'metalMine',
    )?.seconds,
  ).toBe(216);
  const done = advance(queue(fresh, 'metalMine'), 54, content);
  const stripped = must(done, {
    type: 'disassembleBuilding',
    planetId: 'p1',
    building: 'metalMine',
    level: 1,
  });
  expect(
    buildOptions(stripped, home(stripped), content).find((o) => o.building === 'metalMine')
      ?.seconds,
  ).toBe(1080);
  expect(home(queue(fresh, 'assemblyWorks')).queue[0]?.endsAt).toBe(1620);
});
