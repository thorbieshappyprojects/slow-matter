import { useState } from 'react';
import { isUnpaid } from '@slow-matter/core';
import { ONE_HUNDRED_PERCENT, refundPercent } from '../refund';
import { useGame } from '../game/hooks';
import { formatWhen } from '../format';
import { buildingName, t } from '../i18n';
import { BuildingImage } from './BuildingImage';
import { Icon } from './Icon';
import { MoveButtons } from './MoveButtons';
import { cancelDependency, unpaidReason, unpaidText } from './waitText';

export function Queue() {
  const { state, planet, store } = useGame();
  const [confirming, setConfirming] = useState<string | null>(null);
  const queue = planet.queue;
  if (queue.length === 0) return <p className="empty">{t('queue.empty')}</p>;

  return (
    <ol className="queue">
      {queue.map((item, index) => {
        const active = item.startedAt !== null && item.endsAt !== null;
        const total = active ? (item.endsAt ?? 0) - (item.startedAt ?? 0) : 0;
        const left = active ? (item.endsAt ?? 0) - state.time : 0;
        const progress = total > 0 ? Math.min(1, (total - left) / total) : 0;
        // Only the highest queued level of a building can be cancelled.
        // Only the highest queued level can be cancelled on its own; a lower one goes with the
        // levels queued after it, highest first, so later costs stay correct.
        const later = queue.slice(index + 1).filter((q) => q.building === item.building);
        const needed = cancelDependency(
          state,
          planet,
          [item, ...later].map((q) => q.id),
        );
        const percent = isUnpaid(item) ? 0 : active ? refundPercent() : ONE_HUNDRED_PERCENT;
        return (
          <li key={item.id} className={active ? 'active' : undefined}>
            <BuildingImage id={item.building} className="thumb" />
            <div className="queue-body">
              <div className="queue-title">
                <span>
                  {buildingName(item.building)} <span className="level">{item.level}</span>
                </span>
                <span className="queue-time">
                  {active ? (
                    <>
                      <Icon name="ui/timer" />
                      {formatWhen(state, left)}
                    </>
                  ) : isUnpaid(item) ? (
                    unpaidText(state, planet, item.id)
                  ) : (
                    t('queue.waiting')
                  )}
                </span>
              </div>
              {!active &&
                isUnpaid(item) &&
                (() => {
                  const reason = unpaidReason(state, planet, item.id);
                  return reason && <p className="hint queue-why">{reason}</p>;
                })()}
              {active && (
                <div
                  className="progress"
                  role="progressbar"
                  aria-valuenow={Math.round(progress * 100)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div style={{ width: `${String(progress * 100)}%` }} />
                </div>
              )}
              {
                <div className="queue-actions">
                  {!active && (
                    <MoveButtons queue="building" planetId={planet.id} itemId={item.id} />
                  )}
                  {needed ? (
                    <span className="hint">{needed}</span>
                  ) : confirming === item.id ? (
                    <>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => {
                          for (const q of [...later].reverse().concat(item))
                            store.dispatch({
                              type: 'cancelBuilding',
                              planetId: planet.id,
                              itemId: q.id,
                            });
                          setConfirming(null);
                        }}
                      >
                        {later.length > 0
                          ? t('queue.confirmCancelLevels', { count: later.length + 1 })
                          : isUnpaid(item)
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
                      {later.length > 0
                        ? t('queue.cancelWithLater', { count: later.length })
                        : t('queue.cancel')}
                    </button>
                  )}
                </div>
              }
            </div>
          </li>
        );
      })}
    </ol>
  );
}
