import { afterEach, expect, it, vi } from 'vitest';
import { newGame, applyCommand } from '@slow-matter/core';
import { content } from '../i18n';
import { scorePrefs, setScorePrefs, publishScores } from './scores';
import { MemoryStorage } from './saveStore';

vi.mock('../testMode', () => ({ TEST_MODE: false }));

afterEach(() => {
  vi.unstubAllGlobals();
});

it('creates no player or request before opt-in and posts only the score fields', async () => {
  const localStorage = new MemoryStorage();
  vi.stubGlobal('window', { localStorage });
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}'));
  vi.stubGlobal('fetch', fetcher);
  const state = newGame(7, content);
  expect(scorePrefs()).toMatchObject({ on: false, playerId: '' });
  expect(await publishScores(state, true)).toBe(false);
  expect(localStorage.getItem('slow-matter.scores')).toBeNull();
  expect(fetcher).not.toHaveBeenCalled();
  const prefs = setScorePrefs({ name: 'Shipyard', on: true, playerId: '' });
  expect(prefs.playerId).toMatch(/^[a-f0-9]{32}$/);
  expect(await publishScores(state, true)).toBe(true);
  const [url, options] = fetcher.mock.calls[0] ?? [];
  expect(url).toBe(content.settings.scoresUrl);
  expect(options).toMatchObject({
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
  });
  if (typeof options?.body !== 'string') throw new Error('Expected score JSON');
  const data = JSON.parse(options.body) as Record<string, unknown>;
  expect(Object.keys(data).sort()).toEqual([
    'achievements',
    'app',
    'format',
    'game',
    'player',
    'records',
  ]);
  expect(data.game).toEqual({
    id: '1',
    difficulty: state.settings.difficulty,
    speed: state.settings.gameSpeed,
  });
  const sped = applyCommand(state, { type: 'setGameSpeed', gameSpeed: 'x2' }, content);
  if (!sped.ok) throw new Error(sped.error);
  expect(await publishScores(sped.state, true)).toBe(false);
  const pending = publishScores(state, true);
  setScorePrefs({ ...prefs, on: false });
  expect(await pending).toBe(false);
  expect(await publishScores(state, true)).toBe(false);
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it('removes previous consent even when storage is too full to save a replacement', async () => {
  const storage = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => {
      storage.set(key, value);
    },
    removeItem: (key: string) => storage.delete(key),
  };
  vi.stubGlobal('window', { localStorage });
  const fetcher = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', fetcher);
  const prefs = setScorePrefs({ name: 'Shipyard', on: true, playerId: '' });
  localStorage.setItem = () => {
    throw new Error('quota');
  };
  const result = setScorePrefs({ ...prefs, on: false });
  expect(result.on).toBe(false);
  expect(storage.size).toBe(0);
  expect(await publishScores(newGame(11, content), true)).toBe(false);
  expect(fetcher).not.toHaveBeenCalled();
});
