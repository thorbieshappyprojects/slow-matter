import { RESOURCES } from '@slow-matter/content';
import {
  affordableAt,
  fitsStorage,
  waitingView,
  type GameState,
  type Planet,
  type ResourceAmounts,
} from '@slow-matter/core';
import { formatDuration } from '../format';
import { t } from '../i18n';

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
