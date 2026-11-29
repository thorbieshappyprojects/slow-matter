/**
 * Pure game logic. See docs/ARCHITECTURE.md sections 5 to 11.
 * No I/O, no DOM, no clock, no Math.random. Time and randomness are passed in.
 */
export * from './state';
export { newGame, HOMEWORLD_ID, type NewGameOptions } from './newGame';
export { advance } from './advance';
export { applyCommand, type Command } from './commands';
export { COMMAND_ERROR_CODES, type CommandErrorCode, type CommandResult } from './errors';
export { forecast, notificationPlan, isHostileReport, type ForecastItem } from './forecast';
export { planFleet, fleetBlocker, type FleetPlan, type SendFleet } from './fleets';
export {
  affordableAt,
  battleForecast,
  buildOptions,
  colonyLimit,
  convoyRaidForecast,
  exposureView,
  garrisonView,
  houseStrength,
  hostileViews,
  nextEventTime,
  planetEconomy,
  planetList,
  planetThreat,
  researchOptions,
  resourcesAt,
  systemView,
  unitOptions,
  type BuildOption,
  type ColonyLimit,
  type ExposureView,
  type HostileView,
  type PlanetEconomy,
  type PlanetThreat,
  type ResearchOption,
  type SlotView,
  type UnitOption,
} from './views';
export { levelCost } from './economy';
export { regionOf, mapSlot, type SlotContent } from './map';
export { fleetSlots, sensorsLevel } from './modifiers';
export { resolveBattle, type BattleResult } from './combat';
export { countsValue, unitValue, valueOf } from './units';
export { randomUint32 } from './rng';
export { exchangeQuote, feePercent, shiftAt, offerCount, type ExchangeQuote } from './traders';
export { defendingShips } from './units';
export { decodeSave, encodeSave, SaveError, type SaveFile } from './save';
export type { Content } from '@slow-matter/content';
