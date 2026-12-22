import { isUnpaid, workView } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatWhen } from '../format';
import { t } from '../i18n';
import { Icon } from './Icon';
import { MoveButtons } from './MoveButtons';
import { UnitImage } from './UnitImage';
import { unpaidReason, unpaidText } from './waitText';

export function ShipyardQueue() {
  const { state, planet, store } = useGame();
  const orders = planet.shipyard;
  if (orders.length === 0) return <p className="empty">{t('shipyard.empty')}</p>;
  return (
    <ol className="queue">
      {orders.map((o) => {
        const active = o.nextAt !== null && o.unitSeconds !== null;
        const per = o.unitSeconds ?? 0;
        // The unit in progress, then the ones after it: the whole order, not one unit at a time.
        const unitLeft = active ? (o.nextAt ?? 0) - state.time : 0;
        const work = o.work && workView(o.work, state.time, o.total - o.built);
        const left = work?.seconds ?? unitLeft + (o.total - o.built - 1) * per;
        const current = work?.progress ?? (per > 0 ? (per - unitLeft) / per : 0);
        const progress = Math.min(1, (o.built + current) / o.total);
        return (
          <li key={o.id} className={active ? 'active' : undefined}>
            <UnitImage id={o.unit} className="thumb" />
            <div className="queue-body">
              <div className="queue-title">
                <span>
                  {t(`unit.${o.unit}.name`)}{' '}
                  <span className="level">
                    {t('shipyard.progress', { built: o.built, total: o.total })}
                  </span>
                </span>
                <span className="queue-time">
                  {active ? (
                    <>
                      <Icon name="ui/timer" />
                      {formatWhen(state, left)}
                    </>
                  ) : isUnpaid(o) ? (
                    unpaidText(state, planet, o.id)
                  ) : (
                    t('queue.waiting')
                  )}
                </span>
              </div>
              {!active &&
                isUnpaid(o) &&
                (() => {
                  const reason = unpaidReason(state, planet, o.id);
                  return reason && <p className="hint queue-why">{reason}</p>;
                })()}
              {active && (
                <div className="progress">
                  <div style={{ width: `${String(progress * 100)}%` }} />
                </div>
              )}
              <div className="queue-actions">
                {!active && <MoveButtons queue="shipyard" planetId={planet.id} itemId={o.id} />}
                <button
                  type="button"
                  className="quiet"
                  onClick={() =>
                    store.dispatch({ type: 'cancelOrder', planetId: planet.id, orderId: o.id })
                  }
                >
                  <Icon name="ui/cancel" />
                  {t('queue.cancel')}
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
