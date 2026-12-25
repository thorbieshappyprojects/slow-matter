import type { Content } from '@slow-matter/content';
import { difficultyOf, levelOf } from './economy';
import { schedule, unschedule } from './events';
import { sensorsLevel } from './modifiers';
import type { FleetBand, GameState, HostileFleet } from './state';

/** Local instruments identify the fleet independently of when it was detected. */
export function fleetReading(h: HostileFleet, level: number, content: Content) {
  const count = Object.values(h.ships).reduce((sum, n) => sum + n, 0);
  const band: FleetBand =
    count < content.pirates.mediumFleet
      ? 'small'
      : count < content.pirates.largeFleet
        ? 'medium'
        : 'large';
  const assembled = h.kind === 'pirateRaid' || h.stage === 'launched';
  return {
    band: assembled && level >= 1 ? band : null,
    size: assembled && level >= 2 ? count : null,
    types: assembled && level >= 3 ? Object.keys(h.ships).sort() : null,
    ships: assembled && level >= 4 ? { ...h.ships } : null,
  };
}

export function detectRaid(draft: GameState, id: string, content: Content): void {
  const h = draft.hostiles[id];
  if (!h?.undetected || h.arriveAt <= draft.time) return;
  const planet = draft.planets[h.target];
  if (!planet || planet.occupation) return;
  delete h.undetected;
  h.warnedAt = draft.time;
  draft.inbox.push({
    id: 'r' + String(draft.nextId++),
    time: draft.time,
    kind: 'raidWarning',
    hostileId: h.id,
    planetId: h.target,
    arriveAt: h.arriveAt,
    ...fleetReading(h, levelOf(planet, 'sensorArray'), content),
    ...(h.house ? { house: h.house } : {}),
    ...(h.sighting !== undefined ? { sighting: true } : {}),
  });
}

export function raidWarningSeconds(
  state: GameState,
  content: Content,
  level = sensorsLevel(state, content),
): number {
  const cap = content.researchById.sensors?.maxLevel ?? Infinity;
  return Math.min(level, cap) * difficultyOf(state, content).sensorMinutesPerLevel * 60;
}

/** Re-evaluate only unannounced raids. A new sensor can pick up a fleet already underway. */
export function scheduleDetection(draft: GameState, h: HostileFleet, content: Content): void {
  if (!h.undetected) return;
  unschedule(draft, (e) => e.kind === 'raidDetection' && e.hostileId === h.id);
  // A House explicitly announces a fleet sighting. Breakers under bond still need detecting.
  if (h.sighting !== undefined) {
    detectRaid(draft, h.id, content);
    return;
  }
  const warning = raidWarningSeconds(draft, content);
  if (!warning) return;
  const time = h.arriveAt - warning;
  if (time <= draft.time) detectRaid(draft, h.id, content);
  else schedule(draft, { kind: 'raidDetection', time, hostileId: h.id });
}
