import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { cloneState } from './clone';
import { resourcesAt } from './economy';
import { schedule } from './events';
import { alertsAhead, alertSteps, forecast, type Alert } from './forecast';
import { newGame } from './newGame';
import { content, deepFreeze, home, must, peaceful, queue } from './testing';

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

it('finishes simultaneous events together and keeps report, full and idle order at the horizon', () => {
  const s = queue(peaceful(newGame(4, content)), 'metalMine');
  const end = home(s).queue[0]?.endsAt;
  if (!end) throw new Error('expected work');
  schedule(s, { kind: 'convoyArrive', time: end });
  const stock = home(s).stocks.crystal;
  stock.amount = stock.capacity - end;
  stock.ratePerHour = 3600;
  deepFreeze(s);
  const steps = alertSteps(s, end, content);
  expect(steps.next().done).toBe(false);
  const last = steps.next();
  if (!last.done) throw new Error('split simultaneous events');
  const reports = forecast(s, end, content).map((event) => ({ kind: 'report', ...event }));
  expect(reports.map((a) => a.report.kind)).toContain('convoyArrived');
  expect(last.value).toEqual([
    ...reports,
    { kind: 'full', time: end, planetId: 'p1', resource: 'crystal' },
    { kind: 'idle', time: end, planetId: 'p1', queue: 'build' },
  ]);
  expect(alertsAhead(s, end - 1, content)).toEqual([]);
});

it('shares untouched state between events and isolates later commands and completions', () => {
  const start = deepFreeze(queue(peaceful(newGame(4, content)), 'metalMine'));
  const time = home(start).queue[0]?.endsAt;
  if (!time) throw new Error('expected work');
  const trial = advance(start, time - 1, content);
  expect(trial.planets).not.toBe(start.planets);
  expect(trial.events).not.toBe(start.events);
  const tick = deepFreeze(advance(start, time - 1, content, 'snapshot'));
  expect(tick).toEqual(trial);
  expect(tick.time).toBe(time - 1);
  expect(tick.planets).toBe(start.planets);
  expect(tick.events).toBe(start.events);
  expect(tick.inbox).toBe(start.inbox);
  expect(home(queue(tick, 'metalMine')).queue).toHaveLength(2);
  expect(advance(tick, time, content, 'snapshot')).toEqual(advance(start, time, content));
  expect(home(tick).queue).toHaveLength(1);
  expect(start.time).toBe(0);
});

it('matches a full simulation across a fortnight without mutating the saved campaign', () => {
  const s = deepFreeze(queue(newGame(5, content), 'metalMine'));
  const reports = alertsAhead(s, 14 * DAY, content).filter((a) => a.kind === 'report');
  expect(reports).toEqual(
    forecast(s, 14 * DAY, content).map((event) => ({ kind: 'report', ...event })),
  );
});
