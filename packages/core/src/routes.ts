import { RESOURCES, type Content, type ResourceId } from '@slow-matter/content';
import { cloneState } from './clone';
import { receivingRoom } from './cargoArea';
import { fail, type CommandErrorCode, type CommandResult } from './errors';
import { schedule, unschedule } from './events';
import { recompute, resourcesAt, settle, zeroAmounts } from './economy';
import { fleetSlots, usedFleetSlots, automatedRoutes } from './modifiers';
import type {
  EventOf,
  Fleet,
  GameState,
  Planet,
  PlanetId,
  ResourceAmounts,
  UnitCounts,
} from './state';
import { cargoCapacity, distance, fleetSpeed, fuelCost, travelSeconds } from './travel';
import { addCounts, cleanCounts, subtractCounts } from './units';

/**
 * Trade routes (GAME_DESIGN.md): a shuttle flies transport round trips between two own planets
 * until the route ends. Each trip loads the origin's surplus above a reserve, up to the cargo space,
 * and pays its round-trip fuel at departure. With nothing to carry, or no fuel for the trip, the
 * shuttle waits at the origin and looks again later: fuel burns only when goods move.
 */

export interface RouteSettings {
  reserve: ResourceAmounts;
  carry: ResourceId[];
  throttle: number;
}

export interface StartRoute extends RouteSettings {
  type: 'startRoute';
  origin: PlanetId;
  destination: PlanetId;
  ships: UnitCounts;
}

export interface UpdateRoute {
  type: 'updateRoute';
  fleetId: string;
  reserve: ResourceAmounts;
  carry: ResourceId[];
  /** Omit to keep the current speed. */
  throttle?: number;
}

export interface RoutePlan {
  /** One way. */
  seconds: number;
  /** Round trip, paid at each departure. */
  fuel: number;
  cargoCapacity: number;
  /** Fuel per hour while the shuttle keeps flying. */
  fuelPerHour: number;
  /** The most the route can move per hour. */
  capacityPerHour: number;
}

export function planRoute(
  state: GameState,
  content: Content,
  origin: Planet,
  destination: Planet,
  ships: UnitCounts,
  throttle: number,
): RoutePlan {
  const dist = distance(origin, destination, content);
  const speed = fleetSpeed(state, content, ships);
  const seconds = speed > 0 ? travelSeconds(state, content, dist, speed, throttle) : 0;
  const fuel = fuelCost(state, content, ships, dist, throttle) * 2;
  const capacity = cargoCapacity(state, content, ships);
  const roundTrip = Math.max(1, 2 * seconds);
  return {
    seconds,
    fuel,
    cargoCapacity: capacity,
    fuelPerHour: Math.round((fuel * 3600) / roundTrip),
    capacityPerHour: Math.floor((capacity * 3600) / roundTrip),
  };
}

/** Fuel per hour the running routes from this planet burn while they fly. For display. */
export function routeFuelPerHour(state: GameState, planetId: PlanetId, content: Content): number {
  let sum = 0;
  for (const f of Object.values(state.fleets)) {
    if (!f.route || f.route.stopping || f.phase === 'docked' || f.origin !== planetId) continue;
    const origin = state.planets[f.origin];
    const destination = state.planets[f.route.destination];
    if (!origin || !destination) continue;
    sum += planRoute(state, content, origin, destination, f.ships, f.throttle).fuelPerHour;
  }
  return sum;
}

function settingsBlocker(
  { carry, reserve, throttle }: RouteSettings,
  content: Content,
): CommandErrorCode | null {
  if (!Number.isInteger(throttle) || throttle < content.travel.minThrottlePercent || throttle > 100)
    return 'invalidThrottle';
  if (!carry.length || carry.some((r) => !RESOURCES.includes(r))) return 'nothingToCarry';
  if (RESOURCES.some((r) => !Number.isSafeInteger(reserve[r]) || reserve[r] < 0))
    return 'invalidAmount';
  return null;
}

export function routeBlocker(
  state: GameState,
  content: Content,
  cmd: StartRoute,
): CommandErrorCode | null {
  if (state.settings.paused) return 'paused';
  const origin = state.planets[cmd.origin];
  const destination = state.planets[cmd.destination];
  if (!origin || !destination) return 'unknownPlanet';
  if (origin.occupation || destination.occupation) return 'planetOccupied';
  if (origin.id === destination.id) return 'targetIsOrigin';
  const blocker = settingsBlocker(cmd, content);
  if (blocker) return blocker;
  const ships = Object.entries(cmd.ships).filter(([, n]) => n !== 0);
  if (ships.length === 0) return 'noShips';
  for (const [id, n] of ships) {
    if (!(id in content.shipsById)) return 'unknownUnit';
    if (!Number.isInteger(n) || n < 0) return 'invalidCount';
    if ((origin.ships[id] ?? 0) < n) return 'notEnoughShips';
  }
  if (cargoCapacity(state, content, cmd.ships) <= 0) return 'noCargoSpace';
  if (
    !automatedRoutes(state, content) &&
    usedFleetSlots(state, content) >= fleetSlots(state, content)
  )
    return 'fleetSlotsFull';
  return null;
}

export function startRoute(state: GameState, cmd: StartRoute, content: Content): CommandResult {
  const blocker = routeBlocker(state, content, cmd);
  if (blocker) return fail(blocker);
  const draft = cloneState(state);
  const origin = draft.planets[cmd.origin] as Planet;
  const ships = cleanCounts(cmd.ships);
  subtractCounts(origin.ships, ships);
  const fleet: Fleet = {
    id: `f${String(draft.nextId++)}`,
    mission: 'transport',
    origin: origin.id,
    target: { system: 0, slot: 0 },
    ships,
    cargo: zeroAmounts(),
    throttle: cmd.throttle,
    departAt: draft.time,
    arriveAt: draft.time,
    returnAt: null,
    phase: 'docked',
    route: {
      destination: cmd.destination,
      reserve: { ...cmd.reserve },
      carry: RESOURCES.filter((r) => cmd.carry.includes(r)),
      trips: 0,
      delivered: zeroAmounts(),
      fuelBurned: 0,
      startedAt: draft.time,
      stopping: false,
    },
  };
  draft.fleets[fleet.id] = fleet;
  departRoute(draft, fleet, content);
  return { ok: true, state: draft };
}

/** The current trip has already paid for both legs. Only the next loading uses these settings. */
export function updateRoute(state: GameState, cmd: UpdateRoute, content: Content): CommandResult {
  const fleet = state.fleets[cmd.fleetId];
  if (!fleet?.route) return fail('unknownFleet');
  if (fleet.route.stopping) return fail('routeEnding');
  const throttle = cmd.throttle ?? fleet.throttle;
  const blocker = settingsBlocker({ ...cmd, throttle }, content);
  if (blocker) return fail(blocker);
  const draft = cloneState(state);
  const updated = draft.fleets[cmd.fleetId] as Fleet;
  updated.throttle = throttle;
  const route = updated.route as NonNullable<Fleet['route']>;
  route.reserve = { ...cmd.reserve };
  route.carry = RESOURCES.filter((r) => cmd.carry.includes(r));
  return { ok: true, state: draft };
}

/** Ends a route: a waiting shuttle stands down at once, a flying one after its trip. */
export function endRoute(state: GameState, fleetId: string, content: Content): CommandResult {
  const fleet = state.fleets[fleetId];
  if (!fleet?.route) return fail('unknownFleet');
  if (fleet.route.stopping) return fail('routeEnding');
  const draft = cloneState(state);
  const f = draft.fleets[fleetId] as Fleet;
  (f.route as NonNullable<Fleet['route']>).stopping = true;
  if (f.phase === 'docked') {
    unschedule(draft, (e) => e.kind === 'routeDepart' && e.fleetId === fleetId);
    standDown(draft, f, 'ended', content);
  }
  return { ok: true, state: draft };
}

/** The shuttle leaves its origin with what is above the reserve, or waits. Mutates. */
export function departRoute(draft: GameState, fleet: Fleet, content: Content): void {
  const route = fleet.route;
  if (!route) return;
  const origin = draft.planets[fleet.origin];
  const destination = draft.planets[route.destination];
  if (!origin || origin.occupation) {
    standDown(draft, fleet, 'originLost', content);
    return;
  }
  if (!destination || destination.occupation) {
    standDown(draft, fleet, 'destinationLost', content);
    return;
  }
  const plan = planRoute(draft, content, origin, destination, fleet.ships, fleet.throttle);
  const have = resourcesAt(origin, draft.time);
  const surplus = zeroAmounts();
  for (const r of route.carry) {
    // The trip's own fuel is not cargo.
    const keep = route.reserve[r] + (r === 'fuel' ? plan.fuel : 0);
    surplus[r] = Math.min(
      Math.max(0, have[r] - keep),
      receivingRoom(draft, destination, r, content),
    );
  }
  const total = RESOURCES.reduce((sum, r) => sum + surplus[r], 0);
  if (have.fuel < plan.fuel || total === 0) {
    wait(draft, fleet, content);
    return;
  }
  const load = zeroAmounts();
  for (const r of RESOURCES) {
    // Shared in proportion to the surplus when it is more than the holds take.
    load[r] =
      total <= plan.cargoCapacity
        ? surplus[r]
        : Math.floor((surplus[r] * plan.cargoCapacity) / total);
  }
  settle(origin, draft.time);
  for (const r of RESOURCES) origin.stocks[r].amount -= load[r];
  origin.stocks.fuel.amount -= plan.fuel;
  recompute(draft, origin, content);
  route.fuelBurned += plan.fuel;
  fleet.cargo = load;
  fleet.target = { system: destination.system, slot: destination.slot };
  fleet.phase = 'outbound';
  fleet.departAt = draft.time;
  fleet.arriveAt = draft.time + plan.seconds;
  fleet.returnAt = null;
  schedule(draft, { kind: 'fleetArrive', time: fleet.arriveAt, fleetId: fleet.id });
}

function wait(draft: GameState, fleet: Fleet, content: Content): void {
  fleet.phase = 'docked';
  fleet.cargo = zeroAmounts();
  fleet.departAt = draft.time;
  fleet.arriveAt = draft.time;
  fleet.returnAt = null;
  schedule(draft, {
    kind: 'routeDepart',
    time: draft.time + content.travel.routeWaitMinutes * 60,
    fleetId: fleet.id,
  });
}

/** Event handler: a waiting shuttle looks again. */
export function routeDepart(
  draft: GameState,
  event: EventOf<'routeDepart'>,
  content: Content,
): void {
  const fleet = draft.fleets[event.fleetId];
  if (!fleet?.route || fleet.phase !== 'docked') return;
  departRoute(draft, fleet, content);
}

/**
 * At the destination: unload and count the trip. Returns false when the destination is no longer
 * ours, so the shuttle turns back with its cargo and the route ends. Mutates.
 */
export function routeArrives(draft: GameState, fleet: Fleet, content: Content): boolean {
  const route = fleet.route;
  if (!route) return false;
  const destination = draft.planets[route.destination];
  if (!destination || destination.occupation) {
    route.stopping = true;
    return false;
  }
  settle(destination, draft.time);
  for (const r of RESOURCES) {
    destination.stocks[r].amount += fleet.cargo[r];
    route.delivered[r] += fleet.cargo[r];
  }
  recompute(draft, destination, content);
  route.trips += 1;
  fleet.cargo = zeroAmounts();
  return true;
}

/**
 * Back at the origin: anything still aboard is unloaded, then the shuttle goes again, or stands
 * down if the route is ending. Mutates.
 */
export function routeReturns(draft: GameState, fleet: Fleet, content: Content): void {
  const route = fleet.route;
  if (!route) return;
  const origin = draft.planets[fleet.origin];
  if (
    origin &&
    !origin.occupation &&
    fleet.cargo.metal + fleet.cargo.crystal + fleet.cargo.fuel > 0
  ) {
    settle(origin, draft.time);
    for (const r of RESOURCES) origin.stocks[r].amount += fleet.cargo[r];
    recompute(draft, origin, content);
    fleet.cargo = zeroAmounts();
  }
  if (route.stopping) {
    const lost = !draft.planets[route.destination] || draft.planets[route.destination]?.occupation;
    standDown(draft, fleet, lost ? 'destinationLost' : 'ended', content);
    return;
  }
  departRoute(draft, fleet, content);
}

/** The route is over: ships and anything aboard go to the origin, or the homeworld. Mutates. */
function standDown(
  draft: GameState,
  fleet: Fleet,
  reason: 'ended' | 'destinationLost' | 'originLost',
  content: Content,
): void {
  const route = fleet.route;
  Reflect.deleteProperty(draft.fleets, fleet.id);
  const origin = draft.planets[fleet.origin];
  const home =
    origin && !origin.occupation
      ? origin
      : Object.values(draft.planets).find((p) => p.homeworld && !p.occupation);
  if (home) {
    addCounts(home.ships, fleet.ships);
    if (fleet.cargo.metal + fleet.cargo.crystal + fleet.cargo.fuel > 0) {
      settle(home, draft.time);
      for (const r of RESOURCES) home.stocks[r].amount += fleet.cargo[r];
      recompute(draft, home, content);
    }
  }
  if (!route) return;
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'routeEnded',
    origin: fleet.origin,
    destination: route.destination,
    reason,
    trips: route.trips,
    delivered: { ...route.delivered },
    fuelBurned: route.fuelBurned,
  });
}
