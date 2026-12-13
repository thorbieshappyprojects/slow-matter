import type { Planet } from '@slow-matter/core';
import { formatNumber, formatUnits } from '../format';
import { t } from '../i18n';
import { stationedCounts } from './stationed';
import { Icon } from './Icon';

/**
 * The ships stationed at a planet as two small counts, armed and unarmed, with the types on hover
 * and for screen readers. Nothing when no ship is there.
 */
export function FleetBadge({ planet, detail = false }: { planet: Planet; detail?: boolean }) {
  const { armed, unarmed } = stationedCounts(planet);
  if (armed + unarmed === 0) return detail ? <span className="hint">{t('list.none')}</span> : null;
  const types = formatUnits(planet.ships);
  return (
    <span className="fleet-badge" title={types}>
      {armed > 0 && (
        <span className="fleet-count armed">
          <Icon name="mission/raid" label={t('fleet.badge.armed')} />
          {formatNumber(armed)}
        </span>
      )}
      {unarmed > 0 && (
        <span className="fleet-count unarmed">
          <Icon name="ui/cargo" label={t('fleet.badge.unarmed')} />
          {formatNumber(unarmed)}
        </span>
      )}
      {detail && <span className="hint">{types}</span>}
    </span>
  );
}
