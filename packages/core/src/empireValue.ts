import type { GameState, Planet } from './state';
import type { Content } from '@slow-matter/content';
import { dayValue, planetEconomy } from './economy';

/** The player's planets in id order, without occupied ones: those produce nothing and hold nothing. */
export function playerPlanets(state: GameState): Planet[] {
  return Object.keys(state.planets)
    .sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)))
    .map((id) => state.planets[id] as Planet)
    .filter((p) => p.occupation === null);
}

export function empireDayValue(state: GameState, content: Content): number {
  return playerPlanets(state).reduce(
    (sum, p) => sum + dayValue(planetEconomy(state, p, content).ratePerHour, content),
    0,
  );
}
