import { useEffect, useRef } from 'react';
import { RESOURCES } from '@slow-matter/content';
import type { PlanetAway, Report } from '@slow-matter/core';
import { useGame, useSnapshot } from '../game/hooks';
import { formatDuration, formatNumber } from '../format';
import { t } from '../i18n';
import { Icon } from './Icon';
import { planetName, reportText } from './reportText';

/** Most lines shown per planet before "and N more": the full list is in the Inbox. */
const SHOWN = 5;

function Lines({ reports }: { reports: Report[] }) {
  const { state } = useGame();
  if (reports.length === 0) return <p className="hint">{t('away.quiet')}</p>;
  const shown = reports.slice(-SHOWN);
  return (
    <ul className="away-lines">
      {reports.length > SHOWN && (
        <li className="hint">{t('away.more', { count: reports.length - SHOWN })}</li>
      )}
      {shown.map((r) => (
        <li key={r.id}>{reportText(r, state)}</li>
      ))}
    </ul>
  );
}

function Gained({ p }: { p: PlanetAway }) {
  const changed = RESOURCES.filter((r) => p.gained[r] !== 0);
  if (changed.length === 0) return null;
  return (
    <ul className="cost away-gained">
      {changed.map((r) => (
        <li key={r} className={p.gained[r] < 0 ? 'short' : undefined}>
          <Icon name={`resource/${r}`} label={t(`resource.${r}`)} />
          {p.gained[r] > 0 ? '+' : '−'}
          {formatNumber(Math.abs(p.gained[r]))}
        </li>
      ))}
    </ul>
  );
}

/** "While you were away": shown once after returning, per planet, until dismissed. */
export function AwaySummary() {
  const { away } = useSnapshot();
  const { state, store } = useGame();
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!away) return;
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') store.dismissAway();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [away, store]);
  if (!away) return null;

  return (
    <div className="away" role="dialog" aria-modal="true" aria-labelledby="away-title">
      <article className="away-card">
        <p className="intro-log away-log">
          {t('away.log', { time: formatDuration(away.to - away.from) })}
        </p>
        <h2 id="away-title">{t('away.title')}</h2>
        {away.planets.map((p) => (
          <section key={p.planetId} className="away-planet">
            <h3>
              {planetName(state, p.planetId)}
              {p.isNew && <span className="level"> {t('away.new')}</span>}
            </h3>
            <Gained p={p} />
            <Lines reports={p.reports} />
          </section>
        ))}
        {away.empire.length > 0 && (
          <section className="away-planet">
            <h3>{t('away.empire')}</h3>
            <Lines reports={away.empire} />
          </section>
        )}
        {away.letters > 0 && <p className="hint">{t('away.letters', { count: away.letters })}</p>}
        <div className="intro-actions">
          <a
            className="button quiet"
            href="#inbox"
            onClick={() => {
              store.dismissAway();
            }}
          >
            {t('away.inbox')}
          </a>
          <button
            ref={close}
            type="button"
            className="primary"
            onClick={() => {
              store.dismissAway();
            }}
          >
            {t('away.continue')}
          </button>
        </div>
      </article>
    </div>
  );
}
