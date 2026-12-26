import { loadContent, type Content } from '@slow-matter/content';
import { migrateState } from './saveMigrations';
import { validReport } from './saveReports';
import { validEvents } from './saveEvents';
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

const MAX_SAVE_LENGTH = 64 * 1024 * 1024;

/** Reject an unreadable candidate before either storage backend can rotate its backup. */
export function encodeSave(file: SaveFile, content: Content = loadContent()): string {
  validateState(file.state, content);
  if (file.wall && !natural(file.wall.anchor)) throw new SaveError('invalid save clock');
  const text = JSON.stringify(file);
  if (text.length > MAX_SAVE_LENGTH) throw new SaveError('save is too large');
  return text;
}

/** Upgrade the private parsed state, then validate it before any simulation or write. */
export function decodeSave(text: string, content: Content = loadContent()): SaveFile {
  // Check before allocating an object tree. Even a multi-year campaign has ample room.
  if (text.length > MAX_SAVE_LENGTH) throw new SaveError('save is too large');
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
  const rawState = file.state as Record<string, unknown>;
  const version = rawState.schemaVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new SaveError('save has no schema version');
  }
  if (version > SCHEMA_VERSION) {
    throw new NewerSaveError(
      `save is from a newer version (schema ${String(version)}, this build reads ${String(SCHEMA_VERSION)})`,
    );
  }
  let state: GameState;
  try {
    state = migrateState(rawState) as unknown as GameState;
  } catch {
    throw new SaveError('unsupported save version or failed migration');
  }
  validateState(state, content);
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
    state,
    ...(typeof anchor === 'number' && Number.isFinite(anchor)
      ? { wall: marks ? { anchor, marks } : { anchor } }
      : {}),
  };
}

const record = (v: unknown) => typeof v === 'object' && v !== null && !Array.isArray(v);
const natural = (v: number) => Number.isSafeInteger(v) && v >= 0;

// Type assertions alone cannot protect a good backup from a truncated but parseable save.
function validateState(s: GameState, content: Content): void {
  const invalid = () => {
    throw new SaveError('invalid game state');
  };
  try {
    if (
      s.schemaVersion !== SCHEMA_VERSION ||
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
        s.pirates.salvage,
        s.campaign.records,
        s.campaign.pacts,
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
        s.traders.pickups,
        s.traders.contracts,
        s.research.queue,
        s.colonyNamesUsed,
      ].every(Array.isArray) ||
      !['low', 'medium', 'high'].includes(s.settings.guidance) ||
      !record(s.settings.lessons) ||
      !Object.values(s.settings.lessons).every((x) => ['seen', 'skipped', 'done'].includes(x)) ||
      typeof s.settings.paused !== 'boolean' ||
      !content.settings.difficulties.some((d) => d.id === s.settings.difficulty) ||
      !content.settings.gameSpeeds.some((speed) => speed.id === s.settings.gameSpeed) ||
      (s.settings.assisted !== undefined && typeof s.settings.assisted !== 'boolean') ||
      (s.settings.testInstant !== undefined && typeof s.settings.testInstant !== 'boolean') ||
      !s.planets.p1?.homeworld ||
      !natural(s.charter.principal) ||
      (s.charter.startingNotes !== undefined &&
        (!natural(s.charter.startingNotes) ||
          s.charter.startingNotes > content.charter.loanPrincipal)) ||
      !natural(s.campaign.independentExports)
    )
      invalid();
    const fare = s.charter.fare;
    if (
      !['conditional', 'earned', 'forfeited', 'redeemed'].includes(fare) ||
      ((fare === 'earned' || fare === 'redeemed') && s.charter.principal !== 0)
    )
      invalid();
    if (
      (s.campaign.returnedByShip !== undefined && !Object.is(s.campaign.returnedByShip, true)) ||
      (fare === 'redeemed' && s.campaign.returnedByShip) ||
      (fare === 'redeemed' || !!s.campaign.returnedByShip) !==
        (s.campaign.ending?.kind === 'returned') ||
      (s.campaign.ending?.kind === 'returned' && !s.settings.paused)
    )
      invalid();
    const orders = new Set<string>();
    for (const o of s.traders.pickups) {
      const live = o.completed === undefined;
      const v = o.voyage;
      const resource = (r: string) => ['metal', 'crystal', 'fuel'].includes(r);
      if (
        !o.id ||
        orders.has(o.id) ||
        !resource(o.sell) ||
        (!resource(o.buy) && o.buy !== 'notes') ||
        o.sell === o.buy ||
        ![o.initial, o.amount, o.minimum, o.posted, o.expires].every(natural) ||
        !o.initial ||
        !o.minimum ||
        o.amount > o.initial ||
        o.posted > s.time ||
        o.expires <= o.posted ||
        (live
          ? !['posted', 'matched', 'accepted'].includes(o.status) ||
            !s.planets[o.planetId] ||
            !o.amount ||
            o.expires < s.time ||
            !s.events.some(
              (e) =>
                e.kind === 'pickup' &&
                e.order === o.id &&
                e.step === 'expire' &&
                e.time === o.expires,
            )
          : !['settled', 'cancelled', 'expired', 'failed'].includes(o.status) ||
            o.completed === undefined ||
            !natural(o.completed) ||
            o.completed > s.time) ||
        (o.status === 'posted' && !!v) ||
        (['matched', 'accepted', 'settled'].includes(o.status) && !v)
      )
        invalid();
      orders.add(o.id);
      if (
        v &&
        (!v.id ||
          !v.carrier ||
          ![v.eta, v.hold, v.inventory, v.receive, v.fee, v.from].every(natural) ||
          v.receive < o.minimum ||
          v.hold < o.amount ||
          (o.buy !== 'notes' && v.receive > v.hold) ||
          typeof v.approved !== 'boolean' ||
          typeof v.vale !== 'boolean' ||
          (live &&
            (v.eta < s.time ||
              v.eta >= o.expires ||
              (o.buy !== 'notes' && v.inventory < v.receive) ||
              !s.events.some(
                (e) =>
                  e.kind === 'pickup' && e.order === o.id && e.step === 'visit' && e.time === v.eta,
              ))))
      )
        invalid();
    }
    const trip = s.campaign.earth;
    const terminal = s.campaign.ending && s.campaign.ending.kind !== 'independent';
    if (trip) {
      const out = trip.phase === 'outbound';
      if (
        !['trade', 'return', 'rescue'].includes(trip.kind) ||
        !['outbound', 'returning', 'waiting'].includes(trip.phase) ||
        ![
          trip.depart,
          trip.arrival,
          trip.back,
          trip.metal,
          trip.crystal,
          trip.fuel,
          trip.notes,
        ].every(natural) ||
        trip.depart > s.time ||
        trip.depart >= trip.arrival ||
        trip.back < trip.arrival ||
        !trip.fuel ||
        typeof trip.bulk !== 'boolean' ||
        (trip.bulk && (!s.campaign.houseName || trip.kind !== 'trade')) ||
        (trip.kind === 'trade'
          ? !(trip.metal + trip.crystal)
          : !!(trip.metal || trip.crystal || trip.notes)) ||
        (!terminal &&
          !s.events.some((e) =>
            out
              ? e.kind === 'earthArrive' && e.time === trip.arrival
              : e.kind === 'earthReturn' && e.time === trip.back,
          ))
      )
        invalid();
    }
    for (const p of [...Object.values(s.planets), ...Object.values(s.fleets)]) {
      if (
        p.ships.earthCarrier ||
        (trip && (p.ships.flagship || (trip.bulk && p.ships.bulkCarrier)))
      )
        invalid();
    }
    const rescue = s.campaign.rescue;
    if (
      rescue &&
      (!s.campaign.houseName ||
        !natural(rescue.deadline) ||
        !['distress', 'flagship', 'assay', 'safe'].includes(rescue.status) ||
        (rescue.status === 'distress'
          ? !s.events.some((e) => e.kind === 'rescueDeadline')
          : rescue.arrive === undefined ||
            !natural(rescue.arrive) ||
            rescue.arrive > rescue.deadline) ||
        (rescue.status === 'flagship' && trip?.kind !== 'rescue') ||
        (rescue.status === 'assay' &&
          !s.events.some((e) => e.kind === 'passageArrive' && e.time === rescue.arrive)))
    )
      invalid();
    const rate = s.charter.reservePercent;
    if (rate !== undefined && (!natural(rate) || rate > 100)) invalid();
    for (const flag of [s.charter.refusePickup, s.charter.fillReserve])
      if (flag !== undefined && typeof flag !== 'boolean') invalid();
    for (const planet of Object.values(s.planets)) {
      if (planet.shipyard.some((q) => q.unit === 'earthCarrier')) invalid();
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
    const checkWork = (work: WorkClock | undefined, active: boolean, paid: boolean) => {
      if (typeof paid !== 'boolean' || active !== (work !== undefined) || (active && !paid))
        invalid();
      if (work === undefined) return;
      if (
        !natural(work.baseSeconds) ||
        !work.baseSeconds ||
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
    for (const item of s.research.queue) {
      if ((item.startedAt === null) !== (item.endsAt === null)) invalid();
      checkWork(item.work, item.startedAt !== null, item.paid);
    }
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
        manifest.lines.length > 1 ||
        manifest.lines.some((line) => !Object.hasOwn(s.planets, line.planetId))
      )
        invalid();
      if (manifest.notes && (!natural(manifest.notes.loan) || !natural(manifest.notes.royalty)))
        invalid();
    }
    const records = s.campaign.records;
    if (!record(records.earned) || !natural(records.bestFortune ?? 0)) invalid();
    for (const report of s.inbox) if (!validReport(report, s.time)) invalid();
    if (!validEvents(s, content)) invalid();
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
      for (const order of p.shipyard) {
        if ((order.unitSeconds === null) !== (order.nextAt === null)) invalid();
        checkWork(order.work, order.unitSeconds !== null, order.paid);
      }
      for (const stock of [p.stocks.metal, p.stocks.crystal, p.stocks.fuel]) {
        if (
          !natural(stock.amount) ||
          !natural(stock.capacity) ||
          (stock.cargoLost !== undefined && !natural(stock.cargoLost)) ||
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
        (f.mission === 'export' &&
          (!f.export ||
            !natural(f.export.passageCost) ||
            !Number.isSafeInteger(f.export.quotedNet))) ||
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
      !record(s.account) ||
      !natural(s.account.notes) ||
      !natural(s.account.reserved ?? 0) ||
      !natural(s.account.earned) ||
      !record(s.account.licences) ||
      !Array.isArray(s.account.evidence) ||
      !Array.isArray(s.account.receipts)
    )
      invalid();
  } catch {
    invalid();
  }
}
