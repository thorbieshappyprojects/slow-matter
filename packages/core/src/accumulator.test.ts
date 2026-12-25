import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { cloneState } from './clone';
import { planetEconomy, recompute, settle } from './economy';
import { content, home, peaceful, withBuildings } from './testing';

const HOUR = 3600;

describe('the Accumulator', () => {
  it('charges from surplus, covers a shortfall in full, and runs empty on time', () => {
    const s = cloneState(peaceful(withBuildings({ solarArray: 10, metalMine: 5, accumulator: 2 })));
    const p = home(s);
    settle(p, s.time);
    recompute(s, p, content);
    const econ = planetEconomy(s, p, content);
    expect(econ.energyStorage).toBe(1_690);
    expect(econ.energySupply).toBeGreaterThan(econ.energyDemand);
    // Charge it to full, then take the arrays away: the mine keeps its full output.
    let t = advance(s, s.time + 48 * HOUR, content);
    expect(planetEconomy(t, home(t), content).energyStored).toBe(1_690);
    const q = home(t);
    settle(q, t.time);
    q.buildings.solarArray = 0;
    recompute(t, q, content);
    const covered = planetEconomy(t, q, content);
    expect(covered.storeCovering).toBe(true);
    expect(covered.energyFactorPermille).toBe(1000);
    const empty = t.events.find((e) => e.kind === 'energyStoreEmpty');
    expect(empty).toBeDefined();
    t = advance(t, (empty?.time ?? 0) + 1, content);
    const after = planetEconomy(t, home(t), content);
    expect(after.energyStored).toBe(0);
    expect(after.energyFactorPermille).toBeLessThan(1000);
  });
});
