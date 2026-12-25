import type { ReactNode } from 'react';
import {
  collectionTransport,
  type CollectionForecast,
  type PickupProjection,
} from '@slow-matter/core';
import { formatDuration, formatExact, formatWhen, formatUnits } from '../format';
import { content, t } from '../i18n';
import { useGame } from '../game/hooks';
import { hashFor } from '../screens/screens';
import { planetName } from './reportText';
import { anyOre, type collectionAdvice, coverage, oreText } from './collectionAdvice';

const rows = [
  'required',
  'saved',
  'free',
  'production',
  'diverted',
  'inbound',
  'additional',
] as const;

export function PortComparison({
  forecast,
  choose,
}: {
  forecast: CollectionForecast;
  choose: (id: string) => void;
}) {
  const { state } = useGame();
  const { current, alternatives, plan, better } = forecast;
  if (!alternatives.length) return null;
  const figures = (port: PickupProjection) => ({
    planet: planetName(state, port.id),
    expected: coverage(port.expected, plan.bill),
    possible: coverage(port.possible, plan.bill),
    saved: oreText(port.saved),
    rate:
      port.rate === undefined
        ? t('collection.needsStores')
        : t('reserve.manual', { percent: port.rate }),
    gap: oreText(port.additional),
  });
  return (
    <details className="reserve-details">
      <summary>{t('collection.compare')}</summary>
      <p className="hint">
        {t('collection.move', {
          old: planetName(state, current.id),
          amount: oreText(current.saved),
        })}
      </p>
      {[current, ...alternatives].map((port) => (
        <div key={port.id} className="reserve-world">
          <strong>
            {planetName(state, port.id)}{' '}
            {port.id === current.id
              ? t('collection.current')
              : port === better
                ? t('collection.better')
                : ''}
          </strong>
          <p className="hint">{t('collection.portStats', figures(port))}</p>
          {port.id !== current.id && (
            <button
              type="button"
              disabled={state.settings.paused}
              onClick={() => {
                choose(port.id);
              }}
            >
              {t('collection.preview', { planet: planetName(state, port.id) })}
            </button>
          )}
        </div>
      ))}
    </details>
  );
}

export function CollectionPlan({
  forecast: f,
  advice,
  children,
}: {
  forecast: CollectionForecast;
  advice: ReturnType<typeof collectionAdvice>;
  children: ReactNode;
}) {
  const { state, store } = useGame();
  const { current: r, plan } = f;
  const flight = collectionTransport(state, content, f);
  const name = planetName(state, r.id);
  const freshDeadline = plan.rows[0]?.withoutStores ?? -1;
  const showDeadline =
    advice.key !== 'load' &&
    !r.onTrack &&
    !r.occupied &&
    !state.charter.fillReserve &&
    plan.percent < 100;
  const quiet = state.settings.guidance === 'low';
  const fixed = !!state.charter.manifest;

  const route = flight && (
    <div className="collection-flight">
      <strong>
        {t('collection.transport', {
          from: planetName(state, flight.command.origin),
          to: name,
        })}
      </strong>
      <p>
        {t('collection.route', {
          ships: formatUnits(flight.command.ships),
          cargo: oreText(flight.command.cargo),
          fuel: formatExact(flight.fuel),
          arrival: formatWhen(state, flight.seconds),
          deadline: formatWhen(state, flight.departBy - state.time),
        })}
      </p>
      <a
        className="button primary"
        href={hashFor('fleet', {
          mission: 'transport',
          system: f.port.system,
          slot: f.port.slot,
          collection: state.charter.period + 1,
        })}
        onClick={() => {
          store.selectPlanet(flight.command.origin);
        }}
      >
        {t('collection.prepare')}
      </a>
    </div>
  );
  return (
    <>
      <div className="collection-outlook">
        <div className="reserve-top">
          <strong>{t('collection.outlook', { planet: name })}</strong>
          <strong>{t('collection.percent', { value: coverage(r.expected, plan.bill) })}</strong>
        </div>
        <p className="hint">
          {t(r.possible === r.expected ? 'collection.projectedBill' : 'collection.values', {
            value: formatExact(r.expected),
            max: formatExact(r.possible),
            bill: formatExact(plan.bill),
          })}
        </p>
        {r.critical && (
          <p className="warning" role="status">
            {t('collection.threshold', {
              limit: content.charter.defaultMinimumPercent,
              value: formatExact(r.minimum - r.expected),
            })}
          </p>
        )}
        <details className="reserve-details">
          <summary>{t('collection.breakdown')}</summary>
          {r.rescue && (
            <p className="warning">
              {t('collection.minimumCargo', {
                amount: oreText(r.rescue),
                percent: content.charter.defaultMinimumPercent,
              })}
            </p>
          )}
          <table className="collection-table">
            <thead>
              <tr>
                <th scope="col">{t('collection.ore')}</th>
                {(['metal', 'crystal'] as const).map((k) => (
                  <th key={k} scope="col">
                    {t(`resource.${k}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((key) => (
                <tr
                  key={key}
                  className={key === 'additional' && anyOre(r.additional) ? 'warning' : undefined}
                >
                  <th scope="row">{t(`collection.row.${key}`)}</th>
                  <td>{formatExact(r[key].metal)}</td>
                  <td>{formatExact(r[key].crystal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="hint">{t('collection.assumptions')}</p>
        </details>
      </div>
      {!state.charter.refusePickup && (
        <>
          {(!quiet || !r.onTrack) && (
            <p className={r.onTrack ? 'hint' : 'warning'}>
              {t('collection.kit', {
                advice:
                  advice.key === 'send' && !state.charter.fillReserve && plan.percent < 100
                    ? t('collection.step.commit', { world: name })
                    : advice.text,
              })}
            </p>
          )}
          {children}
          {showDeadline && freshDeadline >= state.time && freshDeadline < plan.pickupAt && (
            <p className="hint">
              {t('reserve.by', { time: formatDuration(freshDeadline - state.time) })}
            </p>
          )}
          {showDeadline &&
            r.latest > freshDeadline &&
            r.latest >= state.time &&
            r.latest < plan.pickupAt && (
              <p className="hint">
                {t('collection.latest', { when: formatWhen(state, r.latest - state.time) })}
              </p>
            )}
          {fixed && advice.key !== 'incoming' && anyOre(r.inbound) && !r.covered && (
            <p className="hint">
              {t('collection.unload', {
                amount: oreText(r.inbound),
                when: formatWhen(state, r.lastArrival - state.time),
              })}
            </p>
          )}
          {route &&
            (advice.key === 'switch' ? (
              <details className="reserve-details">
                <summary>{t('collection.altFlight')}</summary>
                {route}
              </details>
            ) : (
              route
            ))}
        </>
      )}
    </>
  );
}
