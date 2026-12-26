import {
  campaignOver,
  CHOICES,
  decisionBlocker,
  salvagePlan,
  decisionEffect,
  openDecisions,
} from '@slow-matter/core';
import { decisionParams, effectText } from './decisionParams';
import { salvageHref } from '../screens/screens';
import { SalvageLink } from './SalvageLink';
import { eventArt } from './storyArt';
import { useGame } from '../game/hooks';
import { formatWhen } from '../format';
import { content, t } from '../i18n';

/** Events in the Seam waiting for an answer, on Home: what happened, the choices, and the default. */
export function Decisions() {
  const { state, planet, store } = useGame();
  const open = openDecisions(state);
  if (campaignOver(state) || open.length === 0) return null;
  return (
    <section className="decisions">
      <h2 className="section-title">{t('decisions.title')}</h2>
      {open.map((d) => {
        const params = decisionParams(d, state);
        const art = eventArt(d.event);
        return (
          <div key={d.id} className="decision" id={'decision-' + d.id} tabIndex={-1}>
            {art && <img className="story-art decision-art" src={art} alt="" />}
            <h3>{t(`event.${d.event}.title`, params)}</h3>
            <p>{t(`event.${d.event}.body`, params)}</p>
            {(d.event === 'warClosesRoute' || d.event === 'derelictShip') && d.target && (
              <SalvageLink target={d.target} />
            )}
            {d.chosen !== null ? (
              <p className="hint">
                {t('decisions.committed', {
                  choice: t(`event.${d.event}.choice.${d.chosen}`, params),
                  when: formatWhen(state, d.deadline - state.time),
                })}
              </p>
            ) : (
              <>
                <p className="hint">
                  {t('decisions.deadline', {
                    when: formatWhen(state, d.deadline - state.time),
                    choice: t(`event.${d.event}.choice.${CHOICES[d.event]?.[0] ?? ''}`, params),
                  })}
                </p>
                <div className="decision-choices">
                  {(CHOICES[d.event] ?? []).map((c) => {
                    const blocker = decisionBlocker(state, d, c, content);
                    const effect =
                      blocker && (c === 'buy' || c === 'localBuyer')
                        ? ''
                        : effectText(decisionEffect(state, d, c, content), state);
                    return (
                      <button
                        disabled={blocker !== null}
                        key={c}
                        type="button"
                        className={d.chosen === c ? 'selected' : 'quiet'}
                        aria-pressed={d.chosen === c}
                        onClick={() => {
                          const error = store.dispatch({
                            type: 'decide',
                            decisionId: d.id,
                            choice: c,
                          });
                          const next = store.getSnapshot().state;
                          if (!error && next && c === 'investigate' && d.target) {
                            const plan = salvagePlan(next, d.target, content, planet.id);
                            if (plan.command) {
                              store.selectPlanet(plan.command.origin);
                              window.location.hash = salvageHref(d.target);
                            }
                          }
                        }}
                      >
                        <span>{t(`event.${d.event}.choice.${c}`, params)}</span>
                        {effect && <span className="hint">{effect}</span>}
                        {blocker && <strong> {t(`error.${blocker}`)}</strong>}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        );
      })}
    </section>
  );
}
