import { RESOURCES } from '@slow-matter/content';
import { planetEconomy, resourcesAt, routeFuelPerHour } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatCompact, formatNumber } from '../format';
import { content, t } from '../i18n';
import { Icon } from './Icon';
import { planetName } from './reportText';

/** Stock against storage capacity and the hourly rate, per resource, plus the energy balance. */
export function ResourceBar() {
  const { state, planet } = useGame();
  const econ = planetEconomy(state, planet, content);
  const have = resourcesAt(planet, state.time);
  const shortage = econ.energyDemand > econ.energySupply;
  // Trade routes pay fuel per trip, not per hour: shown beside the rate as an average.
  const routeFuel = routeFuelPerHour(state, planet.id, content);
  return (
    <dl
      className="resource-bar"
      aria-label={t('resourceBar.scope', { planet: planetName(state, planet.id) })}
    >
      {RESOURCES.map((r) => {
        const full = have[r] >= econ.capacity[r];
        const share = econ.capacity[r] > 0 ? Math.min(1, have[r] / econ.capacity[r]) : 0;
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
              <span className="amount">
                {formatNumber(have[r])}
                <span className="capacity"> / {formatCompact(econ.capacity[r])}</span>
              </span>
              <span className="rate">
                {econ.ratePerHour[r] >= 0 ? '+' : ''}
                {formatNumber(econ.ratePerHour[r])}/h
                {r === 'fuel' && routeFuel > 0 && (
                  <span
                    className="route-fuel"
                    title={t('planet.routeFuel', { fuel: formatNumber(routeFuel) })}
                  >
                    {' '}
                    {t('resourceBar.routes', { fuel: formatNumber(routeFuel) })}
                  </span>
                )}
              </span>
              <span className="fill" aria-hidden>
                <span style={{ width: `${String(share * 100)}%` }} />
              </span>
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
            {shortage
              ? t('energy.barShortage', { percent: Math.floor(econ.energyFactorPermille / 10) })
              : `${formatNumber(econ.energySupply)} / ${formatNumber(econ.energyDemand)}`}
          </span>
        </dd>
      </div>
    </dl>
  );
}
