import { RESOURCES } from '@slow-matter/content';
import {
  affordableAt,
  fitsStorage,
  waitingView,
  type GameState,
  type Planet,
  type ResourceAmounts,
  queuedSeq,
  resourcesAt,
  type Waiting,
} from '@slow-matter/core';
import { formatDuration, formatNumber } from '../format';
import { buildingName, t } from '../i18n';

/**
 * Seconds until production covers `total` on top of the stock now, or null if a resource it needs is
 * not produced. Items are paid one by one, so the stores never have to hold the total at once.
 */
export function secondsToCover(planet: Planet, total: ResourceAmounts, now: number): number | null {
  const have = resourcesAt(planet, now);
  let worst = 0;
  for (const r of RESOURCES) {
    const need = total[r] - have[r];
    if (need <= 0) continue;
    const rate = planet.stocks[r].ratePerHour;
    if (rate <= 0) return null;
    worst = Math.max(worst, Math.ceil((need * 3600) / rate));
  }
  return worst;
}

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
 * so everything queued earlier elsewhere is paid first. That is not only the item paid next: when a
 * building ahead starts, the one queued behind it in its own queue comes up and is still earlier.
 * So the reason names all of them, and when the stock covers them all. Null when nothing is ahead.
 */
export function unpaidReason(
  state: GameState,
  planet: Planet | undefined,
  itemId: string,
): string | null {
  if (!planet) return null;
  const view = waitingView(state, planet);
  const own = view.waiting.find((x) => x.item.id === itemId);
  if (!own?.ready) return null;
  const ahead = view.waiting.filter(
    (x) => x.kind !== own.kind && queuedSeq(x.item) < queuedSeq(own.item),
  );
  const last = ahead.at(-1);
  if (!last) return null;
  const total = { metal: 0, crystal: 0, fuel: 0 };
  for (const x of ahead) for (const r of RESOURCES) total[r] += x.cost[r];
  const seconds = ahead.every((x) => fitsStorage(planet, x.cost, state.time))
    ? secondsToCover(planet, total, state.time)
    : null;
  const at = seconds === null ? null : state.time + seconds;
  const queues = [...new Set(ahead.map((x) => t(`queue.name.${x.kind}`)))].reduce((first, second) =>
    t('queue.and', { first, second }),
  );
  if (ahead.length === 1)
    return t('queue.waitsFor', {
      item: waitingName(last),
      queue: queues,
      when:
        at === null
          ? t('queue.needsStorage')
          : t('queue.paidIn', { time: formatDuration(Math.max(0, at - state.time)) }),
    });
  return t('queue.waitsForMany', {
    count: ahead.length,
    items: ahead.map(waitingName).join(', '),
    queue: queues,
    when:
      at === null
        ? t('queue.needsStorage')
        : t('queue.allPaidIn', { time: formatDuration(Math.max(0, at - state.time)) }),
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
  const exceeds = !fitsStorage(planet, cost, now);
  return t(exceeds ? 'planet.exceedsStorage' : 'planet.notProduced');
}

/** The item's place in its planet's payment line (1 = paid next), or null when it is not in it. */
export function placeInLine(state: GameState, planet: Planet | undefined, itemId: string) {
  if (!planet) return null;
  const i = waitingView(state, planet).waiting.findIndex((x) => x.item.id === itemId);
  return i < 0 ? null : i + 1;
}

/**
 * The status of an unpaid item in its queue: the time until it is paid when it is next, otherwise
 * its place in the planet's payment line, so items waiting on the same thing still read apart.
 */
export function unpaidText(state: GameState, planet: Planet | undefined, itemId: string): string {
  const view = planet ? waitingView(state, planet) : null;
  const next = view?.next ?? null;
  if (next?.id !== itemId) {
    const w = view?.waiting.find((x) => x.item.id === itemId);
    if (planet && w && !fitsStorage(planet, w.cost, state.time)) return t('queue.passedOver');
    const place = placeInLine(state, planet, itemId);
    return place === null ? t('queue.unpaid') : t('queue.inLine', { place });
  }
  return t('queue.waitingForResources', {
    when: next.at === null ? t('queue.needsStorage') : formatDuration(next.at - state.time),
  });
}
