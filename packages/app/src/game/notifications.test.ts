import { describe, expect, it, vi } from 'vitest';
import { loadContent } from '@slow-matter/content';
import { applyCommand, newGame, type GameState } from '@slow-matter/core';
import { GameStore } from './gameStore';
import { MemoryStorage, StorageSaveStore } from './saveStore';
import { LIMIT, NotificationScheduler, planNotifications, type Scheduled } from './notifications';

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
