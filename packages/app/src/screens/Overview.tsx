import { RESOURCES } from '@slow-matter/content';
import {
  lineWordKnown,
  colonyLimit,
  exposureView,
  vigilView,
  planetEconomy,
  planetList,
  planetThreat,
  resourcesAt,
  routeFuelPerHour,
} from '@slow-matter/core';
import { Icon } from '../components/Icon';
import { ThreatPanel } from '../components/ThreatPanel';
import { Queue } from '../components/Queue';
import { ResearchQueue } from '../components/ResearchQueue';
import { ShipyardQueue } from '../components/ShipyardQueue';
import { ReportList } from '../components/ReportList';
import { WaitingList } from '../components/WaitingList';
import { houseName, planetName } from '../components/reportText';
import { useGame } from '../game/hooks';
import { formatCoords, formatDuration, formatNumber } from '../format';
import { content, t } from '../i18n';
import heroWide from '../assets/hero_wide.jpg';
import { hashFor, type ScreenId } from './screens';
import { ShipNames } from '../components/ShipNames';

const shareOf = (n: number, of: number) => (of > 0 ? Math.floor((n * 100) / of) : 0);

/** This planet. Embedded in Home, it leaves the empire to Home's own table. */
export function Overview({
  go,
  embedded = false,
}: {
  go: (screen: ScreenId) => void;
  embedded?: boolean;
}) {
  const { state, planet, store } = useGame();
  const planets = planetList(state);
  const limit = colonyLimit(state, content);
  const convoy = state.traders.convoy;
  const exposure = exposureView(state, planet, content);
  // Shown once the Standard record is held (CAMPAIGN.md section 5).
  const vigil = vigilView(state, planet, content);
  // The line is named after what it answers only once the crews have a word for it (QUESTIONS 123).
  const early = lineWordKnown(state) ? '' : 'Early';
  const econ = planetEconomy(state, planet, content);
  const have = resourcesAt(planet, state.time);
  const shortage = econ.energyDemand > econ.energySupply;
  const routeFuel = routeFuelPerHour(state, planet.id, content);
  const latest = state.inbox
    .filter((r) => r.kind !== 'letter')
    .slice(-3)
    .reverse();
  const threat = planetThreat(state, planet, content);
  const fleets = Object.values(state.fleets);

  return (
    <div className="screen">
      <section className="planet-card" style={{ backgroundImage: `url(${heroWide})` }}>
        <div>
          <h2>{planetName(state, planet.id)}</h2>
          <p>{t('overview.location', { system: planet.system, slot: planet.slot })}</p>
        </div>
        <p className="fields">
          <Icon name="ui/fields" />
          {econ.fieldsUsed} / {econ.fieldsTotal}
        </p>
      </section>

      {convoy && (
        <p className="hint">
          <Icon name="nav/trade" />
          <ShipNames
            text={t('overview.convoy', {
              convoy: t(convoy.nameKey),
              planet: planetName(state, convoy.planetId),
              time: formatDuration(convoy.leaveAt - state.time),
            })}
          />{' '}
          <button
            type="button"
            className="link"
            onClick={() => {
              go('trade');
            }}
          >
            {t('overview.toTrade')}
          </button>
        </p>
      )}

      {!embedded && (planets.length > 1 || limit.allowed > 0) && (
        <section>
          <h2 className="section-title">{t('overview.empire')}</h2>
          <p className="hint">
            <Icon name="ui/colony_limit" />
            {t('overview.colonies', { colonies: limit.colonies, allowed: limit.allowed })}
            {limit.underway > 0 &&
              ` · ${t('overview.coloniesUnderway', { count: limit.underway })}`}
          </p>
          <ul className="compact">
            {planets.map((p) => {
              const stock = resourcesAt(p, state.time);
              if (p.occupation)
                return (
                  <li key={p.id} className="occupied">
                    <span>
                      {t('overview.occupied', {
                        planet: planetName(state, p.id),
                        house: houseName(p.occupation.house),
                      })}
                    </span>
                    <a
                      className="button quiet"
                      href={hashFor('fleet', { mission: 'occupy', system: p.system, slot: p.slot })}
                    >
                      {t('galaxy.retake')}
                    </a>
                  </li>
                );
              return (
                <li key={p.id} className={p.id === planet.id ? 'current' : undefined}>
                  <button
                    type="button"
                    className="link"
                    aria-current={p.id === planet.id}
                    onClick={() => {
                      store.selectPlanet(p.id);
                    }}
                  >
                    {planetName(state, p.id)}
                  </button>
                  <span className="empire-stock">
                    {RESOURCES.map((r) => (
                      <span key={r} title={t(`resource.${r}`)}>
                        <Icon name={`resource/${r}`} label={t(`resource.${r}`)} />
                        {formatNumber(stock[r])}
                        <span className="cost-label">{t(`resource.${r}`).toLowerCase()}</span>
                      </span>
                    ))}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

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
        {routeFuel > 0 && (
          <p className="energy">
            <Icon name="resource/fuel" />
            {t('planet.routeFuel', { fuel: formatNumber(routeFuel) })}
          </p>
        )}
      </section>

      {exposure && (
        <ThreatPanel
          title={t('overview.exposure')}
          state={
            exposure.exposedFor === null
              ? t('overview.notExposed')
              : exposure.exposed
                ? t('overview.exposedNow')
                : t('overview.exposedFor', {
                    time: formatDuration(exposure.exposedFor),
                    grace: exposure.graceHours,
                  })
          }
          warn={exposure.exposedFor !== null}
          bars={[
            {
              label: t('threat.bar.secured', {
                percent: shareOf(exposure.defenceValue, exposure.threshold),
              }),
              percent: shareOf(exposure.defenceValue, exposure.threshold),
              goodAbove: true,
            },
          ]}
          wayOut={exposure.exposedFor === null ? null : t('threat.wayOut.exposure')}
          rows={[
            { label: t('overview.defenceValue'), value: exposure.defenceValue },
            { label: t('overview.conquestThreshold'), value: exposure.threshold },
          ]}
        />
      )}

      <ThreatPanel
        title={t('overview.threat')}
        state={t(`threat.state.${threat.state}`)}
        warn={threat.state === 'exposed'}
        bars={
          threat.state === 'early'
            ? []
            : [
                {
                  label: t('threat.bar.defence', { percent: threat.defencePercent }),
                  percent: threat.defencePercent,
                  goodAbove: true,
                },
                {
                  label: t('threat.bar.stock', { percent: threat.stockPercent }),
                  percent: threat.stockPercent,
                  goodAbove: false,
                },
              ]
        }
        wayOut={threat.state === 'exposed' ? t('threat.wayOut.raid') : null}
        rows={[
          { label: t('overview.defenceValue'), value: threat.defenceValue },
          { label: t('overview.deterrence'), value: threat.deterrenceLine },
          { label: t('overview.unprotected'), value: threat.unprotectedValue },
          { label: t('threat.row.stockLine'), value: threat.stockLine },
        ]}
      />

      {vigil && (
        <ThreatPanel
          title={t(`vigil.title${early}`)}
          state={t(vigil.over ? `vigil.over${early}` : `vigil.under${early}`)}
          warn={vigil.over}
          bars={[
            {
              label: t(`vigil.bar${early}`, { percent: shareOf(vigil.gathered, vigil.line) }),
              percent: shareOf(vigil.gathered, vigil.line),
              goodAbove: false,
            },
          ]}
          wayOut={vigil.over ? t('vigil.wayOut') : null}
          rows={[
            { label: t('vigil.gathered'), value: vigil.gathered },
            { label: t(`vigil.line${early}`), value: vigil.line },
          ]}
        />
      )}

      {fleets.length > 0 && (
        <section>
          <h2 className="section-title">{t('overview.fleets')}</h2>
          <ul className="compact">
            {fleets.map((f) => (
              <li key={f.id}>
                <span>
                  {t(`mission.${f.mission}.name`)} · {formatCoords(f.target)}
                </span>
                <span className="queue-time">
                  {formatDuration(
                    (f.phase === 'outbound' ? f.arriveAt : (f.returnAt ?? f.arriveAt)) - state.time,
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <WaitingList />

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

      {state.research.queue.length > 0 && (
        <section>
          <h2 className="section-title">{t('overview.research')}</h2>
          <ResearchQueue />
        </section>
      )}

      {planet.shipyard.length > 0 && (
        <section>
          <h2 className="section-title">{t('overview.shipyard')}</h2>
          <ShipyardQueue />
        </section>
      )}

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
