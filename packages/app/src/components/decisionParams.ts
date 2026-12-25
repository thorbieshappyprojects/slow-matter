import type { Decision, DecisionEffect, GameState } from '@slow-matter/core';
import {
  formatAmounts,
  formatCoords,
  formatDuration,
  formatExact,
  formatMoment,
  formatUnits,
} from '../format';
import { content, t } from '../i18n';
import { planetName } from './reportText';

/** The text parameters of a decision: where, until when, and its figure. */
export function decisionParams(
  d: Pick<Decision, 'event' | 'planetId' | 'target' | 'amount'>,
  state: Parameters<typeof planetName>[0],
): Record<string, string> {
  const target = d.target ? formatCoords(d.target) : t('decisions.unknownTarget');
  const amount = formatExact(d.amount);
  return {
    planet: d.planetId ? planetName(state, d.planetId) : '',
    target,
    amount,
    fields: String(content.events.veinFields),
    boost: String(content.events.boostPercent),
    boostDays: String(content.events.boostDays),
    leakHours: String(content.events.leakHours),
    flareHours: String(content.settings.solarFlare.hours),
    percent: String(content.settings.solarFlare.solarPercent),
    wreck:
      d.event === 'warClosesRoute' && d.target
        ? ` ${t('event.warClosesRoute.wreck', { target, amount })}`
        : '',
  };
}

export function effectText(effect: DecisionEffect | undefined, state: GameState | null): string {
  if (!effect) return '';
  if (effect.transfer) {
    const { planetId, amounts: a } = effect.transfer;
    const give = formatAmounts(
      { metal: -a.metal, crystal: -a.crystal, fuel: -a.fuel },
      formatExact,
    );
    const get = formatAmounts(a, formatExact);
    const none = t('list.none');
    const key =
      give === none ? (get === none ? 'nothing' : 'gain') : get === none ? 'spend' : 'swap';
    return t(`decisions.effect.${key}`, { planet: planetName(state, planetId), give, get });
  }
  if (effect.charge !== undefined)
    return t('decisions.effect.charge', { value: formatExact(effect.charge) });
  if (effect.lost) return t('decisions.effect.lost', { ships: formatUnits(effect.lost) });
  if (effect.debris)
    return t('decisions.effect.debris', { amounts: formatAmounts(effect.debris, formatExact) });
  if (effect.arrival !== undefined && effect.delay !== undefined)
    return t('decisions.effect.arrival', {
      time: formatDuration(effect.delay),
      when: formatMoment(effect.arrival),
    });
  return '';
}
