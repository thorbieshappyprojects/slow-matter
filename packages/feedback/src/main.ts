import { DEFAULTS, feedbackServer } from './server.ts';

/** Starts the inbox. FEEDBACK_DIR and PORT come from the container (deploy/compose.yml). */
const dir = process.env.FEEDBACK_DIR ?? '/data';
const port = Number(process.env.PORT ?? 8080);

const server = feedbackServer({ ...DEFAULTS, dir });
server.requestTimeout = 60_000;
server.listen(port, () => {
  console.log(`feedback inbox on :${String(port)}, writing to ${dir}`);
});

for (const signal of ['SIGTERM', 'SIGINT'] as const)
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
