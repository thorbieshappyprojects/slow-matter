import { useEffect, useRef, useState } from 'react';
import { systemView } from '@slow-matter/core';
import { SlotActions, SlotHints } from '../components/SlotInfo';
import { slotLabel } from '../components/slotLabel';
import { Icon } from '../components/Icon';
import { PlanetGlobe } from '../components/UnitImage';
import { useGame } from '../game/hooks';
import { content, t } from '../i18n';
import { hashFor } from './screens';

function SystemDetail({ system }: { system: number }) {
  const { state, homeworld } = useGame();
  const view = systemView(state, system, content);
  const contracts = state.traders.contracts.filter((c) => c.target.system === system);
  // Only slots with something in them: an empty orbit is not worth a line.
  const shown = view.slots.filter(
    (s) =>
      s.content.kind === 'planet' ||
      s.planetId !== null ||
      s.base !== null ||
      s.houseColony !== null ||
      s.debris !== null ||
      s.intel !== null ||
      contracts.some((c) => c.target.slot === s.slot),
  );

  if (!view.discovered && shown.length === 0) {
    // Nothing known yet: one line with the way to find out.
    return (
      <ol className="slots">
        <li>
          <span className="globe empty-slot" />
          <div className="slot-body">
            <span>{t('galaxy.unsurveyed')}</span>
          </div>
          <a
            className="button quiet"
            href={hashFor('fleet', { mission: 'probe', system, slot: 1 })}
          >
            {t('galaxy.probe')}
          </a>
        </li>
      </ol>
    );
  }
  if (shown.length === 0) return <p className="empty">{t('galaxy.noPlanets')}</p>;

  return (
    <ol className="slots">
      {shown.map((s) => {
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
              <SlotHints system={system} s={s} />
            </div>
            <SlotActions system={system} s={s} discovered={view.discovered} />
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
          <h2 className="section-title">
            {t('galaxy.region', { region, name: t(`region.${String(region)}.name`) })}
          </h2>
          <ul className="systems">
            {Array.from(
              { length: planets.systemsPerRegion },
              (_, i) => (region - 1) * planets.systemsPerRegion + i + 1,
            ).map((system) => {
              const view = systemView(state, system, content);
              const planetCount = view.slots.filter((s) => s.content.kind === 'planet').length;
              const yards = view.slots.flatMap((s) =>
                s.base && !s.base.destroyed ? [s.base.tier] : [],
              );
              const bases = yards.length;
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
                            tiers: yards.join(', '),
                          })
                        : t('galaxy.unsurveyed')}
                    </span>
                    {bases > 0 && <Icon name="ui/debris" label={t('galaxy.yardMark')} />}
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
