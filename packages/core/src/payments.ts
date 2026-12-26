import { prerequisites } from './prerequisites';
import { amountAt } from './stock';
import { RESOURCES, type Content } from '@slow-matter/content';
import {
  isUnpaid,
  type GameState,
  type Planet,
  type PlanetId,
  type QueueItem,
  type ResearchItem,
  type ResourceAmounts,
  type ShipyardOrder,
} from './state';

/**
 * One payment order per planet. The build queue, the research the planet pays for, and its shipyard
 * run side by side, but unpaid items are paid in the order they were queued: whatever waited
 * longest gets the stock first. An item can only be paid at the head of its own queue ("ready"); an
 * earlier item that is not ready yet does not hold back a ready one behind it.
 */

export type Waiting =
  | { kind: 'building'; item: QueueItem; cost: ResourceAmounts; ready: boolean }
  | { kind: 'research'; item: ResearchItem; cost: ResourceAmounts; ready: boolean }
  | { kind: 'order'; item: ShipyardOrder; cost: ResourceAmounts; ready: boolean };

/**
 * Payment order. Every queue takes its ids from the same counter, so the number orders them; an
 * item moved in its queue carries the place it took over in `seq`.
 */
export function queuedSeq(item: { id: string; seq?: number }): number {
  return item.seq ?? Number(item.id.slice(1));
}

export function orderCost(order: ShipyardOrder): ResourceAmounts {
  const n = order.total - order.built;
  return {
    metal: order.unitCost.metal * n,
    crystal: order.unitCost.crystal * n,
    fuel: order.unitCost.fuel * n,
  };
}

/** Deliveries and finds can exceed the production cap. Count what is still on hand. */
export function fitsStorage(planet: Planet, cost: ResourceAmounts, now: number): boolean {
  return RESOURCES.every(
    (r) => cost[r] <= planet.stocks[r].capacity || cost[r] <= amountAt(planet.stocks[r], now),
  );
}

/**
 * The item a queue takes up next, or -1 while its head is under way or nothing can go. Normally the
 * head. An unpaid item its planet's storage can never hold is passed over, so the depot queued
 * behind it can go first; levels of the same building or research keep their order.
 */
function workIndex<T>(
  items: readonly T[],
  started: (item: T) => boolean,
  canEverPay: (item: T) => boolean,
  key: (item: T) => string | null,
): number {
  const head = items[0];
  if (head === undefined || started(head)) return -1;
  return items.findIndex((item, i) => {
    const k = key(item);
    if (k !== null && items.slice(0, i).some((e) => key(e) === k)) return false;
    return canEverPay(item);
  });
}

export function buildIndex(state: GameState, planet: Planet, content: Content): number {
  return workIndex(
    planet.queue,
    (q) => q.startedAt !== null,
    (q) =>
      !prerequisites(state, planet, q, content).length &&
      (!isUnpaid(q) || fitsStorage(planet, q.cost, state.time)),
    (q) => q.building,
  );
}

/**
 * The item a planet's research queue takes up next, as an index into that planet's queue, or -1
 * while its head is under way or nothing can go. It is paid in its turn even while every research
 * stream is taken, and starts when one frees.
 */
export function researchIndex(state: GameState, planetId: string, content: Content): number {
  return workIndex(
    state.research.queue.filter((q) => q.planetId === planetId),
    (r) => r.startedAt !== null,
    (r) => {
      const payer = state.planets[r.planetId];
      return (
        payer !== undefined &&
        !payer.occupation &&
        !prerequisites(state, payer, r, content).length &&
        (!isUnpaid(r) || fitsStorage(payer, r.cost, state.time))
      );
    },
    (r) => r.research,
  );
}

export function orderIndex(planet: Planet, now: number): number {
  return workIndex(
    planet.shipyard,
    (o) => o.unitSeconds !== null,
    (o) => !isUnpaid(o) || fitsStorage(planet, orderCost(o), now),
    () => null,
  );
}

/** Moves the item at `index` to the front, where the queue works. Mutates. */
export function toFront(items: unknown[], index: number): void {
  if (index <= 0) return;
  const [item] = items.splice(index, 1);
  if (item !== undefined) items.unshift(item);
}

/** Every unpaid item this planet pays for, in the order it was queued. */
export function waitingOn(state: GameState, planet: Planet, content: Content): Waiting[] {
  const out: Waiting[] = [];
  const building = buildIndex(state, planet, content);
  const research = researchIndex(state, planet.id, content);
  const order = orderIndex(planet, state.time);
  planet.queue.forEach((item, i) => {
    if (isUnpaid(item))
      out.push({ kind: 'building', item, cost: item.cost, ready: i === building });
  });
  state.research.queue
    .filter((item) => item.planetId === planet.id)
    .forEach((item, i) => {
      if (isUnpaid(item))
        out.push({ kind: 'research', item, cost: item.cost, ready: i === research });
    });
  planet.shipyard.forEach((item, i) => {
    if (isUnpaid(item))
      out.push({ kind: 'order', item, cost: orderCost(item), ready: i === order });
  });
  return out.sort((a, b) => queuedSeq(a.item) - queuedSeq(b.item));
}

/** The item this planet pays next, once the stock covers it. */
export function nextToPay(state: GameState, planet: Planet, content: Content): Waiting | undefined {
  return waitingOn(state, planet, content).find((w) => w.ready);
}

/** Whether `itemId` is the one this planet pays next. */
export function isNextToPay(
  state: GameState,
  planetId: PlanetId,
  itemId: string,
  content: Content,
): boolean {
  const planet = state.planets[planetId];
  return planet !== undefined && nextToPay(state, planet, content)?.item.id === itemId;
}

/** Whether anything this planet pays for is waiting at the head of its queue. */
export function hasReadyWaiting(state: GameState, planet: Planet, content: Content): boolean {
  return nextToPay(state, planet, content) !== undefined;
}
