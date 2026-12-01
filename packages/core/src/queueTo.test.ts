import { describe, expect, it } from 'vitest';
import { applyCommand, queueToPlan } from './commands';
import { planetEconomy } from './economy';
import { content, home, must, peaceful, withBuildings } from './testing';

describe('queueing to a level', () => {
  it('places as many levels as there are free slots and says why the rest wait', () => {
    const s = peaceful(withBuildings({ metalMine: 3 }));
    const slots = planetEconomy(s, home(s), content).queueSlots;
    const command = {
      type: 'queueBuildingTo' as const,
      planetId: 'p1',
      building: 'metalMine',
      level: 3 + slots + 4,
    };
    const plan = queueToPlan(s, command, content);
    expect(plan).toMatchObject({ wanted: slots + 4, placed: slots, stoppedBy: 'queueFull' });
    const after = must(s, command);
    expect(home(after).queue.map((q) => q.level)).toEqual(
      Array.from({ length: slots }, (_, i) => 4 + i),
    );
  });

  it('places all when they fit, and refuses a level already reached', () => {
    const s = peaceful(withBuildings({ metalMine: 3 }));
    const to5 = must(s, {
      type: 'queueBuildingTo',
      planetId: 'p1',
      building: 'metalMine',
      level: 5,
    });
    expect(home(to5).queue.map((q) => q.level)).toEqual([4, 5]);
    expect(
      applyCommand(
        s,
        { type: 'queueBuildingTo', planetId: 'p1', building: 'metalMine', level: 3 },
        content,
      ),
    ).toEqual({ ok: false, error: 'invalidCount' });
  });

  it('works for research, within the research queue', () => {
    const s = peaceful(withBuildings({ researchLab: 2 }));
    const plan = queueToPlan(
      s,
      { type: 'queueResearchTo', planetId: 'p1', research: 'energySystems', level: 20 },
      content,
    );
    expect(plan.placed).toBe(content.economy.researchQueueSlots);
    expect(plan.stoppedBy).toBe('researchQueueFull');
  });
});
