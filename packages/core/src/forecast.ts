import type { Content } from '@slow-matter/content';
import { advance } from './advance';
import type { GameState, GameTime, Report } from './state';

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
    report.kind === 'vigilWarning' ||
    (report.kind === 'battle' &&
      (report.attacker.owner === 'pirates' || report.attacker.owner === 'vigil'))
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
export function notificationPlan(items: readonly ForecastItem[], limit: number): ForecastItem[] {
  const byTime = (a: ForecastItem, b: ForecastItem) => a.time - b.time;
  const hostile = items.filter((i) => i.hostile).sort(byTime);
  const rest = items.filter((i) => !i.hostile).sort(byTime);
  return [...hostile, ...rest].slice(0, Math.max(0, limit)).sort(byTime);
}
