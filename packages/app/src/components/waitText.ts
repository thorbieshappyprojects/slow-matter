import { RESOURCES } from '@slow-matter/content';
import {
  affordableAt,
  fitsStorage,
  waitingView,
  type GameState,
  type Planet,
  type ResourceAmounts,
  type Waiting,
} from '@slow-matter/core';
import { formatDuration, formatNumber } from '../format';
import { buildingName, t } from '../i18n';

/** "Metal Mine 14", "Energy Systems 2", "Probe × 3". */
export function waitingName(w: Waiting): string {
  switch (w.kind) {
    case 'building':
      return `${buildingName(w.item.building)} ${String(w.item.level)}`;
    case 'research':
      return `${t(`research.${w.item.research}.name`)} ${String(w.item.level)}`;
    case 'order':
      return `${t(`unit.${w.item.unit}.name`)} × ${formatNumber(w.item.total - w.item.built)}`;
  }
}

/**
 * Why an unpaid item at the head of its own queue is not worked on, when the reason lies in another
 * queue: the planet pays build queue, research and shipyard in one order (GAME_DESIGN.md section 5),
 * so an item queued earlier elsewhere is paid first. Null when there is no such reason to give.
 */
export function unpaidReason(
  state: GameState,
  planet: Planet | undefined,
  itemId: string,
): string | null {
  if (!planet) return null;
  const view = waitingView(state, planet);
  const next = view.next;
  if (!next || next.id === itemId) return null;
  const own = view.waiting.find((x) => x.item.id === itemId);
  const first = view.waiting.find((x) => x.item.id === next.id);
  if (!own?.ready || !first || first.kind === own.kind) return null;
  return t('queue.waitsFor', {
    item: waitingName(first),
    queue: t(`queue.name.${first.kind}`),
    when:
      next.at === null
        ? t('queue.needsStorage')
        : t('queue.paidIn', { time: formatDuration(next.at - state.time) }),
  });
}

/**
 * When something the stock does not cover would start if queued now, in words. The planet pays in
 * queue order, so behind anything still waiting it waits its turn.
 */
export function waitText(
  planet: Planet,
  cost: ResourceAmounts,
  now: number,
  behindUnpaid: boolean,
): string {
  if (behindUnpaid) return t('planet.waitsInLine');
  const at = affordableAt(planet, cost, now);
  if (at !== null) return t('planet.affordableIn', { time: formatDuration(at - now) });
  const exceeds = RESOURCES.some((r) => cost[r] > planet.stocks[r].capacity);
  return t(exceeds ? 'planet.exceedsStorage' : 'planet.notProduced');
}

/** The status of an unpaid item in its queue: the time until it is paid, or that it waits its turn. */
export function unpaidText(state: GameState, planet: Planet | undefined, itemId: string): string {
  const view = planet ? waitingView(state, planet) : null;
  const next = view?.next ?? null;
  if (next?.id !== itemId) {
    const w = view?.waiting.find((x) => x.item.id === itemId);
    return planet && w && !fitsStorage(planet, w.cost) ? t('queue.passedOver') : t('queue.unpaid');
  }
  return t('queue.waitingForResources', {
    when: next.at === null ? t('queue.needsStorage') : formatDuration(next.at - state.time),
  });
}
