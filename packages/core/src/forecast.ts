import { RESOURCES, type Content, type ResourceId } from '@slow-matter/content';
import { cloneState } from './clone';
import { advance, advanceDraft } from './advance';
import { reachesStock } from './stock';
import { resourcesAt } from './economy';
import type { GameState, GameTime, PlanetId, Report } from './state';

/**
 * What will happen if the player does nothing (ARCHITECTURE.md section 10). Because the game is
 * deterministic, this is exactly what will happen unless the player acts. Paused: nothing.
 */
export interface ForecastItem {
  time: GameTime;
  hostile: boolean;
  report: Report;
}

export function isHostileReport(report: Report): boolean {
  return (
    report.kind === 'raidWarning' ||
    (report.kind === 'battle' && report.attacker.owner === 'pirates')
  );
}

export function forecast(state: GameState, horizon: number, content: Content): ForecastItem[] {
  if (state.settings.paused || horizon <= 0) return [];
  const later = advance(state, state.time + horizon, content);
  return later.inbox
    .slice(state.inbox.length)
    .map((report) => ({ time: report.time, hostile: isHostileReport(report), report }));
}

/**
 * Picks what to schedule as local notifications under a platform limit: hostile warnings and
 * arrivals first, then the soonest of everything else. Returned in time order.
 */
export function notificationPlan<T extends { time: GameTime; hostile: boolean }>(
  items: readonly T[],
  limit: number,
): T[] {
  const byTime = (a: T, b: T) => a.time - b.time;
  const hostile = items.filter((i) => i.hostile).sort(byTime);
  const rest = items.filter((i) => !i.hostile).sort(byTime);
  return [...hostile, ...rest].slice(0, Math.max(0, limit)).sort(byTime);
}

/** Something worth telling a player who is away, at a game time. */
export type Alert =
  | { kind: 'report'; time: GameTime; hostile: boolean; report: Report }
  /** A queue ran out of work: a planet's build queue or shipyard, or the research queue. */
  | {
      kind: 'idle';
      time: GameTime;
      queue: 'build' | 'research' | 'shipyard';
      planetId: PlanetId;
    }
  /** A planet's store of one resource reaches its capacity. */
  | { kind: 'full'; time: GameTime; planetId: PlanetId; resource: ResourceId };

const QUEUE_OF: Partial<Record<Report['kind'], 'build' | 'research' | 'shipyard'>> = {
  buildComplete: 'build',
  researchComplete: 'research',
  unitsBuilt: 'shipyard',
};

/** A store may fill before the next report. Keep its prediction until that report is known. */
function predictedFills(state: GameState, filled: Set<string>) {
  const predictions: Extract<Alert, { kind: 'full' }>[] = [];
  for (const p of Object.values(state.planets)) {
    const have = resourcesAt(p, state.time);
    for (const resource of RESOURCES) {
      const stock = p.stocks[resource];
      if (filled.has(`${p.id}:${resource}`) || stock.ratePerHour <= 0 || stock.capacity <= 0)
        continue;
      const time =
        have[resource] >= stock.capacity ? state.time : reachesStock(stock, stock.capacity);
      predictions.push({ kind: 'full', time, planetId: p.id, resource });
    }
  }
  return predictions;
}

/**
 * Simulate once, yielding after each group of simultaneous events so the app can share time
 * with the UI. Inspect queues only after all events at that time, including new ones, have run.
 */
export function* alertSteps(
  state: GameState,
  horizon: number,
  content: Content,
): Generator<void, Alert[]> {
  if (state.settings.paused || horizon <= 0) return [];
  const end = state.time + horizon;
  if (!Number.isInteger(end)) throw new RangeError('game time must be an integer');
  const filled = new Set<string>();
  for (const p of Object.values(state.planets)) {
    const now = resourcesAt(p, state.time);
    for (const r of RESOURCES) if (now[r] >= p.stocks[r].capacity) filled.add(`${p.id}:${r}`);
  }
  const cur = cloneState(state);
  const alerts: Alert[] = [];
  let fills = predictedFills(cur, filled);
  function collectFills(stop: number) {
    for (const fill of fills) {
      if (fill.time > stop) continue;
      filled.add(`${fill.planetId}:${fill.resource}`);
      alerts.push(fill);
    }
  }

  while (cur.events[0] && cur.events[0].time <= end) {
    const start = cur.inbox.length;
    advanceDraft(cur, cur.events[0].time, content);
    if (cur.inbox.length > start) {
      collectFills(cur.time);
      for (const report of cur.inbox.slice(start)) {
        const queue = QUEUE_OF[report.kind];
        if (!queue) continue;
        const planetId = 'planetId' in report ? report.planetId : null;
        const planet = planetId ? cur.planets[planetId] : undefined;
        const empty =
          queue === 'research'
            ? cur.research.queue.length === 0
            : queue === 'build'
              ? planet?.queue.length === 0
              : planet?.shipyard.length === 0;
        if (!empty) continue;
        const target = planetId ?? Object.values(cur.planets).find((p) => p.homeworld)?.id ?? 'p1';
        alerts.push({ kind: 'idle', time: report.time, queue, planetId: target });
      }
      fills = predictedFills(cur, filled);
    }
    if (cur.campaign.ending?.kind === 'returned') break;
    yield;
  }
  collectFills(end);
  // Stable sorting preserves report order and puts reports before derived alerts at a tie.
  const reports = cur.inbox.slice(state.inbox.length).map((report): Alert => ({
    kind: 'report',
    time: report.time,
    hostile: isHostileReport(report),
    report,
  }));
  return [...reports, ...alerts].sort((a, b) => a.time - b.time);
}

/** Run without yielding when the app is about to be suspended. */
export function alertsAhead(state: GameState, horizon: number, content: Content): Alert[] {
  const steps = alertSteps(state, horizon, content);
  let result = steps.next();
  while (!result.done) result = steps.next();
  return result.value;
}
