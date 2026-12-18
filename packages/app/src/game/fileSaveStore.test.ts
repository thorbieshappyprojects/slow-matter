import { describe, expect, it } from 'vitest';
import { FileSaveStore, type SaveFiles } from './fileSaveStore';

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
    const { files, api } = memoryFiles({ 'save.json': 'one', 'save.bak.json': 'zero' });
    const store = await FileSaveStore.open(api);
    expect(store.load()).toBe('one');
    expect(store.loadBackup()).toBe('zero');
    store.save('two');
    expect(store.load()).toBe('two');
    await store.flushed();
    expect(files.get('save.json')).toBe('two');
    expect(files.get('save.bak.json')).toBe('one');
    expect(files.has('save.tmp.json')).toBe(false);
  });

  it('writes another game to its own files', async () => {
    const { files, api } = memoryFiles({ 'save.json': 'first game' });
    const store = await FileSaveStore.open(api, undefined, {
      main: 'save-g2.json',
      backup: 'save-g2.bak.json',
      temp: 'save-g2.tmp.json',
    });
    expect(store.load()).toBeNull();
    store.save('second game');
    await store.flushed();
    expect(files.get('save-g2.json')).toBe('second game');
    expect(files.get('save.json')).toBe('first game');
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
  const { files, api } = memoryFiles({ 'save.json': 'bad', 'save.bak.json': 'good' });
  const store = await FileSaveStore.open(api);
  store.recovered();
  store.save('repaired');
  await store.flushed();
  expect(files.get('save.bak.json')).toBe('good');
  expect(files.get('save.json')).toBe('repaired');
});

it('protects the only complete temporary save left by an interrupted first rename', async () => {
  const { files, api } = memoryFiles({ 'save.tmp.json': 'first' });
  const store = await FileSaveStore.open(api);
  expect(store.loadBackup()).toBe('first');
  store.recovered();
  store.save('next');
  await store.flushed();
  expect(files.get('save.bak.json')).toBe('first');
  expect(files.get('save.json')).toBe('next');
});

it('never rewrites an existing backup when restoring a missing primary', async () => {
  const { files, api } = memoryFiles({ 'save.bak.json': 'only' });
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
  expect(writes).toEqual(['save.tmp.json']);
  expect(files.get('save.bak.json')).toBe('only');
});
