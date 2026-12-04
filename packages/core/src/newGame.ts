import type { Content } from '@slow-matter/content';
import { recompute } from './economy';
import { MAP_VERSION, discover, placePirateBases } from './map';
import { schedulePirateChecks } from './pirates';
import { drawInt } from './rng';
import { makePlanet } from './colonies';
import { scheduleSample, takeSample } from './history';
import { initialCorrespondence, startCorrespondence } from './letters';
import { initialStory } from './story';
import { initialVigil, scheduleVigil } from './vigil';
import { scheduleFlare } from './flares';
import { initialHouses, placeHouseColonies, scheduleHouseChecks } from './houses';
import { SCHEMA_VERSION, type GameState } from './state';
import { initialTraders, scheduleTraders } from './traders';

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
    mapVersion: MAP_VERSION,
    time: 0,
    nextEventSeq: 0,
    nextId: 1,
    events: [],
    rngCounters: {},
    planets: {},
    research: { levels: { ...content.economy.startResearch }, queue: [] },
    inbox: [],
    settings: { difficulty, gameSpeed, paused: false },
    fleets: {},
    hostiles: {},
    discovered: [],
    pirates: { bases: {}, lastRaid: {}, destroyed: [] },
    debris: {},
    intel: {},
    traders: initialTraders(),
    houses: initialHouses(content),
    correspondence: initialCorrespondence(),
    story: initialStory(),
    vigil: initialVigil(),
    nextColonyName: 0,
    history: [],
  };

  const { planets, economy } = content;
  const firstHomeSystem = (planets.homeRegion - 1) * planets.systemsPerRegion + 1;
  const homeworld = makePlanet(
    HOMEWORLD_ID,
    {
      system: drawInt(
        state,
        'map',
        firstHomeSystem,
        firstHomeSystem + planets.systemsPerRegion - 1,
      ),
      slot: planets.homeworld.slot,
      fields: planets.homeworld.fields,
      trait: null,
    },
    true,
    0,
    content,
    economy.startStock,
    'planet.homeworld',
  );
  state.planets[homeworld.id] = homeworld;
  recompute(state, homeworld, content);
  setUpSeam(state, content, homeworld.system);
  scheduleTraders(state, content);
  setUpHouses(state, content, homeworld.system);
  startCorrespondence(state, content);
  takeSample(state, content);
  scheduleSample(state, content);
  scheduleVigil(state, content);
  scheduleFlare(state, content, 0);
  return state;
}

/** Map knowledge, pirate bases, and threat checks. Also used to migrate schema 1 saves. */
export function setUpSeam(draft: GameState, content: Content, homeSystem: number): void {
  discover(draft, homeSystem);
  placePirateBases(draft, content, homeSystem);
  schedulePirateChecks(draft, content);
}

/** House colonies and conquest checks. Also used to migrate schema 3 saves. */
export function setUpHouses(draft: GameState, content: Content, homeSystem: number): void {
  placeHouseColonies(draft, content, homeSystem);
  scheduleHouseChecks(draft, content);
}
