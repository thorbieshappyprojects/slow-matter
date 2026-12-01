import { charterWorld, logOnce, sendOnce } from './letters';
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
  // The hourly sample is also when the log notices slow time on the charter world.
  if (draft.time >= content.correspondence.clockDriftDays * 86_400) {
    const home = charterWorld(draft);
    if (home) logOnce(draft, content, 'clockDrift', { planetId: home.id });
  }
  // Ahead of conquest reviews the Chairs write, so the third clause of the Statute is no surprise:
  // the Quench Chair a week before, the Lambda Chair three days before.
  const start = difficultyOf(draft, content).conquestStartDay * 86_400;
  for (const notice of content.correspondence.conquestNotices) {
    if (draft.time >= start - notice.daysBefore * 86_400)
      sendOnce(draft, content, `reviewsAhead:${notice.house}`, notice.house, 'reviewsAhead');
  }
}
