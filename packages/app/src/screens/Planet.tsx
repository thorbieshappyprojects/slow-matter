import { useCompactView } from '../components/CompactView';
import { CollectionCost } from '../components/CollectionCost';
import { useState } from 'react';
import type { Building } from '@slow-matter/content';
import { RESOURCES } from '@slow-matter/content';
import {
  colonyLimit,
  buildOptions,
  buildingOutcome,
  disassemblyPlan,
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
import { dependencyText, waitText } from '../components/waitText';
import { Queue } from '../components/Queue';
import { PlanetTitle } from '../components/RenamePlanet';
import { useGame } from '../game/hooks';
import { formatAmounts, formatDuration, formatNumber } from '../format';
import { buildingName, content, t } from '../i18n';
import { PlanetProduction } from '../components/PlanetProduction';
import { PaymentLine } from '../components/PaymentLine';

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

/**
 * What the next level changes, now against next (USABILITY_PLAN.md 1.4). The figures come from
 * core; this only picks the lines that apply and words them.
 */
function Outcome({ building }: { building: string }) {
  const { state, planet } = useGame();
  const o = buildingOutcome(state, planet, building, content);
  const lines: string[] = [];
  const produced = RESOURCES.filter((r) => o.rateAfter[r] > o.rateBefore[r]);
  const fallen = RESOURCES.filter((r) => o.rateAfter[r] < o.rateBefore[r]);
  // Energy buildings: their outcome is the energy line, not the output they restore.
  const supplies = content.buildingsById[building]?.effects.some(
    (e) => e.type === 'suppliesEnergy' || e.type === 'fusion',
  );
  if (produced.length > 0 && !supplies) {
    lines.push(
      produced
        .map((r) =>
          t('outcome.rate', {
            resource: t(`resource.${r}`),
            now: formatNumber(o.rateBefore[r]),
            next: formatNumber(o.rateAfter[r]),
          }),
        )
        .join(' '),
    );
  }
  if (produced.length > 0 && !supplies && fallen.length > 0) {
    lines.push(
      t('outcome.othersFall', {
        amounts: formatAmounts(
          Object.fromEntries(fallen.map((r) => [r, o.rateBefore[r] - o.rateAfter[r]])),
        ),
      }),
    );
  }
  if (produced.length > 0 || fallen.length > 0 || supplies) {
    lines.push(
      o.energyFactorAfter < 1000
        ? t('outcome.energyShort', {
            balance: signedNumber(o.energyBalanceAfter),
            percent: Math.floor(o.energyFactorAfter / 10),
          })
        : t('outcome.energy', { balance: signedNumber(o.energyBalanceAfter) }),
    );
  }
  if (supplies && o.energyFactorBefore < 1000) {
    const restored = Object.fromEntries(
      RESOURCES.map((r) => [r, Math.max(0, o.rateAfter[r] - o.rateBefore[r])]),
    );
    if (RESOURCES.some((r) => (restored[r] ?? 0) > 0))
      lines.push(t('outcome.restores', { amounts: formatAmounts(restored) }));
  }
  if (produced.length > 0 && !supplies) {
    lines.push(
      o.paybackHours === null
        ? t('outcome.noPayback')
        : t('outcome.payback', { time: formatDuration(o.paybackHours * 3600) }),
    );
  }
  for (const r of RESOURCES) {
    if (o.capacityAfter[r] === o.capacityBefore[r]) continue;
    const hours = (cap: number) =>
      o.rateAfter[r] > 0 ? formatDuration((cap * 3600) / o.rateAfter[r]) : null;
    const now = hours(o.capacityBefore[r]);
    const next = hours(o.capacityAfter[r]);
    lines.push(
      now && next
        ? t('outcome.holdsFor', {
            now: formatNumber(o.capacityBefore[r]),
            next: formatNumber(o.capacityAfter[r]),
            nowTime: now,
            nextTime: next,
          })
        : t('outcome.holds', {
            now: formatNumber(o.capacityBefore[r]),
            next: formatNumber(o.capacityAfter[r]),
          }),
    );
  }
  if (
    o.protectedAfter.metal !== o.protectedBefore.metal &&
    o.capacityAfter.metal === o.capacityBefore.metal
  )
    lines.push(
      t('outcome.protects', {
        now: formatNumber(o.protectedBefore.metal),
        next: formatNumber(o.protectedAfter.metal),
      }),
    );
  if (building === 'shipyard') {
    const level = planet.buildings.shipyard ?? 0;
    const step = content.economy.cargoArea.perShipyardLevel;
    lines.push(
      t('outcome.cargoArea', {
        now: formatNumber(level * step),
        next: formatNumber((level + 1) * step),
      }),
    );
  }
  if (o.fasterPercent > 0)
    lines.push(t(`outcome.faster.${building}`, { percent: o.fasterPercent }));
  lines.push(t('outcome.fields', { left: formatNumber(Math.max(0, o.fieldsLeftAfter)) }));
  return (
    <ul className="outcome">
      {lines.map((l) => (
        <li key={l}>{l}</li>
      ))}
    </ul>
  );
}

const signedNumber = (n: number) =>
  n > 0 ? `+${formatNumber(n)}` : n < 0 ? `−${formatNumber(-n)}` : '±0';

/**
 * What the next level of a building opens: units, buildings, and (for the lab) research that need
 * exactly that level, each with the research it still lacks. Answers "why build level 1 at all".
 */
function Opens({ building, level }: { building: string; level: number }) {
  const { state } = useGame();
  const missing = (research: Readonly<Record<string, number>>) =>
    Object.entries(research)
      .filter(([id, l]) => (state.research.levels[id] ?? 0) < l)
      .map(([id, l]) => `${t(`research.${id}.name`)} ${String(l)}`);
  const entry = (name: string, research: Readonly<Record<string, number>>) => {
    const lacks = missing(research);
    return lacks.length > 0 ? t('planet.opensNeeds', { name, list: lacks.join(', ') }) : name;
  };
  const units = [...content.ships, ...content.defences]
    .filter((u) => u.requires.buildings[building] === level)
    .map((u) => entry(t(`unit.${u.id}.name`), u.requires.research));
  const buildings = content.buildings
    .filter((b) => b.requires.buildings[building] === level)
    .map((b) => entry(buildingName(b.id), b.requires.research));
  // For the lab: fields, or grades of a field, that need exactly this lab level.
  const research =
    building === 'researchLab'
      ? content.research.flatMap((r) =>
          r.levels
            ? r.levels.flatMap((l, i) =>
                l.requires.labLevel === level && r.levels?.[i - 1]?.requires.labLevel !== level
                  ? [entry(`${t(`research.${r.id}.name`)} ${String(i + 1)}`, l.requires.research)]
                  : [],
              )
            : r.requires.labLevel === level
              ? [entry(t(`research.${r.id}.name`), r.requires.research)]
              : [],
        )
      : [];
  const all = [...units, ...buildings, ...research];
  if (all.length === 0) return null;
  return <p className="hint">{t('planet.opens', { level, list: all.join('; ') })}</p>;
}

function Disassemble({ building, level }: { building: string; level: number }) {
  const { state, planet, store } = useGame();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<CommandErrorCode | null>(null);
  const name = buildingName(building);
  if (!open)
    return (
      <button
        type="button"
        className="quiet"
        aria-label={t('planet.disassembleLabel', { building: name, level })}
        onClick={() => {
          setOpen(true);
        }}
      >
        {t('planet.disassemble')}
      </button>
    );

  const plan = disassemblyPlan(state, planet, building, content);
  if (!plan) return null;
  const reason = plan.blocker ?? error;
  return (
    <div
      className="disassembly"
      role="group"
      aria-label={t('planet.disassembleLabel', { building: name, level })}
    >
      <strong>
        {t(level === 1 ? 'planet.disassembleRemove' : 'planet.disassembleLower', {
          building: name,
          level,
          next: level - 1,
        })}
      </strong>
      <p>
        {t('planet.disassembleFee', { fee: formatAmounts(plan.fee), percent: plan.feePercent })}
      </p>
      <p>
        {plan.recoveryPercent === 0
          ? t('planet.disassembleNone')
          : t('planet.disassembleRecovery', {
              amount: formatAmounts(plan.recovery),
              percent: plan.recoveryPercent,
            })}
      </p>
      {plan.freeFields >= 0 && (
        <p className="hint">{t('planet.disassembleFields', { free: plan.freeFields })}</p>
      )}
      {plan.chargeLost > 0 && (
        <p className="warning">
          {t('planet.disassembleCharge', { amount: formatNumber(plan.chargeLost) })}
        </p>
      )}
      {reason && (
        <p role="alert" className="warning">
          {t(`error.${reason}`)}
        </p>
      )}
      <div className="actions">
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setError(null);
          }}
        >
          {t('queue.keep')}
        </button>
        <button
          type="button"
          className="danger"
          disabled={plan.blocker !== null}
          onClick={() => {
            const result = store.dispatch({
              type: 'disassembleBuilding',
              planetId: planet.id,
              building,
              level,
            });
            setError(result);
            if (!result) setOpen(false);
          }}
        >
          {t('planet.disassembleConfirm')}
        </button>
      </div>
    </div>
  );
}

function BuildingCard({
  option,
  onBuild,
  compact,
}: {
  compact: boolean;
  option: BuildOption;
  onBuild: (id: string) => void;
}) {
  const { state, planet } = useGame();
  const building = content.buildingsById[option.building];
  if (!building) return null;
  const queued = option.nextLevel - option.level - 1;
  const blocked = blockerText(state, planet, option, building);
  const showDetails =
    !compact ||
    !!dependencyText(state, planet, { building: option.building, level: option.nextLevel });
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
        {showDetails && (
          <>
            <p className="description">{t(`building.${building.id}.description`)}</p>
            {!locked && option.blocker !== 'maxLevel' && <Outcome building={building.id} />}
            {option.blocker !== 'maxLevel' && (
              <Opens building={building.id} level={option.nextLevel} />
            )}
          </>
        )}
        {option.blocker !== 'maxLevel' && (
          <div className="building-meta">
            <Cost cost={option.cost} have={resourcesAt(planet, state.time)} />
            <EnergyChange drawn={option.energyDrawn} supplied={option.energySupplied} />
            <FuelBurn burned={option.fuelBurned} />
            <span className="duration">
              <Icon name="ui/timer" />
              {formatDuration(option.seconds)}
            </span>
          </div>
        )}
        {blocked === null ? (
          <>
            <CollectionCost cost={option.cost} />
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
                {dependencyText(state, planet, {
                  building: option.building,
                  level: option.nextLevel,
                }) ?? waitText(planet, option.cost, state.time, option.behindUnpaid)}
              </p>
            )}
          </>
        ) : (
          <p className="blocked">
            {locked && <Icon name="ui/locked" />}
            {blocked}
          </p>
        )}
        {option.level > 0 && !planet.occupation && (
          <Disassemble
            key={`${planet.id}-${String(option.level)}`}
            building={building.id}
            level={option.level}
          />
        )}
      </div>
    </li>
  );
}

/** A House planet kept as taken: what that means, and the way to make it an outpost. */
function Holding({ house }: { house: string }) {
  const { state, planet, store } = useGame();
  const [error, setError] = useState<CommandErrorCode | null>(null);
  const limit = colonyLimit(state, content);
  const used = limit.colonies + limit.underway;
  const free = used < limit.allowed;
  const name = t(`house.${house}.name`);
  return (
    <section className="panel holding">
      <h2 className="section-title">{t('planet.holding.title', { house: name })}</h2>
      <p>{t('planet.holding.body', { house: name })}</p>
      <p className="hint">
        {free
          ? t('planet.holding.developHint', { used, allowed: limit.allowed })
          : t('planet.holding.full', { allowed: limit.allowed })}
      </p>
      <div className="actions">
        <button
          type="button"
          disabled={!free}
          onClick={() => {
            setError(store.dispatch({ type: 'developHolding', planetId: planet.id }));
          }}
        >
          {t('planet.holding.develop')}
        </button>
      </div>
      {error && (
        <p className="notice" role="alert">
          {t(`error.${error}`)}
        </p>
      )}
    </section>
  );
}

export function Planet() {
  const { compact, toggle } = useCompactView();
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
        <div className="catalogue-title">
          <PlanetTitle />
          {!planet.holding && toggle}
        </div>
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

      {planet.holding ? (
        <Holding house={planet.holding} />
      ) : (
        <section>
          <Queue />
          <PaymentLine />
        </section>
      )}

      <PlanetProduction />

      {error && (
        <p className="notice" role="alert">
          {t(`error.${error}`)}
        </p>
      )}

      {!planet.holding &&
        CATEGORIES.map((category) => (
          <section key={category}>
            <h2 className="section-title">{t(`category.${category}`)}</h2>
            <ul className="buildings">
              {options
                .filter((o) => content.buildingsById[o.building]?.category === category)
                .map((o) => (
                  <BuildingCard key={o.building} option={o} compact={compact} onBuild={build} />
                ))}
            </ul>
          </section>
        ))}
    </div>
  );
}
