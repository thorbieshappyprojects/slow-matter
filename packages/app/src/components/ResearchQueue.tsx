import { useState } from 'react';
import { isUnpaid, planetList, workView } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatWhen } from '../format';
import { t } from '../i18n';
import { ONE_HUNDRED_PERCENT, refundPercent } from '../refund';
import { Icon } from './Icon';
import { MoveButtons } from './MoveButtons';
import { researchIcon } from './researchIcon';
import { planetName } from './reportText';
import { unpaidReason, unpaidText } from './waitText';

export function ResearchQueue() {
  const { state, store } = useGame();
  const [confirming, setConfirming] = useState<string | null>(null);
  const queue = state.research.queue;
  // One queue for the whole empire: with several worlds, each item says which one pays for it.
  const several = planetList(state).length > 1;
  if (queue.length === 0) return <p className="empty">{t('research.empty')}</p>;
  return (
    <ol className="queue">
      {queue.map((item, index) => {
        const active = item.startedAt !== null && item.endsAt !== null;
        const total = active ? (item.endsAt ?? 0) - (item.startedAt ?? 0) : 0;
        const left = active ? (item.endsAt ?? 0) - state.time : 0;
        const progress = item.work
          ? workView(item.work, state.time).progress
          : total > 0
            ? Math.min(1, (total - left) / total)
            : 0;
        const cancellable = !queue.slice(index + 1).some((q) => q.research === item.research);
        const percent = isUnpaid(item) ? 0 : active ? refundPercent() : ONE_HUNDRED_PERCENT;
        return (
          <li key={item.id} className={active ? 'active' : undefined}>
            <span className="thumb icon-thumb">
              <Icon name={researchIcon(item.research)} />
            </span>
            <div className="queue-body">
              <div className="queue-title">
                <span>
                  {t(`research.${item.research}.name`)} <span className="level">{item.level}</span>
                  {several && (
                    <span className="queue-payer">
                      {' '}
                      · {t('research.paidBy', { planet: planetName(state, item.planetId) })}
                    </span>
                  )}
                </span>
                <span className="queue-time">
                  {active ? (
                    <>
                      <Icon name="ui/timer" />
                      {formatWhen(state, left)}
                    </>
                  ) : isUnpaid(item) ? (
                    unpaidText(state, state.planets[item.planetId], item.id)
                  ) : (
                    t('queue.waiting')
                  )}
                </span>
              </div>
              {!active &&
                isUnpaid(item) &&
                (() => {
                  const reason = unpaidReason(state, state.planets[item.planetId], item.id);
                  return reason && <p className="hint queue-why">{reason}</p>;
                })()}
              {active && (
                <div className="progress">
                  <div style={{ width: `${String(progress * 100)}%` }} />
                </div>
              )}
              <div className="queue-actions">
                {!active && <MoveButtons queue="research" itemId={item.id} />}
                {cancellable &&
                  (confirming === item.id ? (
                    <>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => {
                          store.dispatch({ type: 'cancelResearch', itemId: item.id });
                          setConfirming(null);
                        }}
                      >
                        {isUnpaid(item)
                          ? t('queue.confirmCancelUnpaid')
                          : t('queue.confirmCancel', { percent })}
                      </button>
                      <button
                        type="button"
                        className="quiet"
                        onClick={() => {
                          setConfirming(null);
                        }}
                      >
                        {t('queue.keep')}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="quiet"
                      onClick={() => {
                        setConfirming(item.id);
                      }}
                    >
                      <Icon name="ui/cancel" />
                      {t('queue.cancel')}
                    </button>
                  ))}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
