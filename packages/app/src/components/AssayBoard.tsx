import { CollectionCost } from './CollectionCost';
import { useState } from 'react';
import { RESOURCES, type ResourceId } from '@slow-matter/content';
import {
  activePickup,
  brokerQuote,
  offerLimit,
  campaignOver,
  collectionForecast,
  yardUse,
  type Command,
  type Pickup,
} from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { content, t } from '../i18n';
import { formatAmounts, formatExact as n, formatMoment as date, formatWhen } from '../format';
import { planetName } from './reportText';
const label = (r: Pickup['buy']) => t(r === 'notes' ? 'broker.notes' : 'resource.' + r);

export function AssayBoard({ summary = false }: { summary?: boolean }) {
  const { state: s, planet: p, store } = useGame();
  const [sell, selling] = useState<ResourceId>('metal');
  const [buy, buying] = useState<Pickup['buy']>('notes');
  const [amount, quantity] = useState(0);
  const [minimum, limit] = useState(1);
  const [error, setError] = useState('');
  const send = (cmd: Command) => {
    const e = store.dispatch(cmd);
    setError(e ? t(`error.${e}`) : '');
    if (!e && cmd.type === 'postOffer') quantity(0);
  };
  const pending = s.traders.pickups.filter(activePickup);
  if (summary) {
    const next =
      pending.find((o) => o.status === 'matched') ?? pending.find((o) => o.reason) ?? pending[0];
    const recent = s.traders.pickups.findLast(
      (o) => o.completed !== undefined && o.completed >= s.time - 86400,
    );
    if (!next && recent && !campaignOver(s))
      return (
        <p className="panel">
          <a href="#trade">
            {t('broker.order', {
              id: recent.id,
              world: planetName(s, recent.planetId),
              amount: n(recent.amount),
              unit: label(recent.sell),
              status: t(`broker.${recent.status}`),
            })}
          </a>
        </p>
      );
    return next && !campaignOver(s) ? (
      <p className="panel">
        <a href="#trade">
          {t('broker.summary', {
            id: next.id,
            status: t(`broker.${next.status}`),
            world: planetName(s, next.planetId),
            when: date(next.voyage?.eta ?? next.expires),
          })}
        </a>
      </p>
    ) : null;
  }
  const y = yardUse(s, p, sell, content);
  const max = offerLimit(s, p, sell, buy, content);
  const q = brokerQuote(s, p, sell, buy, amount, content);
  const pickup = collectionForecast(s, content)?.current;
  const locked = campaignOver(s) || s.settings.paused;
  return (
    <section className="panel">
      <h2>{t('broker.title')}</h2>
      <p className="hint">{t('broker.rules', { limit: n(content.traders.broker.capacity) })}</p>
      {!y.yard ? (
        <p>{t('broker.yard')}</p>
      ) : (
        <details>
          <summary>{t('broker.post')}</summary>
          <label>
            {t('broker.sell')}{' '}
            <select
              value={sell}
              onChange={(e) => {
                selling(e.target.value as ResourceId);
                if (e.target.value === buy) buying('notes');
              }}
            >
              {RESOURCES.map((r) => (
                <option key={r} value={r}>
                  {label(r)}
                </option>
              ))}
            </select>
          </label>
          <p>
            {t('broker.space', {
              free: n(y.free),
              held: n(y.staged),
              incoming: n(y.incoming),
              used: n(y.used),
              yard: n(y.yard),
              physical: n(y.exposed),
            })}
          </p>
          <label>
            {t('broker.amount')}{' '}
            <input
              type="number"
              min={1}
              max={max}
              value={amount || ''}
              onChange={(e) => {
                quantity(Math.max(0, Math.floor(Number(e.target.value))));
              }}
            />
          </label>
          <label>
            {t('broker.buy')}{' '}
            <select
              value={buy}
              onChange={(e) => {
                buying(e.target.value as Pickup['buy']);
              }}
            >
              {(['notes', ...RESOURCES] as const)
                .filter((r) => r !== sell)
                .map((r) => (
                  <option key={r} value={r}>
                    {label(r)}
                  </option>
                ))}
            </select>
          </label>
          <p className="hint">{t('broker.limit', { max: n(max) })}</p>
          <label>
            {t('broker.min')}{' '}
            <input
              type="number"
              min={1}
              value={minimum || ''}
              onChange={(e) => {
                limit(Math.floor(Number(e.target.value)));
              }}
            />
          </label>
          <p>
            {t('broker.estimate', {
              get: n(q.receive),
              unit: label(buy),
              fee: q.fee,
              time: date(q.eta),
              end: date(q.expires),
              free: n(Math.max(0, y.free - amount)),
            })}
          </p>
          {s.charter.standing !== 'broken' && (
            <p className="hint">
              {pickup && pickup.id === p.id && !pickup.onTrack && !s.charter.refusePickup
                ? t('broker.short', { missing: formatAmounts(pickup.gap) })
                : t('broker.reserve')}
            </p>
          )}
          {amount > 0 && amount <= max && (
            <CollectionCost cost={{ metal: 0, crystal: 0, fuel: 0, [sell]: amount }} />
          )}
          {q.vale && <p className="warning">{t('broker.vale')}</p>}
          <button
            type="button"
            disabled={locked || !amount || amount > max || !q.receive || minimum < 1}
            onClick={() => {
              send({ type: 'postOffer', planetId: p.id, sell, buy, amount, minimum });
            }}
          >
            {t('broker.post')}
          </button>
        </details>
      )}
      {error && <p role="alert">{error}</p>}
      {[
        ...pending,
        ...s.traders.pickups
          .filter((o) => !activePickup(o))
          .slice(-5)
          .reverse(),
      ].map((o) => {
        const v = o.voyage;
        return (
          <article className="panel" key={o.id}>
            <strong>
              {t('broker.order', {
                id: o.id,
                world: planetName(s, o.planetId),
                amount: n(o.amount),
                unit: label(o.sell),
                status: t(`broker.${o.status}`),
              })}
            </strong>
            {activePickup(o) && (
              <p>{t('broker.minimum', { amount: n(o.minimum), unit: label(o.buy) })}</p>
            )}
            {o.amount < o.initial && o.reason !== 'occupied' && (
              <p>{t('broker.loss', { amount: n(o.initial - o.amount) })}</p>
            )}
            {o.reason &&
              ((activePickup(o) && o.status === 'posted') || o.reason === 'occupied') && (
                <p className="hint">
                  {t(`broker.reason.${o.reason}`, { lost: n(o.initial - o.amount) })}
                </p>
              )}
            {activePickup(o) && <p>{t('broker.expires', { date: date(o.expires) })}</p>}
            {v && (activePickup(o) || o.status === 'settled') && (
              <p>
                {t('broker.voyage', {
                  id: v.id,
                  ship: t(v.carrier),
                  from: v.from,
                  hold: n(v.hold),
                  buyer: t(v.approved ? 'broker.approved' : 'broker.open'),
                  time: date(v.eta),
                  get: n(v.receive),
                  unit: label(o.buy),
                  fee: v.fee,
                })}
              </p>
            )}
            {v && activePickup(o) && <p className="hint">{formatWhen(s, v.eta - s.time)}</p>}
            {v?.vale && activePickup(o) && <p className="warning">{t('broker.vale')}</p>}
            {activePickup(o) && o.status !== 'accepted' && (
              <div className="actions">
                {o.status === 'matched' && v && (
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => {
                      send({ type: 'acceptPickup', order: o.id, voyage: v.id });
                    }}
                  >
                    {t('broker.accept')}
                  </button>
                )}
                <button
                  className="quiet"
                  type="button"
                  disabled={locked}
                  onClick={() => {
                    send({ type: 'cancelOffer', order: o.id });
                  }}
                >
                  {t('broker.cancel')}
                </button>
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}
