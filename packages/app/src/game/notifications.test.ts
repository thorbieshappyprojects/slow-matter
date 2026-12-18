import { describe, expect, it, vi } from 'vitest';
import { loadContent } from '@slow-matter/content';
import { applyCommand, newGame, type GameState } from '@slow-matter/core';
import { GameStore } from './gameStore';
import { MemoryStorage, StorageSaveStore } from './saveStore';
import {
  LIMIT,
  NotificationScheduler,
  forecastNotifications,
  planNotifications,
  type Scheduled,
} from './notifications';

const content = loadContent();
const ANCHOR = 5_000_000;

function building(): GameState {
  const s = newGame(3, content);
  const r = applyCommand(
    s,
    { type: 'queueBuilding', planetId: 'p1', building: 'metalMine' },
    content,
  );
  if (!r.ok) throw new Error(r.error);
  return r.state;
}

describe('phone notifications', () => {
  it('are planned at wall times from the anchor, under the limit, in time order', () => {
    const s = building();
    const list = planNotifications(s, ANCHOR, content, ANCHOR);
    expect(list.length).toBeGreaterThan(0);
    expect(list.length).toBeLessThanOrEqual(LIMIT);
    const idle = list.find((n) => n.title === 'Build queue empty');
    const end = s.planets.p1?.queue[0]?.endsAt;
    if (!idle || end == null) throw new Error('no idle notice');
    expect(idle.at).toBe(ANCHOR + (end - s.time) * 1000);
    expect(list.map((n) => n.at)).toEqual([...list.map((n) => n.at)].sort((a, b) => a - b));
    expect(new Set(list.map((n) => n.id)).size).toBe(list.length);
    for (const n of list) expect(n.body).not.toMatch(/!|\{/);
  });

  it('take in the other games, named, with warnings first', () => {
    const s = building();
    const other = forecastNotifications(building(), ANCHOR, content, ANCHOR, 'Game 2');
    expect(other.length).toBeGreaterThan(0);
    expect(other.every((n) => n.title.startsWith('Game 2: '))).toBe(true);
    const warning = { time: ANCHOR + 3_600_000, hostile: true, title: 'Game 3: Raid', body: '' };
    const list = planNotifications(s, ANCHOR, content, ANCHOR, [...other, warning]);
    expect(list.some((n) => n.title.startsWith('Game 2: '))).toBe(true);
    expect(list.some((n) => n.title === 'Game 3: Raid')).toBe(true);
    expect(new Set(list.map((n) => n.id)).size).toBe(list.length);
    // Gone by: not scheduled.
    const past = { ...warning, time: ANCHOR - 1 };
    expect(
      planNotifications(s, ANCHOR, content, ANCHOR, [past]).some((n) => n.at === past.time),
    ).toBe(false);
  });

  it('are none while paused', () => {
    const s = building();
    const r = applyCommand(s, { type: 'pause' }, content);
    if (!r.ok) throw new Error(r.error);
    expect(planNotifications(r.state, ANCHOR, content, ANCHOR)).toEqual([]);
  });

  it('follow every save, settled after a command and at once when leaving', async () => {
    vi.useFakeTimers();
    const replaced: Scheduled[][] = [];
    const clock = { now: ANCHOR };
    const store = new GameStore(
      content,
      new StorageSaveStore(new MemoryStorage()),
      () => clock.now,
      () => 3,
    );
    let on = true;
    const scheduler = new NotificationScheduler(
      { replace: (list) => (replaced.push([...list]), Promise.resolve()) },
      content,
      () => store.current(),
      () => on,
      () => clock.now,
      2000,
    );
    store.onSaved((_, leaving) => {
      scheduler.saved(leaving);
    });
    store.newGame({});
    store.dispatch({ type: 'queueBuilding', planetId: 'p1', building: 'metalMine' });
    await vi.runAllTimersAsync();
    expect(replaced).toHaveLength(1);
    expect(replaced[0]?.length).toBeGreaterThan(0);
    store.leave();
    await scheduler.run();
    expect(replaced.length).toBeGreaterThanOrEqual(2);
    on = false;
    await scheduler.run();
    expect(replaced.at(-1)).toEqual([]);
    vi.useRealTimers();
  });
});

it('clears queued reminders if alerts were disabled during scheduling', async () => {
  let enabled = true;
  const state = building();
  const replaced: Scheduled[][] = [];
  const scheduler = new NotificationScheduler(
    {
      replace(list) {
        replaced.push([...list]);
        return Promise.resolve();
      },
    },
    content,
    () => ({ state, anchor: ANCHOR }),
    () => enabled,
    () => ANCHOR,
  );
  const pending = scheduler.run();
  enabled = false;
  await pending;
  expect(replaced).toEqual([[]]);
});
