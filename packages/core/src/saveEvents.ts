import { validOrder } from './prerequisites';
import { RESOURCES, type Content } from '@slow-matter/content';
import type { GameState, ResourceAmounts, ScheduledEvent } from './state';

const id = (v: string) => typeof v === 'string' && v.length > 0;
const positive = (v: number) => Number.isSafeInteger(v) && v > 0;
const cost = (v: ResourceAmounts, count = 1) =>
  RESOURCES.every(
    (r) => Number.isSafeInteger(v[r]) && v[r] >= 0 && Number.isSafeInteger(v[r] * count),
  );

// Payment order falls back to the numeric id. Moving an item first can give it a negative seq.
function validJob(job: { id: string; seq?: number }, prefix: string, nextId: number) {
  return (
    id(job.id) &&
    job.id.startsWith(prefix) &&
    /^[1-9]\d*$/.test(job.id.slice(1)) &&
    Number(job.id.slice(1)) < nextId &&
    (job.seq === undefined || Number.isSafeInteger(job.seq))
  );
}

function validLevel(
  catalog: Readonly<Record<string, { maxLevel?: number }>>,
  key: string,
  level: number,
) {
  return (
    id(key) &&
    Object.hasOwn(catalog, key) &&
    positive(level) &&
    level <= (catalog[key]?.maxLevel ?? Infinity)
  );
}

function validUnit(content: Content, unit: string, kind: string): boolean {
  if (!id(unit)) return false;
  if (kind === 'defence') return Object.hasOwn(content.defencesById, unit);
  return (
    kind === 'ship' && Object.hasOwn(content.shipsById, unit) && !content.shipsById[unit]?.houseOnly
  );
}

// Some events (e.g. reviews after a recall) legitimately outlive their targets.
// Validate their payloads without requiring every target to still exist.
function validPayload(e: ScheduledEvent): boolean {
  const planet = (v: string) => id(v) && /^p[0-9]+$/.test(v);
  switch (e.kind) {
    case 'buildComplete':
      return planet(e.planetId) && id(e.itemId);
    case 'researchComplete':
      return id(e.itemId);
    case 'unitBuilt':
      return planet(e.planetId) && id(e.orderId);
    case 'fleetArrive':
    case 'fleetReturn':
    case 'routeDepart':
      return id(e.fleetId);
    case 'interception':
      return id(e.fleetId) && id(e.house);
    case 'pickup':
      return id(e.order) && ['match', 'visit', 'expire'].includes(e.step);
    case 'cargoLoss':
      return planet(e.planetId) && ['metal', 'crystal', 'fuel'].includes(e.resource);
    case 'fuelDepleted':
    case 'energyStoreEmpty':
    case 'solarFlareEnd':
    case 'queueAffordable':
      return planet(e.planetId);
    case 'pirateCheck':
      return positive(e.region);
    case 'raidDetection':
    case 'hostileReview':
    case 'hostileArrive':
      return id(e.hostileId);
    case 'conquestStage':
      return id(e.hostileId) && ['ultimatum', 'launched'].includes(e.stage);
    case 'baseRespawn':
      return id(e.baseId);
    case 'mineSalvage':
      return positive(e.target.system) && positive(e.target.slot);
    case 'breakerSalvageArrive':
    case 'breakerSalvageHome':
      return id(e.runId);
    case 'convoyLeave':
      return id(e.convoyId);
    case 'contractExpire':
      return id(e.contractId);
    case 'mercenariesLeave':
      return planet(e.planetId) && id(e.groupId);
    case 'colonyRefit':
      return id(e.colonyId);
    case 'houseRetake':
      return planet(e.planetId) && id(e.house);
    case 'quenchAnswer':
      return planet(e.planetId) && (e.house === undefined || id(e.house));
    case 'houseCheck':
    case 'pactDeadline':
      return id(e.house);
    case 'decisionDue':
      return id(e.decisionId);
    case 'licenceArrives':
      return id(e.research);
    case 'earthArrive':
    case 'earthReturn':
    case 'driveInspection':
    case 'distress':
    case 'rescueDeadline':
    case 'passageArrive':
    case 'convoyArrive':
    case 'contractOffer':
    case 'solarFlare':
    case 'sample':
    case 'collectionManifest':
    case 'collectionWarning':
    case 'forcedSale':
    case 'seamEvent':
    case 'collectionPickup':
    case 'pactCourier':
    case 'guaranteeDeadline':
    case 'crewAnswer':
    case 'crewRoyalty':
      return true;
    default:
      e satisfies never;
      return false;
  }
}

/** Every running job owns exactly one completion. Paid jobs can still be waiting. */
export function validEvents(s: GameState, content: Content): boolean {
  const completions = new Map<string, ScheduledEvent>();
  const sequences = new Set<number>();
  let time = s.time,
    seq = -1;
  for (const e of s.events) {
    if (
      !Number.isSafeInteger(e.time) ||
      !Number.isSafeInteger(e.seq) ||
      e.seq < 0 ||
      sequences.has(e.seq) ||
      e.seq >= s.nextEventSeq ||
      e.time < time ||
      (e.time === time && e.seq <= seq) ||
      !validPayload(e)
    )
      return false;
    sequences.add(e.seq);
    time = e.time;
    seq = e.seq;
    if (e.kind === 'buildComplete' || e.kind === 'researchComplete' || e.kind === 'unitBuilt') {
      const key = e.kind === 'unitBuilt' ? e.orderId : e.itemId;
      if (completions.has(key)) return false;
      completions.set(key, e);
    }
  }

  const jobs = new Set<string>();
  function matches(
    key: string,
    kind: 'buildComplete' | 'researchComplete' | 'unitBuilt',
    planetId: string,
    paid: boolean,
    end: number | null,
    start: number | null,
  ): boolean {
    if (
      !id(key) ||
      jobs.has(key) ||
      typeof paid !== 'boolean' ||
      !id(planetId) ||
      !Object.hasOwn(s.planets, planetId)
    )
      return false;
    jobs.add(key);
    if (end === null) return start === null;
    if (!paid || start === null || !Number.isSafeInteger(start) || start < 0 || start > s.time)
      return false;
    const event = completions.get(key);
    if (
      event?.kind !== kind ||
      event.time !== end ||
      (event.kind !== 'researchComplete' && event.planetId !== planetId)
    )
      return false;
    return completions.delete(key);
  }
  for (const p of Object.values(s.planets)) {
    for (const [i, q] of p.queue.entries()) {
      if (
        !validJob(q, 'q', s.nextId) ||
        !validLevel(content.buildingsById, q.building, q.level) ||
        !cost(q.cost) ||
        (i > 0 && q.endsAt !== null) ||
        !matches(q.id, 'buildComplete', p.id, q.paid, q.endsAt, q.startedAt)
      )
        return false;
    }
    for (const [i, o] of p.shipyard.entries()) {
      if (
        !validJob(o, 'o', s.nextId) ||
        !validUnit(content, o.unit, o.kind) ||
        !positive(o.total) ||
        !Number.isSafeInteger(o.built) ||
        o.built < 0 ||
        o.built >= o.total ||
        (o.built > 0 && o.nextAt === null) ||
        !cost(o.unitCost, o.total) ||
        (o.unitSeconds !== null && !positive(o.unitSeconds)) ||
        (i > 0 && o.nextAt !== null) ||
        !matches(o.id, 'unitBuilt', p.id, o.paid, o.nextAt, o.work?.since ?? null)
      )
        return false;
    }
  }
  const labs = new Set<string>();
  for (const q of s.research.queue) {
    if (
      !validJob(q, 's', s.nextId) ||
      !validLevel(content.researchById, q.research, q.level) ||
      !cost(q.cost) ||
      (labs.has(q.planetId) && q.endsAt !== null) ||
      !matches(q.id, 'researchComplete', q.planetId, q.paid, q.endsAt, q.startedAt)
    )
      return false;
    labs.add(q.planetId);
  }
  // Check the local dependency graph before any saved completion or payment alarm can run.
  const fields = new Map<string, string>();
  for (const p of Object.values(s.planets)) {
    const lab = s.research.queue.filter((q) => q.planetId === p.id);
    if (!validOrder(s, p, content, p.queue, lab)) return false;
    const buildings = { ...p.buildings };
    for (const q of p.queue) {
      // A flare may have removed one or more levels during a paid upgrade.
      if (q.building !== 'solarArray' && q.level !== (buildings[q.building] ?? 0) + 1) return false;
      buildings[q.building] = q.level;
    }
    const research = { ...s.research.levels };
    for (const q of lab) {
      const owner = fields.get(q.research);
      if ((owner && owner !== p.id) || q.level !== (research[q.research] ?? 0) + 1) return false;
      fields.set(q.research, p.id);
      research[q.research] = q.level;
    }
  }
  return completions.size === 0;
}
