import { useEffect, useRef, useState } from 'react';
import { claimOf, planFleet, systemView, type GameState } from '@slow-matter/core';
import { SlotActions, SlotHints } from '../components/SlotInfo';
import { slotLabel } from '../components/slotLabel';
import { Icon } from '../components/Icon';
import { PlanetGlobe } from '../components/UnitImage';
import { useGame } from '../game/hooks';
import { content, t } from '../i18n';
import { formatDuration } from '../format';
import { planetName } from '../components/reportText';
import { hashFor } from './screens';
import { claimText } from '../components/claimText';

type Filter = 'all' | 'colonies' | 'unsurveyed' | 'yards' | 'sites';
const FILTERS: readonly Filter[] = ['all', 'colonies', 'unsurveyed', 'yards', 'sites'];

/** What the strip marks for one system, as the player knows it. */
function marksOf(state: GameState, system: number, homeSystem: number) {
  const view = systemView(state, system, content);
  const own = view.slots.filter((s) => s.planetId !== null && !s.occupiedBy).length;
  const yards = view.slots.flatMap((s) => (s.base && !s.base.destroyed ? [s.base.tier] : []));
  const house = view.discovered && view.slots.some((s) => s.houseColony !== null);
  const fleets = Object.values(state.fleets).some(
    (f) =>
      f.phase !== 'docked' &&
      (f.target.system === system || state.planets[f.origin]?.system === system),
  );
  const sites =
    view.discovered &&
    view.slots.some((s) => s.content.kind === 'planet' && !s.planetId && !s.houseColony && !s.base);
  return {
    view,
    home: system === homeSystem,
    colonies: own - (system === homeSystem ? 1 : 0),
    yards,
    house,
    fleets,
    sites,
    surveyed: view.discovered,
  };
}

function matches(m: ReturnType<typeof marksOf>, filter: Filter): boolean {
  switch (filter) {
    case 'all':
      return true;
    case 'colonies':
      return m.home || m.colonies > 0;
    case 'unsurveyed':
      return !m.surveyed;
    case 'yards':
      return m.yards.length > 0;
    case 'sites':
      return m.sites;
  }
}

/**
 * The Seam as one strip (USABILITY_PLAN.md 2.3): forty systems in five regions, with marks for
 * your worlds, yards and their tiers, holdings, unsurveyed systems, and fleets in flight. On a
 * phone it scrolls sideways and snaps per region.
 */
function SeamStrip({ selected, onPick }: { selected: number; onPick: (n: number) => void }) {
  const { state, homeworld } = useGame();
  const { planets } = content;
  const regions = planets.systems / planets.systemsPerRegion;
  return (
    <div className="seam">
      <div className="seam-strip" role="group" aria-label={t('seam.label')}>
        {Array.from({ length: regions }, (_, r) => (
          <div key={r} className="seam-region">
            <span className="seam-region-name">{t(`region.${String(r + 1)}.name`)}</span>
            <div className="seam-systems">
              {Array.from({ length: planets.systemsPerRegion }, (_, i) => {
                const n = r * planets.systemsPerRegion + i + 1;
                const m = marksOf(state, n, homeworld.system);
                const claim = claimOf(n, content);
                return (
                  <button
                    key={n}
                    type="button"
                    className={`seam-system ${m.surveyed ? 'surveyed' : 'unknown'} ${n === selected ? 'selected' : ''} claim-${claim.recognized ? 'recognized' : claim.house}`}
                    aria-pressed={n === selected}
                    aria-label={t('galaxy.system', { system: n })}
                    title={claimText(n)}
                    onClick={() => {
                      onPick(n);
                    }}
                  >
                    <span className="seam-number">{n}</span>
                    <span className="seam-marks">
                      {n === planets.exitSystem && (
                        <Icon name="action/travel" label={t('territory.exit')} />
                      )}
                      {m.home && <Icon name="nav/planet" label={t('seam.home')} />}
                      {m.colonies > 0 && <Icon name="mission/colonise" label={t('seam.colony')} />}
                      {m.yards.length > 0 && (
                        <span className="seam-yard" title={t('seam.yard')}>
                          <Icon name="ui/debris" label={t('seam.yard')} />
                          {m.yards.join(',')}
                        </span>
                      )}
                      {m.house && <Icon name="ui/tribute" label={t('seam.house')} />}
                      {m.fleets && <Icon name="nav/fleet" label={t('seam.fleet')} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="seam-legend hint">
        <Icon name="nav/planet" /> {t('seam.home')} · <Icon name="mission/colonise" />{' '}
        {t('seam.colony')} · <Icon name="ui/debris" /> {t('seam.yardTier')} ·{' '}
        <Icon name="ui/tribute" /> {t('seam.house')} · <Icon name="nav/fleet" /> {t('seam.fleet')} ·{' '}
        <Icon name="action/travel" /> {t('seam.exit')} · {t('seam.unknown')}
      </p>
      <p className="seam-legend hint seam-claims">
        <span className="claim-key claim-recognized">{t('territory.legend.recognized')}</span>
        {content.houses.houses
          .filter((h) => h.id !== content.houses.charterHouse)
          .map((h) => (
            <span key={h.id} className={`claim-key claim-${h.id}`}>
              {t(`house.${h.id}.name`)}
            </span>
          ))}
      </p>
    </div>
  );
}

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
              <span>{known ? slotLabel(s, state, system) : t('galaxy.unsurveyed')}</span>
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
  const [filter, setFilter] = useState<Filter>('all');
  const pick = (n: number) => {
    setSelected(n);
    window.setTimeout(() => {
      openRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }, 30);
  };
  // How long a probe takes from the active planet: the measure of distance on this map.
  const probeTime = (system: number) => {
    const plan = planFleet(state, content, planet, {
      mission: 'probe',
      target: { system, slot: 1 },
      ships: { probe: 1 },
      cargo: { metal: 0, crystal: 0, fuel: 0 },
      throttle: 100,
    });
    return plan.seconds;
  };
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
      <SeamStrip selected={selected} onPick={pick} />
      <div className="chips seam-filters">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            className={filter === f ? 'selected' : 'quiet'}
            aria-pressed={filter === f}
            onClick={() => {
              setFilter(f);
            }}
          >
            {t(`seam.filter.${f}`)}
          </button>
        ))}
      </div>
      {regions.map((region) => (
        <section
          key={region}
          hidden={
            !Array.from(
              { length: planets.systemsPerRegion },
              (_, i) => (region - 1) * planets.systemsPerRegion + i + 1,
            ).some((n) => n === selected || matches(marksOf(state, n, homeworld.system), filter))
          }
        >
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
              if (!open && !matches(marksOf(state, system, homeworld.system), filter)) return null;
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
                  {open && (
                    <>
                      <p className="hint travel-note">
                        {t('seam.probeTime', {
                          time: formatDuration(probeTime(system)),
                          planet: planetName(state, planet.id),
                        })}
                      </p>
                      <SystemDetail system={system} />
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
