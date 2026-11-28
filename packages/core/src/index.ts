/**
 * Pure game logic. See docs/ARCHITECTURE.md sections 5 to 11.
 * No I/O, no DOM, no clock, no Math.random. Time and randomness are passed in.
 */
export * from './state';
export { newGame, HOMEWORLD_ID, type NewGameOptions } from './newGame';
export { advance } from './advance';
export {
  applyCommand,
  COMMAND_ERROR_CODES,
  type Command,
  type CommandErrorCode,
  type CommandResult,
} from './commands';
export {
  affordableAt,
  buildOptions,
  nextEventTime,
  planetEconomy,
  planetList,
  resourcesAt,
  type BuildOption,
  type PlanetEconomy,
} from './views';
export { levelCost } from './economy';
export { randomUint32 } from './rng';
export type { Content } from '@slow-matter/content';
export { decodeSave, encodeSave, SaveError, type SaveFile } from './save';
