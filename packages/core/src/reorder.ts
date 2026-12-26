import { validOrder, prerequisites } from './prerequisites';
import { cloneState } from './clone';
import { recompute, settle } from './economy';
import { fail, type CommandErrorCode, type CommandResult } from './errors';
import { startNextIfIdle } from './queues';
import { queuedSeq, waitingOn } from './payments';
import { planetResearch, startNextResearch } from './research';
import { startNextOrder } from './shipyard';
import { isUnpaid, type GameState, type Planet } from './state';
import type { Content } from '@slow-matter/content';

/** Which queue an item is moved in. Each world with a lab has its own research queue. */
export type QueueKind = 'building' | 'research' | 'shipyard';

export interface MoveQueueItem {
  type: 'moveQueueItem';
  queue: QueueKind;
  /** The planet whose build queue or shipyard holds the item. Not needed for research: the item names it. */
  planetId?: string;
  itemId: string;
  to: 'up' | 'down' | 'top';
}

/**
 * Puts an unpaid item first in its planet's payment line, across the build queue, research and the
 * shipyard: it moves to the top of its own queue (behind the item under way) and is paid before
 * anything else the planet waits on, as soon as the stock covers it. It does not start the item
 * sooner than its queue allows.
 */
export interface PayFirst {
  type: 'payFirst';
  queue: QueueKind;
  /** The planet whose build queue or shipyard holds the item. Not needed for research: the item names it. */
  planetId?: string;
  itemId: string;
}

interface Movable {
  id: string;
  seq?: number;
  paid: boolean;
}

/**
 * Where the item would go, or why it cannot. An item under way stays at the head; levels of one
 * building or research keep their order (USABILITY_PLAN.md point 63).
 */
function plan<T extends Movable>(
  items: readonly T[],
  itemId: string,
  to: MoveQueueItem['to'],
  started: (item: T) => boolean,
  key: (item: T) => string | null,
  stay = false,
  valid?: (items: T[]) => boolean,
): { items: T[] } | { error: CommandErrorCode } {
  const index = items.findIndex((i) => i.id === itemId);
  const item = items[index];
  if (!item) return { error: 'unknownQueueItem' };
  if (started(item)) return { error: 'itemUnderWay' };
  const first = items[0] && started(items[0]) ? 1 : 0;
  const target = to === 'top' ? first : to === 'up' ? index - 1 : index + 1;
  if (target < first || target >= items.length || (target === index && !stay))
    return { error: 'cannotMove' };
  const next = [...items];
  next.splice(index, 1);
  next.splice(target, 0, item);
  const k = key(item);
  if (k !== null) {
    const order = (list: readonly T[]) =>
      list
        .filter((i) => key(i) === k)
        .map((i) => i.id)
        .join();
    if (order(next) !== order(items)) return { error: 'levelOrder' };
  }
  if (valid && !valid(next)) return { error: 'orderRequired' };
  return { items: next };
}

/**
 * The queue's unpaid items keep the payment places the queue had, and take them in their new order:
 * a moved item pays where it now stands, against the other queues too. Paid items keep their payment.
 */
function reassignPayment(before: readonly Movable[], after: readonly Movable[]): void {
  const places = before
    .filter(isUnpaid)
    .map(queuedSeq)
    .sort((a, b) => a - b);
  after.filter(isUnpaid).forEach((item, i) => {
    const place = places[i];
    if (place !== undefined) item.seq = place;
  });
}

interface Located {
  items: readonly Movable[];
  /** Plans a move in the item's queue, by that queue's rules. */
  plan: (to: MoveQueueItem['to'], stay?: boolean) => ReturnType<typeof plan>;
  /** The planet that pays for the item. */
  payerId: string;
}

/** The queue holding the item, with its rules. */
function locate(
  state: GameState,
  queue: QueueKind,
  planetId: string | undefined,
  itemId: string,
  content: Content,
): Located | { error: CommandErrorCode } {
  if (queue === 'research') {
    const item = state.research.queue.find((r) => r.id === itemId);
    if (!item) return { error: 'unknownQueueItem' };
    const planet = state.planets[item.planetId];
    if (!planet) return { error: 'unknownPlanet' };
    if (planet.occupation) return { error: 'planetOccupied' };
    const items = planetResearch(state, item.planetId);
    return {
      items,
      plan: (to, stay) =>
        plan(
          items,
          itemId,
          to,
          (r) => r.startedAt !== null,
          (r) => r.research,
          stay,
          (lab) => validOrder(state, planet, content, planet.queue, lab),
        ),
      payerId: item.planetId,
    };
  }
  const planet = planetId === undefined ? undefined : state.planets[planetId];
  if (!planet) return { error: 'unknownPlanet' };
  if (queue === 'building')
    return {
      items: planet.queue,
      plan: (to, stay) =>
        plan(
          planet.queue,
          itemId,
          to,
          (q) => q.startedAt !== null,
          (q) => q.building,
          stay,
          (builds) => validOrder(state, planet, content, builds),
        ),
      payerId: planet.id,
    };
  return {
    items: planet.shipyard,
    plan: (to, stay) =>
      plan(
        planet.shipyard,
        itemId,
        to,
        (o) => o.unitSeconds !== null,
        () => null,
        stay,
      ),
    payerId: planet.id,
  };
}

/** Which moves the item allows now, for the queue's buttons. */
export function queueMoves(
  state: GameState,
  queue: QueueKind,
  planetId: string | undefined,
  itemId: string,
  content: Content,
): Record<MoveQueueItem['to'], boolean> {
  const at = locate(state, queue, planetId, itemId, content);
  const can = (to: MoveQueueItem['to']) => !('error' in at) && 'items' in at.plan(to);
  return { up: can('up'), down: can('down'), top: can('top') };
}

/** Why the item cannot be put first in the payment line, or null if it can. */
function payFirstBlock(
  state: GameState,
  queue: QueueKind,
  planetId: string | undefined,
  itemId: string,
  content: Content,
): CommandErrorCode | null {
  const at = locate(state, queue, planetId, itemId, content);
  if ('error' in at) return at.error;
  const result = at.plan('top', true);
  if ('error' in result) return result.error;
  const item = at.items.find((i) => i.id === itemId);
  if (!item || !isUnpaid(item)) return 'alreadyPaid';
  const payer = state.planets[at.payerId];
  if (!payer) return 'unknownPlanet';
  const job =
    queue === 'building'
      ? payer.queue.find((q) => q.id === itemId)
      : queue === 'research'
        ? state.research.queue.find((q) => q.id === itemId)
        : undefined;
  if (job && prerequisites(state, payer, job, content).length) return 'orderRequired';
  const atTop = at.items.indexOf(item) === result.items.indexOf(item);
  const first = waitingOn(state, payer, content)[0];
  if (atTop && first?.item.id === itemId) return 'cannotMove';
  return null;
}

/** Whether the item can be put first in its planet's payment line, for the queue's button. */
export function canPayFirst(
  state: GameState,
  queue: QueueKind,
  planetId: string | undefined,
  itemId: string,
  content: Content,
): boolean {
  return payFirstBlock(state, queue, planetId, itemId, content) === null;
}

export function payFirst(state: GameState, command: PayFirst, content: Content): CommandResult {
  const block = payFirstBlock(state, command.queue, command.planetId, command.itemId, content);
  if (block !== null) return fail(block);
  return reorder(state, { ...command, to: 'top' }, content, (draft, payerId, item) => {
    const payer = draft.planets[payerId];
    if (!payer) return;
    const places = waitingOn(draft, payer, content)
      .filter((w) => w.item.id !== item.id)
      .map((w) => queuedSeq(w.item));
    if (places.length > 0) item.seq = Math.min(queuedSeq(item), ...places) - 1;
  });
}

export function moveQueueItem(
  state: GameState,
  command: MoveQueueItem,
  content: Content,
): CommandResult {
  return reorder(state, command, content);
}

/**
 * Moves the item in its queue, and with `reseat` changes its place in the payment line before
 * anything is paid. With `reseat` an item already at the top stays there.
 */
function reorder(
  state: GameState,
  command: Omit<MoveQueueItem, 'type'>,
  content: Content,
  reseat?: (draft: GameState, payerId: string, item: Movable) => void,
): CommandResult {
  const at = locate(state, command.queue, command.planetId, command.itemId, content);
  if ('error' in at) return fail(at.error);
  const result = at.plan(command.to, reseat !== undefined);
  if ('error' in result) return fail(result.error);
  if (command.queue === 'research') {
    // Each world's research queue moves on its own; the other worlds' items keep their places.
    const moving = state.research.queue.find((r) => r.id === command.itemId);
    if (!moving) return fail('unknownQueueItem');
    const draft = cloneState(state);
    const ids = result.items.map((i) => i.id);
    const before = planetResearch(draft, moving.planetId);
    const after = ids.map((id) => before.find((i) => i.id === id)).filter((i) => i !== undefined);
    reassignPayment([...before], after);
    // The world's items take the same places in the shared list, in their new order.
    let next = 0;
    draft.research.queue = draft.research.queue.map((q) =>
      q.planetId === moving.planetId ? (after[next++] ?? q) : q,
    );
    const moved = after.find((i) => i.id === command.itemId);
    const payer = draft.planets[moving.planetId];
    if (reseat && moved && payer) {
      settle(payer, draft.time);
      reseat(draft, moving.planetId, moved);
    }
    startNextResearch(draft, content);
    // Whoever pays for research may now pay something else first.
    for (const id of [...new Set(after.map((i) => i.planetId))].sort()) {
      const p = draft.planets[id];
      if (!p) continue;
      settle(p, draft.time);
      recompute(draft, p, content);
    }
    return { ok: true, state: draft };
  }

  const planet = command.planetId === undefined ? undefined : state.planets[command.planetId];
  if (!planet) return fail('unknownPlanet');
  const draft = cloneState(state);
  const p = draft.planets[planet.id] as Planet;
  const ids = result.items.map((i) => i.id);
  settle(p, draft.time);
  if (command.queue === 'building') {
    const after = ids.map((id) => p.queue.find((q) => q.id === id)).filter((q) => q !== undefined);
    reassignPayment([...p.queue], after);
    p.queue = after;
    const moved = after.find((q) => q.id === command.itemId);
    if (reseat && moved) reseat(draft, p.id, moved);
    recompute(draft, p, content);
    startNextIfIdle(draft, p, content);
  } else {
    const after = ids
      .map((id) => p.shipyard.find((o) => o.id === id))
      .filter((o) => o !== undefined);
    reassignPayment([...p.shipyard], after);
    p.shipyard = after;
    const moved = after.find((o) => o.id === command.itemId);
    if (reseat && moved) reseat(draft, p.id, moved);
    recompute(draft, p, content);
    startNextOrder(draft, p, content);
  }
  recompute(draft, p, content);
  return { ok: true, state: draft };
}
