import { RESOURCES } from '@slow-matter/content';
import { spendableRate, planetEconomy, resourcesAt, routeFuelPerHour } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatAmounts, formatNumber } from '../format';
import { content, t } from '../i18n';
import { Icon } from './Icon';
import { CargoArea } from './CargoArea';

/** This planet's stock, production, storage and energy. On the Buildings screen. */
export function PlanetProduction() {
  const { state, planet } = useGame();
  const econ = planetEconomy(state, planet, content);
  const have = resourcesAt(planet, state.time);
  const shortage = econ.energyDemand > econ.energySupply;
  const routeFuel = routeFuelPerHour(state, planet.id, content);
  return (
    <section>
      <h2 className="section-title">{t('overview.production')}</h2>
      <table className="production">
        <thead>
          <tr>
            <th scope="col">
              <span className="visually-hidden">{t('overview.production')}</span>
            </th>
            <th scope="col">{t('overview.stock')}</th>
            <th scope="col">{t('overview.perHour')}</th>
            <th scope="col">{t('overview.capacity')}</th>
            <th scope="col">{t('overview.protected')}</th>
          </tr>
        </thead>
        <tbody>
          {RESOURCES.map((r) => (
            <tr key={r} className={have[r] >= econ.capacity[r] ? 'full' : undefined}>
              <th scope="row">
                <span className="resource-name">
                  <Icon name={`resource/${r}`} />
                  {t(`resource.${r}`)}
                </span>
              </th>
              <td>{formatNumber(have[r])}</td>
              <td>
                {formatNumber(econ.ratePerHour[r])} /{' '}
                {formatNumber(spendableRate(planet.stocks[r], state.time))}
              </td>
              <td>{formatNumber(econ.capacity[r])}</td>
              <td>{formatNumber(econ.protected[r])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hint">{t('overview.netRate')}</p>
      <CargoArea />
      {planet.pad && (planet.pad.metal > 0 || planet.pad.crystal > 0) && (
        <p className="hint">{t('planet.pad', { load: formatAmounts(planet.pad) })}</p>
      )}
      <p className={`energy ${shortage ? 'warning' : ''}`}>
        {econ.storeCovering
          ? t('energy.barCovered', { stored: formatNumber(econ.energyStored) })
          : shortage
            ? t('overview.energyShortageLoss', {
                percent: Math.floor(econ.energyFactorPermille / 10),
                lost: RESOURCES.filter((r) => econ.potentialPerHour[r] > econ.ratePerHour[r])
                  .map(
                    (r) =>
                      `${formatNumber(econ.potentialPerHour[r] - econ.ratePerHour[r])} ${t(`resource.${r}`).toLowerCase()}`,
                  )
                  .join(', '),
              })
            : t('overview.energy', {
                supply: formatNumber(econ.energySupply),
                demand: formatNumber(econ.energyDemand),
              })}
      </p>
      {econ.workRatePermille < 1000 && (econ.shipyardLevel > 0 || econ.labLevel > 0) && (
        <p className="hint warning">
          {t('energy.workShortage', { percent: econ.workRatePermille / 10 })}
        </p>
      )}
      {routeFuel > 0 && (
        <p className="energy">
          <Icon name="resource/fuel" />
          {t('planet.routeFuel', { fuel: formatNumber(routeFuel) })}
        </p>
      )}
    </section>
  );
}
