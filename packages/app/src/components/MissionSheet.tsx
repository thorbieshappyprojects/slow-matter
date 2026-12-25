import { useState } from 'react';
import {
  MISSIONS,
  fleetBlocker,
  isRoundTrip,
  missionAccepts,
  planFleet,
  resourcesAt,
  targetBlocker,
  type Coordinates,
  type Mission,
  type ResourceAmounts,
  type SendFleet,
  type UnitCounts,
} from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatDuration, formatNumber, formatWhen } from '../format';
import { content, t, unitName } from '../i18n';
import { hashFor } from '../screens/screens';
import { DeliveryRoom } from './CargoArea';
import { CargoFields } from './CargoFields';
import { NumberInput } from './NumberInput';
import { placeLabel, planetName } from './reportText';
import { gameKey } from '../game/gameSlot';

const CARGO: readonly Mission[] = ['transport', 'station', 'colonise', 'deliver'];
const none = (): ResourceAmounts => ({ metal: 0, crystal: 0, fuel: 0 });

/** The ships a mission starts with, from what the planet has: sensible, never more than it holds. */
function startingShips(ships: UnitCounts, mission: Mission): UnitCounts {
  const has = (id: string) => (ships[id] ?? 0) > 0;
  const all = (pred: (id: string) => boolean) =>
    Object.fromEntries(Object.entries(ships).filter(([id, n]) => n > 0 && pred(id)));
  const armed = (id: string) => content.shipsById[id]?.armed === true;
  const freight = (id: string) => {
    const ship = content.shipsById[id];
    return ship?.freight === true;
  };
  switch (mission) {
    case 'probe':
      return has('probe') ? { probe: 1 } : {};
    case 'colonise':
      return has('colonyShip') ? { colonyShip: 1 } : {};
    case 'salvage':
      return all((id) => id === 'salvager');
    case 'raid':
      return all(armed);
    case 'occupy':
      return { ...all(armed), ...(has('garrisonShip') ? { garrisonShip: 1 } : {}) };
    case 'transport':
    case 'deliver':
    case 'export':
    case 'collect':
      return all(freight);
    case 'station':
      return {};
  }
}

/** The draft the Fleet form reads, so "open in the Fleet form" carries everything over. */
function handOver(cmd: SendFleet) {
  try {
    sessionStorage.setItem(
      gameKey('slow-matter.fleetDraft'),
      JSON.stringify({
        origin: cmd.origin,
        mission: cmd.mission,
        system: cmd.target.system,
        slot: cmd.target.slot,
        ships: cmd.ships,
        cargo: cmd.cargo,
        throttle: cmd.throttle,
      }),
    );
  } catch {
    // Without session storage the Fleet form opens on the target alone.
  }
}

/**
 * A mission started from the map (USABILITY_PLAN.md 2.4): the missions valid for this target, the
 * ships, cargo, time, and fuel, live; launch here or carry it all into the full Fleet form.
 */
export function MissionSheet({
  target,
  initial,
  onClose,
}: {
  target: Coordinates;
  initial: Mission;
  onClose: () => void;
}) {
  const { state, planet, store } = useGame();
  const valid = MISSIONS.filter((m) => targetBlocker(state, content, planet, m, target) === null);
  // Why the mission the player asked for is not offered here: said, never swapped in silence.
  const refused = valid.includes(initial)
    ? null
    : targetBlocker(state, content, planet, initial, target);
  const [mission, setMission] = useState<Mission>(
    valid.includes(initial) ? initial : (valid[0] ?? initial),
  );
  const [ships, setShips] = useState<UnitCounts>(() => startingShips(planet.ships, mission));
  const contract = state.traders.contracts.find(
    (c) => c.target.system === target.system && c.target.slot === target.slot,
  );
  const [cargo, setCargo] = useState<ResourceAmounts>(() =>
    mission === 'deliver' && contract
      ? { ...none(), [contract.resource]: contract.amount }
      : none(),
  );
  const [message, setMessage] = useState<string | null>(null);
  const carries = CARGO.includes(mission);
  const destination =
    (mission === 'transport' || mission === 'station') &&
    Object.values(state.planets).find((p) => p.system === target.system && p.slot === target.slot);
  const cmd: SendFleet = {
    type: 'sendFleet',
    origin: planet.id,
    mission,
    target,
    ships: Object.fromEntries(Object.entries(ships).filter(([, n]) => n > 0)),
    cargo: carries ? cargo : none(),
    throttle: 100,
  };
  const blocker = fleetBlocker(state, content, cmd);
  const chosen = Object.keys(cmd.ships).length > 0;
  const plan = chosen ? planFleet(state, content, planet, cmd) : null;
  const offered = Object.entries(planet.ships).filter(
    ([id, n]) => n > 0 && missionAccepts(mission, id),
  );
  const choose = (m: Mission) => {
    setMission(m);
    setShips(startingShips(planet.ships, m));
    setCargo(
      m === 'deliver' && contract ? { ...none(), [contract.resource]: contract.amount } : none(),
    );
    setMessage(null);
  };
  const refusal = refused && (
    <p className="blocked">
      {t('sheet.refused', {
        mission: t(`mission.${initial}.name`),
        reason: t(`error.${refused}`),
      })}
    </p>
  );
  if (valid.length === 0)
    return (
      <div className="mission-sheet" role="dialog" aria-label={t('sheet.title')}>
        <div className="sheet-head">
          <strong>
            {planetName(state, planet.id)} → {placeLabel(state, target)}
          </strong>
          <button type="button" className="quiet" onClick={onClose}>
            {t('sheet.close')}
          </button>
        </div>
        {refusal}
      </div>
    );
  return (
    <div className="mission-sheet" role="dialog" aria-label={t('sheet.title')}>
      <div className="sheet-head">
        <strong>
          {planetName(state, planet.id)} → {placeLabel(state, target)}
        </strong>
        <button type="button" className="quiet" onClick={onClose}>
          {t('sheet.close')}
        </button>
      </div>
      <div className="chips">
        {valid.map((m) => (
          <button
            key={m}
            type="button"
            className={m === mission ? 'selected' : 'quiet'}
            aria-pressed={m === mission}
            onClick={() => {
              choose(m);
            }}
          >
            {t(`mission.${m}.name`)}
          </button>
        ))}
      </div>
      {refusal}
      {offered.length === 0 ? (
        <p className="empty">{t('sheet.noShips', { planet: planetName(state, planet.id) })}</p>
      ) : (
        <ul className="ship-picker">
          {offered.map(([id, n]) => (
            <li key={id}>
              <span>{unitName(id, 2)}</span>
              <span className="level">/ {formatNumber(n)}</span>
              <NumberInput
                max={n}
                value={ships[id] ?? 0}
                aria-label={unitName(id, 2)}
                onValue={(v) => {
                  setShips({ ...ships, [id]: v });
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
      )}
      {destination && <DeliveryRoom planet={destination} cargo={cargo} />}
      {carries && (
        <CargoFields
          cargo={cargo}
          onCargo={setCargo}
          capacity={plan?.cargoCapacity ?? 0}
          stock={resourcesAt(planet, state.time)}
          flightFuel={plan?.fuel ?? 0}
        />
      )}
      <p className="hint">
        {plan
          ? [
              t('fleet.arrivesAt', { when: formatWhen(state, plan.seconds) }),
              ...(isRoundTrip(mission)
                ? [t('fleet.homeAt', { when: formatWhen(state, 2 * plan.seconds) })]
                : []),
              t('sheet.fuel', {
                fuel: formatNumber(plan.fuel),
                oneWay: formatDuration(plan.seconds),
              }),
            ].join(' · ')
          : t('sheet.pickShips')}
      </p>
      {mission === 'colonise' && <p className="hint">{t('sheet.anchorWatch')}</p>}
      {plan && (
        <p className="hint">
          {t('sheet.sinkHint', { minutes: Math.round(content.travel.baseSeconds / 60) })}
        </p>
      )}
      {blocker && chosen && <p className="blocked">{t(`error.${blocker}`)}</p>}
      {message && <p className="hint">{message}</p>}
      <div className="sheet-actions">
        <a
          className="button quiet"
          href={hashFor('fleet', { mission, system: target.system, slot: target.slot })}
          onClick={() => {
            handOver(cmd);
          }}
        >
          {t('sheet.openForm')}
        </a>
        <button
          type="button"
          className="launch"
          disabled={blocker !== null}
          onClick={() => {
            const error = store.dispatch(cmd);
            setMessage(error ? t(`error.${error}`) : t('sheet.launched'));
            if (!error) setShips(startingShips(planet.ships, mission));
          }}
        >
          {t('fleet.launch')}
        </button>
      </div>
    </div>
  );
}
