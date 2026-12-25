import { coordKey, type Coordinates } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { t } from '../i18n';
import { hashFor } from '../screens/screens';

/** Old harbour notices stay readable after the last Salvager has stripped the field. */
export function SalvageLink({ target }: { target: Coordinates }) {
  const { state } = useGame();
  if (!state.debris[coordKey(target)]) return null;
  return (
    <a
      className="button quiet"
      href={hashFor('fleet', { mission: 'salvage', system: target.system, slot: target.slot })}
    >
      {t('galaxy.salvage')}
    </a>
  );
}
