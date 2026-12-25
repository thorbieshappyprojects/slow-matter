import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

assert.equal(process.versions.node.split('.')[0], '24');
const call = (path: string, init?: RequestInit) =>
  fetch('http://127.0.0.1:8080' + path, { signal: AbortSignal.timeout(5000), ...init });
async function withServer(run: () => Promise<void>) {
  const child = spawn(process.execPath, ['main.ts'], { stdio: ['ignore', 'pipe', 'inherit'] });
  const exit = once(child, 'exit');
  const timeout = setTimeout(() => {
    child.kill('SIGKILL');
  }, 15000);
  try {
    await Promise.race([
      once(child.stdout, 'data'),
      exit.then(() => assert.fail('startup failed')),
    ]);
    assert.equal((await call('/api/ready')).status, 200);
    await run();
  } finally {
    child.kill();
    await exit;
    clearTimeout(timeout);
  }
}

await withServer(async () => {
  const body = JSON.stringify({
    format: 'slow-matter-scores',
    player: { id: 'a'.repeat(32), name: 'Cafe\u0301' },
    app: { version: 'test', build: 'ci' },
    game: { id: '1', difficulty: 'standard', speed: 'x1' },
    records: { metalMine: 42 },
    achievements: [],
  });
  assert.equal((await call('/api/scores', { method: 'POST', body })).status, 200);
});
await withServer(async () => {
  assert.match(await (await call('/scores')).text(), /Café/);
  assert.match(await (await call('/api/scores.json')).text(), /Café/);
});
console.log('Production score service accepted a submission and recovered it on restart.');
