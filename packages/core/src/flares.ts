import type { Content } from '@slow-matter/content';
import { recompute, settle, levelOf } from './economy';
import { schedule } from './events';
import { randomUint32 } from './rng';
import type { EventOf, GameState } from './state';

/**
 * The Solar flare (STORY_PLAN.md 10.5, GAME_DESIGN.md 11.4): every few days one planet with Solar
 * Arrays runs them low for some hours. It gives the Light Well its use: a well does not care.
 * Places and intervals come from the seed's `flare` stream, so no other random counter moves.
 */

const DAY = 86_400;
const HOUR = 3600;

/** Schedules the next flare after `from`, a set number of days apart. Mutates. */
export function scheduleFlare(draft: GameState, content: Content, from: number): void {
  const f = content.settings.solarFlare;
  const n = draft.events.filter((e) => e.kind === 'solarFlare').length + draft.nextId;
  const spread = Math.max(0, f.everyDaysMax - f.everyDaysMin) * DAY;
  const gap =
    f.everyDaysMin * DAY + (spread > 0 ? randomUint32(draft.seed, 'flare', n) % spread : 0);
  schedule(draft, { kind: 'solarFlare', time: Math.max(from, f.fromDay * DAY) + gap });
}

/** A flare starts at one planet with Solar Arrays, if there is one. Mutates. */
export function solarFlare(
  draft: GameState,
  _event: EventOf<'solarFlare'>,
  content: Content,
): void {
  scheduleFlare(draft, content, draft.time);
  const f = content.settings.solarFlare;
  const lit = Object.values(draft.planets)
    .filter((p) => !p.occupation && levelOf(p, 'solarArray') > 0)
    .sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
  if (lit.length === 0) return;
  const planet = lit[randomUint32(draft.seed, 'flare', draft.nextId) % lit.length];
  if (!planet) return;
  settle(planet, draft.time);
  planet.flareUntil = draft.time + f.hours * HOUR;
  recompute(draft, planet, content);
  schedule(draft, { kind: 'solarFlareEnd', time: planet.flareUntil, planetId: planet.id });
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'solarFlare',
    planetId: planet.id,
    until: planet.flareUntil,
  });
}

/** The flare is over: the arrays come back. Mutates. */
export function solarFlareEnd(
  draft: GameState,
  event: EventOf<'solarFlareEnd'>,
  content: Content,
): void {
  const planet = draft.planets[event.planetId];
  if (!planet) return;
  settle(planet, draft.time);
  recompute(draft, planet, content);
}
