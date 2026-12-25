import { RESOURCES } from '@slow-matter/content';
import { resourcesAt } from './economy';
import { planetAt } from './map';
import type { GameState, GameTime, PlanetId, Report, ResourceAmounts } from './state';

/**
 * What happened while the player was away: the reports logged between two moments, grouped by the
 * planet they concern, with each planet's change in stock. A pure view: it never changes state.
 */

export interface PlanetAway {
  planetId: PlanetId;
  /** Founded while the player was away. */
  isNew: boolean;
  /** Stock now minus stock then. A new planet counts from zero. */
  gained: ResourceAmounts;
  reports: Report[];
}

export interface AwaySummary {
  from: GameTime;
  to: GameTime;
  planets: PlanetAway[];
  /** Reports that concern no one planet: research, surveys, fleets elsewhere. */
  empire: Report[];
  /** Letters and story entries that came while away, oldest first (STORY_PLAN.md 1.2). */
  letters: Extract<Report, { kind: 'letter' }>[];
}

/** The planet a report concerns, if it is one of the player's. */
function planetOf(state: GameState, report: Report): PlanetId | null {
  if ('planetId' in report && report.planetId && state.planets[report.planetId])
    return report.planetId;
  if ('target' in report && report.target && 'system' in report.target) {
    const p = planetAt(state, report.target);
    if (p) return p.id;
  }
  return null;
}

export function awaySummary(before: GameState, after: GameState): AwaySummary {
  const fresh = after.inbox.filter((r) => r.time > before.time);
  const letters = fresh.filter((r) => r.kind === 'letter');
  const planets: PlanetAway[] = Object.values(after.planets)
    .filter((p) => !p.occupation)
    .map((p) => {
      const was = before.planets[p.id];
      const now = resourcesAt(p, after.time);
      const then = was ? resourcesAt(was, before.time) : { metal: 0, crystal: 0, fuel: 0 };
      const gained = { metal: 0, crystal: 0, fuel: 0 };
      for (const r of RESOURCES) gained[r] = Math.floor(now[r] - then[r]);
      return { planetId: p.id, isNew: !was, gained, reports: [] };
    });
  const byId = new Map(planets.map((p) => [p.planetId, p]));
  const empire: Report[] = [];
  for (const r of fresh) {
    if (r.kind === 'letter') continue;
    const at = planetOf(after, r);
    const planet = at ? byId.get(at) : undefined;
    if (planet) planet.reports.push(r);
    else empire.push(r);
  }
  return { from: before.time, to: after.time, planets, empire, letters };
}
