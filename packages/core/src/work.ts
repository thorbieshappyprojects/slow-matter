import type { Content } from '@slow-matter/content';
import { schedule, unschedule } from './events';
import { sendOnce } from './letters';
import type { GameState, Planet, ResearchItem, WorkClock } from './state';

const FULL = 1000;

/** The grid supplies the normal load first. The yard and lab have their own backup power. */
export function workRate(coverage: number, content: Content): number {
  return FULL - Math.round(((FULL - coverage) * content.economy.maxPowerPenaltyPercent) / 100);
}

export function workSeconds(baseSeconds: number, rate: number): number {
  return Math.ceil((baseSeconds * FULL) / rate);
}

export function startWork(baseSeconds: number, rate: number, now: number): WorkClock {
  return { baseSeconds, remaining: baseSeconds * FULL, since: now, rate };
}

/** Only round the completion time. Keep fractional work across power changes and batch units. */
function remainingAt(work: WorkClock, now: number): number {
  return work.remaining - (now - work.since) * work.rate;
}

export function workView(work: WorkClock, now: number, units = 1) {
  const left = Math.max(0, remainingAt(work, now));
  const full = work.baseSeconds * FULL;
  return {
    progress: full > 0 ? 1 - left / full : 1,
    seconds: Math.ceil((left + (units - 1) * full) / work.rate),
  };
}

export function nextUnit(work: WorkClock, now: number): number {
  work.remaining = remainingAt(work, now) + work.baseSeconds * FULL;
  work.since = now;
  return now + Math.ceil(work.remaining / work.rate);
}

function changeRate(work: WorkClock, now: number, rate: number): number {
  work.remaining = remainingAt(work, now);
  work.since = now;
  work.rate = rate;
  // A grid event can share a timestamp with a just-finished unit. Its fractional
  // overrun belongs to the next unit, never to an earlier completion event.
  return now + Math.max(0, Math.ceil(work.remaining / rate));
}

export function updateResearchEnd(draft: GameState, item: ResearchItem, end: number): void {
  if (end === item.endsAt) return;
  item.endsAt = end;
  unschedule(draft, (e) => e.kind === 'researchComplete' && e.itemId === item.id);
  schedule(draft, { kind: 'researchComplete', time: end, itemId: item.id });
}

/** Adjust only unfinished work. Older saves have full-speed deadlines but no clocks. */
export function syncWork(draft: GameState, planet: Planet, rate: number, content: Content): void {
  const now = draft.time;
  const order = planet.shipyard[0];
  const lab = draft.research.queue.find((q) => q.planetId === planet.id && q.startedAt !== null);
  const yardRunning = order && order.nextAt !== null && order.nextAt >= now;
  const labRunning = lab && lab.endsAt !== null && lab.endsAt > now;
  if (yardRunning && order.unitSeconds !== null && order.nextAt !== null) {
    order.work ??= startWork(order.unitSeconds, FULL, order.nextAt - order.unitSeconds);
    if (order.work.rate !== rate) {
      const end = changeRate(order.work, now, rate);
      order.unitSeconds = workSeconds(order.work.baseSeconds, rate);
      if (end !== order.nextAt) {
        order.nextAt = end;
        unschedule(draft, (e) => e.kind === 'unitBuilt' && e.orderId === order.id);
        schedule(draft, { kind: 'unitBuilt', time: end, planetId: planet.id, orderId: order.id });
      }
    }
  }
  if (labRunning && lab.startedAt !== null && lab.endsAt !== null) {
    lab.work ??= startWork(lab.endsAt - lab.startedAt, FULL, lab.startedAt);
    if (lab.work.rate !== rate) updateResearchEnd(draft, lab, changeRate(lab.work, now, rate));
  }
  if (rate < FULL && (yardRunning || labRunning))
    sendOnce(draft, content, 'guidance:emergencyPower', 'kit', 'emergencyPower', {
      planetId: planet.id,
    });
}
