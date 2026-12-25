import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { cloneState } from './clone';
import { content, home, must, peaceful, withBuildings } from './testing';

describe('test mode: instant, free building', () => {
  it('builds, researches and orders without cost, in seconds', () => {
    let s = must(cloneState(peaceful(withBuildings({ researchLab: 1, shipyard: 2 }, 0))), {
      type: 'setTestInstant',
      on: true,
    });
    s = must(s, { type: 'queueBuilding', planetId: 'p1', building: 'metalMine' });
    s = must(s, { type: 'queueResearch', planetId: 'p1', research: 'energySystems' });
    expect(home(s).queue[0]?.paid).toBe(true);
    expect(s.research.queue[0]?.paid).toBe(true);
    const level = home(s).buildings.metalMine ?? 0;
    s = advance(s, s.time + 60, content);
    expect(home(s).buildings.metalMine).toBe(level + 1);
    expect(s.research.levels.energySystems).toBe(1);
    const off = must(s, { type: 'setTestInstant', on: false });
    expect(off.settings.testInstant).toBeUndefined();
  });
});
