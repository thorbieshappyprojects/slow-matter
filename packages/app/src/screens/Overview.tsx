import { RESOURCES } from '@slow-matter/content';
import { planetEconomy, resourcesAt } from '@slow-matter/core';
import { Icon } from '../components/Icon';
import { Queue } from '../components/Queue';
import { ReportList } from '../components/ReportList';
import { useGame } from '../game/hooks';
import { formatNumber } from '../format';
import { content, t } from '../i18n';
import heroWide from '../assets/hero_wide.jpg';
import type { ScreenId } from './screens';

export function Overview({ go }: { go: (screen: ScreenId) => void }) {
  const { state, homeworld } = useGame();
  const econ = planetEconomy(state, homeworld, content);
  const have = resourcesAt(homeworld, state.time);
  const shortage = econ.energyDemand > econ.energySupply;
  const latest = state.inbox.slice(-3).reverse();

  return (
    <div className="screen">
      <section className="planet-card" style={{ backgroundImage: `url(${heroWide})` }}>
        <div>
          <h2>{t('planet.homeworld')}</h2>
          <p>{t('overview.location', { system: homeworld.system, slot: homeworld.slot })}</p>
        </div>
        <p className="fields">
          <Icon name="ui/fields" />
          {econ.fieldsUsed} / {econ.fieldsTotal}
        </p>
      </section>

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
                <td>{formatNumber(econ.ratePerHour[r])}</td>
                <td>{formatNumber(econ.capacity[r])}</td>
                <td>{formatNumber(econ.protected[r])}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={`energy ${shortage ? 'warning' : ''}`}>
          <Icon name="resource/energy" />
          {shortage
            ? t('overview.energyShortage', {
                percent: Math.floor((econ.energySupply * 100) / econ.energyDemand),
              })
            : t('overview.energy', {
                supply: formatNumber(econ.energySupply),
                demand: formatNumber(econ.energyDemand),
              })}
        </p>
      </section>

      <section>
        <h2 className="section-title">{t('overview.construction')}</h2>
        <Queue />
        <button
          type="button"
          className="link"
          onClick={() => {
            go('planet');
          }}
        >
          {t('overview.toPlanet')}
        </button>
      </section>

      <section>
        <h2 className="section-title">{t('overview.reports')}</h2>
        {latest.length === 0 ? (
          <p className="empty">{t('inbox.empty')}</p>
        ) : (
          <ReportList reports={latest} />
        )}
        {state.inbox.length > latest.length && (
          <button
            type="button"
            className="link"
            onClick={() => {
              go('inbox');
            }}
          >
            {t('overview.allReports')}
          </button>
        )}
      </section>
    </div>
  );
}
