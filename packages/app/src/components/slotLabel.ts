import type { GameState, SlotView } from '@slow-matter/core';
import { formatNumber } from '../format';
import { t } from '../i18n';
import { houseName, planetName } from './reportText';

/** What a slot holds, as the player knows it. */
export function slotLabel(slot: SlotView, state: GameState): string {
  if (slot.planetId && slot.occupiedBy)
    return t('galaxy.occupied', {
      planet: planetName(state, slot.planetId),
      house: houseName(slot.occupiedBy),
    });
  if (slot.planetId) return planetName(state, slot.planetId);
  if (slot.floor) return t('slot.floor');
  if (slot.houseColony)
    return t('galaxy.houseColony', {
      name: t(slot.houseColony.nameKey),
      house: houseName(slot.houseColony.house),
      level: slot.houseColony.level,
    });
  if (slot.base)
    return slot.base.destroyed
      ? t('galaxy.baseDestroyed')
      : t('galaxy.base', { tier: slot.base.tier });
  if (slot.content.kind === 'planet') {
    const trait = slot.content.trait ? ` · ${t(`trait.${slot.content.trait}.name`)}` : '';
    return `${t('galaxy.planet', { fields: formatNumber(slot.content.fields) })}${trait}`;
  }
  return t('galaxy.empty');
}
