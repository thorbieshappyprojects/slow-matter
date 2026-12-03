import { useEffect, useRef } from 'react';
import { RESOURCES } from '@slow-matter/content';
import type { PlanetAway, Report } from '@slow-matter/core';
import { useGame, useSnapshot } from '../game/hooks';
import { formatDuration, formatNumber, formatWhen } from '../format';
import { buildingName, t, unitName } from '../i18n';
import { Icon } from './Icon';
import { firstSentence, letterParts, planetName, reportText } from './reportText';

/** Most lines shown per planet before "and N more": the full list is in the Inbox. */
const SHOWN = 5;

const isBuilt = (r: Report) =>
  r.kind === 'buildComplete' || r.kind === 'unitsBuilt' || r.kind === 'researchComplete';

/**
 * What was finished while away, in one line: the highest level reached per building or research,
 * and units added up. Without it, a stock that went down reads as a loss.
 */
function Built({ reports }: { reports: Report[] }) {
  const levels = new Map<string, string>();
  const units = new Map<string, number>();
  for (const r of reports) {
    if (r.kind === 'buildComplete')
      levels.set(`b:${r.building}`, `${buildingName(r.building)} ${String(r.level)}`);
    else if (r.kind === 'researchComplete')
      levels.set(`r:${r.research}`, `${t(`research.${r.research}.name`)} ${String(r.level)}`);
    else if (r.kind === 'unitsBuilt') units.set(r.unit, (units.get(r.unit) ?? 0) + r.count);
  }
  const list = [
    ...levels.values(),
    ...[...units].map(([unit, n]) => `${unitName(unit, n)} × ${formatNumber(n)}`),
  ];
  if (list.length === 0) return null;
  return <p className="away-built">{t('away.built', { list: list.join(', ') })}</p>;
}

function Lines({ reports: all }: { reports: Report[] }) {
  const { state } = useGame();
  const reports = all.filter((r) => !isBuilt(r));
  if (reports.length === 0)
    return all.length === 0 ? <p className="hint">{t('away.quiet')}</p> : null;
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
    <ul
      className="cost away-gained"
      aria-label={t('away.stockChange')}
      title={t('away.stockChange')}
    >
      <li className="hint">{t('away.stockChange')}</li>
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

/** Letters shown in the summary, newest first; the rest are in the inbox. */
const LETTERS = 3;

/**
 * Who wrote while the player was away, and the first line of each (STORY_PLAN.md 1.2). A notice
 * with a stay still open shows what it offers and until when.
 */
function Letters({ letters }: { letters: Extract<Report, { kind: 'letter' }>[] }) {
  const { state } = useGame();
  if (letters.length === 0) return null;
  const shown = letters.slice(-LETTERS).reverse();
  return (
    <section className="away-planet away-letters">
      <h3>{t('away.lettersTitle')}</h3>
      <ul className="away-lines">
        {shown.map((r) => {
          const { from, text } = letterParts(r, state);
          const open = Object.values(state.hostiles).find(
            (h) => h.kind === 'conquest' && h.tribute !== null && h.target === r.planetId,
          );
          return (
            <li key={r.id}>
              <strong>{from}</strong> {firstSentence(text)}
              {open && (r.letter === 'ultimatum' || r.letter === 'launched') && (
                <span className="away-action">
                  {' '}
                  {t('attention.tribute', {
                    planet: planetName(state, open.target),
                    when: formatWhen(state, open.arriveAt - state.time),
                  })}
                </span>
              )}
            </li>
          );
        })}
        {letters.length > LETTERS && (
          <li className="hint">{t('away.lettersMore', { count: letters.length - LETTERS })}</li>
        )}
      </ul>
    </section>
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
            <Built reports={p.reports} />
            <Lines reports={p.reports} />
          </section>
        ))}
        {away.empire.length > 0 && (
          <section className="away-planet">
            <h3>{t('away.empire')}</h3>
            <Built reports={away.empire} />
            <Lines reports={away.empire} />
          </section>
        )}
        <Letters letters={away.letters} />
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
