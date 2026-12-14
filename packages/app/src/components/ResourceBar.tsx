import { useState } from 'react';
import { RESOURCES } from '@slow-matter/content';
import { planetEconomy, readAccount, resourcesAt, routeFuelPerHour } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatCompact, formatDuration, formatExact, formatNumber } from '../format';
import { content, t } from '../i18n';
import { AccountSheet } from './AccountSheet';
import { Icon } from './Icon';
import { planetName } from './reportText';

/** Stock against storage capacity and the hourly rate, per resource, plus the energy balance. */
export function ResourceBar() {
  const { state, planet } = useGame();
  const econ = planetEconomy(state, planet, content);
  const have = resourcesAt(planet, state.time);
  const shortage = econ.energyDemand > econ.energySupply;
  // A tap on a tile shows the exact stock, time to full, and what is protected: no hover on a phone.
  const [open, setOpen] = useState<string | null>(null);
  // Trade routes pay fuel per trip, not per hour: shown beside the rate as an average.
  const routeFuel = routeFuelPerHour(state, planet.id, content);
  // The detail of a tapped tile: one line under the tiles, so a tile never grows the top bar.
  const shown = RESOURCES.find((r) => r === open);
  const shownFull = shown !== undefined && have[shown] >= econ.capacity[shown];
  return (
    <>
      <dl
        className="resource-bar"
        aria-label={t('resourceBar.scope', { planet: planetName(state, planet.id) })}
      >
        {RESOURCES.map((r) => {
          const full = have[r] >= econ.capacity[r];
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
                  {formatNumber(have[r])}
                  <span className="capacity"> / {formatCompact(econ.capacity[r])}</span>
                </span>
                <span className="rate">
                  {econ.ratePerHour[r] >= 0 ? '+' : ''}
                  {formatNumber(econ.ratePerHour[r])}/h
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
        <div className={shortage ? 'full' : undefined}>
          <dt>
            <Icon name="resource/energy" label={t('resource.energy')} />
          </dt>
          <dd>
            <span className="amount">{formatNumber(econ.energySupply - econ.energyDemand)}</span>
            <span className="rate energy-rate">
              {shortage
                ? econ.storeCovering
                  ? t('energy.barCovered', { stored: formatCompact(econ.energyStored) })
                  : t('energy.barShortage', { percent: Math.floor(econ.energyFactorPermille / 10) })
                : `${formatNumber(econ.energySupply)} / ${formatNumber(econ.energyDemand)}`}
              {!shortage && econ.energyStorage > 0 && (
                <span className="stored">
                  {' '}
                  {t('energy.barStored', {
                    stored: formatCompact(econ.energyStored),
                    capacity: formatCompact(econ.energyStorage),
                  })}
                </span>
              )}
            </span>
          </dd>
        </div>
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
            <span className="amount">{formatNumber(readAccount(state).notes)}</span>
            <span className="rate">{t('notes.name')}</span>
          </dd>
        </div>
      </dl>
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
                    ((econ.capacity[shown] - have[shown]) * 3600) / econ.ratePerHour[shown],
                  ),
                })
              : t('resourceBar.notFilling')}{' '}
          · {t('resourceBar.protected', { amount: formatNumber(econ.protected[shown]) })}
        </p>
      )}
    </>
  );
}
