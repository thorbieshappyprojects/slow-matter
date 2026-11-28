import type { Content } from '@slow-matter/content';
import { recompute } from './economy';
import { drawInt } from './rng';
import { SCHEMA_VERSION, type GameState, type Planet, type Stock } from './state';

export interface NewGameOptions {
  difficulty?: string;
  gameSpeed?: string;
}

export const HOMEWORLD_ID = 'p1';

export function newGame(seed: number, content: Content, options: NewGameOptions = {}): GameState {
  const difficulty = options.difficulty ?? content.settings.defaultDifficulty;
  const gameSpeed = options.gameSpeed ?? content.settings.defaultGameSpeed;
  if (!content.settings.difficulties.some((d) => d.id === difficulty)) {
    throw new RangeError(`unknown difficulty "${difficulty}"`);
  }
  if (!content.settings.gameSpeeds.some((s) => s.id === gameSpeed)) {
    throw new RangeError(`unknown game speed "${gameSpeed}"`);
  }

  const state: GameState = {
    schemaVersion: SCHEMA_VERSION,
    seed: seed >>> 0,
    time: 0,
    nextEventSeq: 0,
    nextId: 1,
    events: [],
    rngCounters: {},
    planets: {},
    research: { levels: {} },
    inbox: [],
    settings: { difficulty, gameSpeed, paused: false },
  };

  const { planets, economy } = content;
  const firstHomeSystem = (planets.homeRegion - 1) * planets.systemsPerRegion + 1;
  const stock = (amount: number): Stock => ({ amount, since: 0, ratePerHour: 0, capacity: 0 });
  const homeworld: Planet = {
    id: HOMEWORLD_ID,
    homeworld: true,
    system: drawInt(state, 'map', firstHomeSystem, firstHomeSystem + planets.systemsPerRegion - 1),
    slot: planets.homeworld.slot,
    fields: planets.homeworld.fields,
    trait: null,
    buildings: { ...economy.startBuildings },
    stocks: {
      metal: stock(economy.startStock.metal),
      crystal: stock(economy.startStock.crystal),
      fuel: stock(economy.startStock.fuel),
    },
    queue: [],
  };
  state.planets[homeworld.id] = homeworld;
  recompute(state, homeworld, content);
  return state;
}
