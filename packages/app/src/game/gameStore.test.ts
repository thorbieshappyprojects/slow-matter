import { describe, expect, it } from 'vitest';
import { loadContent } from '@slow-matter/content';
import { HOMEWORLD_ID, newGame, resourcesAt, type GameState } from '@slow-matter/core';
import { catchUp } from './clock';
import { GameStore } from './gameStore';
import { MemoryStorage, StorageSaveStore } from './saveStore';

const content = loadContent();
const HOUR = 3_600_000;

function setup(storage = new MemoryStorage()) {
  const clock = { now: 1_000_000 };
  const store = new GameStore(
    content,
    new StorageSaveStore(storage),
    () => clock.now,
    () => 7,
  );
  return { clock, store, storage };
}

const stateOf = (store: GameStore): GameState => {
  const state = store.getSnapshot().state;
  if (!state) throw new Error('no game');
  return state;
};
const metal = (store: GameStore) => {
  const s = stateOf(store);
  const p = s.planets[HOMEWORLD_ID];
  if (!p) throw new Error('no homeworld');
  return resourcesAt(p, s.time).metal;
};

describe('wall clock to game time', () => {
  const state = newGame(1, content);

  it('advances by whole seconds and keeps the remainder', () => {
    const next = catchUp({ state, anchor: 0 }, 2_500, content);
    expect(next.state.time).toBe(2);
    expect(next.anchor).toBe(2_000);
  });

  it('adds nothing when the clock moves backwards', () => {
    const next = catchUp({ state, anchor: 10_000 }, 4_000, content);
    expect(next).toEqual({ state, anchor: 4_000 });
  });

  it('adds nothing while paused', () => {
    const paused = { ...state, settings: { ...state.settings, paused: true } };
    expect(catchUp({ state: paused, anchor: 0 }, 10 * HOUR, content)).toEqual({
      state: paused,
      anchor: 10 * HOUR,
    });
  });
});

describe('game store', () => {
  it('starts with no game when there is no save', () => {
    const { store } = setup();
    store.start();
    expect(store.getSnapshot()).toEqual({
      state: null,
      loadError: null,
      planetId: 'p1',
      saveFailed: false,
      savedAt: null,
      away: null,
    });
  });

  it('keeps playing while closed: a reopened game catches up on the time away', () => {
    const { clock, store, storage } = setup();
    store.newGame({});
    clock.now += 2 * HOUR;
    const reopened = setup(storage);
    reopened.clock.now = clock.now;
    reopened.store.start();
    expect(stateOf(reopened.store).time).toBe(7200);
    expect(metal(reopened.store)).toBe(2500 + 120);
  });

  it('freezes while paused, closed or not, and unpausing does not count the paused time', () => {
    const { clock, store, storage } = setup();
    store.newGame({});
    clock.now += HOUR;
    expect(store.dispatch({ type: 'pause' })).toBeNull();
    clock.now += 5 * HOUR;
    store.tick();
    expect(stateOf(store).time).toBe(3600);

    // Closed for a day while paused.
    const reopened = setup(storage);
    reopened.clock.now = clock.now + 24 * HOUR;
    reopened.store.start();
    expect(stateOf(reopened.store).time).toBe(3600);
    expect(
      reopened.store.dispatch({
        type: 'queueBuilding',
        planetId: HOMEWORLD_ID,
        building: 'metalMine',
      }),
    ).toBe('paused');

    expect(reopened.store.dispatch({ type: 'unpause' })).toBeNull();
    reopened.clock.now += 1000;
    reopened.store.tick();
    expect(stateOf(reopened.store).time).toBe(3601);
  });

  it('opens with a summary of the time away, after long enough', () => {
    const { clock, store, storage } = setup();
    store.newGame({});
    store.dispatch({ type: 'queueBuilding', planetId: HOMEWORLD_ID, building: 'metalMine' });
    store.persist();
    // A short absence: no summary.
    const brief = setup(storage);
    brief.clock.now = clock.now + 2 * 60_000;
    brief.store.start();
    expect(brief.store.getSnapshot().away).toBeNull();
    // Two hours: the build completed and the stock grew.
    const later = setup(storage);
    later.clock.now = clock.now + 2 * HOUR;
    later.store.start();
    const away = later.store.getSnapshot().away;
    const home = away?.planets.find((p) => p.planetId === HOMEWORLD_ID);
    expect(home?.reports.some((r) => r.kind === 'buildComplete')).toBe(true);
    expect(home?.gained.metal).toBeGreaterThan(0);
    later.store.dismissAway();
    expect(later.store.getSnapshot().away).toBeNull();
  });

  it('summarises a long time in the background too', () => {
    const { clock, store } = setup();
    store.newGame({});
    store.leave();
    clock.now += HOUR;
    store.comeBack();
    expect(store.getSnapshot().away?.to).toBe(3600);
  });

  it('fast-forwards by moving the clock, and not while paused', () => {
    const { store } = setup();
    store.newGame({});
    store.fastForward(60_000);
    expect(stateOf(store).time).toBe(60);
    store.dispatch({ type: 'pause' });
    store.fastForward(60_000);
    expect(stateOf(store).time).toBe(60);
  });

  it('brings the game to now before a command and saves after it', () => {
    const { clock, store, storage } = setup();
    store.newGame({});
    clock.now += 90_500;
    expect(
      store.dispatch({ type: 'queueBuilding', planetId: HOMEWORLD_ID, building: 'metalMine' }),
    ).toBeNull();
    const saved = new StorageSaveStore(storage).load() ?? '';
    expect(JSON.parse(saved)).toMatchObject({ state: { time: 90 }, wall: { anchor: 1_090_000 } });
  });

  it('returns the error code for a refused command and changes nothing', () => {
    const { store } = setup();
    store.newGame({});
    const before = stateOf(store);
    expect(
      store.dispatch({ type: 'queueBuilding', planetId: HOMEWORLD_ID, building: 'shipyard' }),
    ).toBe('requirementsNotMet');
    expect(stateOf(store)).toBe(before);
  });

  it('falls back to the backup when the save is unreadable, and reports when both are', () => {
    const storage = new MemoryStorage();
    const { store } = setup(storage);
    store.newGame({});
    store.dispatch({ type: 'queueBuilding', planetId: HOMEWORLD_ID, building: 'metalMine' });
    storage.setItem('slow-matter.save', '{broken');
    const reopened = setup(storage);
    reopened.store.start();
    expect(stateOf(reopened.store).planets[HOMEWORLD_ID]?.queue).toEqual([]);

    storage.setItem('slow-matter.save.bak', 'also broken');
    const again = setup(storage);
    again.store.start();
    expect(again.store.getSnapshot()).toMatchObject({ state: null, loadError: 'not valid JSON' });
  });

  it('imports an exported save, and accepts a CLI save without wall bookkeeping', () => {
    const a = setup();
    a.store.newGame({ difficulty: 'hard' });
    const exported = a.store.exportSave();
    const b = setup();
    b.store.importSave(exported);
    expect(stateOf(b.store)).toStrictEqual(stateOf(a.store));

    const cli = JSON.stringify({ format: 'slow-matter-save', state: newGame(3, content) });
    b.store.importSave(cli);
    expect(stateOf(b.store).seed).toBe(3);
    expect(() => {
      b.store.importSave('nope');
    }).toThrow('not valid JSON');
  });

  it('reports a failed save without losing the game', () => {
    const failing = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
    };
    const store = new GameStore(
      content,
      new StorageSaveStore(failing),
      () => 0,
      () => 1,
    );
    store.newGame({});
    expect(store.getSnapshot()).toMatchObject({ saveFailed: true });
    expect(store.getSnapshot().state).not.toBeNull();
  });

  it('selects only planets that exist, and a new game goes back to the homeworld', () => {
    const { store } = setup();
    store.newGame({});
    store.selectPlanet('p7');
    expect(store.getSnapshot().planetId).toBe('p1');
    const imported = JSON.parse(store.exportSave()) as {
      state: { planets: Record<string, { id: string; homeworld: boolean }> };
    };
    const home = imported.state.planets.p1;
    if (!home) throw new Error('no homeworld');
    imported.state.planets.p2 = { ...home, id: 'p2', homeworld: false };
    store.importSave(JSON.stringify(imported));
    store.selectPlanet('p2');
    expect(store.getSnapshot().planetId).toBe('p2');
    store.newGame({});
    expect(store.getSnapshot().planetId).toBe('p1');
  });
});

describe('game time to real time', () => {
  function timed(storage = new MemoryStorage()) {
    const clock = { now: 1_000_000 };
    const store = new GameStore(
      content,
      new StorageSaveStore(storage),
      () => clock.now,
      () => 7,
      {
        now: () => clock.now,
        rate: () => 1,
      },
    );
    return { clock, store, storage };
  }

  it('puts events before and after a pause at the real times they happened', () => {
    const { clock, store, storage } = timed();
    store.newGame({ difficulty: 'standard' });
    clock.now += 2 * HOUR;
    store.dispatch({ type: 'pause' });
    clock.now += 24 * HOUR;
    store.dispatch({ type: 'unpause' });
    clock.now += HOUR;
    store.tick();
    expect(stateOf(store).time).toBe(3 * 3600);
    expect(store.realTimeOf(3600)).toBe(1_000_000 + HOUR);
    expect(store.realTimeOf(3 * 3600)).toBe(1_000_000 + 27 * HOUR);

    // The timeline travels with the save.
    store.persist();
    const again = new GameStore(
      content,
      new StorageSaveStore(storage),
      () => clock.now,
      () => 7,
      {
        now: () => clock.now,
        rate: () => 1,
      },
    );
    again.start();
    expect(again.realTimeOf(3600)).toBe(1_000_000 + HOUR);
    expect(again.realTimeOf(3 * 3600)).toBe(1_000_000 + 27 * HOUR);
  });

  it('starts a timeline from the anchor of an older save', () => {
    const storage = new MemoryStorage();
    const state = newGame(1, content);
    storage.setItem(
      'slow-matter.save',
      JSON.stringify({ format: 'slow-matter-save', state, wall: { anchor: 1_000_000 } }),
    );
    const { store } = timed(storage);
    store.start();
    expect(store.realTimeOf(0)).toBe(1_000_000);
    expect(store.realTimeOf(3600)).toBe(1_000_000 + HOUR);
  });
});
