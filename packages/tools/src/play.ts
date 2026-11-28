/**
 * Command-line client for milestone 2. Plays through applyCommand and advance only, exactly as the
 * app will. Game time moves only with `wait` and `next`, never with the wall clock.
 *
 *   pnpm play [save.json] [--seed N] [--difficulty standard] [--speed x1]
 */
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';
import { RESOURCES, loadContent, translate } from '@slow-matter/content';
import {
  HOMEWORLD_ID,
  SCHEMA_VERSION,
  advance,
  applyCommand,
  buildOptions,
  nextEventTime,
  newGame,
  planetEconomy,
  resourcesAt,
  type Command,
  type GameState,
  type Planet,
} from '@slow-matter/core';

const content = loadContent();
const t = (key: string, params?: Record<string, string | number>) =>
  translate(content.locale, key, params);
const n = (value: number) => value.toLocaleString('en-US');

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    seed: { type: 'string' },
    difficulty: { type: 'string' },
    speed: { type: 'string' },
  },
});
// pnpm runs scripts inside the package folder; INIT_CWD is where the command was typed.
const savePath = resolve(
  process.env.INIT_CWD ?? process.cwd(),
  positionals[0] ?? 'slow-matter-save.json',
);

interface SaveFile {
  format: 'slow-matter-save';
  state: GameState;
}

function load(path: string): GameState {
  const file = JSON.parse(readFileSync(path, 'utf8')) as { format?: unknown; state: GameState };
  if (file.format !== 'slow-matter-save') throw new Error(`${path} is not a Slow Matter save`);
  if (file.state.schemaVersion !== SCHEMA_VERSION) {
    throw new Error(
      `save schema ${String(file.state.schemaVersion)} is not supported (expected ${String(SCHEMA_VERSION)})`,
    );
  }
  return file.state;
}

/** Write to a temporary file and rename, keeping the previous save as a backup (ARCHITECTURE.md section 14). */
function save(path: string, state: GameState): void {
  const file: SaveFile = { format: 'slow-matter-save', state };
  writeFileSync(`${path}.tmp`, JSON.stringify(file));
  if (existsSync(path)) renameSync(path, `${path}.bak`);
  renameSync(`${path}.tmp`, path);
}

function fresh(): GameState {
  const seed =
    values.seed === undefined ? Math.floor(Math.random() * 2 ** 31) : Number(values.seed);
  const options = {
    ...(values.difficulty === undefined ? {} : { difficulty: values.difficulty }),
    ...(values.speed === undefined ? {} : { gameSpeed: values.speed }),
  };
  return newGame(seed, content, options);
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${String(seconds)}s`;
  const d = Math.floor(seconds / 86_400);
  const h = Math.floor((seconds % 86_400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const parts = [
    d && `${String(d)}d`,
    h && `${String(h)}h`,
    m && `${String(m)}m`,
    !d && s && `${String(s)}s`,
  ];
  return parts.filter(Boolean).join(' ');
}

export function parseDuration(text: string): number | null {
  const parts = [...text.matchAll(/(\d+)\s*([dhms])/g)];
  if (parts.length === 0 || parts.map((p) => p[0]).join('') !== text.replace(/\s+/g, ''))
    return null;
  const unit = { d: 86_400, h: 3600, m: 60, s: 1 } as const;
  return parts.reduce((sum, p) => sum + Number(p[1]) * unit[p[2] as keyof typeof unit], 0);
}

function clock(time: number): string {
  const day = Math.floor(time / 86_400);
  const rest = time % 86_400;
  const hh = String(Math.floor(rest / 3600)).padStart(2, '0');
  const mm = String(Math.floor((rest % 3600) / 60)).padStart(2, '0');
  const ss = String(rest % 60).padStart(2, '0');
  return `Day ${String(day)}, ${hh}:${mm}:${ss}`;
}

const buildingName = (id: string) => t(`building.${id}.name`);
const homeworld = (state: GameState) => state.planets[HOMEWORLD_ID] as Planet;

function status(state: GameState): string {
  const p = homeworld(state);
  const econ = planetEconomy(state, p, content);
  const have = resourcesAt(p, state.time);
  const row = (cells: string[]) =>
    cells.map((c, i) => (i === 0 ? c.padEnd(10) : c.padStart(12))).join('');
  const lines = [
    `${clock(state.time)}   ${state.settings.difficulty}, ${state.settings.gameSpeed}${state.settings.paused ? '   PAUSED' : ''}`,
    `${t('planet.homeworld')}: system ${String(p.system)}, slot ${String(p.slot)}, fields ${String(econ.fieldsUsed)} / ${String(econ.fieldsTotal)}`,
    '',
    row(['', 'stock', 'per hour', 'capacity', 'protected']),
    ...RESOURCES.map((r) =>
      row([
        t(`resource.${r}`),
        n(have[r]),
        n(econ.ratePerHour[r]),
        n(econ.capacity[r]),
        n(econ.protected[r]),
      ]),
    ),
    row([t('resource.energy'), `${n(econ.energySupply)} / ${n(econ.energyDemand)}`]),
    '',
    `Queue (${String(p.queue.length)} / ${String(econ.queueSlots)})`,
  ];
  if (p.queue.length === 0) lines.push('  empty');
  p.queue.forEach((q, i) => {
    const when =
      q.endsAt === null ? 'waiting' : `ready in ${formatDuration(q.endsAt - state.time)}`;
    lines.push(
      `  ${String(i + 1)}. ${buildingName(q.building)} ${String(q.level)}   ${when}   [${q.id}]`,
    );
  });
  return lines.join('\n');
}

function list(state: GameState): string {
  const options = buildOptions(state, homeworld(state), content);
  return options
    .map((o, i) => {
      const cost = RESOURCES.filter((r) => o.cost[r] > 0)
        .map((r) => `${n(o.cost[r])} ${t(`resource.${r}`).toLowerCase()}`)
        .join(', ');
      const note = o.blocker ? `   (${t(`error.${o.blocker}`)})` : '';
      const name = `${String(i + 1).padStart(2)}. ${buildingName(o.building)} ${String(o.level)} -> ${String(o.nextLevel)}`;
      return `${name.padEnd(34)}${cost.padEnd(44)}${formatDuration(o.seconds)}${note}`;
    })
    .join('\n');
}

/** Accepts a list number, an id, a full name, or a unique start of a name ("solar", "metal m"). */
function resolveBuilding(arg: string): string | null {
  const index = Number(arg);
  if (Number.isInteger(index) && index >= 1) return content.buildings[index - 1]?.id ?? null;
  const key = arg.toLowerCase().replace(/[\s_-]/g, '');
  if (key === '') return null;
  const names = content.buildings.map((b) => ({
    id: b.id,
    name: buildingName(b.id).toLowerCase().replace(/\s/g, ''),
  }));
  const exact = names.find((b) => b.id.toLowerCase() === key || b.name === key);
  if (exact) return exact.id;
  const prefixed = names.filter((b) => b.name.startsWith(key));
  return prefixed.length === 1 ? (prefixed[0]?.id ?? null) : null;
}

function inbox(state: GameState, count: number): string {
  const reports = state.inbox.slice(-count);
  if (reports.length === 0) return 'No reports.';
  return reports
    .map(
      (r) =>
        `${clock(r.time)}  ${t('report.buildComplete', { building: buildingName(r.building), level: r.level, planet: t('planet.homeworld') })}`,
    )
    .join('\n');
}

const HELP = `Commands:
  status | s              Planet, stock, energy, and queue
  list | l                What can be built, cost, time
  build | b <name or #>   Queue a building, e.g. "b metal mine" or "b 2"
  cancel | c <# or id>    Cancel a queued item by queue position or id
  wait | w <duration>     Let game time pass, e.g. 90s, 15m, 1h30m, 2d
  next | n                Wait until the next event
  inbox | i [count]       Latest reports
  pause / unpause         Freeze or resume the game
  new                     Start over (uses --seed, --difficulty, --speed)
  quit | q`;

let state = existsSync(savePath) ? load(savePath) : fresh();
save(savePath, state);

function command(cmd: Command): string {
  const result = applyCommand(state, cmd, content);
  if (!result.ok) return t(`error.${result.error}`);
  state = result.state;
  return status(state);
}

/** Moves game time forward and lists the reports issued on the way. */
function waitUntil(time: number): string {
  if (state.settings.paused) return t('error.paused');
  const seen = state.inbox.length;
  state = advance(state, time, content);
  const fresh = state.inbox.length - seen;
  return [fresh > 0 ? inbox(state, fresh) : '', status(state)].filter(Boolean).join('\n\n');
}

/** Returns the text to print, or null to quit. */
function handle(line: string): string | null {
  const [verb = '', ...rest] = line.trim().split(/\s+/);
  const arg = rest.join(' ');
  switch (verb.toLowerCase()) {
    case '':
      return '';
    case 'help':
    case 'h':
    case '?':
      return HELP;
    case 'status':
    case 's':
      return status(state);
    case 'list':
    case 'l':
      return list(state);
    case 'build':
    case 'b': {
      const building = resolveBuilding(arg);
      if (!building) return t('error.unknownBuilding');
      return command({ type: 'queueBuilding', planetId: HOMEWORLD_ID, building });
    }
    case 'cancel':
    case 'c': {
      const queue = homeworld(state).queue;
      const position = Number(arg);
      const itemId = Number.isInteger(position) && position >= 1 ? queue[position - 1]?.id : arg;
      return command({ type: 'cancelBuilding', planetId: HOMEWORLD_ID, itemId: itemId ?? arg });
    }
    case 'wait':
    case 'w': {
      const seconds = parseDuration(arg);
      if (seconds === null) return 'Give a duration such as 90s, 15m, 1h30m, or 2d.';
      return waitUntil(state.time + seconds);
    }
    case 'next':
    case 'n': {
      const next = nextEventTime(state);
      return next === null ? 'Nothing is scheduled.' : waitUntil(next);
    }
    case 'inbox':
    case 'i':
      return inbox(state, arg ? Number(arg) : 10);
    case 'pause':
    case 'unpause':
      return command({ type: verb.toLowerCase() as 'pause' | 'unpause' });
    case 'new':
      state = fresh();
      return status(state);
    case 'quit':
    case 'q':
    case 'exit':
      return null;
    default:
      return `Unknown command "${verb}". Type help.`;
  }
}

const rl = createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: process.stdin.isTTY,
});
const interactive = process.stdin.isTTY;
console.log(
  `${t('game.title')}. ${t('game.tagline')}\nSave: ${savePath}. Type help for commands.\n`,
);
console.log(status(state));
if (interactive) rl.setPrompt('\n> ');
if (interactive) rl.prompt();

for await (const line of rl) {
  if (!interactive) console.log(`\n> ${line}`);
  const output = handle(line);
  if (output === null) break;
  save(savePath, state);
  if (output) console.log(output);
  if (interactive) rl.prompt();
}
rl.close();
