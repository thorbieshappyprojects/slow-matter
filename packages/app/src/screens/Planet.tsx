import { useState } from 'react';
import type { Building } from '@slow-matter/content';
import {
  buildOptions,
  planetEconomy,
  resourcesAt,
  type BuildOption,
  type CommandErrorCode,
  type GameState,
  type Planet as PlanetState,
} from '@slow-matter/core';
import { BuildingImage } from '../components/BuildingImage';
import { Cost } from '../components/Cost';
import { Icon } from '../components/Icon';
import { waitText } from '../components/waitText';
import { Queue } from '../components/Queue';
import { PlanetTitle } from '../components/RenamePlanet';
import { useGame } from '../game/hooks';
import { formatDuration, formatNumber } from '../format';
import { buildingName, content, t } from '../i18n';

const CATEGORIES = ['economy', 'industry', 'colony'] as const;

function requirementText(state: GameState, planet: PlanetState, building: Building): string {
  const unmet = [
    ...Object.entries(building.requires.buildings)
      .filter(([id, level]) => (planet.buildings[id] ?? 0) < level)
      .map(([id, level]) => `${buildingName(id)} ${String(level)}`),
    ...Object.entries(building.requires.research)
      .filter(([id, level]) => (state.research.levels[id] ?? 0) < level)
      .map(([id, level]) => `${t(`research.${id}.name`)} ${String(level)}`),
  ];
  return t('planet.requires', { list: unmet.join(', ') });
}

/** Why the option cannot be built, in words, or null if it can. */
function blockerText(
  state: GameState,
  planet: PlanetState,
  option: BuildOption,
  building: Building,
): string | null {
  const blocker: CommandErrorCode | null = option.blocker;
  if (blocker === null) return null;
  if (blocker === 'requirementsNotMet') return requirementText(state, planet, building);
  return t(`error.${blocker}`);
}

/** What the next level adds to the planet's energy balance. */
function EnergyChange({ drawn, supplied }: { drawn: number; supplied: number }) {
  if (drawn === 0 && supplied === 0) return null;
  const draws = drawn > 0;
  return (
    <span
      className={`energy-change ${draws ? 'draws' : 'supplies'}`}
      title={t(draws ? 'planet.energyDrawnTitle' : 'planet.energySuppliedTitle')}
    >
      <Icon name="resource/energy" label={t('resource.energy')} />
      {draws
        ? t('planet.energyDrawn', { amount: formatNumber(drawn) })
        : t('planet.energySupplied', { amount: formatNumber(supplied) })}
    </span>
  );
}

/** What the next level adds to the fuel the planet burns, for Fusion Plants. */
function FuelBurn({ burned }: { burned: number }) {
  if (burned <= 0) return null;
  return (
    <span className="energy-change draws" title={t('planet.fuelBurnedTitle')}>
      <Icon name="resource/fuel" label={t('resource.fuel')} />
      {t('planet.fuelBurned', { amount: formatNumber(burned) })}
    </span>
  );
}

function BuildingCard({ option, onBuild }: { option: BuildOption; onBuild: (id: string) => void }) {
  const { state, planet } = useGame();
  const building = content.buildingsById[option.building];
  if (!building) return null;
  const queued = option.nextLevel - option.level - 1;
  const blocked = blockerText(state, planet, option, building);
  const locked = option.blocker === 'requirementsNotMet';

  return (
    <li className={`building ${locked ? 'locked' : ''}`}>
      <BuildingImage id={building.id} className="thumb" />
      <div className="building-body">
        <div className="building-title">
          <h3>{buildingName(building.id)}</h3>
          <span className="level">
            {t('planet.level', { level: option.level })}
            {queued > 0 && <span className="queued"> {t('planet.queued', { count: queued })}</span>}
          </span>
        </div>
        <p className="description">{t(`building.${building.id}.description`)}</p>
        <div className="building-meta">
          <Cost cost={option.cost} have={resourcesAt(planet, state.time)} />
          <EnergyChange drawn={option.energyDrawn} supplied={option.energySupplied} />
          <FuelBurn burned={option.fuelBurned} />
          <span className="duration">
            <Icon name="ui/timer" />
            {formatDuration(option.seconds)}
          </span>
        </div>
        {blocked === null ? (
          <>
            <button
              type="button"
              className={option.affordable ? 'primary' : undefined}
              onClick={() => {
                onBuild(building.id);
              }}
            >
              <Icon name={option.affordable ? 'ui/confirm' : 'ui/queue'} />
              {t(option.affordable ? 'planet.build' : 'planet.queueUnpaid', {
                level: option.nextLevel,
              })}
            </button>
            {!option.affordable && (
              <p className="hint">
                {waitText(planet, option.cost, state.time, option.behindUnpaid)}
              </p>
            )}
          </>
        ) : (
          <p className="blocked">
            {locked && <Icon name="ui/locked" />}
            {blocked}
          </p>
        )}
      </div>
    </li>
  );
}

export function Planet() {
  const { state, planet, store } = useGame();
  const [error, setError] = useState<CommandErrorCode | null>(null);
  const econ = planetEconomy(state, planet, content);
  const options = buildOptions(state, planet, content);
  const build = (id: string) => {
    setError(store.dispatch({ type: 'queueBuilding', planetId: planet.id, building: id }));
  };

  return (
    <div className="screen">
      <header className="screen-header">
        <PlanetTitle />
        <p className="stats">
          <span>
            <Icon name="ui/fields" />
            {t('planet.fields')} {econ.fieldsUsed} / {econ.fieldsTotal}
          </span>
          <span>
            <Icon name="ui/queue" />
            {t('planet.queue')} {planet.queue.length} / {econ.queueSlots}
          </span>
        </p>
      </header>

      <section>
        <Queue />
      </section>

      {error && (
        <p className="notice" role="alert">
          {t(`error.${error}`)}
        </p>
      )}

      {CATEGORIES.map((category) => (
        <section key={category}>
          <h2 className="section-title">{t(`category.${category}`)}</h2>
          <ul className="buildings">
            {options
              .filter((o) => content.buildingsById[o.building]?.category === category)
              .map((o) => (
                <BuildingCard key={o.building} option={o} onBuild={build} />
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
