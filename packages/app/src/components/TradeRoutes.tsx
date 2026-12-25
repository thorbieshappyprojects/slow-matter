import { useState } from 'react';
import { RESOURCES } from '@slow-matter/content';
import {
  automatedRoutes,
  planetList,
  cargoLimits,
  receivingRoom,
  planRoute,
  routeBlocker,
  type Planet,
  type Fleet,
  type RouteSettings,
  type StartRoute,
  type UnitCounts,
} from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatAmounts, formatDuration, formatNumber, formatWhen } from '../format';
import { content, t, unitName } from '../i18n';
import { Icon } from './Icon';
import { DeliveryRoom } from './CargoArea';
import { NumberInput } from './NumberInput';
import { planetName } from './reportText';

const defaults = (): RouteSettings => ({
  carry: ['metal', 'crystal'],
  reserve: { metal: 0, crystal: 0, fuel: 0 },
  throttle: 100,
});

function RouteFields({
  value,
  onChange,
  plan,
  origin,
}: {
  value: RouteSettings;
  onChange: (value: RouteSettings) => void;
  plan: ReturnType<typeof planRoute> | null;
  origin: Planet;
}) {
  const { carry, reserve, throttle } = value;
  const { state } = useGame();

  return (
    <>
      <p className="hint">{t('fleet.route.carry', { origin: planetName(state, origin.id) })}</p>
      {carry.some((r) => reserve[r] > cargoLimits(origin, r, content).safe) && (
        <p className="warning">{t('cargoArea.reserve')}</p>
      )}
      <div className="route-carry">
        {RESOURCES.map((r) => (
          <div key={r}>
            <label>
              <input
                type="checkbox"
                checked={carry.includes(r)}
                onChange={(e) => {
                  onChange({
                    ...value,
                    carry: e.target.checked ? [...carry, r] : carry.filter((x) => x !== r),
                  });
                }}
              />
              <Icon name={`resource/${r}`} />
              {t(`resource.${r}`)}
            </label>
            <label className="route-reserve">
              {t('fleet.route.reserve')}
              <NumberInput
                aria-label={t('fleet.route.keepResource', { resource: t(`resource.${r}`) })}
                value={reserve[r]}
                disabled={!carry.includes(r)}
                onValue={(v) => {
                  onChange({ ...value, reserve: { ...reserve, [r]: v } });
                }}
              />
            </label>
          </div>
        ))}
      </div>
      <label className="route-speed">
        {t('fleet.throttle')} {throttle}%
        <input
          type="range"
          min={content.travel.minThrottlePercent}
          max={100}
          step={5}
          value={throttle}
          onChange={(e) => {
            onChange({ ...value, throttle: Number(e.target.value) });
          }}
        />
      </label>
      {plan && (
        <p className="hint">
          {t('fleet.route.plan', {
            time: formatDuration(2 * plan.seconds),
            fuel: formatNumber(plan.fuel),
            perHour: formatNumber(plan.fuelPerHour),
            capacity: formatNumber(plan.cargoCapacity),
            throughput: formatNumber(plan.capacityPerHour),
          })}
        </p>
      )}
    </>
  );
}

function RouteRow({ fleet, onEnd }: { fleet: Fleet; onEnd: (message: string) => void }) {
  const { state, store } = useGame();
  const [draft, setDraft] = useState<RouteSettings | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const route = fleet.route;
  const origin = state.planets[fleet.origin];
  const destination = route ? state.planets[route.destination] : undefined;
  if (!route || !origin || !destination) return null;
  const estimate = (speed: number) =>
    planRoute(state, content, origin, destination, fleet.ships, speed);
  const plan = estimate(fleet.throttle);
  const wait = state.events.find((e) => e.kind === 'routeDepart' && e.fleetId === fleet.id);
  const homeAt = fleet.returnAt ?? fleet.arriveAt + (fleet.arriveAt - fleet.departAt);
  const returnMessage =
    fleet.phase === 'docked'
      ? t('fleet.route.alreadyHome', { origin: planetName(state, origin.id) })
      : t('fleet.route.homeAt', {
          origin: planetName(state, origin.id),
          when: formatWhen(state, homeAt - state.time),
        });
  const status = route.stopping
    ? returnMessage
    : fleet.phase === 'docked'
      ? t(
          route.carry.every((r) => receivingRoom(state, destination, r, content) === 0)
            ? 'cargoArea.docked'
            : 'fleet.route.docked',
          {
            origin: planetName(state, origin.id),
            time: formatDuration(Math.max(0, (wait?.time ?? state.time) - state.time)),
          },
        )
      : fleet.phase === 'outbound'
        ? t('fleet.route.outbound', { time: formatDuration(fleet.arriveAt - state.time) })
        : t('fleet.route.returning', {
            time: formatDuration((fleet.returnAt ?? state.time) - state.time),
          });
  return (
    <li className="active route-row">
      <span className="thumb icon-thumb">
        <Icon name="ui/cargo" />
      </span>
      <div className="queue-body">
        <div className="queue-title">
          <span>
            {planetName(state, origin.id)} → {planetName(state, destination.id)}
          </span>
          <span className="queue-time">{status}</span>
        </div>
        <p className="description">
          {Object.entries(fleet.ships)
            .filter(([, n]) => n > 0)
            .map(([id, n]) => `${formatNumber(n)} ${unitName(id, n)}`)
            .join(', ')}
          {fleet.cargo.metal + fleet.cargo.crystal + fleet.cargo.fuel > 0 &&
            ` · ${formatAmounts(fleet.cargo)}`}
        </p>
        <p className="hint">
          {t('fleet.route.totals', {
            trips: route.trips,
            delivered: formatAmounts(route.delivered),
            fuel: formatNumber(route.fuelBurned),
          })}{' '}
          {!route.stopping && t('fleet.route.burn', { fuel: formatNumber(plan.fuelPerHour) })}
        </p>
        {!route.stopping && !draft && (
          <p className="hint">
            {t('fleet.route.orders', {
              speed: fleet.throttle,
              reserves: route.carry
                .map((r) =>
                  t('fleet.route.resourceReserve', {
                    resource: t(`resource.${r}`),
                    amount: formatNumber(route.reserve[r]),
                  }),
                )
                .join(' · '),
            })}
          </p>
        )}
        {!route.stopping && draft && (
          <form
            className="route-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.carry.length) return;
              const error = store.dispatch({ type: 'updateRoute', fleetId: fleet.id, ...draft });
              if (error) {
                setMessage(t(`error.${error}`));
                return;
              }
              setDraft(null);
              setMessage(t('fleet.route.saved'));
            }}
          >
            <p className="hint">{t('fleet.route.nextTrip')}</p>
            <RouteFields
              value={draft}
              onChange={(v) => {
                setDraft(v);
                setMessage(null);
              }}
              origin={origin}
              plan={estimate(draft.throttle)}
            />
            {draft.carry.length === 0 && (
              <p className="blocked" role="alert">
                {t('error.nothingToCarry')}
              </p>
            )}
            <div className="route-buttons">
              <button type="submit" className="primary" disabled={!draft.carry.length}>
                {t('fleet.route.save')}
              </button>
              <button
                type="button"
                className="quiet"
                onClick={() => {
                  setDraft(null);
                  setMessage(null);
                }}
              >
                {t('fleet.route.cancel')}
              </button>
            </div>
          </form>
        )}
        {!route.stopping && message && (
          <p role="status" className={draft ? 'blocked' : 'hint'}>
            {message}
          </p>
        )}
        {!route.stopping && !draft && (
          <div className="route-buttons">
            <button
              type="button"
              className="quiet"
              onClick={() => {
                setMessage(null);
                setDraft({ carry: route.carry, reserve: route.reserve, throttle: fleet.throttle });
              }}
            >
              {t('fleet.route.edit')}
            </button>
            <button
              type="button"
              className="quiet"
              disabled={state.settings.paused}
              onClick={() => {
                const err = store.dispatch({ type: 'endRoute', fleetId: fleet.id });
                onEnd(err ? t(`error.${err}`) : fleet.phase === 'docked' ? returnMessage : '');
              }}
            >
              <Icon name="ui/cancel" />
              {t('fleet.route.end')}
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

function NewRoute() {
  const { state, planet, store } = useGame();
  const others = planetList(state).filter((p) => p.id !== planet.id && !p.occupation);
  const [destination, setDestination] = useState(others[0]?.id ?? '');
  const [ships, setShips] = useState<UnitCounts>({});
  const [settings, setSettings] = useState<RouteSettings>(defaults);
  const [message, setMessage] = useState<string | null>(null);
  if (others.length === 0) return <p className="empty">{t('fleet.route.needsTwo')}</p>;
  const to = state.planets[destination] ?? others[0];
  if (!to) return null;
  // Unarmed ships, the biggest holds first: warships can carry, but a route is a freight job.
  const carriers = Object.entries(planet.ships)
    .filter(([id, n]) => n > 0 && content.shipsById[id]?.armed === false)
    .sort(([a], [b]) => (content.shipsById[b]?.cargo ?? 0) - (content.shipsById[a]?.cargo ?? 0));
  const cmd: StartRoute = {
    type: 'startRoute',
    origin: planet.id,
    destination: to.id,
    ships,
    ...settings,
  };
  const blocker = routeBlocker(state, content, cmd);
  const chosen = Object.values(ships).some((n) => n > 0);
  const plan = chosen ? planRoute(state, content, planet, to, ships, settings.throttle) : null;
  return (
    <div className="route-form">
      <h3>{t('fleet.route.new')}</h3>
      <p className="hint">{t('fleet.route.explain')}</p>
      <div className="chips">
        {others.map((p) => (
          <button
            key={p.id}
            type="button"
            className={p.id === to.id ? 'selected' : 'quiet'}
            aria-pressed={p.id === to.id}
            onClick={() => {
              setDestination(p.id);
            }}
          >
            {planetName(state, p.id)}
          </button>
        ))}
      </div>
      <DeliveryRoom planet={to} />
      <ul className="ship-picker">
        {carriers.length === 0 && <li className="empty">{t('fleet.route.noCarriers')}</li>}
        {carriers.map(([id, n]) => (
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
      <RouteFields value={settings} onChange={setSettings} plan={plan} origin={planet} />
      <div className="launch-row">
        <div className="launch-summary">
          {blocker && chosen && <p className="blocked">{t(`error.${blocker}`)}</p>}
          {message && <p className="hint">{message}</p>}
        </div>
        <button
          type="button"
          className="launch"
          disabled={blocker !== null}
          onClick={() => {
            const error = store.dispatch(cmd);
            if (error) {
              setMessage(t(`error.${error}`));
              return;
            }
            setShips({});
            setMessage(t('fleet.route.started'));
          }}
        >
          <Icon name="ui/cargo" />
          {t('fleet.route.start')}
        </button>
      </div>
    </div>
  );
}

/** Standing shuttles between own planets, and a form to start one from this planet. */
export function TradeRoutes() {
  const { state } = useGame();
  const [ended, setEnded] = useState('');
  const routes = Object.values(state.fleets).filter((f) => f.route);
  return (
    <section className="panel trade-routes">
      <h3>{t('fleet.routes')}</h3>
      {ended && <p role="status">{ended}</p>}
      <p className="hint">
        {automatedRoutes(state, content)
          ? t('fleet.route.auto')
          : t('fleet.route.autoAt', { level: content.travel.automatedRoutesLevel })}
      </p>
      {routes.length === 0 ? (
        <p className="empty">{t('fleet.routes.none')}</p>
      ) : (
        <ol className="queue">
          {routes.map((f) => (
            <RouteRow key={f.id} fleet={f} onEnd={setEnded} />
          ))}
        </ol>
      )}
      <NewRoute />
    </section>
  );
}
