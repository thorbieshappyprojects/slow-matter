import { afterEach, expect, it, vi } from 'vitest';
import { newGame, applyCommand } from '@slow-matter/core';
import { content } from '../i18n';
import { contentWith } from '../admin';
import { scoreNames } from '../../../feedback/src/scoreName.fixtures';
import { cleanName, scorePrefs, setScorePrefs, publishScores } from './scores';
import { MemoryStorage, StorageSaveStore } from './saveStore';
import { GameStore } from './gameStore';
import { WALL, withRate, parseClock, readClock, acceleratedSince } from './timeRate';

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

it('keeps accelerated offline campaigns off the board without penalizing paused or new slots', async () => {
  const storage = new MemoryStorage();
  vi.stubGlobal('window', { localStorage: storage });
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}'));
  vi.stubGlobal('fetch', fetcher);
  setScorePrefs({ name: 'Shipyard', on: true, playerId: '' });
  let real = 1000000;
  let clock = WALL;
  const slot = (key: string) =>
    new GameStore(
      content,
      new StorageSaveStore(storage, key),
      () => readClock(clock, real),
      () => 7,
      {
        now: () => real,
        rate: () => clock.rate,
        acceleratedSince: (anchor) => acceleratedSince(anchor, clock),
      },
    );
  const running = slot('running'),
    paused = slot('paused'),
    active = slot('active');
  for (const game of [running, paused, active]) game.newGame({});
  paused.dispatch({ type: 'pause' });
  clock = withRate(clock, 10, real);
  active.clockRateChanged();
  real += 60000;
  clock = parseClock(JSON.stringify(withRate(clock, 1, real)));
  active.clockRateChanged();
  const reopened = slot('running');
  reopened.start();
  expect(reopened.current()?.state).toMatchObject({ time: 600, settings: { assisted: true } });
  reopened.persist();
  const again = slot('running');
  again.start();
  const state = again.current()?.state;
  if (!state) throw new Error('missing save');
  expect(await publishScores(state, true)).toBe(false);
  expect(fetcher).not.toHaveBeenCalled();
  const resumed = slot('paused');
  resumed.start();
  resumed.dispatch({ type: 'unpause' });
  expect(resumed.current()?.state.time).toBe(0);
  expect(resumed.current()?.state.settings.assisted).toBeFalsy();
  slot('new').newGame({});
  const fresh = slot('new');
  fresh.start();
  expect(fresh.current()?.state.settings.assisted).toBeFalsy();
  expect(active.current()?.state.settings.assisted).toBe(true);
});

it.each(scoreNames)('only posts a valid normalized name for %j', async (input, expected) => {
  vi.stubGlobal('window', { localStorage: new MemoryStorage() });
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}'));
  vi.stubGlobal('fetch', fetcher);
  expect(cleanName(input)).toBe(expected);
  setScorePrefs({ name: input, on: true, playerId: '' });
  expect(await publishScores(newGame(7, content), true)).toBe(expected !== null);
  if (expected === null) expect(fetcher).not.toHaveBeenCalled();
  else {
    const body = fetcher.mock.calls[0]?.[1]?.body;
    if (typeof body !== 'string') throw new Error('missing submission');
    expect(JSON.parse(body)).toMatchObject({ player: { name: expected } });
  }
});

it.each([{ buildQueueBaseSlots: 20 }, { researchQueueSlots: 10 }])(
  'keeps new and existing campaigns played under %j off the release leaderboard',
  async (config) => {
    const storage = new MemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });
    const fetcher = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', fetcher);
    setScorePrefs({ name: 'Shipyard', on: true, playerId: '' });
    const assisted = contentWith(config);
    const open = (key: string, rules = content) => {
      const game = new GameStore(
        rules,
        new StorageSaveStore(storage, key),
        () => 1000000,
        () => 7,
      );
      game.start();
      return game;
    };
    open('existing').newGame({});
    open('existing', assisted);
    const created = open('new', assisted);
    created.newGame({ gameSpeed: 'x1' });
    if (config.buildQueueBaseSlots) {
      for (let i = 0; i < 11; i++)
        expect(
          created.dispatch({ type: 'queueBuilding', planetId: 'p1', building: 'metalMine' }),
        ).toBeNull();
    }
    for (const key of ['new', 'existing']) {
      const state = open(key).current()?.state;
      if (!state) throw new Error('missing save');
      expect(state.settings.assisted).toBe(true);
      expect(await publishScores(state, true)).toBe(false);
    }
    expect(fetcher).not.toHaveBeenCalled();
    const ordinary = open(
      'ordinary',
      contentWith({ gameSpeeds: ['x1'], researchQueueSlots: content.economy.researchQueueSlots }),
    );
    ordinary.newGame({});
    expect(open('ordinary').current()?.state.settings.assisted).toBeFalsy();
  },
);
