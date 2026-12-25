import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { scoresJson, scoresPage } from './scores-page.ts';
import { ScoreBook, parseSubmission, readQuery } from './scores.ts';

/** Public scores service. Only explicitly published records are accepted. */
export interface Options {
  /** Where the score file lives. */
  dir: string;
  /** Origins allowed to post: the app's web view, and the local dev server. */
  origins: readonly string[];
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
  scoresPerHour: 30,
  scoresPerDay: 2000,
  maxPlayers: 20000,
};

const MAX_SCORES_BODY = 16 * 1024;
/** Counts per key over a sliding window. */
export class Limiter {
  private readonly hits = new Map<string, number[]>();
  private readonly window: number;
  private readonly max: number;
  private nextCleanup = 0;

  constructor(window: number, max: number) {
    this.window = window;
    this.max = max;
  }

  /** Records a hit; false when the key is over its limit (the hit is then not counted). */
  take(key: string, now: number): boolean {
    if (now >= this.nextCleanup) {
      for (const [id, times] of this.hits) {
        if ((times.at(-1) ?? 0) <= now - this.window) this.hits.delete(id);
      }
      this.nextCleanup = now + this.window;
    }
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
        // Drain the request so the client receives the 413 response.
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

export function scoresServer(options: Options): Server {
  const now = options.now ?? Date.now;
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
    if (path === '/api/ready' && req.method === 'GET') {
      send(res, book.ready ? 200 : 503, { ok: book.ready });
      return;
    }
    const page = path === '/scores' || path === '/scores/';
    if (reading && book.broken && (page || path === '/api/scores.json')) {
      send(res, 503, { error: 'scores unavailable' });
      return;
    }
    if (page && reading) {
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
    if (path !== '/api/scores') {
      send(res, 404, { error: 'not found' });
      return;
    }
    if (origin && !options.origins.includes(origin)) {
      send(res, 403, { error: 'origin denied' });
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
      if (!(await book.submit(submission, at))) {
        send(res, 507, { error: 'boards full' });
        return;
      }
      send(res, 200, { ok: true });
    })().catch((err: unknown) => {
      console.error(err);
      if (!res.headersSent) send(res, 500, { error: 'not stored' });
    });
  });
}
