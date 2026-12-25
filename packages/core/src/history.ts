import type { Content } from '@slow-matter/content';
import { planetEconomy, resourcesAt } from './economy';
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
}
