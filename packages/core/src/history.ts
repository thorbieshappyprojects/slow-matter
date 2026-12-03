import { sendOnce } from './letters';
import { deliveredAt } from './story';
import type { Content } from '@slow-matter/content';
import { difficultyOf, planetEconomy, resourcesAt } from './economy';
import { schedule } from './events';
import type { EventOf, GameState, HistorySample, PlanetSample } from './state';

/**
 * Production history for the dashboard: one sample per planet at a fixed interval, keeping the most
 * recent ones. Samples are taken by an event, so they are part of the deterministic state.
 */

export function takeSample(draft: GameState, content: Content): void {
  const planets: Record<string, PlanetSample> = {};
  for (const id of Object.keys(draft.planets).sort(
    (a, b) => Number(a.slice(1)) - Number(b.slice(1)),
  )) {
    const planet = draft.planets[id];
    if (!planet || planet.occupation) continue;
    const econ = planetEconomy(draft, planet, content);
    const stock = resourcesAt(planet, draft.time);
    planets[id] = {
      stock: [stock.metal, stock.crystal, stock.fuel],
      rate: [econ.ratePerHour.metal, econ.ratePerHour.crystal, econ.ratePerHour.fuel],
      potential: [
        econ.potentialPerHour.metal,
        econ.potentialPerHour.crystal,
        econ.potentialPerHour.fuel,
      ],
      capacity: [econ.capacity.metal, econ.capacity.crystal, econ.capacity.fuel],
      energy: [econ.energySupply, econ.energyDemand],
    };
  }
  const sample: HistorySample = { time: draft.time, planets };
  const keep = content.economy.historySamples;
  draft.history = [...draft.history, sample].slice(-keep);
}

export function scheduleSample(draft: GameState, content: Content): void {
  const step = content.economy.historyIntervalHours * 3600;
  schedule(draft, { kind: 'sample', time: (Math.floor(draft.time / step) + 1) * step });
}

export function sample(draft: GameState, _event: EventOf<'sample'>, content: Content): void {
  takeSample(draft, content);
  scheduleSample(draft, content);
  // Ahead of conquest reviews the Chairs write, so the third clause of the Statute is no surprise:
  // the Quench Chair a week before, the Lambda Chair three days before.
  const start = difficultyOf(draft, content).conquestStartDay * 86_400;
  for (const notice of content.correspondence.conquestNotices) {
    if (draft.time < start - notice.daysBefore * 86_400) continue;
    // A Chair that introduces itself gives notice no sooner than a set time after the introduction.
    if (notice.introducedBy) {
      const hello = deliveredAt(draft, notice.introducedBy);
      const gap = content.correspondence.story.introBeforeNoticeDays * 86_400;
      if (hello === null || draft.time < hello + gap) continue;
    }
    sendOnce(draft, content, `reviewsAhead:${notice.house}`, notice.house, 'reviewsAhead');
    // The notice explains the two ways out: cure and stay.
    for (const term of ['cure', 'stay'])
      if (!draft.story.terms.includes(term)) draft.story.terms.push(term);
  }
}
