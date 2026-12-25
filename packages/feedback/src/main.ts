import { DEFAULTS, scoresServer } from './server.ts';

/** Starts the scores server. FEEDBACK_DIR and PORT come from the container (deploy/compose.yml). */
const dir = process.env.FEEDBACK_DIR ?? '/data';
const port = Number(process.env.PORT ?? 8080);

const server = scoresServer({ ...DEFAULTS, dir });
server.requestTimeout = 60_000;
server.listen(port, () => {
  console.log(`scores service on :${String(port)}, writing to ${dir}`);
});

for (const signal of ['SIGTERM', 'SIGINT'] as const)
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
