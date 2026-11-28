import type { Content } from '@slow-matter/content';
import { nextLevel, queueBlocker, type CommandErrorCode } from './commands';
import {
  buildSeconds,
  levelCost,
  levelOf,
  planetEconomy,
  resourcesAt,
  type PlanetEconomy,
} from './economy';
import type { GameState, GameTime, Planet, ResourceAmounts } from './state';

/** Pure read-only views for display. They never change state. */

export { resourcesAt, planetEconomy, type PlanetEconomy };

export interface BuildOption {
  building: string;
  level: number;
  nextLevel: number;
  cost: ResourceAmounts;
  /** Estimated with the current Assembly Works level. Fixed when construction starts. */
  seconds: number;
  blocker: CommandErrorCode | null;
}

export function buildOptions(state: GameState, planet: Planet, content: Content): BuildOption[] {
  return content.buildings.map((b) => {
    const next = nextLevel(planet, b.id);
    const cost = levelCost(content, b.id, next);
    return {
      building: b.id,
      level: levelOf(planet, b.id),
      nextLevel: next,
      cost,
      seconds: buildSeconds(state, planet, cost, content),
      blocker: queueBlocker(state, planet, b.id, content),
    };
  });
}

/** Planets in id order. Use this rather than Object.values where order matters. */
export function planetList(state: GameState): Planet[] {
  return Object.keys(state.planets)
    .sort()
    .map((id) => state.planets[id] as Planet);
}

export function nextEventTime(state: GameState): GameTime | null {
  return state.events[0]?.time ?? null;
}
