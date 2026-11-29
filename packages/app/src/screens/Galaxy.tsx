import { useEffect, useRef, useState } from 'react';
import { systemView, type GameState, type SlotView } from '@slow-matter/core';
import { houseName, planetName } from '../components/reportText';
import { Icon } from '../components/Icon';
import { PlanetGlobe } from '../components/UnitImage';
import { useGame } from '../game/hooks';
import { formatAmounts, formatClock, formatNumber } from '../format';
import { content, t } from '../i18n';
import { hashFor } from './screens';

function slotLabel(slot: SlotView, state: GameState): string {
  if (slot.planetId && slot.occupiedBy)
    return t('galaxy.occupied', {
      planet: planetName(state, slot.planetId),
      house: houseName(slot.occupiedBy),
    });
  if (slot.planetId) return planetName(state, slot.planetId);
  if (slot.houseColony)
    return t('galaxy.houseColony', {
      house: houseName(slot.houseColony.house),
      level: slot.houseColony.level,
    });
  if (slot.base)
    return slot.base.destroyed
      ? t('galaxy.baseDestroyed')
      : t('galaxy.base', { tier: slot.base.tier });
  if (slot.content.kind === 'planet') {
    const trait = slot.content.trait ? ` · ${t(`trait.${slot.content.trait}.name`)}` : '';
    return `${t('galaxy.planet', { fields: formatNumber(slot.content.fields) })}${trait}`;
  }
  return t('galaxy.empty');
}

function SystemDetail({ system }: { system: number }) {
  const { state, homeworld, planet, store } = useGame();
  const view = systemView(state, system, content);
  const contracts = state.traders.contracts.filter((c) => c.target.system === system);
  const link = (mission: string, slot: number) => hashFor('fleet', { mission, system, slot });

  return (
    <ol className="slots">
      {view.slots.map((s) => {
        const known = view.discovered || s.planetId !== null;
        return (
          <li
            key={s.slot}
            className={
              (s.base && !s.base.destroyed) || s.houseColony || s.occupiedBy
                ? 'pirate'
                : s.planetId
                  ? 'own'
                  : undefined
            }
          >
            <span className="slot-number">{s.slot}</span>
            {s.content.kind === 'planet' || s.planetId ? (
              <PlanetGlobe slot={s.slot} homeworld={s.planetId === homeworld.id} />
            ) : (
              <span className="globe empty-slot" />
            )}
            <div className="slot-body">
              <span>{known ? slotLabel(s, state) : t('galaxy.unsurveyed')}</span>
              {s.debris && (
                <span className="hint">
                  {t('galaxy.debris', { debris: formatAmounts(s.debris) })}
                </span>
              )}
              {s.intel && (
                <span className="hint">
                  {t('galaxy.intel', { time: formatClock(s.intel.time) })}
                </span>
              )}
              {contracts
                .filter((c) => c.target.slot === s.slot)
                .map((c) => (
                  <span key={c.id} className="hint">
                    {t('galaxy.contract', {
                      amount: formatNumber(c.amount),
                      resource: t(`resource.${c.resource}`).toLowerCase(),
                    })}
                  </span>
                ))}
            </div>
            <div className="slot-actions">
              {s.planetId && s.planetId !== planet.id && !s.occupiedBy && (
                <button
                  type="button"
                  className="quiet"
                  onClick={() => {
                    if (s.planetId) store.selectPlanet(s.planetId);
                  }}
                >
                  {t('galaxy.select')}
                </button>
              )}
              {s.planetId === null &&
                view.discovered &&
                s.content.kind === 'planet' &&
                !s.base &&
                !s.houseColony && (
                  <a className="button quiet" href={link('colonise', s.slot)}>
                    {t('galaxy.colonise')}
                  </a>
                )}
              {contracts.some((c) => c.target.slot === s.slot) && (
                <a className="button quiet" href={link('deliver', s.slot)}>
                  {t('galaxy.deliver')}
                </a>
              )}
              {s.planetId === null && (
                <a className="button quiet" href={link('probe', s.slot)}>
                  {t('galaxy.probe')}
                </a>
              )}
              {(s.houseColony ?? s.occupiedBy) && (
                <a className="button quiet" href={link('occupy', s.slot)}>
                  {t(s.occupiedBy ? 'galaxy.retake' : 'galaxy.occupy')}
                </a>
              )}
              {s.houseColony && (
                <a className="button quiet" href={link('raid', s.slot)}>
                  {t('galaxy.raid')}
                </a>
              )}
              {s.occupiedBy && (
                <a className="button quiet" href={link('probe', s.slot)}>
                  {t('galaxy.probe')}
                </a>
              )}
              {s.base && !s.base.destroyed && (
                <a className="button quiet" href={link('raid', s.slot)}>
                  {t('galaxy.raid')}
                </a>
              )}
              {s.debris && (
                <a className="button quiet" href={link('salvage', s.slot)}>
                  {t('galaxy.salvage')}
                </a>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function Galaxy({ params }: { params: URLSearchParams }) {
  const { state, homeworld, planet } = useGame();
  const { planets } = content;
  const requested = Number(params.get('system'));
  const [selected, setSelected] = useState(
    Number.isInteger(requested) && requested >= 1 && requested <= planets.systems
      ? requested
      : planet.system,
  );
  const openRef = useRef<HTMLLIElement>(null);
  // Bring the selected system into view when the screen opens.
  useEffect(() => {
    openRef.current?.scrollIntoView({ block: 'start' });
    window.scrollBy(0, -(document.querySelector('.top')?.clientHeight ?? 0) - 12);
  }, []);
  const regions = Array.from(
    { length: planets.systems / planets.systemsPerRegion },
    (_, i) => i + 1,
  );

  return (
    <div className="screen">
      <header className="screen-header">
        <h2>{t('galaxy.title')}</h2>
      </header>
      {regions.map((region) => (
        <section key={region}>
          <h2 className="section-title">{t('galaxy.region', { region })}</h2>
          <ul className="systems">
            {Array.from(
              { length: planets.systemsPerRegion },
              (_, i) => (region - 1) * planets.systemsPerRegion + i + 1,
            ).map((system) => {
              const view = systemView(state, system, content);
              const planetCount = view.slots.filter((s) => s.content.kind === 'planet').length;
              const bases = view.slots.filter((s) => s.base && !s.base.destroyed).length;
              const own = view.slots.some(
                (s) => s.planetId !== null && s.planetId !== homeworld.id,
              );
              const home = system === homeworld.system;
              const open = system === selected;
              return (
                <li
                  key={system}
                  className={open ? 'open' : undefined}
                  ref={open ? openRef : undefined}
                >
                  <button
                    type="button"
                    className="system-row"
                    aria-expanded={open}
                    onClick={() => {
                      setSelected(open ? 0 : system);
                    }}
                  >
                    <span className="system-name">{t('galaxy.system', { system })}</span>
                    {home && <span className="tag">{t('galaxy.home')}</span>}
                    {own && <span className="tag">{t('galaxy.colonyTag')}</span>}
                    <span className="hint">
                      {view.discovered
                        ? t(bases > 0 ? 'galaxy.summaryBases' : 'galaxy.summary', {
                            planets: planetCount,
                            bases,
                          })
                        : t('galaxy.unsurveyed')}
                    </span>
                    {bases > 0 && <Icon name="ui/hostile_incoming" />}
                  </button>
                  {open && <SystemDetail system={system} />}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
