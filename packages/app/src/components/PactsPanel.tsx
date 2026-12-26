import { useState } from 'react';
import { PACT_HOUSES, pactsOf, type CommandErrorCode, type Pact } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatMoment, formatNumber } from '../format';
import { content, t } from '../i18n';
import { storyImage } from './storyArt';

function terms(p: Pact): string {
  const c = content.houses.pacts;
  if (p.kind === 'ceasefire')
    return t('pacts.terms.ceasefire', { notes: formatNumber(p.price ?? 0) });
  if (p.kind === 'job') return t('pacts.terms.job');
  const share =
    p.house === 'quench'
      ? c.quenchLoadShare
      : p.house === 'vale'
        ? c.valeLoadShare
        : c.orrelHoldShare;
  return t(`pacts.terms.${p.house}`, {
    loads: c.loads,
    hours: c.orrelWindowHours,
    percent: (100 * share.num) / share.den,
  });
}

/**
 * The Houses' offers after Lambda's sponsorship ends (3.0 pacts): each offer's terms, its answer
 * window, and what is still owed under the pacts in force. Shown once the courier is on its way.
 */
export function PactsPanel() {
  const { state, store } = useGame();
  const [error, setError] = useState<CommandErrorCode | null>(null);
  const pacts = pactsOf(state);
  const coming = state.campaign.milestones.includes('pacts:courier');
  const list = PACT_HOUSES.map((h) => pacts[h]).filter((p): p is Pact => p !== undefined);
  if (!coming && list.length === 0) return null;
  return (
    <section className="pacts-panel">
      <h2 className="section-title">{t('pacts.title')}</h2>
      <img className="story-art panel-art" src={storyImage('pactAgreement') ?? ''} alt="" />
      <p className="hint">{t('pacts.body')}</p>
      {list.length === 0 && <p className="hint">{t('pacts.status.coming')}</p>}
      <ul className="pacts">
        {list.map((p) => (
          <li
            key={p.house}
            id={`offer-${p.house}`}
            tabIndex={-1}
            className={`pact pact-${p.status}`}
          >
            <strong>
              {t(`house.${p.house}.name`)} · {t(`pacts.kind.${p.kind}`)}
            </strong>
            <span>{terms(p)}</span>
            <span className="hint">
              {t(`pacts.status.${p.status}`, { when: formatMoment(p.deadline) })}
              {p.status === 'active' && p.loadsLeft
                ? ` ${t('pacts.loadsLeft', { count: p.loadsLeft })}`
                : ''}
              {p.status === 'active' && p.windowEnds !== undefined
                ? ` ${t('pacts.windowEnds', { when: formatMoment(p.windowEnds) })}`
                : ''}
            </span>
            {p.status === 'offered' && (
              <span className="actions">
                <button
                  type="button"
                  onClick={() => {
                    setError(store.dispatch({ type: 'answerPact', house: p.house, accept: true }));
                  }}
                >
                  {t('pacts.accept')}
                </button>
                <button
                  type="button"
                  className="quiet"
                  onClick={() => {
                    setError(store.dispatch({ type: 'answerPact', house: p.house, accept: false }));
                  }}
                >
                  {t('pacts.decline')}
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
      {error && <p className="notice">{t(`error.${error}`)}</p>}
    </section>
  );
}
