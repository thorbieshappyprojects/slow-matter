import { useState } from 'react';
import { ONE_HUNDRED_PERCENT, refundPercent } from '../refund';
import { useGame } from '../game/hooks';
import { formatDuration } from '../format';
import { buildingName, t } from '../i18n';
import { BuildingImage } from './BuildingImage';
import { Icon } from './Icon';

export function Queue() {
  const { state, homeworld, store } = useGame();
  const [confirming, setConfirming] = useState<string | null>(null);
  const queue = homeworld.queue;
  if (queue.length === 0) return <p className="empty">{t('queue.empty')}</p>;

  return (
    <ol className="queue">
      {queue.map((item, index) => {
        const active = item.startedAt !== null && item.endsAt !== null;
        const total = active ? (item.endsAt ?? 0) - (item.startedAt ?? 0) : 0;
        const left = active ? (item.endsAt ?? 0) - state.time : 0;
        const progress = total > 0 ? Math.min(1, (total - left) / total) : 0;
        // Only the highest queued level of a building can be cancelled.
        const cancellable = !queue.slice(index + 1).some((q) => q.building === item.building);
        const percent = active ? refundPercent() : ONE_HUNDRED_PERCENT;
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
                      {formatDuration(left)}
                    </>
                  ) : (
                    t('queue.waiting')
                  )}
                </span>
              </div>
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
              {cancellable && (
                <div className="queue-actions">
                  {confirming === item.id ? (
                    <>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => {
                          store.dispatch({
                            type: 'cancelBuilding',
                            planetId: homeworld.id,
                            itemId: item.id,
                          });
                          setConfirming(null);
                        }}
                      >
                        {t('queue.confirmCancel', { percent })}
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
                  )}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
