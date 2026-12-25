import { useState } from 'react';
import { RESOURCES } from '@slow-matter/content';
import {
  reachesStock,
  spendableRate,
  cargoLimits,
  reservedAt,
  planetEconomy,
  readAccount,
  resourcesAt,
  routeFuelPerHour,
} from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatCompact, formatDuration, formatExact, formatNumber } from '../format';
import { content, t } from '../i18n';
import { AccountSheet } from './AccountSheet';
import { Icon } from './Icon';
import { CargoWarning } from './CargoArea';
import { planetName } from './reportText';

/** An hourly rate in a narrow tile: five figures as "12.3k". */
function formatRate(value: number): string {
  if (Math.abs(value) < 10_000 || Math.abs(value) >= 100_000) return formatNumber(value);
  return `${(value / 1000).toFixed(1)}k`;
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
  // Trade routes pay fuel per trip, not per hour: shown beside the rate as an average.
  const routeFuel = routeFuelPerHour(state, planet.id, content);
  // The detail of a tapped tile: one line under the tiles, so a tile never grows the top bar.
  const shown = RESOURCES.find((r) => r === open);
  const limits = shown ? cargoLimits(planet, shown, content) : null;
  const shownFull = shown !== undefined && have[shown] >= econ.capacity[shown];
  return (
    <>
      <dl
        className="resource-bar"
        aria-label={t('resourceBar.scope', { planet: planetName(state, planet.id) })}
      >
        {RESOURCES.map((r) => {
          const full = have[r] >= econ.capacity[r];
          const stock = planet.stocks[r];
          const freeRate = spendableRate(stock, state.time);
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
                <span className="amount">
                  {formatCompact(have[r])}
                  <span className="capacity"> / {formatCompact(econ.capacity[r])}</span>
                </span>
                <span className="rate">
                  {freeRate >= 0 ? '+' : ''}
                  {formatRate(freeRate)}/h
                  {r === 'fuel' && routeFuel > 0 && (
                    <span
                      className="route-fuel"
                      title={t('planet.routeFuel', { fuel: formatNumber(routeFuel) })}
                    >
                      {' '}
                      {t('resourceBar.routes', { fuel: formatNumber(routeFuel) })}
                    </span>
                  )}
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
              {formatCompact(readAccount(state).notes)}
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
      {shown && (
        <p className="gauge-detail" role="status">
          <Icon name={`resource/${shown}`} label={t(`resource.${shown}`)} />
          {formatExact(have[shown])} ·{' '}
          {shownFull
            ? t('planet.full')
            : econ.ratePerHour[shown] > 0
              ? t('home.fullIn', {
                  time: formatDuration(
                    reachesStock(planet.stocks[shown], econ.capacity[shown]) - state.time,
                  ),
                })
              : t('resourceBar.notFilling')}{' '}
          {planet.stocks[shown].reserve &&
            t('reserve.resource', {
              amount: formatExact(reservedAt(planet.stocks[shown], state.time)),
              percent: planet.stocks[shown].reserve.percent,
              gross: formatExact(econ.ratePerHour[shown]),
              free: formatExact(spendableRate(planet.stocks[shown], state.time)),
            })}{' '}
          · {t('resourceBar.protected', { amount: formatNumber(econ.protected[shown]) })}
          {limits &&
            ' · ' +
              t('cargoArea.tile', {
                receiving: formatExact(limits.receiving),
                safe: formatExact(limits.safe),
              })}
        </p>
      )}
      {shown && <CargoWarning resource={shown} />}
    </>
  );
}
