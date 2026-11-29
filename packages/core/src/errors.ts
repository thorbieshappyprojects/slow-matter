import type { GameState } from './state';

/** Each code has a locale entry `error.<code>`. */
export const COMMAND_ERROR_CODES = [
  'paused',
  'notPaused',
  'alreadyPaused',
  'unknownPlanet',
  'unknownBuilding',
  'unknownQueueItem',
  'maxLevel',
  'requirementsNotMet',
  'queueFull',
  'noFreeFields',
  'insufficientResources',
  'cancelHigherLevelFirst',
  'unknownResearch',
  'researchQueueFull',
  'unknownUnit',
  'invalidCount',
  'limitReached',
  'unknownOrder',
  'unknownFleet',
  'notRecallable',
  'invalidTarget',
  'targetIsOrigin',
  'noShips',
  'notEnoughShips',
  'fleetSlotsFull',
  'probesOnly',
  'missionNeedsSalvager',
  'missionNeedsArmedShips',
  'missionNeedsCargoShips',
  'cargoExceedsCapacity',
  'insufficientFuel',
  'invalidThrottle',
  'noDebris',
] as const;
export type CommandErrorCode = (typeof COMMAND_ERROR_CODES)[number];

export type CommandResult = { ok: true; state: GameState } | { ok: false; error: CommandErrorCode };

export const fail = (error: CommandErrorCode): CommandResult => ({ ok: false, error });
