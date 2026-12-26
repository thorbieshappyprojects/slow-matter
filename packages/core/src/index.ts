/**
 * Pure game logic. See docs/ARCHITECTURE.md sections 5 to 11.
 * No I/O, no DOM, no clock, no Math.random. Time and randomness are passed in.
 */
export * from './state';
export { openingRaidRecord } from './pirates';
export { earthQuote, ownsFlagship, rescueQuote } from './earth';
export { offerLimit, brokerQuote, yardUse, valeRisk } from './broker';
export { activePickup } from './pickupStock';
export { staged } from './cargoArea';
export { visitGuide } from './guide';
export {
  cargoLimits,
  cargoLoss,
  cargoDeadline,
  receivingRoom,
  stockWithInbound,
} from './cargoArea';
export { workSeconds, workView } from './work';
export { newGame, HOMEWORLD_ID, type NewGameOptions } from './newGame';
export { advance } from './advance';
export {
  applyCommand,
  markAssisted,
  queueBlocker,
  queueToPlan,
  type Command,
  type QueueToPlan,
} from './commands';
export { prerequisites, requiredBy, type Prerequisite } from './prerequisites';
export { COMMAND_ERROR_CODES, type CommandErrorCode, type CommandResult } from './errors';
export {
  alertsAhead,
  alertSteps,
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
  type RouteSettings,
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
  garrisonView,
  houseStrength,
  hostileViews,
  nextEventTime,
  planetEconomy,
  resourceRates,
  planetList,
  planetThreat,
  raidAssessment,
  type RaidAssessment,
  type RiskRating,
  researchOptions,
  resourcesAt,
  systemView,
  siteEffects,
  type SiteEffects,
  unitOptions,
  type BuildOption,
  type ColonyLimit,
  type EnergyLine,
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
export { orderBlocker, orderPaysNow } from './shipyard';
export {
  canPayFirst,
  queueMoves,
  type MoveQueueItem,
  type PayFirst,
  type QueueKind,
} from './reorder';
export { fitsStorage, orderCost, queuedSeq, type Waiting } from './payments';
export { outpostDailyValue, ruinsFind } from './colonies';
export { levelCost } from './economy';
export { disassemblyPlan } from './disassembly';
export { regionOf, mapSlot, type SlotContent } from './map';
export { raidWarningSeconds } from './raidSignals';
export { usedFleetSlots, automatedRoutes, fleetSlots, sensorsLevel } from './modifiers';
export { resolveBattle, type BattleResult } from './combat';
export { countsValue, unitValue, valueOf } from './units';
export { fleetSpeed } from './travel';
export { researchCost, researchRequires } from './researchCosts';
export { MAP_VERSION } from './map';
export { planetResearch, researchBlocker, researchRunning, researchStreams } from './research';
export { assessTarget, assessmentKey, type Assessment } from './views';
export { readBattle, type BattleReading, type BattleVerdict } from './verdict';
export { randomUint32 } from './rng';
export {
  contractView,
  convoySwapAmount,
  exchangeFor,
  offerCount,
  type ContractView,
} from './traders';
export { deliveryUnderway } from './contracts';
export { exchangeQuote, feePercent, shiftAt, type ExchangeQuote } from './exchange';
export { defendingShips } from './units';
export { PLANET_NAME_MAX } from './commands';
export {
  decodeSave,
  encodeSave,
  SaveError,
  NewerSaveError,
  type SaveFile,
  type WallMark,
} from './save';
export type { Content } from '@slow-matter/content';
export { awaySummary, type AwaySummary, type PlanetAway } from './away';
export { reachesStock, reservedAt, spendableRate } from './stock';
export { claimOf, rivalOf, type Claim } from './territory';
export {
  charterView,
  collectionReserve,
  safeReservePercent,
  type ReserveLine,
  type ReserveOrder,
  oreCredit,
  pairValue,
  type CharterView,
  type MakeUpDelivery,
} from './collection';
export { gatheredValue, sightingLine } from './houseActivity';
export {
  exportQuote,
  crossesOrrel,
  cargoValue,
  exportProceeds,
  type Buyer,
  type PayPassage,
} from './exports';
export { seatsHeld } from './fleets';
export { lotReady, maraLedger } from './leads';
export { AIMS, campaignOver, currentAim, type Aim } from './campaign';
export { leadsView } from './leads';
export {
  CHOICES,
  decisionBlocker,
  decisionEffect,
  openDecisions,
  salvagePlan,
  type Decide,
} from './seamEvents';
export { warGoal } from './houses';
export {
  ACHIEVEMENTS,
  BOARDS,
  boardValues,
  readRecords,
  type Achievement,
  type BoardId,
} from './records';
export {
  freightFee,
  houseSells,
  licenceOffer,
  licenceSeller,
  passageNotes,
  readAccount,
  type LicenceOffer,
} from './account';
export type { AccountState, Evidence, Licence, Receipt } from './state';
export { exitAt, forgeAt, importPrice, quenchSells, shipPrice, waitingOf } from './markets';
export {
  PACT_HOUSES,
  forgeByTreaty,
  pactSupport,
  pactDeductions,
  pactsOf,
  type AnswerPact,
  type PactSupport,
} from './pacts';
export type { Pact } from './state';
export {
  HOUSE_NAME_MAX,
  charterCost,
  foundingOf,
  spendableNotes,
  type OfferCharter,
} from './founding';
export { guaranteePlan, type SignGuarantee } from './guaranteePlan';
export type { Founding } from './state';
export {
  collectionForecast,
  collectionTransport,
  collectionSpendingRisk,
  reserveRates,
  type CollectionForecast,
  type PickupProjection,
} from './collectionForecast';
