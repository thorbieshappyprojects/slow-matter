import { mkdir, mkdtemp, readFile, rm, rmdir, writeFile } from 'node:fs/promises';
import { once } from 'node:events';
import { Duplex } from 'node:stream';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { scoreNames } from './scoreName.fixtures.ts';
import * as site from '../../site/src/copy.ts';
import { FOOTER, LEGAL_NAV, NAV, SITE, esc, formatValue, scoresPage } from './scores-page.ts';
import {
  SCORES,
  SCORES_FILE,
  ScoreBook,
  cleanName,
  parseSubmission,
  readQuery,
  type ScoreSubmission,
} from './scores.ts';
import { DEFAULTS, scoresServer, type Options } from './server.ts';

const ID = 'a'.repeat(32);

const submission = (extra: Record<string, unknown> = {}) => ({
  format: 'slow-matter-scores',
  player: { id: ID, name: 'Ada Vey' },
  app: { version: '2.0', build: '20' },
  game: { id: '1', difficulty: 'standard', speed: 'x1' },
  records: { independentCharterDays: 41.26, metalMine: 14, outputPerDay: 1234567 },
  achievements: ['houseFounded', 'paidInFull'],
  ...extra,
});

const parsed = (extra: Record<string, unknown> = {}) => {
  const s = parseSubmission(submission(extra));
  if (typeof s === 'string') throw new Error(s);
  return s;
};

let dir: string;
let server: ReturnType<typeof scoresServer>;
function start(options: Partial<Options> = {}) {
  server = scoresServer({ ...DEFAULTS, dir, ...options });
}

// Exercise Node's HTTP parser and the real handler without binding a network port.
async function request(
  path: string,
  init: { method?: string; headers?: Record<string, string>; body?: string } = {},
) {
  const chunks: Buffer[] = [];
  const socket = new Duplex({
    read() {},
    write(chunk: Buffer, _encoding, callback) {
      chunks.push(Buffer.from(chunk));
      callback();
    },
  });
  const done = once(socket, 'finish');
  server.emit('connection', socket);
  const body = init.body ?? '';
  const lines = [
    (init.method ?? 'GET') + ' ' + path + ' HTTP/1.0',
    'Host: localhost',
    'Connection: close',
    'Content-Length: ' + String(Buffer.byteLength(body)),
    ...Object.entries(init.headers ?? {}).map(([k, v]) => k + ': ' + v),
    '',
    body,
  ];
  socket.push(Buffer.from(lines.join('\r\n')));
  await done;
  socket.destroy();
  const raw = Buffer.concat(chunks).toString();
  const index = raw.indexOf('\r\n\r\n');
  const [line, ...fields] = raw.slice(0, index).split('\r\n');
  const status = Number(line?.split(' ')[1]);
  const headers = new Headers();
  for (const field of fields) {
    const i = field.indexOf(':');
    headers.append(field.slice(0, i), field.slice(i + 1).trim());
  }
  return new Response(status === 204 ? null : raw.slice(index + 4), { status, headers });
}

const post = (body: unknown, headers: Record<string, string> = {}) =>
  request('/api/scores', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'scores-'));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('score submissions', () => {
  it.each(scoreNames)('parses the public name %j', (input, expected) => {
    const result = parseSubmission(submission({ player: { id: ID, name: input } }));
    if (expected === null) expect(result).toBe('bad name');
    else expect(result).toMatchObject({ player: { name: expected } });
  });

  it('cleans names: trims, collapses spaces, allows Unicode letters', () => {
    expect(cleanName('  Ada   Vey ')).toBe('Ada Vey');
    expect(cleanName('Zoë O’Neil')).toBeNull(); // the curly apostrophe is not allowed
    expect(cleanName("Zoë O'Neil-2_x.")).toBe("Zoë O'Neil-2_x.");
    expect(cleanName('Ли Мин')).toBe('Ли Мин');
    expect(cleanName('ab')).toBeNull();
    expect(cleanName('x'.repeat(25))).toBeNull();
    expect(cleanName('<script>')).toBeNull();
    expect(cleanName('...')).toBeNull();
    expect(cleanName(42)).toBeNull();
  });

  it('parses a submission, ignoring unknown boards and achievements', () => {
    const s = parsed({
      records: { metalMine: 3, nonsense: 9 },
      achievements: ['wide', 'wide', 'unknown'],
      extra: 1,
    });
    expect(s.records).toEqual({ metalMine: 3 });
    expect(s.achievements).toEqual(['wide']);
    expect(Object.keys(s)).not.toContain('extra');
  });

  it('refuses what is not a valid submission', () => {
    const bad: Record<string, unknown>[] = [
      { format: 'slow-matter-feedback' },
      { player: { id: 'A'.repeat(32), name: 'Ada' } },
      { player: { id: ID.slice(1), name: 'Ada' } },
      { player: { id: ID, name: 'A!' } },
      { app: { version: '2.0', build: 'x'.repeat(21) } },
      { game: { id: '1', difficulty: 'easy', speed: 'x1' } },
      { game: { id: '1', difficulty: 'calm', speed: 'x3' } },
      { game: { id: 'x'.repeat(11), difficulty: 'calm', speed: 'x1' } },
      { records: { metalMine: -1 } },
      { records: { metalMine: Infinity } },
      { records: { metalMine: '3' } },
      { records: [] },
      { achievements: 'wide' },
    ];
    for (const extra of bad) expect(typeof parseSubmission(submission(extra))).toBe('string');
  });

  it('keeps the better value: lower days, higher levels', async () => {
    const book = new ScoreBook(dir, 10);
    await book.submit(parsed(), 1000);
    await book.submit(
      parsed({
        records: { independentCharterDays: 50, metalMine: 20 },
        game: { id: '2', difficulty: 'standard', speed: 'x1' },
      }),
      2000,
    );
    const best = book.entry(ID)?.best ?? {};
    expect(best['independentCharterDays|standard|x1']).toMatchObject({ value: 41.26, gameId: '1' });
    expect(best['metalMine|standard|x1']).toMatchObject({ value: 20, gameId: '2' });
    await book.submit(parsed({ records: { independentCharterDays: 30 } }), 3000);
    expect(book.entry(ID)?.best['independentCharterDays|standard|x1']?.value).toBe(30);
    // Another difficulty is its own board.
    await book.submit(
      parsed({ game: { id: '3', difficulty: 'brutal', speed: 'x1' }, records: { metalMine: 1 } }),
      4000,
    );
    expect(book.entry(ID)?.best['metalMine|brutal|x1']?.value).toBe(1);
    expect(book.entry(ID)?.best['metalMine|standard|x1']?.value).toBe(20);
  });

  it('merges achievements, keeping the first time, and takes the last name', async () => {
    const book = new ScoreBook(dir, 10);
    await book.submit(parsed({ achievements: ['wide'] }), 1000);
    await book.submit(
      parsed({ achievements: ['wide', 'held'], player: { id: ID, name: 'New Name' } }),
      2000,
    );
    const entry = book.entry(ID);
    expect(entry?.name).toBe('New Name');
    expect(entry?.achievements).toEqual({
      wide: new Date(1000).toISOString(),
      held: new Date(2000).toISOString(),
    });
  });

  it('ranks boards in the right direction and counts achievements', async () => {
    const book = new ScoreBook(dir, 10);
    const ids = ['1', '2', '3'].map((n) => n.repeat(32));
    const days = [50, 30, 40];
    for (const [i, id] of ids.entries()) {
      const s: ScoreSubmission = parsed({
        player: { id, name: `Founder ${String(i)}` },
        records: { independentCharterDays: days[i], metalMine: days[i] },
        achievements: i === 0 ? [] : ['wide'],
      });
      await book.submit(s, 1000 + i);
    }
    const st = book.standings('standard', 'x1');
    const charter = st.boards.find((b) => b.id === 'independentCharterDays');
    expect(charter?.rows.map((r) => r.value)).toEqual([30, 40, 50]);
    const mine = st.boards.find((b) => b.id === 'metalMine');
    expect(mine?.rows.map((r) => r.value)).toEqual([50, 40, 30]);
    expect(st.achievements.find((a) => a.id === 'wide')?.earned).toBe(2);
    expect(book.standings('calm', 'x1').boards.every((b) => b.rows.length === 0)).toBe(true);
  });

  it('refuses new players when full, still updates known ones', async () => {
    const book = new ScoreBook(dir, 1);
    expect(await book.submit(parsed(), 1)).toBe(true);
    expect(await book.submit(parsed({ player: { id: 'b'.repeat(32), name: 'Other' } }), 2)).toBe(
      false,
    );
    expect(await book.submit(parsed(), 3)).toBe(true);
  });

  it('saves atomically and loads again', async () => {
    const book = new ScoreBook(dir, 10);
    const first = book.submit(parsed(), 1000);
    const second = book.submit(parsed({ records: { metalMine: 40 } }), 2000);
    const third = book.submit(parsed({ player: { id: 'b'.repeat(32), name: 'Other' } }), 3000);
    expect(book.players).toBe(0);
    expect(book.standings('standard', 'x1').founders).toBe(0);
    expect(await Promise.all([first, second, third])).toEqual([true, true, true]);
    expect(book.standings('standard', 'x1').founders).toBe(2);
    const again = new ScoreBook(dir, 10);
    expect(again.players).toBe(2);
    expect(again.entry(ID)?.best['metalMine|standard|x1']?.value).toBe(40);
    expect(again.entry(ID)?.best['independentCharterDays|standard|x1']?.value).toBe(41.26);
  });

  it('does not write over a score file it cannot read', async () => {
    await writeFile(join(dir, SCORES_FILE), '{broken');
    const book = new ScoreBook(dir, 10);
    expect(book.broken).toBe(true);
    await expect(book.submit(parsed(), 1000)).rejects.toThrow();
    expect(await readFile(join(dir, SCORES_FILE), 'utf8')).toBe('{broken');
  });
});

describe('score page', () => {
  it('formats values per unit', () => {
    expect(formatValue(41.26, 'days')).toBe('41.3 days');
    expect(formatValue(14, 'level')).toBe('Level 14');
    expect(formatValue(1234567.4, 'resources')).toBe('1,234,567');
    expect(formatValue(21, 'count')).toBe('21');
  });

  it('escapes player names', () => {
    expect(esc(`<a href="x">'&`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
    const html = scoresPage({
      difficulty: 'standard',
      speed: 'x1',
      founders: 1,
      boards: [{ id: 'metalMine', rows: [{ rank: 1, name: '<b>Ada</b>', value: 3 }] }],
      achievements: [],
    });
    expect(html).toContain('&lt;b&gt;Ada&lt;/b&gt;');
    expect(html).not.toContain('<b>Ada');
  });

  it('player text keeps the house style: no exclamation marks, no dashes', () => {
    const texts = [
      ...Object.values(SCORES.boards).map((b) => b.title),
      ...Object.values(SCORES.achievements).flatMap((a) => [a.title, a.description]),
    ];
    for (const text of texts) expect(text).not.toMatch(/[!\-–—]/);
  });

  it('wears the same chrome as the site', () => {
    expect(NAV).toEqual(site.NAV);
    expect(LEGAL_NAV).toEqual(site.LEGAL_NAV);
    expect(FOOTER).toBe(site.FOOTER);
    expect(SITE.title).toBe(site.SITE.title);
    expect(SITE.url).toBe(site.SITE.url);
  });

  it('reads the query, falling back to Steady at ×1', () => {
    expect(readQuery('difficulty=brutal&speed=x0.5')).toEqual({
      difficulty: 'brutal',
      speed: 'x0.5',
    });
    expect(readQuery('difficulty=toString&speed=nope')).toEqual({
      difficulty: 'standard',
      speed: 'x1',
    });
  });
});

describe('score endpoints', () => {
  it('stores a submission and shows it on the page', async () => {
    start();
    const res = await post(submission({ player: { id: ID, name: 'Ada <Vey>' } }));
    expect(res.status).toBe(400); // < is not allowed in names
    expect((await post(submission())).status).toBe(200);
    const stored = JSON.parse(await readFile(join(dir, SCORES_FILE), 'utf8')) as {
      players: Record<string, unknown>;
    };
    expect(Object.keys(stored.players)).toEqual([ID]);

    const page = await request('/scores');
    expect(page.status).toBe(200);
    expect(page.headers.get('content-type')).toContain('text/html');
    const html = await page.text();
    expect(html).toContain('Ada Vey');
    expect(html).toContain('41.3 days');
    expect(html).toContain('1,234,567');
    expect(html).toContain('Earned by 1 founder');
    expect(html).toContain('href="/style.css"');
    expect(html).not.toContain(ID); // the player id is secret
    expect(html).not.toMatch(/<script|style=/);

    const other = await (await request('/scores/?difficulty=hard&speed=x4')).text();
    expect(other).not.toContain('Ada Vey');
    expect(other).toContain('No one on this board yet.');

    const json = (await (await request('/api/scores.json')).json()) as {
      boards: { id: string; top: { name: string }[] }[];
    };
    expect(json.boards.find((b) => b.id === 'metalMine')?.top[0]?.name).toBe('Ada Vey');
  });

  it('keeps a failed update and a failed new player out of reads, retries and later saves', async () => {
    start({ maxPlayers: 2 });
    expect((await post(submission())).status).toBe(200);
    const board = async () => (await request('/api/scores.json')).text();
    const before = await board();
    const committed = await readFile(join(dir, SCORES_FILE), 'utf8');
    // A real write failure, even when running as root.
    const temp = join(dir, `.${SCORES_FILE}.tmp`);
    await mkdir(temp);
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      for (const id of [ID, 'b'.repeat(32)]) {
        const failed = submission({
          player: { id, name: 'Rejected' },
          records: { metalMine: 99 },
          achievements: ['wide'],
        });
        expect((await post(failed)).status).toBe(500);
      }
    } finally {
      log.mockRestore();
      await rmdir(temp);
    }
    expect((await request('/api/health')).status).toBe(200);
    expect((await request('/api/ready')).status).toBe(503);
    expect(await board()).toBe(before);
    expect(await (await request('/scores')).text()).not.toContain('Rejected');
    expect(await readFile(join(dir, SCORES_FILE), 'utf8')).toBe(committed);
    const other = submission({ player: { id: 'c'.repeat(32), name: 'Accepted' } });
    expect((await post(other)).status).toBe(200);
    expect((await request('/api/ready')).status).toBe(200);
    const restored = new ScoreBook(dir, 2);
    expect(restored.entry('b'.repeat(32))).toBeUndefined();
    expect(restored.entry(ID)?.name).toBe('Ada Vey');
    expect(restored.entry(ID)?.best['metalMine|standard|x1']?.value).toBe(14);
    expect(restored.entry(ID)?.achievements.wide).toBeUndefined();
    expect(await board()).not.toContain('Rejected');
  });

  it('serializes competing submissions for the last place', async () => {
    start({ maxPlayers: 1 });
    const results = await Promise.all([
      post(submission()),
      post(submission({ player: { id: 'b'.repeat(32), name: 'Other' } })),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 507]);
    expect(new ScoreBook(dir, 1).players).toBe(1);
  });

  it('limits submissions per address per hour', async () => {
    start({ scoresPerHour: 2 });
    const from = { 'CF-Connecting-IP': '203.0.113.9' };
    expect((await post(submission(), from)).status).toBe(200);
    expect((await post(submission(), from)).status).toBe(200);
    expect((await post(submission(), from)).status).toBe(429);
    expect((await post(submission(), { 'CF-Connecting-IP': '203.0.113.10' })).status).toBe(200);
  });

  it('answers 507 when the boards are full', async () => {
    start({ maxPlayers: 1 });
    expect((await post(submission())).status).toBe(200);
    const other = submission({ player: { id: 'c'.repeat(32), name: 'Other' } });
    expect((await post(other)).status).toBe(507);
  });

  it('answers the app web view across origins', async () => {
    start();
    const preflight = await request('/api/scores', {
      method: 'OPTIONS',
      headers: { Origin: 'capacitor://localhost' },
    });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('access-control-allow-origin')).toBe('capacitor://localhost');
    expect((await request('/api/scores')).status).toBe(405);
  });
});

it('serves scores only and rejects posts from unrelated browser origins', async () => {
  start();
  expect((await request('/api/health')).status).toBe(200);
  expect((await request('/api/feedback', { method: 'POST' })).status).toBe(404);
  expect((await post(submission(), { Origin: 'https://example.org' })).status).toBe(403);
  expect((await post('x'.repeat(17000))).status).toBe(413);
});

describe('damaged leaderboard storage', () => {
  const at = new Date(1000).toISOString();
  const best = { value: 20, gameId: '1', at };
  const key = 'metalMine|standard|x1';
  const player = {
    name: 'Ada Vey',
    updatedAt: at,
    best: { [key]: best },
    achievements: { wide: at },
  };
  const file = (id: string, entry: unknown) =>
    JSON.stringify({ format: 'slow-matter-scores-store', players: { [ID]: player, [id]: entry } });
  const path = () => join(dir, SCORES_FILE);
  const other = 'b'.repeat(32);

  it('rejects invalid player identities, board keys, entries and timestamps before loading any rows', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const bad = [
        file('invalid', player),
        ...[
          null,
          { name: 'A!' },
          { updatedAt: 'invalid' },
          { best: [] },
          { achievements: null },
          { achievements: { unknown: at } },
          { achievements: { wide: false } },
          { best: { 'metalMine|standard|x10': best } },
          { best: { [key]: null } },
          ...[
            { value: -1 },
            { value: '1' },
            { value: 1e13 },
            { at: '2026-02-31T00:00:00.000Z' },
            { gameId: 1 },
          ].map((damage) => ({ best: { [key]: { ...best, ...damage } } })),
        ].map((damage) => file(other, damage === null ? null : { ...player, ...damage })),
      ];
      for (const raw of bad) {
        await writeFile(path(), raw);
        const book = new ScoreBook(dir, 10);
        expect(book.ready).toBe(false);
        expect(book.players).toBe(0);
        await expect(book.submit(parsed(), 2000)).rejects.toThrow();
        expect(await readFile(path(), 'utf8')).toBe(raw);
      }
    } finally {
      log.mockRestore();
    }
  });

  it('keeps health live, refuses reads and writes until a repaired file is loaded on restart', async () => {
    const damaged = file(other, { ...player, best: undefined });
    await writeFile(path(), damaged);
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      start();
    } finally {
      log.mockRestore();
    }
    expect((await request('/api/health')).status).toBe(200);
    for (const url of ['/api/ready', '/scores', '/scores/', '/api/scores.json']) {
      const response = await request(url);
      expect(response.status).toBe(503);
      expect(response.headers.get('cache-control')).toBe('no-store');
    }
    expect((await post(submission())).status).toBe(503);
    expect(await readFile(path(), 'utf8')).toBe(damaged);
    await writeFile(path(), file(other, player));
    start();
    expect((await request('/api/ready')).status).toBe(200);
    expect(await (await request('/scores')).text()).toContain('Ada Vey');
  });
});
