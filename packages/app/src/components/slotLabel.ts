import type { GameState, SlotView } from '@slow-matter/core';
import { formatNumber } from '../format';
import { t } from '../i18n';
import { houseName, placeLabel, planetName } from './reportText';

/** What a slot holds, as the player knows it. */
export function slotLabel(slot: SlotView, state: GameState, system: number): string {
  if (slot.planetId && slot.occupiedBy)
    return t('galaxy.occupied', {
      planet: planetName(state, slot.planetId),
      house: houseName(slot.occupiedBy),
    });
  if (slot.planetId && state.planets[slot.planetId]?.holding)
    return t('planet.annexMark') + ' ' + planetName(state, slot.planetId);
  if (slot.planetId) return planetName(state, slot.planetId);
  if (slot.houseColony)
    return t('galaxy.houseColony', {
      name: placeLabel(state, { system, slot: slot.slot }),
      house: houseName(slot.houseColony.house),
    });
  if (slot.base) return slot.base.destroyed ? t('galaxy.baseDestroyed') : t('galaxy.base');
  if (slot.content.kind === 'planet') {
    const trait = slot.content.trait ? ` · ${t(`trait.${slot.content.trait}.name`)}` : '';
    return `${t('galaxy.planet', { fields: formatNumber(slot.content.fields) })}${trait}`;
  }
  return t('galaxy.empty');
}
