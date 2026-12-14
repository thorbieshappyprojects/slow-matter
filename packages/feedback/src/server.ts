import { randomBytes } from 'node:crypto';
import { mkdir, readdir, rename, writeFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { join } from 'node:path';
import { scoresJson, scoresPage } from './scores-page.ts';
import { ScoreBook, parseSubmission, readQuery } from './scores.ts';

/**
 * The feedback inbox on playslowmatter.com (docs/WEBSITE.md). Test builds of the app post a report:
 * the game screen, a note, the build, and the open game's save. Each lands in its own folder,
 * where the developer pulls it from (scripts/feedback-pull.sh). Nothing of it is ever served back.
 *
 * The same process keeps the public scores (scores.ts): POST /api/scores from players who opted
 * in, GET /scores (HTML) and GET /api/scores.json to read them.
 *
 * No dependencies, so it runs as plain `node server.ts` in a stock Node image.
 */

export interface Options {
  /** Where report folders are written. */
  dir: string;
  /** Origins allowed to post: the app's web view, and the local dev server. */
  origins: readonly string[];
  /** Reports one address may send per hour. */
  perHour: number;
  /** Reports accepted per day from everyone together. */
  perDay: number;
  /** Folders kept at most; beyond it the inbox refuses until it is emptied. */
  maxReports: number;
  /** Score submissions one address may send per hour. */
  scoresPerHour: number;
  /** Score submissions accepted per day from everyone together. */
  scoresPerDay: number;
  /** Players kept on the score boards at most; new players are refused beyond it. */
  maxPlayers: number;
  /** The clock, for tests. */
  now?: () => number;
}

export const DEFAULTS: Omit<Options, 'dir'> = {
  origins: ['capacitor://localhost', 'https://localhost', 'http://localhost:5173'],
  perHour: 20,
  perDay: 300,
  maxReports: 2000,
  scoresPerHour: 30,
  scoresPerDay: 2000,
  maxPlayers: 20000,
};

const MAX_BODY = 12 * 1024 * 1024;
const MAX_SCORES_BODY = 16 * 1024;
const MAX_PICTURE = 8 * 1024 * 1024;
const MAX_SAVE = 3 * 1024 * 1024;
const MAX_NOTE = 2000;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** One report as the app sends it (packages/app/src/game/feedback.ts). */
export interface Report {
  format: 'slow-matter-feedback';
  takenAt: string;
  app: { version: string; build: string };
  game: { id: string; name: string };
  screen: string;
  clockRate: number;
  note: string;
  device: string;
  save: string | null;
  /** The game screen, PNG in base64. */
  picture: string;
}

const short = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;

/** The report, or why it is refused. */
export function parseReport(body: unknown): Report | string {
  if (typeof body !== 'object' || body === null) return 'not an object';
  const r = body as Record<string, unknown>;
  if (r.format !== 'slow-matter-feedback') return 'not a feedback report';
  const app = r.app as Record<string, unknown> | undefined;
  const game = r.game as Record<string, unknown> | undefined;
  if (!app || !short(app.version, 20) || !short(app.build, 20)) return 'no build';
  if (!game || !short(game.id, 10) || !short(game.name, 80)) return 'no game';
  if (!short(r.takenAt, 40) || !short(r.screen, 200) || !short(r.device, 400)) return 'bad fields';
  if (typeof r.clockRate !== 'number' || !Number.isFinite(r.clockRate)) return 'bad clock rate';
  if (!short(r.note, MAX_NOTE)) return 'note too long';
  if (r.save !== null && !short(r.save, MAX_SAVE)) return 'save too large';
  if (!short(r.picture, Math.ceil((MAX_PICTURE * 4) / 3))) return 'picture too large';
  const png = Buffer.from(r.picture, 'base64');
  if (png.length < PNG.length || !png.subarray(0, PNG.length).equals(PNG)) return 'not a PNG';
  return {
    format: 'slow-matter-feedback',
    takenAt: r.takenAt,
    app: { version: app.version, build: app.build },
    game: { id: game.id, name: game.name },
    screen: r.screen,
    clockRate: r.clockRate,
    note: r.note,
    device: r.device,
    save: r.save,
    picture: r.picture,
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** A folder name that sorts by time: 20261212-140501-b16-3fa9c1. */
export function folderName(report: Report, at: number): string {
  const d = new Date(at);
  const stamp = `${String(d.getUTCFullYear())}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}-${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}`;
  const build = report.app.build.replace(/[^0-9A-Za-z.]/g, '');
  return `${stamp}-b${build}-${randomBytes(3).toString('hex')}`;
}

/** Writes one report: picture, note, save, and the rest as JSON. All or nothing. */
export async function store(dir: string, report: Report, at: number): Promise<string> {
  const name = folderName(report, at);
  const temp = join(dir, `.tmp-${name}`);
  await mkdir(temp, { recursive: true });
  await writeFile(join(temp, 'screenshot.png'), Buffer.from(report.picture, 'base64'));
  await writeFile(join(temp, 'note.txt'), `${report.note}\n`);
  if (report.save !== null) await writeFile(join(temp, 'save.json'), report.save);
  // The picture and the save are files of their own.
  const details: Partial<Report> = { ...report };
  delete details.picture;
  delete details.save;
  await writeFile(
    join(temp, 'report.json'),
    `${JSON.stringify({ ...details, hasSave: report.save !== null, receivedAt: new Date(at).toISOString() }, null, 2)}\n`,
  );
  await rename(temp, join(dir, name));
  return name;
}

/** Counts per key over a sliding window. */
export class Limiter {
  private readonly hits = new Map<string, number[]>();
  private readonly window: number;
  private readonly max: number;

  constructor(window: number, max: number) {
    this.window = window;
    this.max = max;
  }

  /** Records a hit; false when the key is over its limit (the hit is then not counted). */
  take(key: string, now: number): boolean {
    const recent = (this.hits.get(key) ?? []).filter((t) => t > now - this.window);
    if (recent.length >= this.max) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    return true;
  }
}

function readBody(req: IncomingMessage, max: number): Promise<Buffer | null> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > max) {
        resolve(null);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      resolve(Buffer.concat(chunks));
    });
    req.on('error', reject);
  });
}

function send(res: ServerResponse, status: number, body: Record<string, unknown>): void {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

/** The JSON body, or null after answering 413 or 400. */
async function readJson(
  req: IncomingMessage,
  res: ServerResponse,
  max: number,
): Promise<{ value: unknown } | null> {
  const body = await readBody(req, max);
  if (body === null) {
    send(res, 413, { error: 'too large' });
    return null;
  }
  try {
    return { value: JSON.parse(body.toString('utf8')) as unknown };
  } catch {
    send(res, 400, { error: 'not JSON' });
    return null;
  }
}

function preflight(res: ServerResponse): void {
  res.writeHead(204, {
    'Access-Control-Allow-Methods': 'POST',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
  });
  res.end();
}

/** Public, briefly cached reads: the Scores page and its JSON. */
function sendPublic(req: IncomingMessage, res: ServerResponse, type: string, body: string): void {
  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'public, max-age=60',
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}

export function feedbackServer(options: Options): Server {
  const now = options.now ?? Date.now;
  const perAddress = new Limiter(3600_000, options.perHour);
  const everyone = new Limiter(86_400_000, options.perDay);
  const scoresPerAddress = new Limiter(3600_000, options.scoresPerHour);
  const scoresEveryone = new Limiter(86_400_000, options.scoresPerDay);
  const book = new ScoreBook(options.dir, options.maxPlayers);

  return createServer((req, res) => {
    const origin = req.headers.origin;
    if (origin && options.origins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    const [path = '', search = ''] = (req.url ?? '').split('?', 2);
    const reading = req.method === 'GET' || req.method === 'HEAD';
    if (path === '/api/health' && req.method === 'GET') {
      send(res, 200, { ok: true });
      return;
    }
    if ((path === '/scores' || path === '/scores/') && reading) {
      const q = readQuery(search);
      sendPublic(
        req,
        res,
        'text/html; charset=utf-8',
        scoresPage(book.standings(q.difficulty, q.speed)),
      );
      return;
    }
    if (path === '/api/scores.json' && reading) {
      const q = readQuery(search);
      sendPublic(
        req,
        res,
        'application/json',
        JSON.stringify(scoresJson(book.standings(q.difficulty, q.speed))),
      );
      return;
    }
    if (path !== '/api/feedback' && path !== '/api/scores') {
      send(res, 404, { error: 'not found' });
      return;
    }
    if (req.method === 'OPTIONS') {
      preflight(res);
      return;
    }
    if (req.method !== 'POST') {
      send(res, 405, { error: 'POST only' });
      return;
    }
    const forwarded = req.headers['cf-connecting-ip'];
    const address =
      (Array.isArray(forwarded) ? forwarded[0] : forwarded) ?? req.socket.remoteAddress ?? '?';

    if (path === '/api/scores') {
      void (async () => {
        const body = await readJson(req, res, MAX_SCORES_BODY);
        if (body === null) return;
        const submission = parseSubmission(body.value);
        if (typeof submission === 'string') {
          send(res, 400, { error: submission });
          return;
        }
        const at = now();
        if (!scoresPerAddress.take(address, at) || !scoresEveryone.take('all', at)) {
          send(res, 429, { error: 'too many submissions, try later' });
          return;
        }
        if (book.broken) {
          send(res, 503, { error: 'scores unavailable' });
          return;
        }
        if (!book.merge(submission, at)) {
          send(res, 507, { error: 'boards full' });
          return;
        }
        await mkdir(options.dir, { recursive: true });
        await book.save();
        send(res, 200, { ok: true });
      })().catch((err: unknown) => {
        console.error(err);
        if (!res.headersSent) send(res, 500, { error: 'not stored' });
      });
      return;
    }

    void (async () => {
      const body = await readJson(req, res, MAX_BODY);
      if (body === null) return;
      const report = parseReport(body.value);
      if (typeof report === 'string') {
        send(res, 400, { error: report });
        return;
      }
      const at = now();
      if (!perAddress.take(address, at) || !everyone.take('all', at)) {
        send(res, 429, { error: 'too many reports, try later' });
        return;
      }
      await mkdir(options.dir, { recursive: true });
      // Report folders only: the score file lives beside them.
      const kept = (await readdir(options.dir, { withFileTypes: true })).filter(
        (e) => e.isDirectory() && !e.name.startsWith('.'),
      ).length;
      if (kept >= options.maxReports) {
        send(res, 507, { error: 'inbox full' });
        return;
      }
      const id = await store(options.dir, report, at);
      send(res, 201, { id });
    })().catch((err: unknown) => {
      console.error(err);
      if (!res.headersSent) send(res, 500, { error: 'not stored' });
    });
  });
}
