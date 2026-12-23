import { RESOURCES } from '@slow-matter/content';
import { planetList, raidAssessment, resourcesAt } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatDuration, formatNumber } from '../format';
import { buildingName, content, t } from '../i18n';
import { riskText } from './riskText';
import { RenamePlanet } from './RenamePlanet';
import { FleetBadge } from './FleetBadge';
import { Icon } from './Icon';
import { planetName } from './reportText';

/**
 * One row per planet (USABILITY_PLAN.md 2.2): stock against capacity with time to full per
 * resource, the ships stationed there, what the queue is doing, and the breaker threat state.
 */
export function EmpireTable() {
  const { state, planet, store } = useGame();
  const showThreat = (state.research.levels.fortification ?? 0) > 0;
  const planets = planetList(state).filter((p) => !p.occupation);
  return (
    <section>
      <h2 className="section-title">{t('home.empire')}</h2>
      <div className="table-scroll">
        <table className="empire-table">
          <thead>
            <tr>
              <th scope="col">{t('home.planet')}</th>
              {RESOURCES.map((r) => (
                <th key={r} scope="col">
                  <Icon name={`resource/${r}`} label={t(`resource.${r}`)} /> {t(`resource.${r}`)}
                </th>
              ))}
              <th scope="col">{t('home.fleet')}</th>
              <th scope="col">{t('home.queue')}</th>
              {showThreat && <th scope="col">{t('home.threat')}</th>}
            </tr>
          </thead>
          <tbody>
            {planets.map((p) => {
              const have = resourcesAt(p, state.time);
              const head = p.queue[0];
              const building = head?.startedAt != null && head.endsAt !== null ? head : null;
              const threat = raidAssessment(state, p, content);
              return (
                <tr key={p.id} className={p.id === planet.id ? 'current' : undefined}>
                  <th scope="row">
                    <button
                      type="button"
                      className="link"
                      onClick={() => {
                        store.selectPlanet(p.id);
                      }}
                    >
                      {planetName(state, p.id)}
                    </button>
                    <RenamePlanet planetId={p.id} />
                  </th>
                  {RESOURCES.map((r) => {
                    const s = p.stocks[r];
                    const full = have[r] >= s.capacity;
                    const left =
                      !full && s.ratePerHour > 0
                        ? ((s.capacity - have[r]) * 3600) / s.ratePerHour
                        : null;
                    return (
                      <td key={r} className={full ? 'full' : undefined}>
                        {formatNumber(have[r])} / {formatNumber(s.capacity)}
                        <span className="hint">
                          {full
                            ? t('home.full')
                            : left === null
                              ? ''
                              : t('home.fullIn', { time: formatDuration(left) })}
                        </span>
                      </td>
                    );
                  })}
                  <td className="fleet-cell">
                    <FleetBadge planet={p} detail />
                  </td>
                  <td>
                    {building
                      ? t('home.building', {
                          building: buildingName(building.building),
                          level: building.level,
                          time: formatDuration((building.endsAt ?? 0) - state.time),
                        })
                      : p.queue.length > 0
                        ? t('home.waiting', { count: p.queue.length })
                        : t('home.queueEmpty')}
                  </td>
                  {threat && (
                    <td className={threat.warning ? 'warning' : undefined}>{riskText(threat)}</td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
