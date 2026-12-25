import { claimOf } from '@slow-matter/core';
import { content, t } from '../i18n';

/** Who claims a system, for the map: recognized by agreement, or disputed by a named House. */
export function claimText(system: number): string {
  const claim = claimOf(system, content);
  const house = t(`house.${claim.house}.name`);
  return t(claim.recognized ? 'territory.recognized' : 'territory.disputed', { house });
}
