import { useCompactView } from '../components/CompactView';
import { CollectionCost } from '../components/CollectionCost';
import { BreakConsequence } from '../components/EarthPassage';
import { useState } from 'react';
import { RESOURCES, type Defence, type Ship } from '@slow-matter/content';
import {
  orderPaysNow,
  resourcesAt,
  unitOptions,
  workSeconds,
  type CommandErrorCode,
  type UnitOption,
  unitMatchups,
} from '@slow-matter/core';
import { Cost } from '../components/Cost';
import { Icon } from '../components/Icon';
import { outpostGuide } from '../components/outpostGuide';
import { ShipyardQueue } from '../components/ShipyardQueue';
import { UnitImage } from '../components/UnitImage';
import { waitText } from '../components/waitText';
import { useGame } from '../game/hooks';
import { formatAmounts, formatDuration, formatNumber } from '../format';
import { buildingName, content, t, unitName } from '../i18n';
import { NumberInput } from '../components/NumberInput';
import { DefenceStatus } from '../components/DefenceStatus';
import { PaymentLine } from '../components/PaymentLine';

/**
 * What a unit is for, in words (USABILITY_PLAN.md 2.6): its class and bonus, and what it beats and
 * loses to at equal value, from the matchup tables in content.
 */
function Role({ unit }: { unit: Ship | Defence }) {
  const cls = 'class' in unit ? unit.class : 'structure';
  const bonus = Object.entries(unit.bonus)
    .map(([c, f]) =>
      t('shipyard.bonusWords', { factor: String(f.num / f.den), class: t(`class.${c}`) }),
    )
    .join(' ');
  const m = unitMatchups(unit.id, content);
  const names = (ids: string[]) => ids.map((id) => unitName(id, 2)).join(', ');
  const ship = 'speed' in unit;
  return (
    <div className="unit-role">
      <p className="hint">
        {t('shipyard.classWords', { class: t(`class.${cls}`) })} {bonus}
      </p>
      {m.strong.length > 0 && (
        <p className="hint">
          {t(ship ? 'shipyard.beats' : 'shipyard.holds', { units: names(m.strong) })}
        </p>
      )}
      {m.weak.length > 0 && (
        <p className="hint">
          {t(ship ? 'shipyard.losesTo' : 'shipyard.fallsTo', { units: names(m.weak) })}
        </p>
      )}
    </div>
  );
}

function Stats({ unit }: { unit: Ship | Defence }) {
  const ship = 'speed' in unit ? unit : null;
  return (
    <ul className="unit-stats">
      <li title={t('stat.heatOutput')}>
        <Icon name="ui/heat_output" />
        <span className="stat-label">{t('stat.heatOutput')}</span>
        {formatNumber(unit.heatOutput)}
      </li>
      <li title={t(ship ? 'stat.heatCapacity' : 'stat.structure')}>
        <Icon name="ui/heat_capacity" />
        <span className="stat-label">{t(ship ? 'stat.heatCapacity' : 'stat.structure')}</span>
        {formatNumber(unit.heatCapacity)}
      </li>
      <li title={t('stat.cooling')}>
        <Icon name="ui/cooling" />
        <span className="stat-label">{t('stat.cooling')}</span>
        {formatNumber(unit.cooling)}
      </li>
      {ship && (
        <>
          <li title={t('stat.speed')}>
            <Icon name="ui/speed" />
            <span className="stat-label">{t('stat.speed')}</span>
            {formatNumber(ship.speed)}
          </li>
          {ship.cargo > 0 && (
            <li title={t('stat.cargo')}>
              <Icon name="ui/cargo" />
              <span className="stat-label">{t('stat.cargo')}</span>
              {formatNumber(ship.cargo)}
            </li>
          )}
        </>
      )}
      {Object.entries(unit.bonus).map(([cls, factor]) => (
        <li key={cls} className="bonus">
          {t('stat.bonus', { factor: String(factor.num / factor.den), class: t(`class.${cls}`) })}
        </li>
      ))}
      {!unit.armed && <li className="tag">{t('shipyard.unarmed')}</li>}
    </ul>
  );
}

function requirementText(
  option: UnitOption,
  unit: Ship | Defence,
  planetBuildings: Record<string, number>,
  research: Record<string, number>,
) {
  if (option.blocker !== 'requirementsNotMet')
    return t(`error.${option.blocker ?? 'invalidCount'}`);
  const unmet = [
    ...Object.entries(unit.requires.buildings)
      .filter(([id, l]) => (planetBuildings[id] ?? 0) < l)
      .map(([id, l]) => `${buildingName(id)} ${String(l)}`),
    ...Object.entries(unit.requires.research)
      .filter(([id, l]) => (research[id] ?? 0) < l)
      .map(([id, l]) => `${t(`research.${id}.name`)} ${String(l)}`),
  ];
  return t('planet.requires', { list: unmet.join(', ') });
}

function OutpostPlan() {
  const { state, planet } = useGame();
  const guide = outpostGuide(state, planet);
  if (!guide) return null;
  return (
    <div className="hint outpost-plan">
      <p>
        {guide.href === '#shipyard' ? guide.need : <a href={guide.href}>{guide.need}</a>}{' '}
        {guide.funds}
      </p>
      {guide.payment && (
        <p>
          {guide.payerHref === '#shipyard' ? (
            guide.payment
          ) : (
            <a href={guide.payerHref}>{guide.payment}</a>
          )}
        </p>
      )}
      {guide.advice && <p>{guide.advice}</p>}
    </div>
  );
}

function UnitCard({
  compact,
  option,
  onOrder,
}: {
  compact: boolean;
  option: UnitOption;
  onOrder: (unit: string, count: number, confirmed: boolean) => void;
}) {
  const { state, planet } = useGame();
  const [count, setCount] = useState(1);
  const [confirmed, setConfirmed] = useState(false);
  const breaks = option.unit === 'flagship' && state.charter.standing !== 'broken';
  const unit =
    option.kind === 'ship' ? content.shipsById[option.unit] : content.defencesById[option.unit];
  if (!unit) return null;
  const locked = option.blocker === 'requirementsNotMet' || option.blocker === 'limitReached';
  const limit =
    'perPlanet' in unit && unit.perPlanet !== undefined
      ? t('shipyard.perPlanet', { count: unit.perPlanet })
      : 'perEmpire' in unit && unit.perEmpire !== undefined
        ? t('shipyard.perEmpire', { count: unit.perEmpire })
        : null;
  const cost = {
    metal: unit.cost.metal * count,
    crystal: unit.cost.crystal * count,
    fuel: unit.cost.fuel * count,
  };
  const affordable = orderPaysNow(state, planet, option.unit, count, content);
  return (
    <li className={`building unit ${locked ? 'locked' : ''}`}>
      <UnitImage id={option.unit} className="thumb wide" />
      <div className="building-body">
        <div className="building-title">
          <h3>{t(`unit.${option.unit}.name`)}</h3>
          <span className="level">
            {t('shipyard.here', { count: formatNumber(option.have) })}
            {option.onOrder > 0 && (
              <span className="queued">
                {' '}
                {t('shipyard.onOrder', { count: formatNumber(option.onOrder) })}
              </span>
            )}
          </span>
        </div>
        {!compact && (
          <>
            <p className="description">{t(`unit.${option.unit}.description`)}</p>
            {option.unit === 'colonyShip' && <OutpostPlan />}
            <Role unit={unit} />
          </>
        )}
        <details className="unit-figures">
          <summary>{t('shipyard.figures')}</summary>
          <Stats unit={unit} />
        </details>
        <div className="building-meta">
          <Cost cost={cost} have={resourcesAt(planet, state.time)} />
          <span className="duration">
            <Icon name="ui/timer" />
            {count > 1
              ? t('shipyard.total', {
                  total: formatDuration(
                    workSeconds(option.baseSeconds * count, option.workRatePermille),
                  ),
                  each: formatDuration(option.seconds),
                })
              : t('shipyard.perUnit', { time: formatDuration(option.seconds) })}
          </span>
          {limit && <span className="duration">{limit}</span>}
        </div>
        {!compact && option.blocker === null && affordable && (
          <p className="hint">
            {t('shipyard.leftAfter', {
              amounts: formatAmounts(
                Object.fromEntries(
                  RESOURCES.map((r) => [r, resourcesAt(planet, state.time)[r] - cost[r]]),
                ),
              ),
            })}
          </p>
        )}
        {option.blocker === null ? (
          <>
            <CollectionCost cost={cost} />
            {breaks && (
              <div className="impound-notice">
                <p>{t('flagship.trigger')}</p>
                <BreakConsequence />
                <label>
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => {
                      setConfirmed(e.target.checked);
                    }}
                  />{' '}
                  {t('flagship.confirm')}
                </label>
              </div>
            )}
            <div className="order-row">
              <label className="quantity">
                <span className="visually-hidden">{t('shipyard.quantity')}</span>
                <NumberInput min={1} value={count} onValue={setCount} />
              </label>
              <button
                type="button"
                className="quiet"
                disabled={option.max < 1}
                onClick={() => {
                  setCount(Math.max(1, option.max));
                }}
              >
                {t('shipyard.max')}
              </button>
              <button
                type="button"
                className={affordable ? 'primary' : undefined}
                disabled={
                  (breaks && !confirmed) || (option.allowed !== null && count > option.allowed)
                }
                onClick={() => {
                  onOrder(option.unit, count, confirmed);
                  setConfirmed(false);
                }}
              >
                <Icon name={affordable ? 'ui/confirm' : 'ui/queue'} />
                {t(affordable ? 'shipyard.order' : 'shipyard.queueOrder', {
                  count: formatNumber(count),
                })}
              </button>
            </div>
            {!affordable && (
              <p className="hint">{waitText(planet, cost, state.time, option.behindUnpaid)}</p>
            )}
          </>
        ) : (
          <p className="blocked">
            <Icon name="ui/locked" />
            {requirementText(option, unit, planet.buildings, state.research.levels)}
          </p>
        )}
      </div>
    </li>
  );
}

/** A unit whose requirements are not met yet: one line, so the buildable ones are not buried. */
function LockedRow({ option }: { option: UnitOption }) {
  const { state, planet } = useGame();
  const unit =
    option.kind === 'ship' ? content.shipsById[option.unit] : content.defencesById[option.unit];
  if (!unit) return null;
  return (
    <li className="locked-unit">
      <UnitImage id={option.unit} className="thumb small" />
      <div>
        <strong>{t(`unit.${option.unit}.name`)}</strong>
        {option.have > 0 && (
          <span className="level"> {t('shipyard.here', { count: formatNumber(option.have) })}</span>
        )}
        <p className="hint">
          <Icon name="ui/locked" />
          {requirementText(option, unit, planet.buildings, state.research.levels)}
        </p>
        {option.unit === 'colonyShip' && <OutpostPlan />}
      </div>
    </li>
  );
}

export function Shipyard() {
  const { compact, toggle } = useCompactView();
  const { state, planet, store } = useGame();
  const [tab, setTab] = useState<'ship' | 'defence'>('ship');
  const [error, setError] = useState<CommandErrorCode | null>(null);
  const options = unitOptions(state, planet, content, tab);
  // Buildable first, in content order; the rest below as one-line rows with what they need.
  const later = options.filter((o) => o.blocker === 'requirementsNotMet');
  const now = options.filter((o) => o.blocker !== 'requirementsNotMet');
  return (
    <div className="screen">
      <header className="screen-header">
        <div className="catalogue-title">
          <h2>{t('shipyard.title')}</h2>
          {toggle}
        </div>
        <div className="segmented tabs-inline" role="tablist">
          {(['ship', 'defence'] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              className={tab === k ? 'selected' : undefined}
              onClick={() => {
                setTab(k);
              }}
            >
              {t(k === 'ship' ? 'shipyard.ships' : 'shipyard.defences')}
            </button>
          ))}
        </div>
      </header>
      <section>
        <h2 className="section-title">{t('shipyard.orders')}</h2>
        <ShipyardQueue />
        <PaymentLine />
      </section>
      <section>
        <h2 className="section-title">{t('shipyard.defenceStatus')}</h2>
        <DefenceStatus />
      </section>
      {error && (
        <p className="notice" role="alert">
          {t(`error.${error}`)}
        </p>
      )}
      {now.length === 0 && <p className="empty">{t(`shipyard.noneYet.${tab}`)}</p>}
      <ul className="buildings">
        {now.map((o) => (
          <UnitCard
            key={planet.id + o.unit}
            compact={compact}
            option={o}
            onOrder={(unit, count, confirmed) => {
              setError(
                store.dispatch({
                  type: 'orderUnits',
                  planetId: planet.id,
                  unit,
                  count,
                  breakCharter: confirmed,
                }),
              );
            }}
          />
        ))}
      </ul>
      {later.length > 0 && (
        <section>
          <h2 className="section-title">{t('shipyard.later')}</h2>
          <ul className="locked-units">
            {later.map((o) => (
              <LockedRow key={o.unit} option={o} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
