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

/**
 * The forecast, read for a player who is away: every report, plus when a queue runs empty and when
 * a store fills. Walks the forecast report by report, so a store's fill time uses the production
 * that holds at that point. A store already full now, or a queue already empty, is not news.
 */
export function alertsAhead(state: GameState, horizon: number, content: Content): Alert[] {
  if (state.settings.paused || horizon <= 0) return [];
  const items = forecast(state, horizon, content);
  const end = state.time + horizon;
  const alerts: Alert[] = items.map((i) => ({ kind: 'report', ...i }));
  const filled = new Set<string>();
  for (const p of Object.values(state.planets)) {
    const now = resourcesAt(p, state.time);
    for (const r of RESOURCES) if (now[r] >= p.stocks[r].capacity) filled.add(`${p.id}:${r}`);
  }
  const stops = [...new Set(items.map((i) => i.time)), end];
  const cur = cloneState(state);
  let i = 0;
  for (const stop of stops) {
    // Stores that fill before the next report, at the production that holds until then.
    for (const p of Object.values(cur.planets)) {
      const have = resourcesAt(p, cur.time);
      for (const r of RESOURCES) {
        const key = `${p.id}:${r}`;
        const s = p.stocks[r];
        if (filled.has(key) || s.ratePerHour <= 0 || s.capacity <= 0) continue;
        const at = have[r] >= s.capacity ? cur.time : reachesStock(s, s.capacity);
        if (at > stop) continue;
        filled.add(key);
        alerts.push({ kind: 'full', time: at, planetId: p.id, resource: r });
      }
    }
    if (stop > cur.time) advanceDraft(cur, stop, content);
    // Queues that ended with a report at this stop.
    for (; i < items.length && (items[i]?.time ?? Infinity) <= stop; i++) {
      const report = items[i]?.report;
      const queue = report ? QUEUE_OF[report.kind] : undefined;
      if (!report || !queue) continue;
      const planetId = 'planetId' in report && report.planetId ? report.planetId : null;
      const empty =
        queue === 'research'
          ? cur.research.queue.length === 0
          : planetId !== null &&
            (queue === 'build'
              ? cur.planets[planetId]?.queue.length === 0
              : cur.planets[planetId]?.shipyard.length === 0);
      if (!empty) continue;
      const home = Object.values(cur.planets).find((p) => p.homeworld)?.id ?? 'p1';
      alerts.push({ kind: 'idle', time: report.time, queue, planetId: planetId ?? home });
    }
  }
  return alerts.sort((a, b) => a.time - b.time);
}
