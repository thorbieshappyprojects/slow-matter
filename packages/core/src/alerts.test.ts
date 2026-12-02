import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { cloneState } from './clone';
import { resourcesAt } from './economy';
import { alertsAhead, type Alert } from './forecast';
import { newGame } from './newGame';
import { content, home, must, peaceful } from './testing';

const DAY = 86_400;

describe('alerts ahead', () => {
  it('tells when the build queue runs empty, once, at the last completion', () => {
    let s = peaceful(newGame(4, content));
    s = must(s, { type: 'queueBuilding', planetId: 'p1', building: 'metalMine' });
    s = must(s, { type: 'queueBuilding', planetId: 'p1', building: 'metalMine' });
    expect(home(s).queue).toHaveLength(2);
    const alerts = alertsAhead(s, 2 * DAY, content);
    const built = alerts.filter((a) => a.kind === 'report' && a.report.kind === 'buildComplete');
    expect(built).toHaveLength(2);
    const last = built[1]?.time;
    const idle = alerts.filter((a) => a.kind === 'idle');
    expect(idle).toEqual([{ kind: 'idle', time: last, queue: 'build', planetId: 'p1' }]);
  });

  it('tells when a store fills, at the time the stock reaches capacity', () => {
    const s = peaceful(newGame(4, content));
    const full = alertsAhead(s, 14 * DAY, content).filter(
      (a): a is Extract<Alert, { kind: 'full' }> => a.kind === 'full',
    );
    expect(full.length).toBeGreaterThan(0);
    for (const a of full) {
      const later = advance(s, a.time, content);
      const p = later.planets[a.planetId];
      if (!p) throw new Error('no planet');
      expect(resourcesAt(p, a.time)[a.resource]).toBe(p.stocks[a.resource].capacity);
      const before = advance(s, a.time - 1, content).planets[a.planetId];
      if (!before) throw new Error('no planet');
      expect(resourcesAt(before, a.time - 1)[a.resource]).toBeLessThan(
        before.stocks[a.resource].capacity,
      );
    }
  });

  it('says nothing about a store already full, and nothing while paused', () => {
    const s = cloneState(peaceful(newGame(4, content)));
    const stock = home(s).stocks.metal;
    stock.amount = stock.capacity;
    expect(
      alertsAhead(s, 14 * DAY, content).some((a) => a.kind === 'full' && a.resource === 'metal'),
    ).toBe(false);
    s.settings.paused = true;
    expect(alertsAhead(s, 14 * DAY, content)).toEqual([]);
  });
});
