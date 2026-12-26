import { BreakConsequence } from './EarthPassage';
import { canPayFirst, fitsStorage, isUnpaid, waitingView, workView } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatWhen } from '../format';
import { content, t } from '../i18n';
import { Icon } from './Icon';
import { MoveButtons } from './MoveButtons';
import { UnitImage } from './UnitImage';
import { unpaidReason, unpaidText, waitingName } from './waitText';

export function ShipyardQueue() {
  const { state, planet, store } = useGame();
  const orders = planet.shipyard;
  const { next, waiting } = waitingView(state, planet, content);
  const payer = waiting.find((w) => w.item.id === next?.id);
  if (orders.length === 0) return <p className="empty">{t('shipyard.empty')}</p>;
  return (
    <ol className="queue">
      {orders.map((o) => {
        const active = !!o.work;
        const work = o.work && workView(o.work, state.time, o.total - o.built);
        const progress = Math.min(1, (o.built + (work?.progress ?? 0)) / o.total);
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
                      {formatWhen(state, work?.seconds ?? 0)}
                    </>
                  ) : isUnpaid(o) ? (
                    unpaidText(state, planet, o.id)
                  ) : (
                    t('queue.waiting')
                  )}
                </span>
              </div>
              {o.unit === 'flagship' && !active && state.charter.standing !== 'broken' && (
                <div className="impound-notice">
                  <p>{t('flagship.trigger')}</p>
                  <BreakConsequence />
                </div>
              )}
              {!active &&
                isUnpaid(o) &&
                (() => {
                  const reason = unpaidReason(state, planet, o.id);
                  return reason && <p className="hint queue-why">{reason}</p>;
                })()}
              {payer &&
                payer.item.id !== o.id &&
                isUnpaid(o) &&
                waiting.some(
                  (w) => w.item.id === o.id && fitsStorage(planet, w.cost, state.time),
                ) &&
                canPayFirst(state, 'shipyard', planet.id, o.id, content) && (
                  <p className="hint">
                    {t('outpost.prioritise', {
                      name: t(`unit.${o.unit}.name`),
                      other: waitingName(payer),
                    })}
                  </p>
                )}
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
