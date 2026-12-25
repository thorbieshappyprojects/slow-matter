import { useState } from 'react';
import { planetList, collectionReserve, type ReserveOrder } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatDuration, formatExact, formatWhen } from '../format';
import { content, t } from '../i18n';
import { planetName } from './reportText';
import { Icon } from './Icon';

/** One bill for the empire. */
export function CollectionReserve() {
  const { state, store } = useGame();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ch = state.charter;
  const plan = collectionReserve(state, content);
  const fixed = !!ch.manifest;
  const percent = plan.bill > 0 ? Math.floor((plan.secured * 100) / plan.bill) : 100;
  const auto = ch.reservePercent === undefined && !ch.fillReserve;
  const risk = plan.rows.filter((r) => !r.onTrack).sort((a, b) => a.latest - b.latest)[0];
  const order = (cmd: ReserveOrder) => {
    setConfirm(false);
    setError(store.dispatch(cmd));
  };
  const label = ch.refusePickup
    ? 'refusing'
    : ch.fillReserve
      ? 'filling'
      : auto
        ? 'auto'
        : 'manual';
  return (
    <section className="collection-reserve" aria-labelledby="reserve-heading">
      <div className="reserve-top">
        <h3 id="reserve-heading">{t('reserve.title')}</h3>
        <strong>{t(`reserve.${label}`, { percent: plan.percent })}</strong>
      </div>
      <p className="hint">
        {t(fixed ? 'reserve.fixed' : 'reserve.estimate', {
          when: formatWhen(state, plan.pickupAt - state.time),
        })}
      </p>
      {!fixed && (
        <label className="reserve-select">
          {t('reserve.port')}
          <select
            disabled={state.settings.paused}
            value={plan.port}
            onChange={(e) => {
              order({ type: 'setPickupPlanet', planetId: e.target.value });
            }}
          >
            {planetList(state)
              .filter((p) => !p.occupation)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {planetName(state, p.id)}
                </option>
              ))}
          </select>
        </label>
      )}
      {plan.port && plan.rows.length <= 1 && (
        <p className="hint">{t('reserve.portHint', { planet: planetName(state, plan.port) })}</p>
      )}
      <progress max={100} value={percent} aria-label={t('reserve.progress')} />
      <div className="reserve-top">
        <span>
          {t('reserve.covered', {
            value: formatExact(plan.secured),
            total: formatExact(plan.bill),
          })}
        </span>
        <strong>{percent}%</strong>
      </div>
      <p className="hint">
        {t(fixed ? 'reserve.paid' : 'reserve.expected', { notes: formatExact(plan.notes) })}
      </p>
      {plan.rows.length > 0 && (
        <details className="reserve-details" open={plan.rows.length === 1}>
          <summary>{t('reserve.worlds')}</summary>
          {plan.rows.map((row) => (
            <div key={row.planetId} className="reserve-world">
              <strong>{planetName(state, row.planetId)}</strong>
              {(['metal', 'crystal'] as const).map(
                (r) =>
                  row.required[r] > 0 && (
                    <div key={r} className="reserve-top">
                      <span>
                        <Icon name={`resource/${r}`} /> {t(`resource.${r}`)}
                      </span>
                      <span>
                        {formatExact(row.saved[r])} / {formatExact(row.required[r])}
                      </span>
                    </div>
                  ),
              )}
              {!row.onTrack && !ch.refusePickup && (
                <p className="warning">
                  {t(
                    row.latest < state.time
                      ? 'reserve.late'
                      : row.withoutStores < state.time
                        ? 'reserve.useStores'
                        : 'reserve.by',
                    { time: formatDuration(Math.max(0, row.withoutStores - state.time)) },
                  )}
                  {row.latest >= state.time &&
                    row.latest < plan.pickupAt &&
                    row.latest > row.withoutStores &&
                    ' ' +
                      t('reserve.withStores', { when: formatWhen(state, row.latest - state.time) })}
                </p>
              )}
            </div>
          ))}
        </details>
      )}
      {!ch.refusePickup && (
        <>
          <label className="reserve-select">
            {t('reserve.rate')}
            <select
              value={ch.fillReserve ? 'fill' : (ch.reservePercent ?? 'auto')}
              onChange={(e) => {
                const choice = e.currentTarget.value;
                order({ type: 'setReserve', percent: choice === 'auto' ? null : Number(choice) });
              }}
            >
              <option value="auto">{t('reserve.auto', { percent: plan.safe })}</option>
              {ch.fillReserve && (
                <option value="fill" disabled>
                  {t('reserve.filling')}
                </option>
              )}
              {[...new Set([0, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100, ch.reservePercent ?? 0])]
                .sort((a, b) => a - b)
                .map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? t(fixed ? 'reserve.pause' : 'reserve.off') : `${String(n)}%`}
                  </option>
                ))}
            </select>
          </label>
          <p className="hint">{t(fixed ? 'reserve.after' : 'reserve.how')}</p>
          {risk && (
            <p className="warning">
              {t(
                risk.latest < state.time
                  ? 'reserve.kitLate'
                  : risk.withoutStores < state.time
                    ? 'reserve.kitStock'
                    : 'reserve.kit',
                { planet: planetName(state, risk.planetId) },
              )}
            </p>
          )}
          {!ch.fillReserve && plan.secured < plan.bill && (
            <>
              <button
                type="button"
                className="primary"
                onClick={() => {
                  order({ type: 'fillReserve' });
                }}
              >
                {t('reserve.fill')}
              </button>
              <p className="hint">{t('reserve.fillHint')}</p>
            </>
          )}
        </>
      )}
      <p
        className={
          ch.refusePickup || (fixed && percent < content.charter.defaultMinimumPercent)
            ? 'warning'
            : 'hint'
        }
      >
        {t('reserve.penalty', {
          percent: content.charter.defaultMinimumPercent,
          hours: content.settings.conquestWarningFloorHours,
        })}
      </p>
      {ch.refusePickup && !fixed ? (
        <button
          type="button"
          onClick={() => {
            order({ type: 'refusePickup', refuse: false });
          }}
        >
          {t('reserve.undo')}
        </button>
      ) : !fixed && !confirm ? (
        <button
          type="button"
          className="quiet"
          onClick={() => {
            setConfirm(true);
          }}
        >
          {t('reserve.refuse')}
        </button>
      ) : (
        !fixed && (
          <div role="alert">
            <p className="warning">{t('reserve.confirmHint')}</p>
            <div className="reserve-top">
              <button
                type="button"
                onClick={() => {
                  setConfirm(false);
                }}
              >
                {t('reserve.cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  order({ type: 'refusePickup', refuse: true });
                }}
              >
                {t('reserve.confirm')}
              </button>
            </div>
          </div>
        )
      )}
      {fixed && ch.refusePickup && (
        <button
          type="button"
          onClick={() => {
            order({ type: 'fillReserve' });
          }}
        >
          {t('reserve.fill')}
        </button>
      )}
      {error && <p role="alert">{t(`error.${error}`)}</p>}
    </section>
  );
}
