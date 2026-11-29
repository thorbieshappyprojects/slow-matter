import { useGame } from '../game/hooks';
import { formatDuration } from '../format';
import { t } from '../i18n';
import { Icon } from './Icon';
import { UnitImage } from './UnitImage';

export function ShipyardQueue() {
  const { state, homeworld, store } = useGame();
  const orders = homeworld.shipyard;
  if (orders.length === 0) return <p className="empty">{t('shipyard.empty')}</p>;
  return (
    <ol className="queue">
      {orders.map((o) => {
        const active = o.nextAt !== null && o.unitSeconds !== null;
        const left = active ? (o.nextAt ?? 0) - state.time : 0;
        const progress =
          active && o.unitSeconds ? Math.min(1, (o.unitSeconds - left) / o.unitSeconds) : 0;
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
                      {formatDuration(left)}
                    </>
                  ) : (
                    t('queue.waiting')
                  )}
                </span>
              </div>
              {active && (
                <div className="progress">
                  <div style={{ width: `${String(progress * 100)}%` }} />
                </div>
              )}
              <div className="queue-actions">
                <button
                  type="button"
                  className="quiet"
                  onClick={() =>
                    store.dispatch({ type: 'cancelOrder', planetId: homeworld.id, orderId: o.id })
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
