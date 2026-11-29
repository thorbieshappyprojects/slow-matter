import { useState } from 'react';
import { RESOURCES } from '@slow-matter/content';
import {
  MISSIONS,
  battleForecast,
  countsValue,
  fleetBlocker,
  fleetSlots,
  planFleet,
  planetList,
  type GameState,
  type Mission,
  type ResourceAmounts,
  type SendFleet,
  type UnitCounts,
} from '@slow-matter/core';
import { Icon } from '../components/Icon';
import { UnitImage } from '../components/UnitImage';
import { planetName } from '../components/reportText';
import { useGame } from '../game/hooks';
import {
  formatAmounts,
  formatClock,
  formatCoords,
  formatDuration,
  formatNumber,
  formatUnits,
} from '../format';
import { content, t } from '../i18n';

const MISSION_ICON: Record<Mission, string> = {
  transport: 'ui/cargo',
  station: 'ui/fleet_slot',
  probe: 'ui/probe_report',
  raid: 'ui/heat_output',
  salvage: 'ui/debris',
  colonise: 'mission/colonise',
  deliver: 'mission/deliver',
  occupy: 'mission/occupy',
};

const CARGO_MISSIONS: readonly Mission[] = ['transport', 'station', 'colonise', 'deliver'];

function contractAt(state: GameState, system: number, slot: number) {
  return state.traders.contracts.find((c) => c.target.system === system && c.target.slot === slot);
}

function intParam(
  params: URLSearchParams,
  key: string,
  fallback: number,
  min: number,
  max: number,
): number {
  const n = Number(params.get(key));
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback;
}

function InFlight() {
  const { state, store } = useGame();
  const fleets = Object.values(state.fleets).sort(
    (a, b) => (a.returnAt ?? a.arriveAt) - (b.returnAt ?? b.arriveAt),
  );
  if (fleets.length === 0) return <p className="empty">{t('fleet.noneInFlight')}</p>;
  return (
    <ol className="queue">
      {fleets.map((f) => {
        const outbound = f.phase === 'outbound';
        const end = outbound ? f.arriveAt : (f.returnAt ?? f.arriveAt);
        const start = outbound ? f.departAt : f.arriveAt;
        const progress = end > start ? Math.min(1, (state.time - start) / (end - start)) : 1;
        return (
          <li key={f.id} className="active">
            <span className="thumb icon-thumb">
              <Icon name={MISSION_ICON[f.mission]} />
            </span>
            <div className="queue-body">
              <div className="queue-title">
                <span>
                  {t(`mission.${f.mission}.name`)}{' '}
                  <span className="level">{formatCoords(f.target)}</span>
                </span>
                <span className="queue-time">
                  <Icon name="ui/timer" />
                  {t(outbound ? 'fleet.arrivesIn' : 'fleet.returnsIn', {
                    time: formatDuration(end - state.time),
                  })}
                </span>
              </div>
              <div className={`progress ${outbound ? '' : 'returning'}`}>
                <div style={{ width: `${String(progress * 100)}%` }} />
              </div>
              <p className="description">
                {formatUnits(f.ships)}
                {f.cargo.metal + f.cargo.crystal + f.cargo.fuel > 0 &&
                  ` · ${formatAmounts(f.cargo)}`}
              </p>
              {outbound && (
                <div className="queue-actions">
                  <button
                    type="button"
                    className="quiet"
                    onClick={() => store.dispatch({ type: 'recallFleet', fleetId: f.id })}
                  >
                    <Icon name="ui/cancel" />
                    {t('fleet.recall')}
                  </button>
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function Fleet({ params }: { params: URLSearchParams }) {
  const { state, planet, store } = useGame();
  const { planets } = content;
  const initialMission = (MISSIONS as readonly string[]).includes(params.get('mission') ?? '')
    ? (params.get('mission') as Mission)
    : 'probe';
  const [mission, setMission] = useState<Mission>(initialMission);
  const [system, setSystem] = useState(
    intParam(params, 'system', planet.system, 1, planets.systems),
  );
  const [slot, setSlot] = useState(
    intParam(params, 'slot', planet.slot === 1 ? 2 : 1, 1, planets.slotsPerSystem),
  );
  const [ships, setShips] = useState<UnitCounts>((): UnitCounts =>
    initialMission === 'probe' && planet.ships.probe
      ? { probe: 1 }
      : initialMission === 'colonise' && planet.ships.colonyShip
        ? { colonyShip: 1 }
        : {},
  );
  const [cargo, setCargo] = useState<ResourceAmounts>(() => {
    const c = contractAt(state, system, slot);
    const empty = { metal: 0, crystal: 0, fuel: 0 };
    return initialMission === 'deliver' && c ? { ...empty, [c.resource]: c.amount } : empty;
  });
  const [throttle, setThrottle] = useState(100);
  const [message, setMessage] = useState<string | null>(null);

  const stationed = Object.entries(planet.ships).filter(([, n]) => n > 0);
  const chosen = Object.fromEntries(
    Object.entries(ships).filter(([id, n]) => n > 0 && (planet.ships[id] ?? 0) > 0),
  );
  const withCargo = CARGO_MISSIONS.includes(mission);
  const contract = mission === 'deliver' ? contractAt(state, system, slot) : undefined;
  const ownTargets = planetList(state).filter((p) => p.id !== planet.id);
  const cmd: SendFleet = {
    type: 'sendFleet',
    origin: planet.id,
    mission,
    target: { system, slot },
    ships: chosen,
    cargo: withCargo ? cargo : { metal: 0, crystal: 0, fuel: 0 },
    throttle,
  };
  const blocker = fleetBlocker(state, content, cmd);
  const hasShips = Object.keys(chosen).length > 0;
  const plan = hasShips ? planFleet(state, content, planet, cmd) : null;
  const forecast =
    (mission === 'raid' || mission === 'occupy') && hasShips
      ? battleForecast(state, chosen, cmd.target, content)
      : null;

  return (
    <div className="screen">
      <header className="screen-header">
        <h2>{t('fleet.title')}</h2>
        <p className="stats">
          <span>
            <Icon name="ui/fleet_slot" />
            {t('fleet.slots', {
              used: Object.keys(state.fleets).length,
              total: fleetSlots(state, content),
            })}
          </span>
        </p>
      </header>

      <section>
        <h2 className="section-title">{t('fleet.inFlight')}</h2>
        <InFlight />
      </section>

      <section>
        <h2 className="section-title">
          {t('fleet.stationed', { planet: planetName(state, planet.id) })}
        </h2>
        {stationed.length === 0 ? (
          <p className="empty">{t('fleet.none')}</p>
        ) : (
          <ul className="stationed">
            {stationed.map(([id, n]) => (
              <li key={id}>
                <UnitImage id={id} className="thumb small" />
                <span>{t(`unit.${id}.name`)}</span>
                <span className="count">{formatNumber(n)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel mission-form">
        <h3>{t('fleet.newMission')}</h3>
        <fieldset>
          <legend>{t('fleet.mission')}</legend>
          <div className="mission-choices">
            {MISSIONS.map((m) => (
              <button
                key={m}
                type="button"
                className={m === mission ? 'selected' : undefined}
                aria-pressed={m === mission}
                onClick={() => {
                  setMission(m);
                  setMessage(null);
                }}
              >
                <Icon name={MISSION_ICON[m]} />
                {t(`mission.${m}.name`)}
              </button>
            ))}
          </div>
          <p className="hint">{t(`mission.${mission}.description`)}</p>
        </fieldset>

        <fieldset>
          <legend>{t('fleet.target')}</legend>
          <div className="inline-fields">
            <label>
              {t('fleet.system')}
              <input
                type="number"
                min={1}
                max={planets.systems}
                value={system}
                onChange={(e) => {
                  setSystem(Number(e.target.value) || 1);
                }}
              />
            </label>
            <label>
              {t('fleet.slot')}
              <input
                type="number"
                min={1}
                max={planets.slotsPerSystem}
                value={slot}
                onChange={(e) => {
                  setSlot(Number(e.target.value) || 1);
                }}
              />
            </label>
          </div>
          {ownTargets.length > 0 && (
            <div className="chips">
              {ownTargets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="quiet"
                  onClick={() => {
                    setSystem(p.system);
                    setSlot(p.slot);
                  }}
                >
                  {planetName(state, p.id)}
                </button>
              ))}
            </div>
          )}
          {contract && (
            <p className="hint">
              {t('fleet.contract', {
                amount: formatNumber(contract.amount),
                resource: t(`resource.${contract.resource}`).toLowerCase(),
                reward: formatNumber(contract.reward.amount),
                rewardResource: t(`resource.${contract.reward.resource}`).toLowerCase(),
                time: formatDuration(contract.deadline - state.time),
              })}
            </p>
          )}
        </fieldset>

        <fieldset>
          <legend>{t('fleet.ships')}</legend>
          {stationed.length === 0 && <p className="empty">{t('fleet.none')}</p>}
          <ul className="ship-picker">
            {stationed.map(([id, n]) => (
              <li key={id}>
                <span>{t(`unit.${id}.name`)}</span>
                <span className="level">/ {formatNumber(n)}</span>
                <input
                  type="number"
                  min={0}
                  max={n}
                  value={ships[id] ?? 0}
                  aria-label={t(`unit.${id}.name`)}
                  onChange={(e) => {
                    setShips({
                      ...ships,
                      [id]: Math.min(n, Math.max(0, Math.floor(Number(e.target.value) || 0))),
                    });
                  }}
                />
                <button
                  type="button"
                  className="quiet"
                  onClick={() => {
                    setShips({ ...ships, [id]: n });
                  }}
                >
                  {t('fleet.all')}
                </button>
              </li>
            ))}
          </ul>
        </fieldset>

        {withCargo && (
          <fieldset>
            <legend>{t('fleet.cargo')}</legend>
            <div className="inline-fields">
              {RESOURCES.map((r) => (
                <label key={r}>
                  <Icon name={`resource/${r}`} label={t(`resource.${r}`)} />
                  <input
                    type="number"
                    min={0}
                    value={cargo[r]}
                    onChange={(e) => {
                      setCargo({
                        ...cargo,
                        [r]: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                      });
                    }}
                  />
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset>
          <legend>
            {t('fleet.throttle')} {throttle}%
          </legend>
          <input
            type="range"
            min={content.travel.minThrottlePercent}
            max={100}
            step={5}
            value={throttle}
            onChange={(e) => {
              setThrottle(Number(e.target.value));
            }}
          />
        </fieldset>

        {plan && (
          <dl className="facts">
            <dt>{t('fleet.oneWay')}</dt>
            <dd>{formatDuration(plan.seconds)}</dd>
            <dt>{t('fleet.arrival')}</dt>
            <dd>{formatClock(state.time + plan.seconds)}</dd>
            <dt>{t('fleet.fuel')}</dt>
            <dd>{formatNumber(plan.fuel)}</dd>
            <dt>{t('fleet.capacity')}</dt>
            <dd>{formatNumber(plan.cargoCapacity)}</dd>
          </dl>
        )}

        {(mission === 'raid' || mission === 'occupy') && hasShips && (
          <p className="hint">
            <strong>{t('fleet.forecast')}: </strong>
            {forecast
              ? t('fleet.forecastResult', {
                  outcome: t(`outcome.${forecast.outcome}`),
                  ours: formatNumber(countsValue(forecast.attackerLost, content)),
                  theirs: formatNumber(countsValue(forecast.defenderLost, content)),
                })
              : t('fleet.forecastNone')}
          </p>
        )}

        {blocker && hasShips && <p className="blocked">{t(`error.${blocker}`)}</p>}
        {message && <p className="hint">{message}</p>}
        <button
          type="button"
          className="primary"
          disabled={blocker !== null}
          onClick={() => {
            const error = store.dispatch(cmd);
            if (error) {
              setMessage(t(`error.${error}`));
              return;
            }
            setShips({});
            setCargo({ metal: 0, crystal: 0, fuel: 0 });
            setMessage(t('fleet.launched'));
          }}
        >
          <Icon name="nav/fleet" />
          {t('fleet.launch')}
        </button>
        <p className="hint">
          {planetName(state, planet.id)} → {formatCoords({ system, slot })}
        </p>
      </section>
    </div>
  );
}
