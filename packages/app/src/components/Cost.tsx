import { RESOURCES } from '@slow-matter/content';
import type { ResourceAmounts } from '@slow-matter/core';
import { formatNumber } from '../format';
import { t } from '../i18n';
import { Icon } from './Icon';

/** Cost with resource icons. Resources the planet is short of are marked. */
export function Cost({ cost, have }: { cost: ResourceAmounts; have?: ResourceAmounts }) {
  return (
    <ul className="cost">
      {RESOURCES.filter((r) => cost[r] > 0).map((r) => (
        <li key={r} className={have && have[r] < cost[r] ? 'short' : undefined}>
          <Icon name={`resource/${r}`} label={t(`resource.${r}`)} />
          {formatNumber(cost[r])}
          <span className="cost-label">{t(`resource.${r}`).toLowerCase()}</span>
        </li>
      ))}
    </ul>
  );
}
