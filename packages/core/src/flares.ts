import type { Content } from '@slow-matter/content';
import { recompute, settle, levelOf } from './economy';
import { schedule } from './events';
import { randomUint32, worldEventCounter } from './rng';
import type { EventOf, GameState } from './state';
import { offerFlare } from './seamEvents';

/**
 * The Solar flare (STORY_PLAN.md 10.5, GAME_DESIGN.md 11.4): every few days one planet with Solar
 * Arrays runs them low for some hours. It gives the Light Well its use: a well does not care.
 * Places and intervals come from the seed's `flare` stream, so no other random counter moves.
 */

const DAY = 86_400;

/** Schedules the next flare after `from`, a set number of days apart. Mutates. */
export function scheduleFlare(draft: GameState, content: Content, from: number): void {
  const f = content.settings.solarFlare;
  const n = draft.events.filter((e) => e.kind === 'solarFlare').length + worldEventCounter(draft);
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
  const lit = Object.values(draft.planets)
    .filter((p) => !p.occupation && levelOf(p, 'solarArray') > 0)
    .sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
  if (lit.length === 0) return;
  const planet = lit[randomUint32(draft.seed, 'flare', worldEventCounter(draft)) % lit.length];
  if (!planet) return;
  // The light arrives first: the founder decides before the particles do (wave 9).
  offerFlare(draft, planet, content);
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
