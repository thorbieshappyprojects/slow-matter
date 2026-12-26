import { RESOURCES } from '@slow-matter/content';
import { fitsStorage, waitingView } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatDuration } from '../format';
import { content, t } from '../i18n';
import { planetName } from './reportText';
import { dependencyText, secondsToCover, waitingName } from './waitText';

/**
 * The planet's payment line (GAME_DESIGN.md section 5): every unpaid item of its build queue, the
 * research it pays for, and its shipyard, in the order the stock pays them, each with about when the
 * stock covers it and everything before it. Shown once two or more items wait.
 */
export function PaymentLine() {
  const { state, planet } = useGame();
  const { waiting } = waitingView(state, planet, content);
  if (waiting.length < 2) return null;
  const total = { metal: 0, crystal: 0, fuel: 0 };
  return (
    <section className="payment-line">
      <h2 className="section-title">{t('payLine.title')}</h2>
      <p className="hint">{t('payLine.body', { planet: planetName(state, planet.id) })}</p>
      <ol>
        {waiting.map((w, i) => {
          const pending = w.kind !== 'order' && dependencyText(state, planet, w.item);
          if (w.ready) for (const r of RESOURCES) total[r] += w.cost[r];
          const fits = fitsStorage(planet, w.cost, state.time);
          const seconds = fits ? secondsToCover(planet, total, state.time) : null;
          return (
            <li key={w.item.id}>
              <span>
                {w.ready && t('payLine.rank', { place: i + 1 })} {waitingName(w)}{' '}
                <span className="level">· {t(`queue.name.${w.kind}`)}</span>
              </span>
              <span className="queue-time">
                {pending ||
                  (!fits
                    ? t('queue.needsStorage')
                    : !w.ready
                      ? t('waiting.behindQueue')
                      : seconds === null
                        ? t('payLine.notProduced')
                        : seconds === 0
                          ? t('payLine.covered')
                          : t('payLine.about', { time: formatDuration(seconds) }))}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
