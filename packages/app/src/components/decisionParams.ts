import type { Decision } from '@slow-matter/core';
import { formatCoords, formatNumber } from '../format';
import { planetName } from './reportText';

/** The text parameters of a decision: where, until when, and its figure. */
export function decisionParams(
  d: Pick<Decision, 'planetId' | 'target' | 'amount'>,
  state: Parameters<typeof planetName>[0],
): Record<string, string> {
  return {
    planet: d.planetId ? planetName(state, d.planetId) : '',
    target: d.target ? formatCoords(d.target) : '',
    amount: formatNumber(d.amount),
  };
}
