import { loadContent } from '@slow-matter/content';
import { decodeSave } from '@slow-matter/core';
import { GameStore } from './gameStore';
import { describe, expect, it } from 'vitest';
import { FileSaveStore, saveFilesOf, type SaveFiles } from './fileSaveStore';

function memoryFiles(start: Record<string, string> = {}) {
  const files = new Map(Object.entries(start));
  const api: SaveFiles = {
    read: (name) => Promise.resolve(files.get(name) ?? null),
    write: (name, text) => {
      files.set(name, text);
      return Promise.resolve();
    },
    rename: (from, to) => {
      const text = files.get(from);
      if (text !== undefined) files.set(to, text);
      files.delete(from);
      return Promise.resolve();
    },
  };
  return { files, api };
}

describe('device file saves', () => {
  it('reads both files at start and writes through a temporary file', async () => {
    const { files, api } = memoryFiles({
      'campaign-g1.json': 'one',
      'campaign-g1.bak.json': 'zero',
    });
    const store = await FileSaveStore.open(api);
    expect(store.load()).toBe('one');
    expect(store.loadBackup()).toBe('zero');
    store.save('two');
    expect(store.load()).toBe('two');
    await store.flushed();
    expect(files.get('campaign-g1.json')).toBe('two');
    expect(files.get('campaign-g1.bak.json')).toBe('one');
    expect(files.has('campaign-g1.tmp.json')).toBe(false);
  });

  it('keeps new slots separate from every previous filename and recovery copy', async () => {
    for (const [id, stem] of [
      ['1', 'save'],
      ['2', 'save-g2'],
    ] as const) {
      const prior = {
        [stem + '.json']: 'primary',
        [stem + '.bak.json']: 'backup',
        [stem + '.tmp.json']: 'pending',
      };
      const { files, api } = memoryFiles(prior);
      const store = await FileSaveStore.open(api, undefined, saveFilesOf(id));
      expect(store.load()).toBeNull();
      expect(store.loadBackup()).toBeNull();
      store.save('fresh');
      await store.flushed();
      expect(Object.fromEntries(files)).toMatchObject(prior);
    }
  });

  it('writes another game to its own files', async () => {
    const { files, api } = memoryFiles({ 'campaign-g1.json': 'first game' });
    const store = await FileSaveStore.open(api, undefined, saveFilesOf('2'));
    expect(store.load()).toBeNull();
    store.save('second game');
    await store.flushed();
    expect(files.get('campaign-g2.json')).toBe('second game');
    expect(files.get('campaign-g1.json')).toBe('first game');
  });

  it('rejects a failed flush and permits retry of identical text', async () => {
    const { api } = memoryFiles();
    const errors: unknown[] = [];
    const store = await FileSaveStore.open(
      {
        ...api,
        write: (name, text) =>
          errors.length ? api.write(name, text) : Promise.reject(new Error('disk full')),
      },
      (e) => errors.push(e),
    );
    store.save('one');
    await expect(store.flushed()).rejects.toThrow('disk full');
    expect(store.load()).toBeNull();
    store.save('one');
    await store.flushed();
    expect(store.load()).toBe('one');
    expect(errors).toHaveLength(1);
  });
});
it('does not rotate a bad primary over the last recovery copy', async () => {
  const { files, api } = memoryFiles({ 'campaign-g1.json': 'bad', 'campaign-g1.bak.json': 'good' });
  const store = await FileSaveStore.open(api);
  store.recovered();
  store.save('repaired');
  await store.flushed();
  expect(files.get('campaign-g1.bak.json')).toBe('good');
  expect(files.get('campaign-g1.json')).toBe('repaired');
});

it('protects the only complete temporary save left by an interrupted first rename', async () => {
  const { files, api } = memoryFiles({ 'campaign-g1.tmp.json': 'first' });
  const store = await FileSaveStore.open(api);
  expect(store.loadBackup()).toBe('first');
  store.recovered();
  store.save('next');
  await store.flushed();
  expect(files.get('campaign-g1.bak.json')).toBe('first');
  expect(files.get('campaign-g1.json')).toBe('next');
});

it('never rewrites an existing backup when restoring a missing primary', async () => {
  const { files, api } = memoryFiles({ 'campaign-g1.bak.json': 'only' });
  const writes: string[] = [];
  const store = await FileSaveStore.open({
    ...api,
    write(name, text) {
      writes.push(name);
      return api.write(name, text);
    },
  });
  store.recovered();
  store.save('next');
  await store.flushed();
  expect(writes).toEqual(['campaign-g1.tmp.json']);
  expect(files.get('campaign-g1.bak.json')).toBe('only');
});

it.each(['level', 'building'])(
  'recovers a queued build missing %s and survives two writes',
  async (field) => {
    const { files, api } = memoryFiles();
    const names = saveFilesOf('1');
    let now = 1000000;
    const content = loadContent();
    const open = async () => {
      const store = new GameStore(
        content,
        await FileSaveStore.open(api),
        () => now,
        () => 5,
      );
      store.start();
      return store;
    };
    const initial = await open();
    initial.newGame({});
    initial.dispatch({ type: 'queueBuilding', planetId: 'p1', building: 'metalMine' });
    await initial.flushed();
    const valid = files.get(names.main) ?? '';
    const file = decodeSave(valid);
    const job = file.state.planets.p1?.queue[0];
    if (!job?.endsAt) throw new Error('missing building');
    const end = job.endsAt;
    Reflect.deleteProperty(job, field);
    files.set(names.main, JSON.stringify(file));
    files.set(names.backup, valid);
    const game = await open();
    expect(game.getSnapshot().recovered).toBe(true);
    now += end * 1000;
    game.persist();
    await game.flushed();
    expect(files.get(names.backup)).toBe(valid);
    now += 5000;
    game.persist();
    await game.flushed();
    for (const key of [names.main, names.backup]) {
      expect(decodeSave(files.get(key) ?? '').state.planets.p1?.buildings.metalMine).toBe(1);
    }
    expect((await open()).getSnapshot().loadError).toBeNull();
  },
);

it('rejects invalid in-memory work before touching either durable copy', async () => {
  const { files, api } = memoryFiles();
  const game = new GameStore(
    loadContent(),
    await FileSaveStore.open(api),
    () => 1000000,
    () => 5,
  );
  game.newGame({});
  game.dispatch({ type: 'queueBuilding', planetId: 'p1', building: 'metalMine' });
  await game.flushed();
  const before = new Map(files);
  const job = game.current()?.state.planets.p1?.queue[0];
  if (!job) throw new Error('missing job');
  job.level = 0;
  game.persist();
  await expect(game.flushed()).rejects.toThrow();
  expect(files).toEqual(before);
});
