import type { Decision } from '@slow-matter/core';
import { formatCoords, formatNumber } from '../format';
import { t } from '../i18n';
import { planetName } from './reportText';

/** The text parameters of a decision: where, until when, and its figure. */
export function decisionParams(
  d: Pick<Decision, 'event' | 'planetId' | 'target' | 'amount'>,
  state: Parameters<typeof planetName>[0],
): Record<string, string> {
  const target = d.target ? formatCoords(d.target) : '';
  const amount = formatNumber(d.amount);
  return {
    planet: d.planetId ? planetName(state, d.planetId) : '',
    target,
    amount,
    // Earlier harbour notices had no coordinates.
    wreck:
      d.event === 'warClosesRoute' && d.target
        ? ` ${t('event.warClosesRoute.wreck', { target, amount })}`
        : '',
  };
}
