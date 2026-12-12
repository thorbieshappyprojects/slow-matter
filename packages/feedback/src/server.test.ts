import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULTS, Limiter, feedbackServer, parseReport, type Options } from './server.ts';

// A 1x1 PNG.
const PICTURE =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const report = (extra: Record<string, unknown> = {}) => ({
  format: 'slow-matter-feedback',
  takenAt: '2026-12-12T12:00:00.000Z',
  app: { version: '2.0', build: '17' },
  game: { id: '1', name: 'Game 1' },
  screen: '#fleet',
  clockRate: 1,
  note: 'The launch button is hidden.',
  device: 'iPhone',
  save: '{"format":"slow-matter-save"}',
  picture: PICTURE,
  ...extra,
});

let dir: string;
let url: string;
let close: () => Promise<void>;

async function start(options: Partial<Options> = {}) {
  const server = feedbackServer({ ...DEFAULTS, dir, ...options });
  await new Promise<void>((resolve) => {
    server.listen(0, resolve);
  });
  url = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;
  close = () =>
    new Promise((resolve) => {
      server.close(() => {
        resolve();
      });
    });
}

const post = (body: unknown, headers: Record<string, string> = {}) =>
  fetch(`${url}/api/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'feedback-'));
});
afterEach(async () => {
  await close();
  await rm(dir, { recursive: true, force: true });
});

describe('feedback inbox', () => {
  it('stores a report in its own folder: picture, note, save, details', async () => {
    await start();
    const res = await post(report());
    expect(res.status).toBe(201);
    const { id } = (await res.json()) as { id: string };
    expect(await readdir(dir)).toEqual([id]);
    expect(id).toMatch(/^\d{8}-\d{6}-b17-[0-9a-f]{6}$/);
    const files = (await readdir(join(dir, id))).sort();
    expect(files).toEqual(['note.txt', 'report.json', 'save.json', 'screenshot.png']);
    expect(await readFile(join(dir, id, 'note.txt'), 'utf8')).toBe(
      'The launch button is hidden.\n',
    );
    const details = JSON.parse(await readFile(join(dir, id, 'report.json'), 'utf8')) as Record<
      string,
      unknown
    >;
    expect(details).toMatchObject({ screen: '#fleet', hasSave: true });
    expect(details.picture).toBeUndefined();
  });

  it('refuses what is not a report', async () => {
    await start();
    expect((await post('nonsense')).status).toBe(400);
    expect((await post(report({ format: 'other' }))).status).toBe(400);
    expect((await post(report({ picture: Buffer.from('GIF89a').toString('base64') }))).status).toBe(
      400,
    );
    expect((await post(report({ note: 'x'.repeat(2001) }))).status).toBe(400);
    expect(await readdir(dir)).toEqual([]);
  });

  it('refuses a body over the size limit', async () => {
    await start();
    const res = await post(report({ save: 'x'.repeat(13 * 1024 * 1024) })).catch(() => null);
    // The server closes the connection; either way nothing is stored.
    if (res) expect(res.status).toBe(413);
    expect(await readdir(dir)).toEqual([]);
  });

  it('limits reports per address per hour', async () => {
    await start({ perHour: 2 });
    const from = { 'CF-Connecting-IP': '203.0.113.9' };
    expect((await post(report(), from)).status).toBe(201);
    expect((await post(report(), from)).status).toBe(201);
    expect((await post(report(), from)).status).toBe(429);
    expect((await post(report(), { 'CF-Connecting-IP': '203.0.113.10' })).status).toBe(201);
  });

  it('answers the app web view across origins, and no one else', async () => {
    await start();
    const preflight = await fetch(`${url}/api/feedback`, {
      method: 'OPTIONS',
      headers: { Origin: 'capacitor://localhost' },
    });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('access-control-allow-origin')).toBe('capacitor://localhost');
    const other = await post(report(), { Origin: 'https://example.com' });
    expect(other.headers.get('access-control-allow-origin')).toBeNull();
    expect((await fetch(`${url}/api/health`)).status).toBe(200);
    expect((await fetch(`${url}/anything`)).status).toBe(404);
  });

  it('a limiter forgets hits outside its window', () => {
    const limit = new Limiter(1000, 1);
    expect(limit.take('a', 0)).toBe(true);
    expect(limit.take('a', 500)).toBe(false);
    expect(limit.take('a', 1500)).toBe(true);
  });

  it('parses a report and drops unknown fields', () => {
    const parsed = parseReport({ ...report(), extra: 'x' });
    expect(typeof parsed === 'string' ? parsed : Object.keys(parsed)).not.toContain('extra');
  });
});
