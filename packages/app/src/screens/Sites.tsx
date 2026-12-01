import { Fragment, useState } from 'react';
import { RESOURCES } from '@slow-matter/content';
import { colonyLimit, colonySites, type ColonySite } from '@slow-matter/core';
import { MissionSheet } from '../components/MissionSheet';
import { planetName } from '../components/reportText';
import { useGame } from '../game/hooks';
import { formatCoords, formatDuration, formatNumber } from '../format';
import { content, t } from '../i18n';

type Sort = 'time' | 'fields' | 'solar' | 'cold';

const signed = (n: number) => (n > 0 ? `+${String(n)}%` : n < 0 ? `−${String(-n)}%` : '±0%');

/** Every free planet in surveyed systems, sortable (USABILITY_PLAN.md 2.5). */
export function Sites() {
  const { state, planet } = useGame();
  const [sort, setSort] = useState<Sort>('time');
  const [open, setOpen] = useState<string | null>(null);
  const limit = colonyLimit(state, content);
  const key = (s: ColonySite) => `${String(s.target.system)}:${String(s.target.slot)}`;
  const by: Record<Sort, (a: ColonySite, b: ColonySite) => number> = {
    time: (a, b) => a.seconds - b.seconds,
    fields: (a, b) => b.fields - a.fields,
    solar: (a, b) => (b.effects?.solar ?? 0) - (a.effects?.solar ?? 0),
    cold: (a, b) => (b.effects?.refinery ?? 0) - (a.effects?.refinery ?? 0),
  };
  const sites = [...colonySites(state, planet, content)].sort(by[sort]);
  return (
    <div className="screen">
      <header className="screen-header">
        <h2>{t('sites.title')}</h2>
        <p className="hint">
          {t('overview.colonies', { colonies: limit.colonies, allowed: limit.allowed })}
          {limit.underway > 0 && ` · ${t('overview.coloniesUnderway', { count: limit.underway })}`}
          {' · '}
          {t('sites.from', { planet: planetName(state, planet.id) })}
        </p>
      </header>
      <div className="chips">
        {(['time', 'fields', 'solar', 'cold'] as const).map((s) => (
          <button
            key={s}
            type="button"
            className={sort === s ? 'selected' : 'quiet'}
            aria-pressed={sort === s}
            onClick={() => {
              setSort(s);
            }}
          >
            {t(`sites.sort.${s}`)}
          </button>
        ))}
      </div>
      {sites.length === 0 ? (
        <p className="empty">{t('sites.none')}</p>
      ) : (
        <div className="table-scroll">
          <table className="empire-table sites-table">
            <thead>
              <tr>
                <th scope="col">{t('sites.where')}</th>
                <th scope="col">{t('sites.fields')}</th>
                <th scope="col">{t('sites.solar')}</th>
                <th scope="col">{t('sites.cold')}</th>
                <th scope="col">{t('sites.trait')}</th>
                <th scope="col">{t('sites.time')}</th>
                <th scope="col">{t('sites.yards')}</th>
                <th scope="col" />
              </tr>
            </thead>
            <tbody>
              {sites.map((s) => (
                <Fragment key={key(s)}>
                  <tr>
                    <th scope="row">{formatCoords(s.target)}</th>
                    <td>{formatNumber(s.fields)}</td>
                    <td>{s.effects ? signed(s.effects.solar) : '-'}</td>
                    <td>{s.effects ? signed(s.effects.refinery) : '-'}</td>
                    <td>
                      {s.trait ? t(`trait.${s.trait}.name`) : '-'}
                      {s.effects &&
                        RESOURCES.filter((r) => s.effects?.trait[r] !== undefined).map((r) => (
                          <span key={r} className="hint">
                            {' '}
                            {t(`resource.${r}`)} {signed(s.effects?.trait[r] ?? 0)}
                          </span>
                        ))}
                    </td>
                    <td>{formatDuration(s.seconds)}</td>
                    <td className={s.yards.length > 0 ? 'warning' : undefined}>
                      {s.yards.length > 0
                        ? t('sites.yardTiers', { tiers: s.yards.join(', ') })
                        : '-'}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="quiet"
                        onClick={() => {
                          setOpen(open === key(s) ? null : key(s));
                        }}
                      >
                        {t('galaxy.colonise')}
                      </button>
                    </td>
                  </tr>
                  {open === key(s) && (
                    <tr>
                      <td colSpan={8}>
                        <MissionSheet
                          target={s.target}
                          initial="colonise"
                          onClose={() => {
                            setOpen(null);
                          }}
                        />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
