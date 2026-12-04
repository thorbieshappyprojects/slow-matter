/**
 * Pure game logic. See docs/ARCHITECTURE.md sections 5 to 11.
 * No I/O, no DOM, no clock, no Math.random. Time and randomness are passed in.
 */
export * from './state';
export { newGame, HOMEWORLD_ID, type NewGameOptions } from './newGame';
export { advance } from './advance';
export { applyCommand, queueToPlan, type Command, type QueueToPlan } from './commands';
export { COMMAND_ERROR_CODES, type CommandErrorCode, type CommandResult } from './errors';
export {
  alertsAhead,
  forecast,
  notificationPlan,
  isHostileReport,
  type Alert,
  type ForecastItem,
} from './forecast';
export {
  defaultTarget,
  fleetBlocker,
  isRoundTrip,
  missionAccepts,
  planFleet,
  probePurpose,
  targetBlocker,
  type FleetPlan,
  type SendFleet,
} from './fleets';
export {
  planRoute,
  routeBlocker,
  routeFuelPerHour,
  type RoutePlan,
  type StartRoute,
} from './routes';
export {
  affordableAt,
  battleForecast,
  attentionList,
  unitMatchups,
  colonySites,
  type ColonySite,
  type AttentionRow,
  buildingOutcome,
  planetMark,
  type PlanetMark,
  researchOutcome,
  type ResearchEffectLine,
  type BuildingOutcome,
  lootForecast,
  buildOptions,
  colonyLimit,
  convoyRaidForecast,
  energyBreakdown,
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
  siteEffects,
  type SiteEffects,
  unitOptions,
  type BuildOption,
  type ColonyLimit,
  type EnergyLine,
  type ExposureView,
  type HostileView,
  type PlanetEconomy,
  type PlanetThreat,
  type ThreatState,
  type ResearchOption,
  type SlotView,
  type UnitOption,
  waitingView,
  type WaitingView,
  storageForecast,
  type StorageForecast,
} from './views';
export { orderPaysNow } from './shipyard';
export {
  canPayFirst,
  queueMoves,
  type MoveQueueItem,
  type PayFirst,
  type QueueKind,
} from './reorder';
export { fitsStorage, orderCost, queuedSeq, type Waiting } from './payments';
export { levelCost } from './economy';
export { regionOf, mapSlot, type SlotContent } from './map';
export { fleetSlots, sensorsLevel } from './modifiers';
export { resolveBattle, type BattleResult } from './combat';
export { countsValue, unitValue, valueOf } from './units';
export { fleetSpeed } from './travel';
export { researchRequires } from './research';
export { aimKey, oreThawed } from './story';
export { MAP_VERSION } from './map';
export { planetResearch, researchRunning, researchStreams } from './research';
export {
  assayWeights,
  assessTarget,
  assessmentKey,
  factorNameKey,
  keelsRecoverable,
  lineWordKnown,
  recordTextKey,
  type Assessment,
} from './views';
export { readBattle, type BattleReading, type BattleVerdict } from './verdict';
export { randomUint32 } from './rng';
export {
  contractView,
  exchangeFor,
  exchangeQuote,
  feePercent,
  shiftAt,
  offerCount,
  type ContractView,
  type ExchangeQuote,
} from './traders';
export { defendingShips } from './units';
export { PLANET_NAME_MAX } from './commands';
export { decodeSave, encodeSave, SaveError, type SaveFile, type WallMark } from './save';
export type { Content } from '@slow-matter/content';
export { gatheredValue, stillLine, vigilView } from './vigil';
export { finaleView, forecastsStills, type FinaleView } from './views';
export { awaySummary, type AwaySummary, type PlanetAway } from './away';
