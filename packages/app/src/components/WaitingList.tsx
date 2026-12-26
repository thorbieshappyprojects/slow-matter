import { planetList, waitingView, type Waiting } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatDuration } from '../format';
import { content, t } from '../i18n';
import { Cost } from './Cost';
import { Icon } from './Icon';
import { planetName } from './reportText';
import { researchIcon } from './researchIcon';
import { dependencyText, waitingName } from './waitText';

const ICON: Record<Waiting['kind'], string> = {
  building: 'nav/planet',
  research: 'nav/research',
  order: 'nav/shipyard',
};

/**
 * Everything waiting for resources, per planet, in the order the planet pays for it: the build
 * queue, research, and shipyard share one order, so whatever was queued first is paid first.
 */
export function WaitingList() {
  const { state } = useGame();
  const planets = planetList(state)
    .map((p) => ({ planet: p, view: waitingView(state, p, content) }))
    .filter((p) => p.view.waiting.length > 0);
  if (planets.length === 0) return null;
  const several = planetList(state).length > 1;
  return (
    <section>
      <h2 className="section-title">{t('waiting.title')}</h2>
      <p className="hint">{t('waiting.hint')}</p>
      {planets.map(({ planet, view }) => (
        <div key={planet.id} className="waiting-planet">
          {several && <h3 className="chart-title">{planetName(state, planet.id)}</h3>}
          <ol className="waiting-list">
            {view.waiting.map((w) => {
              const depends = w.kind !== 'order' && dependencyText(state, planet, w.item);
              const next = view.next?.id === w.item.id ? view.next : null;
              return (
                <li key={w.item.id} className={next ? 'next' : undefined}>
                  <Icon
                    name={w.kind === 'research' ? researchIcon(w.item.research) : ICON[w.kind]}
                  />
                  <span className="waiting-name">{waitingName(w)}</span>
                  <Cost cost={w.cost} />
                  <span className="waiting-when">
                    {depends ||
                      (next
                        ? next.at === null
                          ? t('queue.needsStorage')
                          : t('waiting.paysIn', { time: formatDuration(next.at - state.time) })
                        : w.ready
                          ? t('waiting.afterEarlier')
                          : t('waiting.behindQueue'))}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </section>
  );
}
