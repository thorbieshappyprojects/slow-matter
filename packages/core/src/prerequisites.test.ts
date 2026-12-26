import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand } from './commands';
import { cloneState } from './clone';
import { recompute, resourcesAt } from './economy';
import { researchBlocker } from './research';
import { canPayFirst, queueMoves } from './reorder';
import { decodeSave, encodeSave, SaveError } from './save';
import type { GameState } from './state';
import { content, home, must, peaceful, queue, withBuildings } from './testing';

const study = (s: GameState, research: string) =>
  must(s, { type: 'queueResearch', planetId: 'p1', research });
const lab = () =>
  peaceful(
    withBuildings({ researchLab: 2, solarArray: 5, crystalDepot: 2 }, 50000, {
      research: { keelCutting: 3, sensors: 2 },
    }),
  );
const restore = (state: GameState) =>
  decodeSave(encodeSave({ format: 'slow-matter-save', state })).state;

describe('local prerequisite queues', () => {
  it.each([true, false])(
    'keeps a damaged prerequisite repairable across reloads (paid %s)',
    (paid) => {
      const base = peaceful(withBuildings({ metalDepot: 2, solarArray: 5 }, 5000));
      const busy = queue(base, 'metalMine');
      if (!paid) home(busy).stocks.crystal.amount = 0;
      const s = queue(busy, 'coldVault');
      const p = home(s);
      expect(p.queue[1]?.paid).toBe(paid);
      // A raid knocked out one depot level while the mine was still building.
      p.buildings.metalDepot = 1;
      recompute(s, p, content);
      const repaired = restore(queue(restore(s), 'metalDepot'));
      const afterMine = advance(repaired, p.queue[0]?.endsAt ?? 0, content);
      const vault = home(afterMine).queue.find((q) => q.building === 'coldVault');
      expect(vault?.startedAt).toBeNull();
      expect(home(advance(restore(afterMine), 7 * 86400, content)).buildings.coldVault).toBe(1);
    },
  );

  it('starts Outpost Logistics only after both Drive 4 and Lab 3 finish, including offline', () => {
    const base = study(queue(lab(), 'researchLab'), 'keelCutting');
    const stock = resourcesAt(home(base), 0);
    const s = study(base, 'anchorTheory');
    expect(resourcesAt(home(s), 0)).toEqual(stock);
    const drive = s.research.queue[0],
      job = s.research.queue[1],
      building = home(s).queue[0];
    if (!drive?.endsAt || !building?.endsAt || !job) throw Error('missing orders');
    expect(job).toMatchObject({ paid: false, startedAt: null });
    expect(canPayFirst(s, 'research', undefined, job.id, content)).toBe(false);
    expect(
      applyCommand(s, { type: 'payFirst', queue: 'research', itemId: job.id }, content).ok,
    ).toBe(false);
    expect(
      applyCommand(s, { type: 'cancelBuilding', planetId: 'p1', itemId: building.id }, content),
    ).toMatchObject({ error: 'orderRequired' });
    expect(applyCommand(s, { type: 'cancelResearch', itemId: drive.id }, content)).toMatchObject({
      error: 'orderRequired',
    });
    const start = Math.max(drive.endsAt, building.endsAt);
    const before = advance(s, start - 1, content);
    expect(before.research.queue.find((q) => q.id === job.id)).toMatchObject({
      paid: false,
      startedAt: null,
    });
    const ready = advance(restore(before), start, content);
    expect(ready.research.queue[0]).toMatchObject({ id: job.id, startedAt: start, paid: true });
    const end = advance(ready, 86400, content);
    expect(end.research.levels.anchorTheory).toBe(1);
    expect(end).toEqual(advance(s, 86400, content));
  });
  it('rejects missing prerequisites, including research promised at another lab', () => {
    const s = study(queue(lab(), 'researchLab'), 'keelCutting');
    const p = { ...home(s), buildings: { researchLab: 3 }, id: 'p2', homeworld: false, queue: [] };
    s.planets.p2 = p;
    expect(researchBlocker(s, p, 'anchorTheory', content)).toBe('requirementsNotMet');
    s.research.levels.sensors = 1;
    expect(researchBlocker(s, home(s), 'anchorTheory', content)).toBe('requirementsNotMet');
    const more = study(s, 'sensors');
    expect(researchBlocker(more, home(more), 'anchorTheory', content)).toBeNull();
    const after = advance(more, 86400, content);
    expect(researchBlocker(after, after.planets.p2 ?? p, 'anchorTheory', content)).toBeNull();
  });
  it('guards moving either side, bulk queues, cancellation and Pay first', () => {
    const s = queue(
      must(queue(lab(), 'metalMine'), {
        type: 'queueBuildingTo',
        planetId: 'p1',
        building: 'assemblyWorks',
        level: 2,
      }),
      'shipyard',
    );
    const yard = home(s).queue[3],
      works = home(s).queue[2];
    if (!yard || !works) throw Error('missing orders');
    expect(queueMoves(s, 'building', 'p1', yard.id, content).up).toBe(false);
    for (const [itemId, to] of [
      [yard.id, 'top'],
      [yard.id, 'up'],
      [works.id, 'down'],
    ] as const)
      expect(
        applyCommand(
          s,
          { type: 'moveQueueItem', queue: 'building', planetId: 'p1', itemId, to },
          content,
        ),
      ).toMatchObject({ error: 'orderRequired' });
    expect(
      applyCommand(
        s,
        { type: 'payFirst', queue: 'building', planetId: 'p1', itemId: yard.id },
        content,
      ).ok,
    ).toBe(false);
    const dropped = must(s, { type: 'cancelBuilding', planetId: 'p1', itemId: yard.id });
    expect(
      must(dropped, { type: 'cancelBuilding', planetId: 'p1', itemId: works.id }),
    ).toBeDefined();
    expect(home(advance(s, 86400, content)).buildings.shipyard).toBe(1);
  });
  it('rejects cross-queue cycles and starts buildings when research finishes', () => {
    const base = peaceful(
      withBuildings({ solarArray: 5, fuelRefinery: 5 }, 50000, { research: { energySystems: 2 } }),
    );
    const s = queue(
      study(queue(queue(base, 'metalMine'), 'researchLab'), 'energySystems'),
      'fusionPlant',
    );
    const fusion = home(s).queue[2];
    if (!fusion) throw Error('missing plant');
    expect(
      applyCommand(
        s,
        { type: 'moveQueueItem', queue: 'building', planetId: 'p1', itemId: fusion.id, to: 'up' },
        content,
      ),
    ).toMatchObject({ error: 'orderRequired' });
    const result = advance(restore(s), 86400, content);
    expect(
      result.inbox
        .filter((r) => r.kind === 'buildComplete' || r.kind === 'researchComplete')
        .map((r) => (r.kind === 'buildComplete' ? r.building : r.research)),
    ).toEqual(['metalMine', 'researchLab', 'energySystems', 'fusionPlant']);
  });
  it('never skips an unaffordable drive to start its dependent research', () => {
    const s = lab();
    home(s).buildings.researchLab = 3;
    home(s).stocks.crystal.amount = 2000;
    home(s).stocks.crystal.capacity = 10000;
    home(s).buildings.crystalDepot = 0;
    const pending = study(study(s, 'keelCutting'), 'anchorTheory');
    expect(pending.research.queue.map((q) => q.paid)).toEqual([false, false]);
    expect(advance(pending, 3600, content).research.queue.every((q) => q.startedAt === null)).toBe(
      true,
    );
    const other = cloneState(pending);
    other.research.queue.reverse();
    expect(() => restore(other)).toThrow(SaveError);
    const forged = cloneState(pending);
    const job = forged.research.queue[1];
    if (!job) throw Error('missing order');
    job.paid = true;
    expect(() => restore(forged)).toThrow(SaveError);
    expect(advance(other, 3600, content).research.levels.anchorTheory).toBeUndefined();
  });
});
