/**
 * Balance bot (ARCHITECTURE.md section 16): runs the model player and prints metrics.
 *
 *   pnpm bot [--days 30] [--seed 1] [--runs 1] [--difficulty standard] [--policy turtle|raider|model] [--stand]
 *            [--json | --csv]
 *
 * The table shows the first run; --runs N adds a summary line per key metric across seeds.
 */
import { parseArgs } from 'node:util';
import { loadContent } from '@slow-matter/content';
import { POLICIES, runBot, type DayRow, type Policy, type RunResult } from './bot/model';

const { values } = parseArgs({
  options: {
    days: { type: 'string', default: '30' },
    seed: { type: 'string', default: '1' },
    runs: { type: 'string', default: '1' },
    difficulty: { type: 'string', default: 'standard' },
    policy: { type: 'string', default: 'turtle' },
    json: { type: 'boolean', default: false },
    csv: { type: 'boolean', default: false },
    stand: { type: 'boolean', default: false },
  },
});

const content = loadContent();
if (!(POLICIES as readonly string[]).includes(values.policy))
  throw new Error(`policy must be one of ${POLICIES.join(', ')}`);
const policy = values.policy as Policy;
const days = Number(values.days);
const seed = Number(values.seed);
const started = performance.now();
const runs: RunResult[] = [];
for (let i = 0; i < Number(values.runs); i++)
  runs.push(
    runBot(content, {
      seed: seed + i,
      difficulty: values.difficulty,
      days,
      policy,
      stand: values.stand,
    }),
  );
const seconds = (performance.now() - started) / 1000;

const short = (n: number) =>
  n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${String(Math.round(n / 1e3))}k` : String(n);

const COLUMNS: [string, (r: DayRow) => string | number][] = [
  ['day', (r) => r.day],
  ['planets', (r) => r.planets],
  ['mine', (r) => r.homeMetalMine],
  ['metal/h', (r) => r.metalPerHour],
  ['crystal/h', (r) => r.crystalPerHour],
  ['fuel/h', (r) => r.fuelPerHour],
  ['prod/day', (r) => short(r.productionPerDay)],
  ['stock', (r) => short(r.stockValue)],
  ['military', (r) => short(r.militaryValue)],
  ['raids', (r) => `${String(r.raidsSuffered)}/${String(r.raidsLost)}`],
  ['lost', (r) => short(r.lostValue)],
  ['yards', (r) => r.yardsBroken],
  ['holdings', (r) => `${String(r.holdingsWon)} (L${String(r.topHolding)})`],
  ['lost/retaken', (r) => `${String(r.coloniesLost)}/${String(r.coloniesRetaken)}`],
  ['gathered/line', (r) => `${short(r.topGathered)}/${short(r.stillLine)}`],
  ['strikes', (r) => `${String(r.strikes)}/${String(r.strikesLost)}`],
  ['act', (r) => r.act],
  ['records', (r) => r.records],
  ['research', (r) => `${String(r.researchLevels)} (RN${String(r.researchNetwork)})`],
  ['contracts', (r) => `${String(r.contractsFulfilled)}/${String(r.contractsOffered)}`],
  [
    'consignment (ask/held/cargo)',
    (r) =>
      r.consignment
        ? `${short(r.consignment.amount)} ${r.consignment.resource} / ${short(r.consignment.held)} / ${short(r.consignment.cargo)}`
        : '-',
  ],
];

const first = runs[0];
if (!first) process.exit(0);
if (values.json) {
  console.log(JSON.stringify(runs, null, 2));
} else if (values.csv) {
  const keys = Object.keys(first.days[0] ?? {}).filter((k) => k !== 'consignment');
  console.log(['seed', ...keys, 'askAmount', 'askResource', 'held', 'cargo'].join(','));
  for (const run of runs)
    for (const r of run.days) {
      const c = r.consignment;
      const cells = keys.map((k) => JSON.stringify(r[k as keyof DayRow]));
      console.log(
        [
          run.seed,
          ...cells,
          c?.amount ?? '',
          c?.resource ?? '',
          c?.held ?? '',
          c?.cargo ?? '',
        ].join(','),
      );
    }
} else {
  const table = first.days.map((r) => COLUMNS.map(([, f]) => String(f(r))));
  const widths = COLUMNS.map(([h], i) =>
    Math.max(h.length, ...table.map((row) => row[i]?.length ?? 0)),
  );
  const line = (cells: string[]) => cells.map((c, i) => c.padStart(widths[i] ?? 0)).join('  ');
  console.log(
    `seed ${String(first.seed)}, ${first.difficulty}, ${first.policy}, ${String(days)} days`,
  );
  console.log(line(COLUMNS.map(([h]) => h)));
  for (const row of table) console.log(line(row));
  console.log('');
  console.log(`first colony: day ${String(first.firstColonyDay ?? '-')}`);
  console.log(
    `acts began: ${Object.entries(first.actDays)
      .map(([act, day]) => `${act} on day ${String(day)}`)
      .join(', ')}`,
  );
  console.log(`commands: ${String(first.commands)}, refused: ${JSON.stringify(first.rejected)}`);
  if (runs.length > 1) {
    const at = (run: RunResult, d: number) => run.days[d - 1];
    console.log('');
    console.log(`across ${String(runs.length)} seeds (min / median / max):`);
    const spread = (label: string, f: (run: RunResult) => number | undefined) => {
      const xs = runs
        .map(f)
        .filter((x): x is number => x !== undefined)
        .sort((a, b) => a - b);
      if (xs.length === 0) return;
      const mid = xs[Math.floor(xs.length / 2)] ?? 0;
      console.log(
        `  ${label}: ${short(xs[0] ?? 0)} / ${short(mid)} / ${short(xs[xs.length - 1] ?? 0)}`,
      );
    };
    spread('first colony day', (r) => r.firstColonyDay ?? undefined);
    for (const d of [7, 14, 21, 28].filter((x) => x <= days)) {
      spread(`day ${String(d)} planets`, (r) => at(r, d)?.planets);
      spread(`day ${String(d)} production/day`, (r) => at(r, d)?.productionPerDay);
    }
    for (let act = 2; act <= 7; act++) spread(`act ${String(act)} day`, (r) => r.actDays[act]);
    for (const rec of ['tally', 'proof', 'seal', 'standard', 'registry', 'forge'])
      spread(`record ${rec} day`, (r) => r.recordDays[rec]);
    spread('holdings won', (r) => r.days[r.days.length - 1]?.holdingsWon);
    spread('top holding level', (r) => r.days[r.days.length - 1]?.topHolding);
    spread('colonies lost', (r) => r.days[r.days.length - 1]?.coloniesLost);
    spread('raids suffered', (r) => r.days[r.days.length - 1]?.raidsSuffered);
    spread('raids lost', (r) => r.days[r.days.length - 1]?.raidsLost);
    spread(
      'first day over the Still Line',
      (r) => r.days.find((d) => d.topGathered > d.stillLine)?.day,
    );
    spread('strikes warned', (r) => r.days[r.days.length - 1]?.strikesWarned);
    spread('strikes withdrawn', (r) => r.days[r.days.length - 1]?.strikesWithdrawn);
    spread('strikes met', (r) => r.days[r.days.length - 1]?.strikes);
    spread('strikes lost', (r) => r.days[r.days.length - 1]?.strikesLost);
    spread('strikes held', (r) => r.days[r.days.length - 1]?.strikesHeld);
  }
}
console.error(`${String(runs.length)} run(s) in ${seconds.toFixed(1)} s`);
