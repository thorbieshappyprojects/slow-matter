import { RESOURCES, type Content, type ResourceId } from '@slow-matter/content';
import { schedule, unschedule } from './events';
import { amountAt } from './stock';
import type { GameState, Planet } from './state';

export function staged(state: GameState, planet: Planet, r: ResourceId): number {
  return state.traders.pickups.reduce(
    (n, o) =>
      n + (o.planetId === planet.id && o.sell === r && o.completed === undefined ? o.amount : 0),
    0,
  );
}

/** The yard handles imports. Only a depot raises the production ceiling. */
export function cargoLimits(planet: Planet, resource: ResourceId, content: Content) {
  const rules = content.economy.cargoArea;
  const depot = planet.stocks[resource].capacity;
  const yard = (planet.buildings.shipyard ?? 0) * rules.perShipyardLevel;
  const receiving = depot + yard;
  const safe = receiving + Math.floor((depot * rules.extraPercent) / 100);
  return { yard, receiving, safe, severe: receiving + depot };
}

/** Marginal bands keep one extra unit from repricing the entire stock. */
export function cargoLoss(
  planet: Planet,
  resource: ResourceId,
  amount: number,
  content: Content,
): number {
  const { safe, severe } = cargoLimits(planet, resource, content);
  const rules = content.economy.cargoArea;
  const low = Math.max(0, Math.min(amount, severe) - safe);
  const high = Math.max(0, amount - severe);
  return Math.floor((low * rules.lossPercent + high * rules.severeLossPercent) / 100);
}

export function cargoDeadline(state: GameState, planet: Planet, resource: ResourceId) {
  return state.events.find(
    (e) => e.kind === 'cargoLoss' && e.planetId === planet.id && e.resource === resource,
  )?.time;
}

/** Preserve a running deadline across deliveries, upgrades, saves and queue payments. */
export function syncCargoArea(
  state: GameState,
  planet: Planet,
  content: Content,
  justCharged?: ResourceId,
): void {
  for (const resource of RESOURCES) {
    const stock = planet.stocks[resource];
    const over =
      !planet.occupation &&
      amountAt(stock, state.time) + staged(state, planet, resource) >
        cargoLimits(planet, resource, content).safe;
    const pending = cargoDeadline(state, planet, resource) !== undefined;
    if (pending && !over) {
      unschedule(
        state,
        (e) => e.kind === 'cargoLoss' && e.planetId === planet.id && e.resource === resource,
      );
    } else if (over && !pending) {
      const hours = justCharged === resource ? 24 : content.economy.cargoArea.graceHours;
      schedule(state, {
        kind: 'cargoLoss',
        resource,
        planetId: planet.id,
        time: state.time + hours * 3600,
      });
    }
  }
}

/** Include capacity already promised to flights still on their way. */
export function stockWithInbound(state: GameState, planet: Planet, resource: ResourceId): number {
  let total = amountAt(planet.stocks[resource], state.time);
  total += staged(state, planet, resource);
  for (const order of state.traders.pickups)
    if (order.planetId === planet.id && order.buy === resource && order.status === 'accepted')
      total += order.voyage?.receive ?? 0;
  for (const f of Object.values(state.fleets)) {
    if (f.phase === 'returning' && f.origin === planet.id) total += f.cargo[resource];
    if (
      f.phase === 'outbound' &&
      (f.mission === 'transport' || f.mission === 'station') &&
      f.target.system === planet.system &&
      f.target.slot === planet.slot
    )
      total += f.cargo[resource];
  }
  return total;
}

export function receivingRoom(
  state: GameState,
  planet: Planet,
  resource: ResourceId,
  content: Content,
): number {
  return Math.max(
    0,
    cargoLimits(planet, resource, content).receiving - stockWithInbound(state, planet, resource),
  );
}
