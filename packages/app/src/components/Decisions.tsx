import { CHOICES, openDecisions } from '@slow-matter/core';
import { decisionParams } from './decisionParams';
import { SalvageLink } from './SalvageLink';
import { eventArt } from './storyArt';
import { useGame } from '../game/hooks';
import { formatWhen } from '../format';
import { t } from '../i18n';

/** Events in the Seam waiting for an answer, on Home: what happened, the choices, and the default. */
export function Decisions() {
  const { state, store } = useGame();
  const open = openDecisions(state);
  if (open.length === 0) return null;
  return (
    <section className="decisions">
      <h2 className="section-title">{t('decisions.title')}</h2>
      {open.map((d) => {
        const params = decisionParams(d, state);
        const art = eventArt(d.event);
        return (
          <div key={d.id} className="decision">
            {art && <img className="story-art decision-art" src={art} alt="" />}
            <h3>{t(`event.${d.event}.title`, params)}</h3>
            <p>{t(`event.${d.event}.body`, params)}</p>
            {d.event === 'warClosesRoute' && d.target && <SalvageLink target={d.target} />}
            <p className="hint">
              {t('decisions.deadline', {
                when: formatWhen(state, d.deadline - state.time),
                choice: t(`event.${d.event}.choice.${CHOICES[d.event]?.[0] ?? ''}`, params),
              })}
            </p>
            <div className="decision-choices">
              {(CHOICES[d.event] ?? []).map((c) => (
                <button
                  key={c}
                  type="button"
                  className={d.chosen === c ? 'selected' : 'quiet'}
                  aria-pressed={d.chosen === c}
                  onClick={() => {
                    store.dispatch({ type: 'decide', decisionId: d.id, choice: c });
                  }}
                >
                  {t(`event.${d.event}.choice.${c}`, params)}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}
