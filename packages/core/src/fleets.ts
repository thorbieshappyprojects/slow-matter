import { floorToNumber, product } from './fraction';
import { pactsOnDispatch, pactSupport } from './pacts';
import { collectArrives, exitAt, forgeAt, somethingWaits } from './markets';
import { passageNotes, readAccount } from './account';
import { RESOURCES, type Content } from '@slow-matter/content';
import { addDebris, fight, takeLoot } from './battle';
import { cloneState } from './clone';
import { fail, type CommandErrorCode, type CommandResult } from './errors';
import { schedule, unschedule } from './events';
import { difficultyOf, recompute, resourcesAt, settle } from './economy';
import { coloniesPlanned, coloniseArrives } from './colonies';
import { baseAt, discover, houseColonyAt, isValidCoordinates, mapSlot, planetAt } from './map';
import {
  averageCombatLevel,
  coloniesAllowed,
  usedFleetSlots,
  fleetSlots,
  playerCombatResearch,
  sensorsLevel,
  uniformCombatResearch,
} from './modifiers';
import { colonySensors, garrisonAt, occupyArrives, raidHouseColony } from './houses';
import { baseStock, respawnBaseLater } from './pirates';
import { contractAt, deliverArrives } from './contracts';
import { routeArrives, routeReturns } from './routes';

import {
  breakCharter,
  exportArrives,
  exportProceeds,
  exportQuote,
  exportHold,
  crossesOrrel,
  paidPassage,
  scheduleInterceptions,
} from './exports';
import { markMilestone } from './milestones';
import { seatsHeldNow } from './campaign';
import { leadsOnProbe, leadsOnSurvey, lotReady } from './leads';
import { eventsOnSalvage, eventsOnSurvey } from './siteEvents';
import {
  coordKey,
  type Coordinates,
  type EventOf,
  type Fleet,
  type GameState,
  type Mission,
  type PirateBase,
  type Planet,
  type ProbeIntel,
  type ResourceAmounts,
  type UnitCounts,
} from './state';
import { cargoCapacity, distance, fleetSpeed, fuelCost, travelSeconds } from './travel';
import { addCounts, cleanCounts, subtractCounts, unitOf } from './units';
import { zeroAmounts } from './economy';

export interface SendFleet {
  type: 'sendFleet';
  origin: string;
  mission: Mission;
  target: Coordinates;
  ships: UnitCounts;
  cargo: ResourceAmounts;
  /** Percent of full speed, 50 to 100. Fuel scales with its square. */
  throttle: number;
  /** Export only: who buys. Independent breaks the charter. The buyer pays notes (2.1). */
  buyer?: 'lambda' | 'independent';
  /** Confirms an order that breaks the charter with Lambda: an independent export, or an attack on a Lambda place. */
  breakCharter?: boolean;
  /** Export only: carries Mara's lot eighteen as well (wave 8). */
  carryLot?: boolean;
  /** Export only: pays Orrel's passage in notes at dispatch. */
  payPassage?: boolean;
}

/** Missions that come back. Station is one way. */
const ROUND_TRIP: Record<Mission, boolean> = {
  transport: true,
  station: false,
  probe: true,
  raid: true,
  salvage: true,
  colonise: false,
  deliver: true,
  occupy: true,
  export: true,
  collect: true,
};

/** Whether the fleet comes back. Station and Colonise are one way. */
export function isRoundTrip(mission: Mission): boolean {
  return ROUND_TRIP[mission];
}

/** Missions that may carry cargo out. */
const CARRIES_CARGO: Record<Mission, boolean> = {
  transport: true,
  station: true,
  probe: false,
  raid: false,
  salvage: false,
  colonise: true,
  deliver: true,
  occupy: false,
  export: true,
  collect: false,
};

export interface FleetPlan {
  distance: number;
  speed: number;
  seconds: number;
  /** Total fuel for the whole mission, paid at departure. */
  fuel: number;
  cargoCapacity: number;
}

export function planFleet(
  state: GameState,
  content: Content,
  origin: Planet,
  cmd: Omit<SendFleet, 'type' | 'origin'>,
): FleetPlan {
  const dist = distance(origin, cmd.target, content);
  const speed = fleetSpeed(state, content, cmd.ships);
  const oneWay = fuelCost(state, content, cmd.ships, dist, cmd.throttle);
  return {
    distance: dist,
    speed,
    seconds: speed > 0 ? travelSeconds(state, content, dist, speed, cmd.throttle) : 0,
    fuel:
      cmd.mission === 'export'
        ? oneWay + floorToNumber(product(oneWay, content.exports.returnFuelShare))
        : ROUND_TRIP[cmd.mission]
          ? oneWay * 2
          : oneWay,
    cargoCapacity: cargoCapacity(state, content, cmd.ships),
  };
}

/** Whether a mission takes this kind of ship at all. Probe missions take probes only. */
export function missionAccepts(mission: Mission, unit: string): boolean {
  return mission !== 'probe' || unit === 'probe';
}

/** Why a mission cannot go to this target from this origin, whatever ships it takes, or null. */
export function targetBlocker(
  state: GameState,
  content: Content,
  origin: Planet,
  mission: Mission,
  c: Coordinates,
): CommandErrorCode | null {
  if (!isValidCoordinates(c, content)) return 'invalidTarget';
  // A fleet does not fly to its own planet, except Salvagers: debris from a battle at home lies in
  // that planet's orbit, and collecting it is their main work (GAME_DESIGN.md section 10).
  if (c.system === origin.system && c.slot === origin.slot && mission !== 'salvage')
    return 'targetIsOrigin';
  const target = planetAt(state, c);
  switch (mission) {
    case 'transport':
    case 'station':
      if (!target) return 'invalidTarget';
      if (target.occupation) return 'planetOccupied';
      return null;
    case 'probe':
      return probePurpose(state, c, content) === null ? 'nothingToProbe' : null;
    case 'raid': {
      const base = baseAt(state, c);
      const colony = houseColonyAt(state, c);
      return !colony && (!base || base.destroyedAt !== null) ? 'invalidTarget' : null;
    }
    case 'salvage':
      return state.debris[coordKey(c)] ? null : 'noDebris';
    case 'colonise':
      if (!state.discovered.includes(c.system)) return 'systemNotSurveyed';
      if (mapSlot(state, content, c).kind !== 'planet') return 'notAPlanet';
      if (target || houseColonyAt(state, c)) return 'slotOccupied';
      if (coloniesPlanned(state) >= coloniesAllowed(state, content)) return 'colonyLimitReached';
      return null;
    case 'occupy': {
      const colony = houseColonyAt(state, c);
      if (!target?.occupation && !colony) return 'invalidTarget';
      // A House planet taken becomes a holding or a seat: neither needs a place.
      return null;
    }
    case 'deliver':
      return contractAt(state, c) ? null : 'noContract';
    case 'export':
      return c.system === content.planets.exitSystem ? null : 'notTheExit';
    case 'collect':
      // Imports wait at the exit, Quench ships at Forge (2.1 wave 3).
      return somethingWaits(state, c, content) ? null : 'nothingToCollect';
  }
}

/** Why these ships cannot fly this mission, or null. */
function shipBlocker(content: Content, cmd: SendFleet): CommandErrorCode | null {
  if (cmd.ships.earthCarrier) return 'unknownUnit';
  const ships = Object.entries(cmd.ships).filter(([, n]) => n !== 0);
  const has = (pred: (id: string) => boolean) => ships.some(([id]) => pred(id));
  const cargo = (id: string) => (content.shipsById[id]?.cargo ?? 0) > 0;
  switch (cmd.mission) {
    case 'transport':
    case 'deliver':
      return has(cargo) ? null : 'missionNeedsCargoShips';
    case 'export':
      return has((id) => content.shipsById[id]?.freight === true) ? null : 'missionNeedsFreight';
    case 'probe':
      return ships.every(([id]) => missionAccepts('probe', id)) ? null : 'probesOnly';
    case 'raid':
      return has((id) => unitOf(content, id).armed) ? null : 'missionNeedsArmedShips';
    case 'salvage':
      return has((id) => id === 'salvager') ? null : 'missionNeedsSalvager';
    case 'colonise':
      return has((id) => id === 'colonyShip') ? null : 'missionNeedsColonyShip';
    case 'occupy':
      if (!has((id) => id === 'garrisonShip')) return 'missionNeedsGarrisonShip';
      return has((id) => id !== 'garrisonShip' && unitOf(content, id).armed)
        ? null
        : 'missionNeedsArmedShips';
    case 'station':
    case 'collect':
      return null;
  }
}

/**
 * A target this mission can go to from the origin, nearest first, or null if there is none: for a
 * probe the nearest unsurveyed system, for a transport the own planet with the most free storage.
 */
export function defaultTarget(
  state: GameState,
  content: Content,
  origin: Planet,
  mission: Mission,
): Coordinates | null {
  const valid = (c: Coordinates) => targetBlocker(state, content, origin, mission, c) === null;
  const nearest = (cs: Coordinates[]) =>
    cs
      .filter(valid)
      .sort((a, b) => distance(origin, a, content) - distance(origin, b, content))[0] ?? null;
  const systems = Array.from({ length: content.planets.systems }, (_, i) => i + 1);
  const slots = Array.from({ length: content.planets.slotsPerSystem }, (_, i) => i + 1);
  switch (mission) {
    case 'probe': {
      const unsurveyed = systems
        .filter((n) => !state.discovered.includes(n))
        .map((n) => ({ system: n, slot: 1 }));
      const readings = Object.values(state.pirates.bases)
        .filter((b) => b.destroyedAt === null && state.discovered.includes(b.system))
        .map((b) => ({ system: b.system, slot: b.slot }));
      return nearest(unsurveyed) ?? nearest(readings);
    }
    case 'transport':
    case 'station': {
      const free = (p: Planet) => {
        const have = resourcesAt(p, state.time);
        return RESOURCES.reduce((sum, r) => sum + Math.max(0, p.stocks[r].capacity - have[r]), 0);
      };
      const best = Object.values(state.planets)
        .filter((p) => p.id !== origin.id && !p.occupation)
        .sort((a, b) => free(b) - free(a) || a.id.localeCompare(b.id))[0];
      return best && valid(best) ? { system: best.system, slot: best.slot } : null;
    }
    case 'raid':
      return (
        nearest(
          Object.values(state.pirates.bases)
            .filter((b) => state.discovered.includes(b.system))
            .map((b) => ({ system: b.system, slot: b.slot })),
        ) ??
        nearest(
          Object.values(state.houses.colonies)
            .filter((c) => state.discovered.includes(c.system))
            .map((c) => ({ system: c.system, slot: c.slot })),
        )
      );
    case 'salvage':
      return nearest(
        Object.keys(state.debris).map((k) => {
          const [system = '0', slot = '0'] = k.split(':');
          return { system: Number(system), slot: Number(slot) };
        }),
      );
    case 'colonise':
      return nearest(state.discovered.flatMap((system) => slots.map((slot) => ({ system, slot }))));
    case 'occupy':
      return nearest([
        ...Object.values(state.planets)
          .filter((p) => p.occupation)
          .map((p) => ({ system: p.system, slot: p.slot })),
        ...Object.values(state.houses.colonies)
          .filter((c) => state.discovered.includes(c.system))
          .map((c) => ({ system: c.system, slot: c.slot })),
      ]);
    case 'deliver': {
      const soonest = [...state.traders.contracts].sort((a, b) => a.deadline - b.deadline)[0];
      return soonest && valid(soonest.target) ? { ...soonest.target } : null;
    }
    case 'export':
      // The homeward exit, beside Registry.
      return (
        slots.map((slot) => ({ system: content.planets.exitSystem, slot })).find(valid) ?? null
      );
    case 'collect': {
      // Imports at the exit first, then Quench ships at Forge.
      const forge = forgeAt(state);
      return [exitAt(content), ...(forge ? [forge] : [])].find(valid) ?? null;
    }
  }
}

export function fleetBlocker(
  state: GameState,
  content: Content,
  cmd: SendFleet,
): CommandErrorCode | null {
  if (state.settings.paused) return 'paused';
  const origin = state.planets[cmd.origin];
  if (!origin) return 'unknownPlanet';
  if (origin.occupation) return 'planetOccupied';
  if (!isValidCoordinates(cmd.target, content)) return 'invalidTarget';
  // Salvage may work its own planet's orbit (targetBlocker).
  if (
    cmd.target.system === origin.system &&
    cmd.target.slot === origin.slot &&
    cmd.mission !== 'salvage'
  )
    return 'targetIsOrigin';
  if (
    !Number.isInteger(cmd.throttle) ||
    cmd.throttle < content.travel.minThrottlePercent ||
    cmd.throttle > 100
  ) {
    return 'invalidThrottle';
  }
  const ships = Object.entries(cmd.ships).filter(([, n]) => n !== 0);
  if (ships.length === 0) return 'noShips';
  for (const [id, n] of ships) {
    if (!(id in content.shipsById)) return 'unknownUnit';
    if (!Number.isInteger(n) || n < 0) return 'invalidCount';
    if ((origin.ships[id] ?? 0) < n) return 'notEnoughShips';
  }
  if (usedFleetSlots(state, content) >= fleetSlots(state, content)) return 'fleetSlotsFull';

  // The order of the checks is the order the player meets them: some missions name the ships
  // first, others the target.
  const shipsFirst =
    cmd.mission === 'probe' || cmd.mission === 'salvage' || cmd.mission === 'colonise';
  if (shipsFirst) {
    const wrongShips = shipBlocker(content, cmd);
    if (wrongShips) return wrongShips;
  }
  const wrongTarget = targetBlocker(state, content, origin, cmd.mission, cmd.target);
  if (wrongTarget) return wrongTarget;
  const wrongShips = shipBlocker(content, cmd);
  if (wrongShips) return wrongShips;
  if (cmd.mission === 'deliver') {
    const contract = contractAt(state, cmd.target);
    if (contract && cmd.cargo[contract.resource] < contract.amount) return 'contractCargoShort';
  }

  for (const r of RESOURCES) {
    if (!Number.isInteger(cmd.cargo[r]) || cmd.cargo[r] < 0) return 'invalidCount';
  }
  const charterBlocker = exportBlocker(state, cmd, content);
  if (charterBlocker) return charterBlocker;
  const carried = cmd.cargo.metal + cmd.cargo.crystal + cmd.cargo.fuel;
  if (carried > 0 && !CARRIES_CARGO[cmd.mission]) return 'cargoExceedsCapacity';
  const plan = planFleet(state, content, origin, cmd);
  if (cmd.mission === 'deliver') {
    const contract = contractAt(state, cmd.target);
    if (contract && state.time + plan.seconds >= contract.deadline) return 'contractTooLate';
  }
  const capacity =
    cmd.mission === 'export'
      ? exportHold(state, cmd.buyer ?? 'lambda', plan.cargoCapacity, cmd.carryLot === true, content)
      : plan.cargoCapacity;
  if (carried > capacity) return 'cargoExceedsCapacity';
  const have = resourcesAt(origin, state.time);
  if (have.metal < cmd.cargo.metal || have.crystal < cmd.cargo.crystal)
    return 'insufficientResources';
  if (have.fuel < cmd.cargo.fuel + plan.fuel) return 'insufficientFuel';
  return null;
}

/** Whether this order breaks the charter: an independent export, or an attack on a Lambda place. */
function breaksCharter(state: GameState, cmd: SendFleet): boolean {
  if (state.charter.standing === 'broken') return false;
  if (cmd.mission === 'export') return cmd.buyer === 'independent';
  if (cmd.mission !== 'raid' && cmd.mission !== 'occupy') return false;
  return houseColonyAt(state, cmd.target)?.house === 'lambda';
}

/** Exports carry ore only; Lambda buys only while the charter stands; a break must be confirmed. */
function exportBlocker(
  state: GameState,
  cmd: SendFleet,
  content: Content,
): CommandErrorCode | null {
  if (cmd.mission === 'export') {
    if (cmd.cargo.fuel > 0 || cmd.cargo.metal + cmd.cargo.crystal <= 0) return 'exportOreOnly';
    const buyer = cmd.buyer ?? 'lambda';
    if (exportProceeds(state, cmd.cargo, buyer, content) <= 0) return 'unpaidExport';
    if (buyer === 'lambda' && state.charter.standing === 'broken') return 'noLambdaBuyer';
    if (
      cmd.payPassage &&
      (buyer !== 'independent' ||
        state.houses.houses.orrel?.war?.finalOutcome === 'exiled' ||
        !crossesOrrel(state.planets[cmd.origin], content) ||
        pactSupport(state, content).convoy)
    )
      return 'noPassage';
    if (cmd.carryLot && !lotReady(state)) return 'noLot';
    if (
      cmd.payPassage &&
      cmd.buyer === 'independent' &&
      readAccount(state).notes < passageNotes(cmd.cargo, content, state)
    )
      return 'insufficientNotes';
  }
  if (breaksCharter(state, cmd) && !cmd.breakCharter) return 'wouldBreakCharter';
  return null;
}

export { seatsHeldNow as seatsHeld } from './campaign';

export function sendFleet(state: GameState, cmd: SendFleet, content: Content): CommandResult {
  const blocker = fleetBlocker(state, content, cmd);
  if (blocker) return fail(blocker);
  const draft = cloneState(state);
  const origin = draft.planets[cmd.origin] as Planet;
  const plan = planFleet(draft, content, origin, cmd);
  const ships = cleanCounts(cmd.ships);
  settle(origin, draft.time);
  subtractCounts(origin.ships, ships);
  origin.stocks.metal.amount -= cmd.cargo.metal;
  origin.stocks.crystal.amount -= cmd.cargo.crystal;
  origin.stocks.fuel.amount -= cmd.cargo.fuel + plan.fuel;
  recompute(draft, origin, content);
  const fleet: Fleet = {
    id: `f${String(draft.nextId++)}`,
    mission: cmd.mission,
    origin: origin.id,
    target: { system: cmd.target.system, slot: cmd.target.slot },
    ships,
    cargo: { ...cmd.cargo },
    throttle: cmd.throttle,
    departAt: draft.time,
    arriveAt: draft.time + plan.seconds,
    returnAt: null,
    phase: 'outbound',
  };
  if (cmd.mission === 'probe' && !state.discovered.includes(cmd.target.system)) {
    fleet.survey = true;
  }
  if (cmd.mission === 'deliver') {
    const contract = contractAt(draft, cmd.target);
    if (contract) fleet.contractId = contract.id;
  }
  if (cmd.mission === 'export') {
    const quote = exportQuote(
      state,
      origin,
      cmd.cargo,
      cmd.buyer ?? 'lambda',
      {
        passage: cmd.payPassage === true,
        lot: cmd.carryLot === true,
        capacity: plan.cargoCapacity,
        fuel: plan.fuel,
      },
      content,
    );
    if (cmd.payPassage) paidPassage(draft, quote.passage, content);
    fleet.export = {
      buyer: cmd.buyer ?? 'lambda',
      quotedNet: quote.net,
      passageCost: quote.passage,
      passagePaid: cmd.payPassage === true && cmd.buyer === 'independent',
      whileHeld: seatsHeldNow(draft),
      ...(cmd.carryLot ? { lot: true } : {}),
    };
  }
  // An independent buyer, or an attack on Lambda's places, breaks the charter (confirmed).
  if (cmd.breakCharter && breaksCharter(draft, cmd)) breakCharter(draft, content);
  draft.fleets[fleet.id] = fleet;
  schedule(draft, { kind: 'fleetArrive', time: fleet.arriveAt, fleetId: fleet.id });
  // Confirm the convoy before issuing any patrol notices.
  pactsOnDispatch(draft, fleet, plan.fuel, content);
  scheduleInterceptions(draft, fleet, origin, content);
  return { ok: true, state: draft };
}

/** An outbound fleet turns round at once and takes as long to come back as it has flown. */
export function recallFleet(state: GameState, fleetId: string): CommandResult {
  const fleet = state.fleets[fleetId];
  if (!fleet) return fail('unknownFleet');
  if (fleet.phase !== 'outbound') return fail('notRecallable');
  const draft = cloneState(state);
  const f = draft.fleets[fleetId] as Fleet;
  unschedule(
    draft,
    (e) => (e.kind === 'fleetArrive' || e.kind === 'interception') && e.fleetId === fleetId,
  );
  // A recalled shuttle brings its cargo back and the route ends.
  if (f.route) f.route.stopping = true;
  f.phase = 'returning';
  f.returnAt = draft.time + (draft.time - f.departAt);
  schedule(draft, { kind: 'fleetReturn', time: f.returnAt, fleetId });
  return { ok: true, state: draft };
}

function report(draft: GameState) {
  return { id: `r${String(draft.nextId++)}`, time: draft.time };
}

/** A probe or a trader's chart brings back a system survey. Only a probe reads a specific site. */
export function surveySystem(draft: GameState, system: number, content: Content): void {
  if (!discover(draft, system)) return;
  draft.inbox.push({ ...report(draft), kind: 'systemSurveyed', system });
  leadsOnSurvey(draft, system, content);
  eventsOnSurvey(draft, system, content);
}

function sendHome(draft: GameState, fleet: Fleet, content: Content): void {
  fleet.phase = 'returning';
  const trip = fleet.arriveAt - fleet.departAt;
  // An export's ships come home empty and light (balance, 2026-12-14).
  fleet.returnAt =
    draft.time +
    (fleet.mission === 'export'
      ? Math.max(1, floorToNumber(product(trip, content.exports.returnShare)))
      : trip);
  schedule(draft, { kind: 'fleetReturn', time: fleet.returnAt, fleetId: fleet.id });
}

function unload(draft: GameState, planet: Planet, cargo: ResourceAmounts, content: Content): void {
  settle(planet, draft.time);
  for (const r of RESOURCES) planet.stocks[r].amount += cargo[r];
  recompute(draft, planet, content);
}

interface ProbeTarget {
  sensors: number;
  /** A yard's tier or a holding's level, read at detail 3. */
  level?: number;
  stock: ResourceAmounts;
  ships: UnitCounts;
  defences: UnitCounts;
}

/** What a probe can see at the target: a live pirate base, a house colony, or an occupied colony. */
function probeTargetAt(
  draft: GameState,
  c: Coordinates,
  content: Content,
): ProbeTarget | undefined {
  const base = baseAt(draft, c);
  if (base && base.destroyedAt === null) {
    return {
      sensors: content.pirates.baseTiers[base.tier - 1]?.sensors ?? 0,
      level: base.tier,
      stock: baseStock(draft, base, content),
      ships: base.ships,
      defences: base.defences,
    };
  }
  const colony = houseColonyAt(draft, c);
  if (colony) return { sensors: colonySensors(colony.level), ...colony };
  const occupied = planetAt(draft, c)?.occupation;
  if (occupied) {
    return {
      sensors: 0,
      stock: { metal: 0, crystal: 0, fuel: 0 },
      ships: garrisonAt(occupied, draft.time, content),
      defences: {},
    };
  }
  return undefined;
}

/**
 * What a probe to these coordinates would bring back: a survey of an unsurveyed system, a sensor
 * reading of something worth reading, or nothing at all.
 */
export function probePurpose(
  state: GameState,
  c: Coordinates,
  content: Content,
): 'survey' | 'intel' | null {
  if (probeTargetAt(state, c, content)) return 'intel';
  if (!state.discovered.includes(c.system)) return 'survey';
  return null;
}

function probeIntel(
  draft: GameState,
  fleet: Fleet,
  target: ProbeTarget,
  content: Content,
): ProbeIntel {
  const probes = fleet.ships.probe ?? 0;
  const detail = sensorsLevel(draft, content) - target.sensors + Math.floor(probes / 2);
  const enemyLevel = Math.max(
    0,
    averageCombatLevel(draft, content) + difficultyOf(draft, content).enemyCombatResearch,
  );
  return {
    time: draft.time,
    target: { ...fleet.target },
    detail,
    stock: detail >= 0 ? { ...target.stock } : null,
    ships: detail >= 1 ? { ...target.ships } : null,
    defences: detail >= 2 ? { ...target.defences } : null,
    research: detail >= 4 ? enemyLevel : null,
    level: detail >= 3 ? (target.level ?? null) : null,
  };
}

function raidBase(draft: GameState, fleet: Fleet, base: PirateBase, content: Content): void {
  const pirateLevel = Math.max(
    0,
    averageCombatLevel(draft, content) + difficultyOf(draft, content).enemyCombatResearch,
  );
  const before = { ...fleet.ships };
  const baseBefore = { ships: { ...base.ships }, defences: { ...base.defences } };
  const outcome = fight(
    draft,
    {
      location: fleet.target,
      attacker: {
        owner: 'player',
        ships: fleet.ships,
        research: playerCombatResearch(draft, content),
      },
      defender: {
        owner: 'pirates',
        ships: base.ships,
        defences: base.defences,
        research: uniformCombatResearch(pirateLevel, content),
        rebuildPoints: 0,
        recoveryPercent: 0,
      },
    },
    content,
  );
  subtractCounts(fleet.ships, outcome.attackerLost);
  subtractCounts(base.ships, outcome.defenderShipsLost);
  if ((outcome.defenderShipsLost.salvager ?? 0) > 0) base.salvagersLostAt = draft.time;
  subtractCounts(base.defences, outcome.defenderDefencesLost);
  addDebris(draft, fleet.target, outcome.debris);

  let loot = zeroAmounts();
  const won = outcome.outcome === 'attacker';
  if (won) {
    loot = takeLoot(
      baseStock(draft, base, content),
      content.combat.playerRaidLootShare,
      cargoCapacity(draft, content, fleet.ships),
    );
    for (const r of RESOURCES) fleet.cargo[r] += loot[r];
    respawnBaseLater(draft, base, content);
  }
  draft.inbox.push({
    ...report(draft),
    kind: 'battle',
    location: { ...fleet.target },
    planetId: null,
    attacker: {
      owner: 'player',
      start: before,
      lost: outcome.attackerLost,
      research: averageCombatLevel(draft, content),
    },
    defender: {
      owner: 'pirates',
      start: cleanCounts({ ...baseBefore.ships, ...baseBefore.defences }),
      lost: cleanCounts({ ...outcome.defenderShipsLost, ...outcome.defenderDefencesLost }),
      research: pirateLevel,
    },
    outcome: outcome.outcome,
    rounds: outcome.rounds,
    loot,
    debris: outcome.debris,
    rebuilt: outcome.rebuilt,
    baseDestroyed: won,
  });
}

export function fleetArrives(
  draft: GameState,
  event: EventOf<'fleetArrive'>,
  content: Content,
): void {
  const fleet = draft.fleets[event.fleetId];
  if (!fleet) throw new Error(`fleetArrive for missing fleet ${event.fleetId}`);
  const target = planetAt(draft, fleet.target);
  switch (fleet.mission) {
    case 'transport':
    case 'station': {
      // A trade route's shuttle unloads and counts the trip, without a report each time.
      if (fleet.route) {
        routeArrives(draft, fleet, content);
        break;
      }
      // An occupied planet takes nothing: the fleet turns back with its cargo.
      if (target?.occupation) break;
      if (target) unload(draft, target, fleet.cargo, content);
      // The first load the founder carries in a Freighter of their own (aim 4).
      if (
        target &&
        (fleet.ships.freighter ?? 0) > 0 &&
        fleet.cargo.metal + fleet.cargo.crystal + fleet.cargo.fuel > 0
      )
        markMilestone(draft, 'ownFreighter');
      draft.inbox.push({
        ...report(draft),
        kind: 'fleetArrived',
        mission: fleet.mission,
        target: { ...fleet.target },
        ships: { ...fleet.ships },
        cargo: { ...fleet.cargo },
      });
      fleet.cargo = zeroAmounts();
      if (fleet.mission === 'station' && target) {
        addCounts(target.ships, fleet.ships);
        Reflect.deleteProperty(draft.fleets, fleet.id);
        return;
      }
      break;
    }
    case 'probe': {
      surveySystem(draft, fleet.target.system, content);
      const seen = probeTargetAt(draft, fleet.target, content);
      if (seen) {
        const intel = probeIntel(draft, fleet, seen, content);
        draft.intel[coordKey(fleet.target)] = intel;
        draft.inbox.push({ ...report(draft), kind: 'probeReport', intel });
        leadsOnProbe(draft, fleet.target);
      }
      break;
    }
    case 'raid': {
      const base = baseAt(draft, fleet.target);
      const colony = houseColonyAt(draft, fleet.target);
      if (base && base.destroyedAt === null) raidBase(draft, fleet, base, content);
      else if (colony) raidHouseColony(draft, fleet, colony, content);
      break;
    }
    case 'occupy':
      if (occupyArrives(draft, fleet, content)) {
        Reflect.deleteProperty(draft.fleets, fleet.id);
        return;
      }
      break;
    case 'colonise':
      if (coloniseArrives(draft, fleet, event, content)) {
        Reflect.deleteProperty(draft.fleets, fleet.id);
        return;
      }
      break;
    case 'deliver':
      deliverArrives(draft, fleet, content);
      break;
    case 'export':
      exportArrives(draft, fleet, content);
      break;
    case 'collect':
      collectArrives(draft, fleet, content);
      break;
    case 'salvage': {
      const key = coordKey(fleet.target);
      const field = draft.debris[key];
      const room = cargoCapacity(draft, content, fleet.ships, (id) => id === 'salvager');
      const collected = { metal: 0, crystal: 0 };
      if (field) {
        const total = field.metal + field.crystal;
        const take = Math.min(room, total);
        collected.metal = total === 0 ? 0 : Math.floor((field.metal * take) / total);
        collected.crystal = Math.min(field.crystal, take - collected.metal);
        const left = {
          metal: field.metal - collected.metal,
          crystal: field.crystal - collected.crystal,
        };
        if (left.metal + left.crystal === 0) Reflect.deleteProperty(draft.debris, key);
        else draft.debris[key] = left;
      }
      fleet.cargo.metal += collected.metal;
      fleet.cargo.crystal += collected.crystal;
      if (collected.metal + collected.crystal > 0) eventsOnSalvage(draft, fleet.target, content);
      draft.inbox.push({
        ...report(draft),
        kind: 'salvaged',
        target: { ...fleet.target },
        collected,
      });
      break;
    }
  }
  if (Object.values(fleet.ships).every((n) => n === 0)) {
    Reflect.deleteProperty(draft.fleets, fleet.id);
    return;
  }
  sendHome(draft, fleet, content);
}

export function fleetReturns(
  draft: GameState,
  event: EventOf<'fleetReturn'>,
  content: Content,
): void {
  const fleet = draft.fleets[event.fleetId];
  if (!fleet) throw new Error(`fleetReturn for missing fleet ${event.fleetId}`);
  if (fleet.route) {
    routeReturns(draft, fleet, content);
    return;
  }
  const origin = draft.planets[fleet.origin];
  // A fleet whose planet was occupied while it was away goes to the homeworld instead.
  const home = origin?.occupation
    ? Object.values(draft.planets).find((p) => p.homeworld && !p.occupation)
    : origin;
  Reflect.deleteProperty(draft.fleets, fleet.id);
  if (!home) return;
  addCounts(home.ships, fleet.ships);
  unload(draft, home, fleet.cargo, content);
  draft.inbox.push({
    ...report(draft),
    kind: 'fleetReturned',
    mission: fleet.mission,
    planetId: home.id,
    ships: { ...fleet.ships },
    cargo: { ...fleet.cargo },
  });
}
