import { RESOURCES } from '@slow-matter/content';
import {
  prerequisites,
  requiredBy,
  affordableAt,
  fitsStorage,
  waitingView,
  type GameState,
  type Planet,
  type ResourceAmounts,
  resourcesAt,
  type Waiting,
} from '@slow-matter/core';
import { formatDuration, formatNumber } from '../format';
import { buildingName, content, t } from '../i18n';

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

export function dependencyText(
  state: GameState,
  planet: Planet,
  job: Parameters<typeof prerequisites>[2],
) {
  const needs = prerequisites(state, planet, job, content);
  if (!needs.length) return null;
  const items = needs
    .map(
      (n) =>
        (n.kind === 'building' ? buildingName(n.id) : t(`research.${n.id}.name`)) +
        ' ' +
        String(n.level),
    )
    .join(', ');
  return t('queue.depends', { items });
}

export function cancelDependency(state: GameState, planet: Planet | undefined, ids: string[]) {
  if (!planet) return null;
  for (const id of ids) {
    const job = requiredBy(state, planet, id, content);
    if (job) {
      const name =
        'building' in job ? buildingName(job.building) : t(`research.${job.research}.name`);
      return t('queue.neededBy', { item: name + ' ' + String(job.level) });
    }
  }
  return null;
}

/** Show only current contenders. A queue can regain its earlier priority when it frees up. */
export function unpaidReason(
  state: GameState,
  planet: Planet | undefined,
  itemId: string,
): string | null {
  if (!planet) return null;
  const view = waitingView(state, planet, content);
  const own = view.waiting.find((x) => x.item.id === itemId);
  if (own && own.kind !== 'order') {
    const dependency = dependencyText(state, planet, own.item);
    if (dependency) return dependency;
  }
  if (!own?.ready) return null;
  const ahead = view.waiting.slice(0, view.waiting.indexOf(own));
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

/** Only orders competing for stock have a payment rank. */
export function unpaidText(state: GameState, planet: Planet | undefined, itemId: string): string {
  const view = planet ? waitingView(state, planet, content) : null;
  const next = view?.next ?? null;
  if (next?.id !== itemId) {
    const w = view?.waiting.find((x) => x.item.id === itemId);
    if (planet && w && !fitsStorage(planet, w.cost, state.time)) return t('queue.passedOver');
    if (!view || !w) return t('queue.unpaid');
    if (!w.ready) return t('waiting.behindQueue');
    return t('queue.inLine', { place: view.waiting.indexOf(w) + 1 });
  }
  return t('queue.waitingForResources', {
    when: next.at === null ? t('payLine.notProduced') : formatDuration(next.at - state.time),
  });
}
