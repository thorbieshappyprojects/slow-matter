import { describe, expect, it } from 'vitest';
import { recompute } from './economy';
import { content, home, peaceful, withBuildings } from './testing';
import { storageForecast } from './views';

describe('storage forecast', () => {
  it('rises at the current rate and stops at 100 percent, with the time to full', () => {
    const s = peaceful(withBuildings({ metalMine: 10, solarArray: 12 }, 0));
    const p = home(s);
    recompute(s, p, content);
    const f = storageForecast(s, p, 24);
    expect(f.hours).toHaveLength(25);
    expect(f.percent.metal[0]).toBe(0);
    const metal = f.percent.metal;
    for (let i = 1; i < metal.length; i++)
      expect(metal[i]).toBeGreaterThanOrEqual(metal[i - 1] ?? 0);
    expect(Math.max(...metal)).toBeLessThanOrEqual(100);
    const stock = p.stocks.metal;
    expect(f.fullIn.metal).toBe(Math.ceil((stock.capacity * 3600) / stock.ratePerHour));
  });
});
