import { emptyAccount, settleNotes } from './account';
import { initialRecords } from './records';
import { chartMineFields } from './breakerSalvage';
import type { Content } from '@slow-matter/content';
import { recompute } from './economy';
import { MAP_VERSION, discover, extraFields, placePirateBases } from './map';
import { schedulePirateChecks } from './pirates';
import { makePlanet } from './colonies';
import { scheduleSample, takeSample } from './history';
import { initialCorrespondence } from './letters';
import { initialCharter, scheduleCollection, updateReserve } from './collection';
import { scheduleHouseChecks } from './demands';
import { scheduleSeamEvents } from './seamEvents';
import { scheduleFlare } from './flares';
import { initialHouses, placeHouseColonies } from './houses';
import { SCHEMA_VERSION, type GameState, type Guidance } from './state';
import { initialTraders, scheduleTraders } from './traders';

export interface NewGameOptions {
  difficulty?: string;
  gameSpeed?: string;
  guidance?: Guidance;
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
    settings: {
      difficulty,
      gameSpeed,
      paused: false,
      guidance: options.guidance ?? 'high',
      lessons: {},
    },
    fleets: {},
    hostiles: {},
    discovered: [],
    pirates: { salvage: {}, bases: {}, lastRaid: {}, destroyed: [] },
    debris: {},
    intel: {},
    traders: initialTraders(),
    houses: initialHouses(content),
    correspondence: initialCorrespondence(),
    account: emptyAccount(),
    charter: initialCharter(content),
    campaign: {
      pacts: {},
      records: initialRecords(),
      brokeAt: null,
      exports: 0,
      independentExports: 0,
      milestones: [],
      hadShipyard: false,
      saleDueAt: null,
      ending: null,
    },
    colonyNamesUsed: [],
    decisions: {},
    history: [],
  };

  const { planets, economy } = content;
  const homeworld = makePlanet(
    HOMEWORLD_ID,
    {
      // The proven claim in system 20 of the sector chart.
      system: planets.homeSystem,
      slot: planets.homeworld.slot,
      fields: planets.homeworld.fields + extraFields(planets.homeworld.fields, content),
      trait: null,
    },
    true,
    0,
    content,
    economy.startStock,
    'planet.homeworld',
  );
  // The starting ship comes with the equipment and is counted in the loan.
  homeworld.ships = { ...content.economy.startShips };
  state.planets[homeworld.id] = homeworld;
  recompute(state, homeworld, content);
  setUpSeam(state, content, homeworld.system);
  scheduleTraders(state, content);
  setUpHouses(state, content, homeworld.system);
  chartMineFields(state, homeworld.system, content);
  takeSample(state, content);
  scheduleSample(state, content);
  scheduleFlare(state, content, 0);
  if (content.charter.startingNotes > 0) {
    settleNotes(state, content, {
      kind: 'advance',
      party: 'lambda',
      notes: content.charter.startingNotes,
    });
  }
  scheduleCollection(state, content);
  updateReserve(state, content);
  scheduleSeamEvents(state, content);
  return state;
}

/** Map knowledge, pirate bases, and threat checks. */
export function setUpSeam(draft: GameState, content: Content, homeSystem: number): void {
  discover(draft, homeSystem);
  placePirateBases(draft, content, homeSystem);
  schedulePirateChecks(draft, content);
}

/** House colonies and conquest checks. */
export function setUpHouses(draft: GameState, content: Content, homeSystem: number): void {
  placeHouseColonies(draft, content, homeSystem);
  scheduleHouseChecks(draft, content);
}
