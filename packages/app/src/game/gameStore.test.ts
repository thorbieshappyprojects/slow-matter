import { describe, expect, it } from 'vitest';
import { loadContent } from '@slow-matter/content';
import { decodeSave, HOMEWORLD_ID, newGame, resourcesAt, type GameState } from '@slow-matter/core';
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

  it('avoids copying the world on an idle app tick', () => {
    const next = catchUp({ state, anchor: 0 }, 1000, content);
    expect(next.state.time).toBe(1);
    expect(next.state.planets).toBe(state.planets);
    expect(next.state.events).toBe(state.events);
    expect(state.time).toBe(0);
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

  it('saves a planet name across sessions and can restore its original name', () => {
    const { store, storage } = setup();
    store.newGame({});
    const rename = { type: 'renamePlanet', planetId: HOMEWORLD_ID } as const;
    expect(store.dispatch({ ...rename, name: '  New   Dawn  ' })).toBeNull();
    expect(store.dispatch({ ...rename, name: '  ' })).toBe('invalidName');
    expect(store.dispatch({ ...rename, name: 'a'.repeat(25) })).toBe('invalidName');
    const reopened = setup(storage).store;
    reopened.start();
    expect(stateOf(reopened).planets[HOMEWORLD_ID]).toMatchObject({
      name: 'New Dawn',
      system: 20,
      slot: 5,
    });
    expect(reopened.dispatch({ ...rename, name: null })).toBeNull();
    const restored = setup(storage).store;
    restored.start();
    expect(stateOf(restored).planets[HOMEWORLD_ID]?.name).toBeNull();
  });

  it('keeps playing while closed: a reopened game catches up on the time away', () => {
    const { clock, store, storage } = setup();
    store.newGame({});
    clock.now += 2 * HOUR;
    const reopened = setup(storage);
    reopened.clock.now = clock.now;
    reopened.store.start();
    expect(stateOf(reopened.store).time).toBe(7200);
    // Steady reserves 28% of the 120 new metal, never any of the starter cargo.
    expect(metal(reopened.store)).toBe(7500 + 120 - Math.floor(120 * 0.28));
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
    storage.setItem('slow-matter.save.campaign.g1', '{broken');
    const reopened = setup(storage);
    reopened.store.start();
    expect(stateOf(reopened.store).planets[HOMEWORLD_ID]?.queue).toEqual([]);

    storage.setItem('slow-matter.save.campaign.g1.bak', 'also broken');
    const again = setup(storage);
    again.store.start();
    expect(again.store.getSnapshot()).toMatchObject({ state: null, loadError: 'not valid JSON' });
  });

  it('reopens private saves with or without a wall anchor', () => {
    const a = setup();
    a.store.newGame({ difficulty: 'hard' });
    const b = setup(a.storage);
    b.store.start();
    expect(stateOf(b.store)).toStrictEqual(stateOf(a.store));
    const cli = JSON.stringify({ format: 'slow-matter-save', state: newGame(3, content) });
    b.storage.setItem('slow-matter.save.campaign.g1', cli);
    b.store.start();
    expect(stateOf(b.store).seed).toBe(3);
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
    const { store, storage } = setup();
    store.newGame({});
    store.selectPlanet('p7');
    expect(store.getSnapshot().planetId).toBe('p1');
    const imported = JSON.parse(storage.getItem('slow-matter.save.campaign.g1') ?? '') as {
      state: { planets: Record<string, { id: string; homeworld: boolean }> };
    };
    const home = imported.state.planets.p1;
    if (!home) throw new Error('no homeworld');
    imported.state.planets.p2 = { ...home, id: 'p2', homeworld: false };
    storage.setItem('slow-matter.save.campaign.g1', JSON.stringify(imported));
    store.start();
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

  it('starts a timeline from the anchor of a save without wall marks', () => {
    const storage = new MemoryStorage();
    const state = newGame(1, content);
    storage.setItem(
      'slow-matter.save.campaign.g1',
      JSON.stringify({ format: 'slow-matter-save', state, wall: { anchor: 1_000_000 } }),
    );
    const { store } = timed(storage);
    store.start();
    expect(store.realTimeOf(0)).toBe(1_000_000);
    expect(store.realTimeOf(3600)).toBe(1_000_000 + HOUR);
  });
});

it('preserves the backup through a corrupt primary and a failed recovery write', async () => {
  const storage = new MemoryStorage();
  const first = setup(storage);
  first.store.newGame({});
  const key = 'slow-matter.save.campaign.g1';
  const valid = storage.getItem(key) ?? '';
  storage.setItem(key + '.bak', valid);
  storage.setItem(key, '{}');
  const reopened = setup(storage);
  reopened.store.start();
  expect(reopened.store.getSnapshot().recovered).toBe(true);
  const write = storage.setItem.bind(storage);
  storage.setItem = () => {
    throw new Error('full');
  };
  reopened.store.persist();
  await expect(reopened.store.flushed()).rejects.toThrow();
  storage.setItem = write;
  reopened.store.persist();
  await reopened.store.flushed();
  expect(storage.getItem(key + '.bak')).toBe(valid);
  expect(reopened.store.getSnapshot().saveFailed).toBe(false);
});

it('opens an empty slot without reading or overwriting pre-release saves', () => {
  const { storage, store } = setup();
  const prior = JSON.stringify({ format: 'slow-matter-save', state: newGame(99, content) });
  storage.setItem('slow-matter.save', prior);
  storage.setItem('slow-matter.save.bak', prior);
  store.start();
  expect(store.getSnapshot()).toMatchObject({ state: null, loadError: null });
  store.newGame({});
  expect(storage.getItem('slow-matter.save')).toBe(prior);
  expect(storage.getItem('slow-matter.save.bak')).toBe(prior);
  const reopened = setup(storage);
  reopened.store.start();
  expect(stateOf(reopened.store).seed).toBe(7);
});

it('never rolls a newer build back to an older recovery point', () => {
  const { store, storage } = setup();
  store.newGame({});
  const key = 'slow-matter.save.campaign.g1';
  const save = storage.getItem(key) ?? '';
  storage.setItem(key + '.bak', save);
  const primary = JSON.stringify({ format: 'slow-matter-save', state: { schemaVersion: 99999 } });
  storage.setItem(key, primary);
  const reopened = setup(storage);
  reopened.store.start();
  reopened.store.persist();
  expect(reopened.store.getSnapshot()).toMatchObject({ state: null, loadError: 'newerVersion' });
  expect(storage.getItem(key)).toBe(primary);
});

it('keeps assistance after skipping time and reopening the game', () => {
  const { storage, store } = setup();
  store.newGame({});
  store.fastForward(60_000);
  store.persist();
  const next = setup(storage);
  next.store.start();
  expect(stateOf(next.store).settings.assisted).toBe(true);
});

it('exports only the current campaign with its timeline without replacing the private save', () => {
  const { clock, store, storage } = setup();
  expect(() => store.exportSave()).toThrow();
  store.newGame({ difficulty: 'hard' });
  const original = storage.getItem('slow-matter.save.campaign.g1');
  clock.now += HOUR;
  const file = decodeSave(store.exportSave());
  expect(file.state.time).toBe(3600);
  expect(file.state.settings.difficulty).toBe('hard');
  expect(file.wall?.anchor).toBe(clock.now);
  expect(storage.getItem('slow-matter.save.campaign.g1')).toBe(original);
  expect(stateOf(store).time).toBe(0);
  store.dispatch({ type: 'pause' });
  clock.now += HOUR;
  expect(decodeSave(store.exportSave()).state).toEqual(stateOf(store));
});

it('recovers a damaged completion from the backup before catch-up and preserves that backup', () => {
  const { store, storage } = setup();
  store.newGame({});
  store.dispatch({ type: 'queueBuilding', planetId: 'p1', building: 'metalMine' });
  const key = 'slow-matter.save.campaign.g1';
  const valid = storage.getItem(key) ?? '';
  storage.setItem(key + '.bak', valid);
  storage.setItem(key, valid.replace('"kind":"buildComplete"', '"kind":"buildTypo"'));
  const restored = setup(storage);
  restored.clock.now += HOUR;
  restored.store.start();
  expect(restored.store.getSnapshot().recovered).toBe(true);
  expect(stateOf(restored.store).planets.p1?.buildings.metalMine).toBe(1);
  restored.store.persist();
  expect(storage.getItem(key + '.bak')).toBe(valid);
  expect(decodeSave(storage.getItem(key) ?? '').state.planets.p1?.queue).toEqual([]);
});

it('recovers a malformed historical report from backup before opening the inbox', () => {
  const { store, storage } = setup();
  store.newGame({});
  const key = 'slow-matter.save.campaign.g1';
  const valid = storage.getItem(key) ?? '';
  const file = decodeSave(valid);
  const broken = { id: 'r999', time: 0, kind: 'probeReport', intel: null };
  storage.setItem(key + '.bak', valid);
  storage.setItem(key, JSON.stringify({ ...file, state: { ...file.state, inbox: [broken] } }));
  const restored = setup(storage);
  restored.store.start();
  expect(restored.store.getSnapshot().recovered).toBe(true);
  expect(stateOf(restored.store).inbox).toEqual(file.state.inbox);
  restored.store.persist();
  expect(storage.getItem(key + '.bak')).toBe(valid);
  expect(decodeSave(storage.getItem(key) ?? '').state.inbox).toEqual(file.state.inbox);
});

it('rejects repeated stale background writes before either browser copy changes', async () => {
  const { store, storage } = setup();
  store.newGame({});
  const stale = setup(storage);
  stale.store.start();
  store.dispatch({ type: 'queueBuilding', planetId: 'p1', building: 'metalMine' });
  const key = 'slow-matter.save.campaign.g1';
  const copies = () => [storage.getItem(key), storage.getItem(key + '.bak')];
  const saved = copies();
  for (let i = 0; i < 2; i++) {
    stale.clock.now += 2000;
    stale.store.leave();
    await expect(stale.store.flushed()).rejects.toThrow();
    expect(copies()).toEqual(saved);
    stale.store.comeBack();
  }
  stale.store.start();
  stale.store.persist();
  await stale.store.flushed();
  expect(stateOf(stale.store).planets.p1?.queue).toHaveLength(1);
});

it('does not resurrect a deleted slot or replace a campaign created after loading an empty slot', () => {
  const storage = new MemoryStorage();
  const first = new StorageSaveStore(storage);
  const stale = new StorageSaveStore(storage);
  expect(stale.load()).toBeNull();
  first.save('new');
  expect(() => {
    stale.save('stale');
  }).toThrow();
  expect(first.load()).toBe('new');
  const files = new Map([['slot', 'original']]);
  const deleted = new StorageSaveStore(
    {
      getItem: (key) => files.get(key) ?? null,
      setItem: (key, text) => {
        files.set(key, text);
      },
    },
    'slot',
  );
  deleted.load();
  files.clear();
  expect(() => {
    deleted.save('stale');
  }).toThrow();
  expect(files.size).toBe(0);
});
