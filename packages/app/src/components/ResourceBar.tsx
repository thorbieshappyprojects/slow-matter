import { useState } from 'react';
import { RESOURCES } from '@slow-matter/content';
import {
  campaignOver,
  reachesStock,
  resourceRates,
  cargoLimits,
  reservedAt,
  planetEconomy,
  readAccount,
  resourcesAt,
} from '@slow-matter/core';
import { useGame } from '../game/hooks';
import {
  formatCompact,
  formatDuration,
  formatExact,
  formatNumber,
  formatTileNumber,
} from '../format';
import { content, t } from '../i18n';
import { AccountSheet } from './AccountSheet';
import { Icon } from './Icon';
import { CargoWarning } from './CargoArea';
import { planetName } from './reportText';

const hidePickupKey = 'slow-matter.hidePickupRates';

function signed(n: number, format: (n: number) => string) {
  return (n > 0 ? '+' : n < 0 ? '−' : '') + format(Math.abs(n));
}

function RateBreakdown({ rate }: { rate: ReturnType<typeof resourceRates>['fuel'] }) {
  const { gross, fusion, pickup, percent, routes, capped, net } = rate;
  const lines = [
    t('resourceBar.gross', { amount: formatExact(gross) }),
    fusion > 0 && t('resourceBar.fusion', { amount: formatExact(fusion) }),
    percent > 0 && t('resourceBar.diverted', { percent, amount: formatExact(pickup) }),
    routes > 0 && t('resourceBar.routeCost', { amount: formatExact(routes) }),
    capped > 0 && t('resourceBar.capped', { amount: formatExact(capped) }),
  ];
  return (
    <span className="rate-breakdown">
      {lines.filter(Boolean).join(' · ')} ·{' '}
      <strong>
        {t(routes ? 'resourceBar.estimate' : 'resourceBar.net', {
          amount: signed(net, formatExact),
        })}
      </strong>
      {routes > 0 && <span className="route-explanation">{t('resourceBar.trip')}</span>}
    </span>
  );
}

/** Stock against storage capacity and the hourly rate, per resource and notes; energy as a bar below. */
export function ResourceBar() {
  const { state, planet } = useGame();
  const econ = planetEconomy(state, planet, content);
  const have = resourcesAt(planet, state.time);
  const shortage = econ.energyDemand > econ.energySupply;
  const slowWork = econ.workRatePermille < 1000 && (econ.shipyardLevel > 0 || econ.labLevel > 0);
  const load =
    econ.energySupply > 0 ? Math.min(1, econ.energyDemand / econ.energySupply) : shortage ? 1 : 0;
  const stored = econ.energyStorage > 0 ? Math.min(1, econ.energyStored / econ.energyStorage) : 0;
  // A tap on a tile shows the exact stock, time to full, and what is protected: no hover on a phone.
  const [open, setOpen] = useState<string | null>(null);
  const [hidePickup, setHidePickup] = useState(() => {
    try {
      return localStorage.getItem(hidePickupKey) === '1';
    } catch {
      return false;
    }
  });
  const rates = resourceRates(state, planet, content, econ);
  const shown = RESOURCES.find((r) => r === open);
  const limits = shown ? cargoLimits(planet, shown, content) : null;
  const detail = shown && rates[shown];
  const shownFull = shown !== undefined && have[shown] >= econ.capacity[shown];
  return (
    <>
      <dl
        className="resource-bar"
        aria-label={t('resourceBar.scope', { planet: planetName(state, planet.id) })}
      >
        {RESOURCES.map((r) => {
          const full = have[r] >= econ.capacity[r];
          const { percent, routes, net } = rates[r];
          const share = econ.capacity[r] > 0 ? Math.min(1, have[r] / econ.capacity[r]) : 0;
          return (
            <div
              key={r}
              className={full ? 'full' : undefined}
              title={full ? t('planet.full') : undefined}
              role="button"
              tabIndex={0}
              aria-expanded={open === r}
              onClick={() => {
                setOpen(open === r ? null : r);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setOpen(open === r ? null : r);
              }}
            >
              <dt>
                <Icon name={`resource/${r}`} label={t(`resource.${r}`)} />
              </dt>
              <dd>
                <span className="amount" title={formatExact(have[r])}>
                  {formatTileNumber(have[r])}
                  <span className="capacity"> / {formatCompact(econ.capacity[r])}</span>
                </span>
                <span className="rate">
                  {t(routes ? 'resourceBar.estimatedRate' : 'resourceBar.rate', {
                    amount: signed(net, formatTileNumber),
                  })}
                </span>
                {/* A gauge: the fill, and a mark where the protected share ends. */}
                <span className="fill gauge" aria-hidden>
                  <span style={{ width: `${String(share * 100)}%` }} />
                  <i
                    className="protected-mark"
                    style={{
                      left: `${String(Math.min(100, (econ.protected[r] * 100) / Math.max(1, econ.capacity[r])))}%`,
                    }}
                  />
                </span>
                {routes > 0 && (
                  <span
                    className={routes >= 1000 ? 'route-fuel long-rate' : 'route-fuel'}
                    title={t('planet.routeFuel', { fuel: formatExact(routes) })}
                  >
                    <span className="route-label">{t('resourceBar.route')}</span>
                    <Icon name="nav/trade" label={t('resourceBar.route')} />{' '}
                    {t('resourceBar.rate', { amount: signed(-routes, formatTileNumber) })}
                  </span>
                )}
                {!hidePickup && percent > 0 && (
                  <span className="pickup-rate">{t('resourceBar.pickup', { percent })}</span>
                )}
              </dd>
            </div>
          );
        })}
        {/* Notes: the Assay account, the same on every planet. A tap opens the account. */}
        <div
          className="notes-tile"
          role="button"
          tabIndex={0}
          aria-expanded={open === 'notes'}
          onClick={() => {
            setOpen(open === 'notes' ? null : 'notes');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') setOpen(open === 'notes' ? null : 'notes');
          }}
        >
          <dt>
            <Icon name="resource/notes" label={t('notes.name')} />
          </dt>
          <dd>
            <span className="amount" title={formatExact(readAccount(state).notes)}>
              {formatTileNumber(readAccount(state).notes)}
            </span>
            <span className="rate">{t('notes.name')}</span>
          </dd>
        </div>
      </dl>
      {/* Energy: a thin bar under the tiles. Its fill is the load, demand against supply. */}
      <button
        type="button"
        className={`energy-strip${shortage ? (econ.storeCovering ? ' covered' : ' short') : ''}`}
        aria-expanded={open === 'energy'}
        aria-label={t('resource.energy')}
        onClick={() => {
          setOpen(open === 'energy' ? null : 'energy');
        }}
      >
        <Icon name="resource/energy" />
        <span className="track">
          <span className="load" style={{ width: `${String(load * 100)}%` }} />
          {econ.energyStorage > 0 && (
            <span className="store" style={{ width: `${String(stored * 100)}%` }} />
          )}
        </span>
      </button>
      {(open === 'energy' || (shortage && !econ.storeCovering) || slowWork) && (
        <p className={`gauge-detail${shortage || slowWork ? ' warning' : ''}`} role="status">
          {shortage
            ? econ.storeCovering
              ? t('energy.barCovered', { stored: formatCompact(econ.energyStored) })
              : t('energy.barShortage', { percent: Math.floor(econ.energyFactorPermille / 10) })
            : t('energy.barDetail', {
                supply: formatNumber(econ.energySupply),
                demand: formatNumber(econ.energyDemand),
              })}
          {slowWork && ` · ${t('energy.workRate', { percent: econ.workRatePermille / 10 })}`}
          {econ.energyStorage > 0 &&
            ` ${t('energy.barStored', {
              stored: formatCompact(econ.energyStored),
              capacity: formatCompact(econ.energyStorage),
            })}`}
        </p>
      )}
      {open === 'notes' && <AccountSheet />}
      {shown && detail && (
        <p className="gauge-detail resource-detail" role="status">
          <Icon name={`resource/${shown}`} label={t(`resource.${shown}`)} />
          <strong>
            {formatExact(have[shown])} / {formatExact(econ.capacity[shown])}
          </strong>
          {shownFull
            ? ' · ' + t('planet.full')
            : detail.routes > 0
              ? null
              : ' · ' +
                (planet.stocks[shown].ratePerHour > 0
                  ? t('home.fullIn', {
                      time: formatDuration(
                        reachesStock(planet.stocks[shown], econ.capacity[shown]) - state.time,
                      ),
                    })
                  : t('resourceBar.notFilling'))}
          <RateBreakdown rate={detail} />
          {planet.stocks[shown].reserve &&
            t('reserve.resource', {
              amount: formatExact(reservedAt(planet.stocks[shown], state.time)),
            }) + ' · '}
          {t('resourceBar.protected', { amount: formatExact(econ.protected[shown]) })}
          {limits &&
            ' · ' +
              t('cargoArea.tile', {
                receiving: formatExact(limits.receiving),
                safe: formatExact(limits.safe),
              })}{' '}
          {shown !== 'fuel' && state.charter.standing !== 'broken' && !campaignOver(state) && (
            <button
              type="button"
              className="link"
              onClick={() => {
                setHidePickup(!hidePickup);
                try {
                  localStorage.setItem(hidePickupKey, hidePickup ? '0' : '1');
                } catch {
                  // The preference still works for this session.
                }
              }}
            >
              {t(hidePickup ? 'resourceBar.showPickup' : 'resourceBar.hidePickup')}
            </button>
          )}
        </p>
      )}
      {shown && <CargoWarning resource={shown} />}
    </>
  );
}
