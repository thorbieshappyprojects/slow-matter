import { MISSIONS, SCHEMA_VERSION, type GameState, type WorkClock } from './state';

/**
 * One save is one JSON document: the game state plus the client's wall-clock bookkeeping
 * (ARCHITECTURE.md section 14). Clients without a wall clock, such as the CLI, omit `wall`.
 */
export interface SaveFile {
  format: 'slow-matter-save';
  state: GameState;
  wall?: { anchor: number; marks?: WallMark[] };
}

/**
 * One fixed point between game time and the real clock, kept by the client: at real time `real`
 * (ms) the game stood at `time`, and from there it ran `rate` game seconds per real second (0 while
 * paused). The client adds one at every pause, unpause, and clock-rate change, so it can tell the
 * real time of any game time. Data only: core never reads a clock.
 */
export interface WallMark {
  time: number;
  real: number;
  rate: number;
}

function wallMarks(raw: unknown): WallMark[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const marks: WallMark[] = [];
  for (const m of raw as unknown[]) {
    if (typeof m !== 'object' || m === null) return undefined;
    const { time, real, rate } = m as Record<string, unknown>;
    if (
      typeof time !== 'number' ||
      typeof real !== 'number' ||
      typeof rate !== 'number' ||
      !Number.isSafeInteger(time) ||
      !Number.isSafeInteger(real) ||
      time < (marks.at(-1)?.time ?? 0) ||
      !Number.isFinite(rate) ||
      rate < 0 ||
      rate > 300 ||
      time < 0 ||
      real < 0
    )
      return undefined;
    marks.push({ time, real, rate });
  }
  return marks;
}

export class SaveError extends Error {
  override name = 'SaveError';
}

export class NewerSaveError extends SaveError {
  override name = 'NewerSaveError';
}

export function encodeSave(file: SaveFile): string {
  return JSON.stringify(file);
}

/** Parses a save of the current schema. Throws SaveError for anything else, older saves included. */
export function decodeSave(text: string): SaveFile {
  // Check before allocating an object tree. Even a multi-year campaign has ample room.
  if (text.length > 64 * 1024 * 1024) throw new SaveError('save is too large');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SaveError('not valid JSON');
  }
  if (
    typeof raw !== 'object' ||
    raw === null ||
    (raw as { format?: unknown }).format !== 'slow-matter-save'
  ) {
    throw new SaveError('not a Slow Matter save');
  }
  const file = raw as { state?: unknown; wall?: unknown };
  if (typeof file.state !== 'object' || file.state === null)
    throw new SaveError('save has no state');
  const state = file.state as Record<string, unknown>;
  const version = state.schemaVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new SaveError('save has no schema version');
  }
  if (version > SCHEMA_VERSION) {
    throw new NewerSaveError(
      `save is from a newer version (schema ${String(version)}, this build reads ${String(SCHEMA_VERSION)})`,
    );
  }
  // 2.0 starts over: a save from version 1, or from an early 2.0 test, cannot be continued.
  if (version < 100) throw new SaveError('save is from Slow Matter 1');
  if (version < SCHEMA_VERSION) throw new SaveError('save is from an earlier 2.0 test build');
  validateState(state as unknown as GameState);
  const wall = file.wall as { anchor?: unknown; marks?: unknown } | undefined;
  const anchor = wall?.anchor;
  if (
    anchor !== undefined &&
    (typeof anchor !== 'number' || !Number.isSafeInteger(anchor) || anchor < 0)
  )
    throw new SaveError('invalid save clock');
  // Unreadable marks are dropped, not fatal: the client starts a new timeline from the anchor.
  const marks = wallMarks(wall?.marks);
  return {
    format: 'slow-matter-save',
    state: state as unknown as GameState,
    ...(typeof anchor === 'number' && Number.isFinite(anchor)
      ? { wall: marks ? { anchor, marks } : { anchor } }
      : {}),
  };
}

const record = (v: unknown) => typeof v === 'object' && v !== null && !Array.isArray(v);
const natural = (v: number) => Number.isSafeInteger(v) && v >= 0;

// Type assertions alone cannot protect a good backup from a truncated but parseable save.
function validateState(s: GameState): void {
  const invalid = () => {
    throw new SaveError('invalid game state');
  };
  try {
    if (
      !natural(s.time) ||
      !natural(s.seed) ||
      s.seed > 0xffffffff ||
      !natural(s.nextEventSeq) ||
      !natural(s.nextId) ||
      ![
        s.rngCounters,
        s.planets,
        s.research,
        s.research.levels,
        s.fleets,
        s.hostiles,
        s.settings,
        s.pirates,
        s.debris,
        s.intel,
        s.traders,
        s.houses,
        s.houses.houses,
        s.houses.colonies,
        s.pirates.bases,
        s.charter.arrears,
        s.charter.carried,
        s.charter.claimed,
        s.charter.delivered,
        s.correspondence,
        s.charter,
        s.campaign,
        s.decisions,
      ].every(record) ||
      ![
        s.events,
        s.inbox,
        s.discovered,
        s.history,
        s.campaign.milestones,
        s.traders.contracts,
        s.research.queue,
        s.colonyNamesUsed,
      ].every(Array.isArray) ||
      typeof s.settings.paused !== 'boolean' ||
      typeof s.settings.difficulty !== 'string' ||
      typeof s.settings.gameSpeed !== 'string' ||
      !s.planets.p1?.homeworld ||
      !natural(s.charter.principal) ||
      !natural(s.campaign.independentExports)
    )
      invalid();
    const rate = s.charter.reservePercent;
    if (rate !== undefined && (!natural(rate) || rate > 100)) invalid();
    for (const flag of [s.charter.refusePickup, s.charter.fillReserve])
      if (flag !== undefined && typeof flag !== 'boolean') invalid();
    for (const planet of Object.values(s.planets)) {
      for (const stock of Object.values(planet.stocks)) {
        const b = stock.reserve;
        if (
          b !== undefined &&
          (!record(b) ||
            !natural(b.saved) ||
            !natural(b.target) ||
            b.saved > b.target ||
            !natural(b.percent) ||
            b.percent > 100 ||
            !natural(b.fraction) ||
            b.fraction >= 100 ||
            stock === planet.stocks.fuel)
        )
          invalid();
      }
    }
    const checkWork = (work: WorkClock | undefined) => {
      if (work === undefined) return; // Queued or saved before emergency power.
      if (
        !natural(work.baseSeconds) ||
        !natural(work.remaining) ||
        work.remaining > work.baseSeconds * 1000 ||
        !natural(work.since) ||
        work.since > s.time ||
        !natural(work.rate) ||
        work.rate === 0 ||
        work.rate > 1000
      )
        invalid();
    };
    for (const item of s.research.queue) checkWork(item.work);
    const checkPair = (v: { metal: number; crystal: number }) => {
      if (!natural(v.metal) || !natural(v.crystal)) invalid();
    };
    const wrecks = s.traders.unchartedWrecks ?? [];
    if (!Array.isArray(wrecks)) invalid();
    const charted = new Set(s.discovered);
    for (const { target, debris } of wrecks) {
      if (
        !natural(target.system) ||
        !target.system ||
        !natural(target.slot) ||
        !target.slot ||
        charted.has(target.system)
      )
        invalid();
      charted.add(target.system);
      checkPair(debris);
    }
    for (const offer of s.traders.convoy?.offers ?? []) {
      if (offer.kind !== 'wreckChart') continue;
      const { target, debris } = offer.wreck;
      if (
        !natural(offer.notes) ||
        !offer.notes ||
        !wrecks.some(
          (w) =>
            w.target.system === target.system &&
            w.target.slot === target.slot &&
            w.debris.metal === debris.metal &&
            w.debris.crystal === debris.crystal,
        )
      )
        invalid();
    }
    for (const bill of [
      s.charter.arrears,
      s.charter.carried,
      ...(s.charter.manifest?.lines ?? []),
    ]) {
      checkPair(bill.loan);
      checkPair(bill.royalty);
    }
    const manifest = s.charter.manifest;
    if (manifest) {
      if (
        !natural(manifest.at) ||
        !natural(manifest.pickupAt) ||
        !Array.isArray(manifest.lines) ||
        manifest.lines.some((line) => !Object.hasOwn(s.planets, line.planetId))
      )
        invalid();
      if (manifest.notes && (!natural(manifest.notes.loan) || !natural(manifest.notes.royalty)))
        invalid();
    }
    const records = s.campaign.records;
    if (records && (!record(records.earned) || !natural(records.bestFortune ?? 0))) invalid();
    for (const report of s.inbox) {
      if (
        !natural(report.time) ||
        report.time > s.time ||
        typeof report.kind !== 'string' ||
        typeof report.id !== 'string' ||
        !/^r[0-9]+$/.test(report.id)
      )
        invalid();
    }
    const unique = new Set<number>();
    let time = s.time,
      seq = -1;
    for (const e of s.events) {
      if (
        !natural(e.time) ||
        !natural(e.seq) ||
        unique.has(e.seq) ||
        e.seq >= s.nextEventSeq ||
        e.time < time ||
        (e.time === time && e.seq <= seq) ||
        typeof e.kind !== 'string'
      )
        invalid();
      time = e.time;
      seq = e.seq;
      unique.add(seq);
    }
    for (const [id, p] of Object.entries(s.planets)) {
      if (
        p.id !== id ||
        !/^p[0-9]+$/.test(id) ||
        !Array.isArray(p.queue) ||
        !Array.isArray(p.shipyard) ||
        !Array.isArray(p.mercenaries) ||
        ![p.buildings, p.ships, p.defences].every(
          (counts) => record(counts) && Object.values(counts).every(natural),
        )
      )
        invalid();
      for (const order of p.shipyard) checkWork(order.work);
      for (const stock of [p.stocks.metal, p.stocks.crystal, p.stocks.fuel]) {
        if (
          !natural(stock.amount) ||
          !natural(stock.capacity) ||
          !Number.isSafeInteger(stock.ratePerHour) ||
          !natural(stock.since) ||
          stock.since > s.time
        )
          invalid();
      }
    }
    for (const [id, f] of Object.entries(s.fleets)) {
      if (
        f.id !== id ||
        !Object.hasOwn(s.planets, f.origin) ||
        !MISSIONS.includes(f.mission) ||
        (f.survey !== undefined && (typeof f.survey !== 'boolean' || f.mission !== 'probe')) ||
        !['outbound', 'returning', 'docked'].includes(f.phase) ||
        !natural(f.target.slot) ||
        !natural(f.target.system) ||
        !natural(f.departAt) ||
        !natural(f.arriveAt) ||
        !Object.values(f.ships).every(natural) ||
        ![f.cargo.metal, f.cargo.crystal, f.cargo.fuel].every(natural)
      )
        invalid();
    }
    if (
      s.account &&
      (!natural(s.account.notes) ||
        !natural(s.account.reserved ?? 0) ||
        !natural(s.account.earned) ||
        !record(s.account.licences) ||
        !Array.isArray(s.account.evidence) ||
        !Array.isArray(s.account.receipts))
    )
      invalid();
  } catch {
    invalid();
  }
}
