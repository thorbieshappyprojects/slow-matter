import { useState, type ReactNode } from 'react';
import {
  collectionForecast,
  reserveRates,
  planetList,
  collectionReserve,
  type ReserveOrder,
} from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatExact, formatWhen } from '../format';
import { content, t } from '../i18n';
import { planetName } from './reportText';
import { CollectionPlan, PortComparison } from './CollectionPlan';
import { collectionAdvice, oreText } from './collectionAdvice';

/** One bill for the empire. */
export function CollectionReserve({ pad }: { pad: ReactNode }) {
  const { state, store } = useGame();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ch = state.charter;
  const plan = collectionReserve(state, content);
  const fixed = !!ch.manifest;
  const percent = plan.bill > 0 ? Math.floor((plan.secured * 100) / plan.bill) : 100;
  const auto = ch.reservePercent === undefined && !ch.fillReserve;
  const forecast = collectionForecast(state, content, plan);
  const [candidate, setCandidate] = useState<string | null>(null);
  const selectPort = (id: string) => {
    setCandidate(id === plan.port ? null : id);
    if (id !== plan.port)
      requestAnimationFrame(() => {
        const confirmPanel = document.querySelector<HTMLElement>('.reserve-confirm');
        confirmPanel?.focus({ preventScroll: true });
        confirmPanel?.scrollIntoView({ block: 'center' });
      });
  };
  const pending = candidate && candidate !== plan.port && state.planets[candidate];
  const order = (cmd: ReserveOrder) => {
    setConfirm(false);
    setError(store.dispatch(cmd));
  };
  const advice = forecast && collectionAdvice(state, forecast);
  const suggestRate = advice?.key === 'rate' || advice?.key === 'protect';
  const suggestFill =
    advice?.key === 'fill' ||
    ((advice?.key === 'outside' || advice?.key === 'send') && !ch.fillReserve);
  const rateButton = forecast &&
    forecast.current.rate !== undefined &&
    forecast.current.rate > plan.percent && (
      <button
        type="button"
        disabled={state.settings.paused}
        onClick={() => {
          order({ type: 'setReserve', percent: forecast.current.rate ?? null });
        }}
      >
        {t('collection.applyRate', { rate: forecast.current.rate })}
      </button>
    );
  const fillButton = !ch.fillReserve && plan.secured < plan.bill && (
    <>
      <button
        type="button"
        className="primary"
        disabled={state.settings.paused}
        onClick={() => {
          order({ type: 'fillReserve' });
        }}
      >
        {t('reserve.fill')}
      </button>
      <p className="hint">{t('reserve.fillHint')}</p>
    </>
  );
  const label = ch.refusePickup
    ? 'refusing'
    : ch.fillReserve
      ? 'filling'
      : auto
        ? 'auto'
        : 'manual';
  return (
    <section tabIndex={-1} className="collection-reserve" aria-labelledby="reserve-heading">
      <div className="reserve-top">
        <h3 id="reserve-heading">{t('reserve.title')}</h3>
        <strong>{t(`reserve.${label}`, { percent: plan.percent })}</strong>
      </div>
      <p className="hint">
        {t(fixed ? 'reserve.fixed' : 'reserve.estimate', {
          when: formatWhen(state, plan.pickupAt - state.time),
        })}
      </p>
      {forecast && advice && (
        <CollectionPlan forecast={forecast} advice={advice}>
          {suggestRate && rateButton}
          {suggestFill && fillButton}
          {advice.key === 'load' && pad}
        </CollectionPlan>
      )}
      {advice?.key !== 'load' && pad}
      {!fixed && forecast && <PortComparison forecast={forecast} choose={selectPort} />}
      {!fixed && (
        <label className="reserve-select">
          {t('reserve.port')}
          <select
            disabled={state.settings.paused}
            value={pending && !pending.occupation ? pending.id : plan.port}
            onChange={(e) => {
              selectPort(e.target.value);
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

      {!fixed && pending && !pending.occupation && (
        <div className="reserve-world reserve-confirm" tabIndex={-1}>
          <p className="warning">
            {t('collection.confirmMove', {
              old: planetName(state, plan.port ?? ''),
              planet: planetName(state, pending.id),
              amount: forecast ? oreText(forecast.current.saved) : t('list.none'),
            })}
          </p>
          <div className="reserve-top">
            <button
              type="button"
              onClick={() => {
                setCandidate(null);
              }}
            >
              {t('collection.keep')}
            </button>
            <button
              type="button"
              disabled={state.settings.paused}
              onClick={() => {
                order({ type: 'setPickupPlanet', planetId: pending.id });
                setCandidate(null);
              }}
            >
              {t('collection.choose', { planet: planetName(state, pending.id) })}
            </button>
          </div>
        </div>
      )}
      {plan.port && plan.rows.length <= 1 && (
        <p className="hint">{t('reserve.portHint', { planet: planetName(state, plan.port) })}</p>
      )}
      <progress max={100} value={percent} aria-label={t('reserve.progress')} />
      <div className="reserve-top">
        <span>
          {t(fixed ? 'reserve.covered' : 'collection.provisional', {
            value: formatExact(plan.secured),
            total: formatExact(plan.bill),
          })}
        </span>
        <strong>{percent}%</strong>
      </div>
      {plan.notes > 0 && (
        <p className="hint">
          {t(fixed ? 'reserve.paid' : 'reserve.expected', { notes: formatExact(plan.notes) })}
        </p>
      )}
      {plan.rows.map((row) => (
        <p key={row.planetId}>
          {t('reserve.oreLoad', {
            saved: oreText(row.saved),
            required: oreText(row.required),
          })}
        </p>
      ))}
      {!plan.rows.length && plan.bill > 0 && <p>{t('reserve.noOre')}</p>}

      {!ch.refusePickup && (
        <>
          <label className="reserve-select">
            {t('reserve.rate')}
            <select
              disabled={state.settings.paused}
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
              {[...new Set([...reserveRates, plan.safe, ch.reservePercent ?? 0])]
                .sort((a, b) => a - b)
                .map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? t(fixed ? 'reserve.pause' : 'reserve.off') : `${String(n)}%`}
                  </option>
                ))}
            </select>
          </label>
          <p className="hint">{t(fixed ? 'reserve.after' : 'reserve.how')}</p>
          {state.settings.guidance !== 'low' && (
            <p className="hint">{t('collection.auto', { percent: plan.safe })}</p>
          )}
          {!suggestRate && rateButton}
          {!suggestFill && fillButton}
        </>
      )}
      <p className={ch.refusePickup || forecast?.current.critical ? 'warning' : 'hint'}>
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
