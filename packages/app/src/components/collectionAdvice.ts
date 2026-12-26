import { collectionTransport, type CollectionForecast, type GameState } from '@slow-matter/core';
import { content, t } from '../i18n';
import { formatAmounts, formatDuration, formatExact, formatWhen } from '../format';
import { planetName } from './reportText';

export const anyOre = (ore: { metal: number; crystal: number }) => ore.metal > 0 || ore.crystal > 0;
export const oreText = (ore: { metal: number; crystal: number }) => formatAmounts(ore, formatExact);
export const coverage = (value: number, bill: number) =>
  bill ? Math.floor((100 * value) / bill) : 100;

/** Give the same next action on Home, in a live dispatch and on the Charter.
 * Never quote a past forecast as if it were the current shipment requirement. */
export function collectionAdvice(s: GameState, f: CollectionForecast) {
  const { plan, current: r, better } = f;
  const when = (at: number) => formatWhen(s, at - s.time);
  const world = planetName(s, r.id);
  const base = { world, when: when(plan.pickupAt) };
  const advice = (key: string, params: Record<string, string | number> = {}) => ({
    key,
    text: t(`collection.tip.${key}`, { ...base, ...params }),
  });
  if (s.charter.refusePickup) return advice('refused');
  if (r.occupied) return advice('occupied');
  if (r.covered) return advice('covered');
  if (r.onTrack) {
    if (!r.reserveOnly && anyOre(r.inbound) && s.charter.fillReserve)
      return advice('incoming', { amount: oreText(r.inbound), arrival: when(r.lastArrival) });
    if (!s.charter.manifest && !r.reserveOnly && r.rate !== undefined)
      return advice('protect', { rate: r.rate });
    return advice(r.reserveOnly ? 'mining' : 'stores');
  }
  if (better)
    return advice('switch', {
      other: planetName(s, better.id),
      now: coverage(r.expected, plan.bill),
      next: coverage(better.expected, plan.bill),
      max: coverage(better.possible, plan.bill),
      lock: when(plan.pickupAt - content.charter.manifestHoursBefore * 3600),
    });
  if (anyOre(r.additional)) {
    const flight = collectionTransport(s, content, f);
    const gap = oreText(r.additional);
    const act =
      s.charter.fillReserve || (plan.percent === 100 && !anyOre(r.load))
        ? ''
        : t('collection.tip.commit') + ' ';
    if (!flight) return advice('outside', { gap, act });
    return advice('send', {
      gap,
      act,
      origin: planetName(s, flight.command.origin),
      cargo: oreText(flight.command.cargo),
      depart: when(flight.departBy),
    });
  }
  if (s.charter.manifest && anyOre(r.load) && !anyOre(r.stillNeeded))
    return advice('load', { amount: oreText(r.load) });
  if (r.rate !== undefined && r.rate > plan.percent) return advice('rate', { rate: r.rate });
  if (anyOre(r.inbound) && !anyOre(r.stillNeeded) && (s.charter.fillReserve || !anyOre(r.load)))
    return advice('incoming', { amount: oreText(r.inbound), arrival: when(r.lastArrival) });
  return advice('fill');
}

export function freshOreDeadline(state: GameState, f: CollectionForecast) {
  const at = f.plan.rows[0]?.withoutStores;
  if (
    at === undefined ||
    at < state.time ||
    at >= f.plan.pickupAt ||
    f.plan.percent === 100 ||
    f.current.occupied ||
    f.current.onTrack
  )
    return '';
  return at === state.time
    ? t('reserve.now')
    : t('reserve.by', { time: formatDuration(at - state.time) });
}

export function collectionDanger(f: CollectionForecast) {
  const { plan, current: r } = f;
  return t('collection.danger', {
    coverage: coverage(r.expected, plan.bill),
    value: formatExact(Math.max(0, r.minimum - r.expected)),
    limit: content.charter.defaultMinimumPercent,
  });
}
