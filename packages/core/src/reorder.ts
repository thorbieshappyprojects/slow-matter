import { cloneState } from './clone';
import { recompute, settle } from './economy';
import { fail, type CommandErrorCode, type CommandResult } from './errors';
import { queuedSeq } from './payments';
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
): { items: T[] } | { error: CommandErrorCode } {
  const index = items.findIndex((i) => i.id === itemId);
  const item = items[index];
  if (!item) return { error: 'unknownQueueItem' };
  if (started(item)) return { error: 'itemUnderWay' };
  const first = items[0] && started(items[0]) ? 1 : 0;
  const target = to === 'top' ? first : to === 'up' ? index - 1 : index + 1;
  if (target < first || target >= items.length || target === index) return { error: 'cannotMove' };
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

/** Which moves the item allows now, for the queue's buttons. */
export function queueMoves(
  state: GameState,
  queue: QueueKind,
  planetId: string | undefined,
  itemId: string,
): Record<MoveQueueItem['to'], boolean> {
  const can = (to: MoveQueueItem['to']) => {
    if (queue === 'research') {
      const item = state.research.queue.find((r) => r.id === itemId);
      return (
        item !== undefined &&
        'items' in
          plan(
            planetResearch(state, item.planetId),
            itemId,
            to,
            (r) => r.startedAt !== null,
            (r) => r.research,
          )
      );
    }
    const planet = planetId === undefined ? undefined : state.planets[planetId];
    if (!planet) return false;
    return queue === 'building'
      ? 'items' in
          plan(
            planet.queue,
            itemId,
            to,
            (q) => q.startedAt !== null,
            (q) => q.building,
          )
      : 'items' in
          plan(
            planet.shipyard,
            itemId,
            to,
            (o) => o.unitSeconds !== null,
            () => null,
          );
  };
  return { up: can('up'), down: can('down'), top: can('top') };
}

export function moveQueueItem(
  state: GameState,
  command: MoveQueueItem,
  content: Content,
  startNextIfIdle: (draft: GameState, planet: Planet, content: Content) => void,
): CommandResult {
  if (command.queue === 'research') {
    // Each world's research queue moves on its own; the other worlds' items keep their places.
    const moving = state.research.queue.find((r) => r.id === command.itemId);
    if (!moving) return fail('unknownQueueItem');
    const result = plan(
      planetResearch(state, moving.planetId),
      command.itemId,
      command.to,
      (r) => r.startedAt !== null,
      (r) => r.research,
    );
    if ('error' in result) return fail(result.error);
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
  const result =
    command.queue === 'building'
      ? plan(
          planet.queue,
          command.itemId,
          command.to,
          (q) => q.startedAt !== null,
          (q) => q.building,
        )
      : plan(
          planet.shipyard,
          command.itemId,
          command.to,
          (o) => o.unitSeconds !== null,
          () => null,
        );
  if ('error' in result) return fail(result.error);
  const draft = cloneState(state);
  const p = draft.planets[planet.id] as Planet;
  const ids = result.items.map((i) => i.id);
  settle(p, draft.time);
  if (command.queue === 'building') {
    const after = ids.map((id) => p.queue.find((q) => q.id === id)).filter((q) => q !== undefined);
    reassignPayment([...p.queue], after);
    p.queue = after;
    recompute(draft, p, content);
    startNextIfIdle(draft, p, content);
  } else {
    const after = ids
      .map((id) => p.shipyard.find((o) => o.id === id))
      .filter((o) => o !== undefined);
    reassignPayment([...p.shipyard], after);
    p.shipyard = after;
    recompute(draft, p, content);
    startNextOrder(draft, p, content);
  }
  recompute(draft, p, content);
  return { ok: true, state: draft };
}
