import type { Content } from '@slow-matter/content';
import { floorToNumber, invert, product } from './fraction';
import { gameSpeedOf } from './economy';
import { cargoBonusPercent, fuelReductionPercent, speedPercent } from './modifiers';
import type { Coordinates, GameState, UnitCounts } from './state';

/** Same system: 20 + 5 per slot apart. Different systems: 200 + 95 per system apart. */
export function distance(a: Coordinates, b: Coordinates, content: Content): number {
  const d = content.travel.distance;
  if (a.system === b.system) return d.sameSystemBase + d.perSlot * Math.abs(a.slot - b.slot);
  return d.otherSystemBase + d.perSystem * Math.abs(a.system - b.system);
}

export function isqrt(n: bigint): bigint {
  if (n < 0n) throw new RangeError('isqrt of a negative number');
  if (n < 2n) return n;
  let x = BigInt(Math.floor(Math.sqrt(Number(n))));
  while (x * x > n) x -= 1n;
  while ((x + 1n) * (x + 1n) <= n) x += 1n;
  return x;
}

export function shipSpeed(state: GameState, content: Content, id: string): number {
  const ship = content.shipsById[id];
  if (!ship) throw new Error(`unknown ship "${id}"`);
  return floorToNumber(product(ship.speed, { num: 100 + speedPercent(state, content), den: 100 }));
}

/** A fleet moves at the speed of its slowest ship. */
export function fleetSpeed(state: GameState, content: Content, ships: UnitCounts): number {
  let slowest = Infinity;
  for (const [id, n] of Object.entries(ships)) {
    if (n > 0) slowest = Math.min(slowest, shipSpeed(state, content, id));
  }
  return Number.isFinite(slowest) ? slowest : 0;
}

/** 900 + floor(3600 x sqrt(distance / (speed x throttle))), divided by game speed. Integer square root. */
export function travelSeconds(
  state: GameState,
  content: Content,
  dist: number,
  speed: number,
  throttle: number,
): number {
  const root = isqrt((3600n * 3600n * BigInt(dist) * 100n) / (BigInt(speed) * BigInt(throttle)));
  const raw = BigInt(content.travel.baseSeconds) + root;
  return Math.max(
    1,
    floorToNumber(product({ n: raw, d: 1n }, invert(gameSpeedOf(state, content).multiplier))),
  );
}

/**
 * One way: per ship type, ceil(fuel use x count x (1 + distance / 400) x its own throttle squared),
 * less Cryogenics. A ship held back by a slower one runs at the share of its own speed the fleet
 * flies at, never below the lowest throttle (2026-12-15): an escort is cheaper to take along.
 */
export function fuelCost(
  state: GameState,
  content: Content,
  ships: UnitCounts,
  dist: number,
  throttle: number,
): number {
  const reduction = fuelReductionPercent(state, content);
  const divisor = content.travel.fuelDistanceDivisor;
  const fleet = fleetSpeed(state, content, ships);
  let total = 0;
  for (const id of Object.keys(ships).sort()) {
    const n = ships[id] ?? 0;
    const ship = content.shipsById[id];
    if (!ship || n === 0) continue;
    const own = shipSpeed(state, content, id);
    const run = Math.max(content.travel.minThrottlePercent, Math.floor((throttle * fleet) / own));
    const num =
      BigInt(ship.fuelUse * n) *
      BigInt(divisor + dist) *
      BigInt(run * run) *
      BigInt(100 - reduction);
    const den = BigInt(divisor) * 10_000n * 100n;
    total += Number((num + den - 1n) / den);
  }
  return total;
}

export function cargoCapacity(
  state: GameState,
  content: Content,
  ships: UnitCounts,
  only?: (id: string) => boolean,
): number {
  let total = 0;
  for (const [id, n] of Object.entries(ships)) {
    const ship = content.shipsById[id];
    if (!ship || n === 0 || (only && !only(id))) continue;
    total += ship.cargo * n;
  }
  return floorToNumber(product(total, { num: 100 + cargoBonusPercent(state, content), den: 100 }));
}
