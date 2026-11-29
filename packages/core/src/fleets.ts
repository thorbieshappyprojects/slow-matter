import { RESOURCES, type Content } from '@slow-matter/content';
import { addDebris, fight, takeLoot } from './battle';
import { cloneState } from './clone';
import { fail, type CommandErrorCode, type CommandResult } from './errors';
import { schedule, unschedule } from './events';
import { difficultyOf, recompute, resourcesAt, settle } from './economy';
import { coloniesPlanned, coloniseArrives } from './colonies';
import { baseAt, discover, isValidCoordinates, mapSlot, planetAt } from './map';
import {
  averageCombatLevel,
  coloniesAllowed,
  fleetSlots,
  playerCombatResearch,
  sensorsLevel,
  uniformCombatResearch,
} from './modifiers';
import { respawnBaseLater } from './pirates';
import { contractAt, deliverArrives } from './traders';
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
};

/** Missions that may carry cargo out. */
const CARRIES_CARGO: Record<Mission, boolean> = {
  transport: true,
  station: true,
  probe: false,
  raid: false,
  salvage: false,
  colonise: true,
  deliver: true,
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
    fuel: ROUND_TRIP[cmd.mission] ? oneWay * 2 : oneWay,
    cargoCapacity: cargoCapacity(state, content, cmd.ships),
  };
}

export function fleetBlocker(
  state: GameState,
  content: Content,
  cmd: SendFleet,
): CommandErrorCode | null {
  const origin = state.planets[cmd.origin];
  if (!origin) return 'unknownPlanet';
  if (!isValidCoordinates(cmd.target, content)) return 'invalidTarget';
  if (cmd.target.system === origin.system && cmd.target.slot === origin.slot)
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
  if (Object.keys(state.fleets).length >= fleetSlots(state, content)) return 'fleetSlotsFull';

  const has = (pred: (id: string) => boolean) => ships.some(([id]) => pred(id));
  const target = planetAt(state, cmd.target);
  switch (cmd.mission) {
    case 'transport':
    case 'station':
      if (!target) return 'invalidTarget';
      if (cmd.mission === 'transport' && !has((id) => (content.shipsById[id]?.cargo ?? 0) > 0))
        return 'missionNeedsCargoShips';
      break;
    case 'probe':
      if (!ships.every(([id]) => id === 'probe')) return 'probesOnly';
      break;
    case 'raid': {
      const base = baseAt(state, cmd.target);
      if (!base || base.destroyedAt !== null) return 'invalidTarget';
      if (!has((id) => unitOf(content, id).armed)) return 'missionNeedsArmedShips';
      break;
    }
    case 'salvage':
      if (!has((id) => id === 'salvager')) return 'missionNeedsSalvager';
      if (!state.debris[coordKey(cmd.target)]) return 'noDebris';
      break;
    case 'colonise':
      if (!has((id) => id === 'colonyShip')) return 'missionNeedsColonyShip';
      if (!state.discovered.includes(cmd.target.system)) return 'systemNotSurveyed';
      if (mapSlot(state.seed, content, cmd.target).kind !== 'planet') return 'notAPlanet';
      if (target) return 'slotOccupied';
      if (coloniesPlanned(state) >= coloniesAllowed(state, content)) return 'colonyLimitReached';
      break;
    case 'deliver': {
      const contract = contractAt(state, cmd.target);
      if (!contract) return 'noContract';
      if (!has((id) => (content.shipsById[id]?.cargo ?? 0) > 0)) return 'missionNeedsCargoShips';
      if (cmd.cargo[contract.resource] < contract.amount) return 'contractCargoShort';
      break;
    }
  }

  for (const r of RESOURCES) {
    if (!Number.isInteger(cmd.cargo[r]) || cmd.cargo[r] < 0) return 'invalidCount';
  }
  const carried = cmd.cargo.metal + cmd.cargo.crystal + cmd.cargo.fuel;
  if (carried > 0 && !CARRIES_CARGO[cmd.mission]) return 'cargoExceedsCapacity';
  const plan = planFleet(state, content, origin, cmd);
  if (carried > plan.cargoCapacity) return 'cargoExceedsCapacity';
  const have = resourcesAt(origin, state.time);
  if (have.metal < cmd.cargo.metal || have.crystal < cmd.cargo.crystal)
    return 'insufficientResources';
  if (have.fuel < cmd.cargo.fuel + plan.fuel) return 'insufficientFuel';
  return null;
}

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
  draft.fleets[fleet.id] = fleet;
  schedule(draft, { kind: 'fleetArrive', time: fleet.arriveAt, fleetId: fleet.id });
  return { ok: true, state: draft };
}

/** An outbound fleet turns round at once and takes as long to come back as it has flown. */
export function recallFleet(state: GameState, fleetId: string): CommandResult {
  const fleet = state.fleets[fleetId];
  if (!fleet) return fail('unknownFleet');
  if (fleet.phase !== 'outbound') return fail('notRecallable');
  const draft = cloneState(state);
  const f = draft.fleets[fleetId] as Fleet;
  unschedule(draft, (e) => e.kind === 'fleetArrive' && e.fleetId === fleetId);
  f.phase = 'returning';
  f.returnAt = draft.time + (draft.time - f.departAt);
  schedule(draft, { kind: 'fleetReturn', time: f.returnAt, fleetId });
  return { ok: true, state: draft };
}

function report(draft: GameState) {
  return { id: `r${String(draft.nextId++)}`, time: draft.time };
}

function sendHome(draft: GameState, fleet: Fleet): void {
  fleet.phase = 'returning';
  fleet.returnAt = draft.time + (fleet.arriveAt - fleet.departAt);
  schedule(draft, { kind: 'fleetReturn', time: fleet.returnAt, fleetId: fleet.id });
}

function unload(draft: GameState, planet: Planet, cargo: ResourceAmounts, content: Content): void {
  settle(planet, draft.time);
  for (const r of RESOURCES) planet.stocks[r].amount += cargo[r];
  recompute(draft, planet, content);
}

function probeIntel(
  draft: GameState,
  fleet: Fleet,
  base: PirateBase | undefined,
  content: Content,
): ProbeIntel {
  const probes = fleet.ships.probe ?? 0;
  const targetSensors = base ? (content.pirates.baseTiers[base.tier - 1]?.sensors ?? 0) : 0;
  const detail = sensorsLevel(draft, content) - targetSensors + Math.floor(probes / 2);
  const pirateLevel = Math.max(
    0,
    averageCombatLevel(draft, content) + difficultyOf(draft, content).enemyCombatResearch,
  );
  const alive = base && base.destroyedAt === null ? base : undefined;
  return {
    time: draft.time,
    target: { ...fleet.target },
    detail,
    stock: alive && detail >= 0 ? { ...alive.stock } : null,
    ships: alive && detail >= 1 ? { ...alive.ships } : null,
    defences: alive && detail >= 2 ? { ...alive.defences } : null,
    research: alive && detail >= 4 ? pirateLevel : null,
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
  subtractCounts(base.defences, outcome.defenderDefencesLost);
  addDebris(draft, fleet.target, outcome.debris);

  let loot = zeroAmounts();
  const won = outcome.outcome === 'attacker';
  if (won) {
    loot = takeLoot(
      base.stock,
      content.combat.playerRaidLootShare,
      cargoCapacity(draft, content, fleet.ships),
    );
    for (const r of RESOURCES) {
      base.stock[r] -= loot[r];
      fleet.cargo[r] += loot[r];
    }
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
      if (target) unload(draft, target, fleet.cargo, content);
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
      if (discover(draft, fleet.target.system)) {
        draft.inbox.push({ ...report(draft), kind: 'systemSurveyed', system: fleet.target.system });
      }
      const base = baseAt(draft, fleet.target);
      if (base && base.destroyedAt === null) {
        const intel = probeIntel(draft, fleet, base, content);
        draft.intel[coordKey(fleet.target)] = intel;
        draft.inbox.push({ ...report(draft), kind: 'probeReport', intel });
      }
      break;
    }
    case 'raid': {
      const base = baseAt(draft, fleet.target);
      if (base && base.destroyedAt === null) raidBase(draft, fleet, base, content);
      break;
    }
    case 'colonise':
      if (coloniseArrives(draft, fleet, event, content)) {
        Reflect.deleteProperty(draft.fleets, fleet.id);
        return;
      }
      break;
    case 'deliver':
      deliverArrives(draft, fleet);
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
  sendHome(draft, fleet);
}

export function fleetReturns(
  draft: GameState,
  event: EventOf<'fleetReturn'>,
  content: Content,
): void {
  const fleet = draft.fleets[event.fleetId];
  if (!fleet) throw new Error(`fleetReturn for missing fleet ${event.fleetId}`);
  const home = draft.planets[fleet.origin];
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
