import { RESOURCES } from '@slow-matter/content';
import { planetEconomy, resourcesAt } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatNumber } from '../format';
import { content, t } from '../i18n';
import { Icon } from './Icon';

export function ResourceBar() {
  const { state, homeworld } = useGame();
  const econ = planetEconomy(state, homeworld, content);
  const have = resourcesAt(homeworld, state.time);
  const shortage = econ.energyDemand > econ.energySupply;
  return (
    <dl className="resource-bar">
      {RESOURCES.map((r) => {
        const full = have[r] >= econ.capacity[r];
        return (
          <div
            key={r}
            className={full ? 'full' : undefined}
            title={full ? t('planet.full') : undefined}
          >
            <dt>
              <Icon name={`resource/${r}`} label={t(`resource.${r}`)} />
            </dt>
            <dd>
              <span className="amount">{formatNumber(have[r])}</span>
              <span className="rate">+{formatNumber(econ.ratePerHour[r])}/h</span>
            </dd>
          </div>
        );
      })}
      <div className={shortage ? 'full' : undefined}>
        <dt>
          <Icon name="resource/energy" label={t('resource.energy')} />
        </dt>
        <dd>
          <span className="amount">{formatNumber(econ.energySupply - econ.energyDemand)}</span>
          <span className="rate">
            {formatNumber(econ.energySupply)} / {formatNumber(econ.energyDemand)}
          </span>
        </dd>
      </div>
    </dl>
  );
}
