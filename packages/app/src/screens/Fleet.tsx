import { CollectionCost } from '../components/CollectionCost';
import { BreakConsequence } from '../components/EarthPassage';
import { useEffect, useState } from 'react';
import { RESOURCES } from '@slow-matter/content';
import {
  collectionForecast,
  collectionTransport,
  MISSIONS,
  contractView,
  exportQuote,
  lotReady,
  battleForecast,
  coordKey,
  lootForecast,
  countsValue,
  defaultTarget,
  fleetBlocker,
  salvagePlan,
  isRoundTrip,
  missionAccepts,
  targetBlocker,
  usedFleetSlots,
  fleetSlots,
  planFleet,
  planetList,
  resourcesAt,
  type GameState,
  type Mission,
  type ResourceAmounts,
  type SendFleet,
  type UnitCounts,
} from '@slow-matter/core';
import { DeliveryRoom } from '../components/CargoArea';
import { CargoFields } from '../components/CargoFields';
import { EarthDesk } from '../components/EarthDesk';
import { KitGuide } from '../components/KitGuide';
import { Icon } from '../components/Icon';
import { IntelSummary } from '../components/IntelSummary';
import { TradeRoutes } from '../components/TradeRoutes';
import { UnitImage } from '../components/UnitImage';
import { planetName } from '../components/reportText';
import { useGame } from '../game/hooks';
import { ExportDesk } from '../components/ExportDesk';
import { IncomingList } from '../components/HostileBanner';
import {
  formatAmounts,
  formatExact,
  formatMoment,
  formatDuration,
  formatNumber,
  formatUnits,
  formatWhen,
} from '../format';
import { content, t } from '../i18n';
import { NumberInput } from '../components/NumberInput';
import { placeName } from '../components/placeName';
import { gameKey } from '../game/gameSlot';

const MISSION_ICON: Record<Mission, string> = {
  transport: 'ui/cargo',
  station: 'ui/fleet_slot',
  probe: 'ui/probe_report',
  raid: 'ui/heat_output',
  salvage: 'ui/debris',
  colonise: 'mission/colonise',
  deliver: 'mission/deliver',
  occupy: 'mission/occupy',
  export: 'mission/export',
  collect: 'mission/collect',
};

const CARGO_MISSIONS: readonly Mission[] = [
  'transport',
  'station',
  'colonise',
  'deliver',
  'export',
];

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
  // Trade route shuttles are listed under Trade routes.
  const fleets = Object.values(state.fleets)
    .filter((f) => !f.route)
    .sort((a, b) => (a.returnAt ?? a.arriveAt) - (b.returnAt ?? b.arriveAt));
  if (fleets.length === 0) return <p className="empty">{t('fleet.noneInFlight')}</p>;
  return (
    <ol className="queue">
      {fleets.map((f) => {
        const outbound = f.phase === 'outbound';
        const end = outbound ? f.arriveAt : (f.returnAt ?? f.arriveAt);
        const start = outbound ? f.departAt : f.arriveAt;
        const progress = end > start ? Math.min(1, (state.time - start) / (end - start)) : 1;
        return (
          <li key={f.id} className="active" data-mission={f.mission}>
            <span className="thumb icon-thumb">
              <Icon name={MISSION_ICON[f.mission]} />
            </span>
            <div className="queue-body">
              <div className="queue-title">
                <span>
                  {t(`mission.${f.mission}.name`)}{' '}
                  <span className="level">{placeName(state, f.target)}</span>
                </span>
                <span className="queue-time">
                  <Icon name="ui/timer" />
                  {t(outbound ? 'fleet.arrivesIn' : 'fleet.returnsIn', {
                    time: formatWhen(state, end - state.time),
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

/** The mission form as last filled in, so a reload of the page does not empty it. */
interface Draft {
  origin: string;
  mission: Mission;
  system: number;
  slot: number;
  ships: UnitCounts;
  cargo: ResourceAmounts;
  throttle: number;
  /** The last valid target per mission, so switching back finds it again. */
  targets?: Partial<Record<Mission, { system: number; slot: number }>>;
}
const DRAFT_KEY = gameKey('slow-matter.fleetDraft');
const LAST_KEY = gameKey('slow-matter.lastMission');

function readLast(): SendFleet | null {
  try {
    const raw = localStorage.getItem(LAST_KEY);
    return raw ? (JSON.parse(raw) as SendFleet) : null;
  } catch {
    return null;
  }
}

function readDraft(): Draft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

export function Fleet({ params }: { params: URLSearchParams }) {
  const { state, planet, store } = useGame();
  const { planets } = content;
  const initialMission = (MISSIONS as readonly string[]).includes(params.get('mission') ?? '')
    ? (params.get('mission') as Mission)
    : 'probe';
  // A link names its target; otherwise the form opens on a target the mission can go to.
  const fallback = defaultTarget(state, content, planet, initialMission) ?? {
    system: planet.system,
    slot: planet.slot === 1 ? 2 : 1,
  };
  const initialSystem = intParam(params, 'system', fallback.system, 1, planets.systems);
  const initialSlot = intParam(params, 'slot', fallback.slot, 1, planets.slotsPerSystem);
  // A draft for this planet comes back unless a link asks for a different mission or target.
  const [draft] = useState<Draft | null>(() => {
    if (initialMission === 'salvage' && params.has('wreck')) {
      const plan = salvagePlan(
        state,
        { system: initialSystem, slot: initialSlot },
        content,
        planet.id,
      );
      if (plan.command?.origin !== planet.id) return null;
      return { ...plan.command, system: initialSystem, slot: initialSlot };
    }
    if (params.has('collection')) {
      const f = collectionForecast(state, content);
      const cmd = f && collectionTransport(state, content, f)?.command;
      if (
        !cmd ||
        params.get('collection') !== String(state.charter.period + 1) ||
        cmd.origin !== planet.id ||
        cmd.target.system !== initialSystem ||
        cmd.target.slot !== initialSlot
      )
        return null;
      return { ...cmd, system: initialSystem, slot: initialSlot };
    }
    if (params.has('contract')) return null;
    const d = readDraft();
    if (d?.origin !== planet.id) return null;
    if (
      params.has('mission') &&
      (d.mission !== initialMission || d.system !== initialSystem || d.slot !== initialSlot)
    )
      return null;
    // A draft whose target is no longer valid opens on the mission's default instead.
    const at = { system: d.system, slot: d.slot };
    if (targetBlocker(state, content, planet, d.mission, at) === null) return d;
    const next = defaultTarget(state, content, planet, d.mission);
    return next ? { ...d, ...next } : d;
  });
  const [mission, setMission] = useState<Mission>(draft?.mission ?? initialMission);
  const [system, setSystem] = useState(draft?.system ?? initialSystem);
  const [slot, setSlot] = useState(draft?.slot ?? initialSlot);
  const initialContract =
    initialMission === 'deliver' ? contractAt(state, initialSystem, initialSlot) : undefined;
  const [ships, setShips] = useState<UnitCounts>((): UnitCounts =>
    draft
      ? draft.ships
      : initialContract && params.get('contract') === initialContract.id
        ? contractView(state, initialContract, content).ships
        : initialMission === 'probe' && planet.ships.probe
          ? { probe: 1 }
          : initialMission === 'colonise' && planet.ships.colonyShip
            ? { colonyShip: 1 }
            : {},
  );
  const [cargo, setCargo] = useState<ResourceAmounts>(() => {
    if (draft) return draft.cargo;
    const c = contractAt(state, system, slot);
    const empty = { metal: 0, crystal: 0, fuel: 0 };
    return initialMission === 'deliver' && c ? { ...empty, [c.resource]: c.amount } : empty;
  });
  const [throttle, setThrottle] = useState(draft?.throttle ?? 100);
  const [targets, setTargets] = useState<NonNullable<Draft['targets']>>(draft?.targets ?? {});
  useEffect(() => {
    const next: Draft = {
      origin: planet.id,
      mission,
      system,
      slot,
      ships,
      cargo,
      throttle,
      targets,
    };
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next));
    } catch {
      // Without session storage the form simply starts empty after a reload.
    }
  }, [planet.id, mission, system, slot, ships, cargo, throttle, targets]);
  const [message, setMessage] = useState<string | null>(null);
  // Missions and standing trade routes on two tabs, as the Shipyard splits ships and defences.
  const [tab, setTab] = useState<'missions' | 'routes'>(
    params.get('tab') === 'routes' ? 'routes' : 'missions',
  );
  // Export orders: buyer, payment, Orrel's passage, Mara's lot, and the confirmed break.
  const [buyer, setBuyer] = useState<'lambda' | 'independent'>(
    state.charter.standing === 'broken' || params.get('buyer') === 'independent'
      ? 'independent'
      : 'lambda',
  );
  const [passage, setPassage] = useState(false);
  const [carryLot, setCarryLot] = useState(params.get('lot') === '18' && lotReady(state));
  const [confirmBreak, setConfirmBreak] = useState(false);

  const stationed = Object.entries(planet.ships).filter(([, n]) => n > 0);
  // Every ship here is listed; one the mission does not take is shown greyed, with the reason.
  const chosen = Object.fromEntries(
    Object.entries(ships).filter(
      ([id, n]) => n > 0 && (planet.ships[id] ?? 0) > 0 && missionAccepts(mission, id),
    ),
  );
  const target = { system, slot };
  const field = mission === 'salvage' ? state.debris[coordKey(target)] : undefined;
  const wrongTarget = targetBlocker(state, content, planet, mission, target);
  const repairTarget = wrongTarget ? defaultTarget(state, content, planet, mission) : null;
  // A mission with nowhere to go from here is shown, but not offered.
  const reachable = (m: Mission) =>
    targetBlocker(state, content, planet, m, target) === null ||
    defaultTarget(state, content, planet, m) !== null;
  const chooseMission = (m: Mission) => {
    // Remember where this mission was going, then go where the next one went last, or its default.
    const keep = wrongTarget === null ? { ...targets, [mission]: target } : targets;
    setTargets(keep);
    const remembered = keep[m];
    const next =
      remembered && targetBlocker(state, content, planet, m, remembered) === null
        ? remembered
        : defaultTarget(state, content, planet, m);
    if (next) {
      setSystem(next.system);
      setSlot(next.slot);
    }
    const kept = Object.fromEntries(
      Object.entries(ships).filter(([id, n]) => n > 0 && missionAccepts(m, id)),
    );
    if (Object.keys(kept).length === 0 && m === 'probe' && planet.ships.probe) kept.probe = 1;
    if (!kept.colonyShip && m === 'colonise' && planet.ships.colonyShip) kept.colonyShip = 1;
    setShips(kept);
    setMission(m);
    setMessage(null);
  };
  const withCargo = CARGO_MISSIONS.includes(mission);
  const contract = mission === 'deliver' ? contractAt(state, system, slot) : undefined;
  // Own planets are targets only for missions that go to one.
  const ownTargets =
    mission === 'transport' || mission === 'station'
      ? planetList(state).filter((p) => p.id !== planet.id && !p.occupation)
      : [];
  const destination = Object.values(state.planets).find(
    (p) => p.system === system && p.slot === slot,
  );
  const shippingLot = carryLot && lotReady(state);
  const cmd: SendFleet = {
    type: 'sendFleet',
    origin: planet.id,
    mission,
    target: { system, slot },
    ships: chosen,
    cargo: withCargo ? cargo : { metal: 0, crystal: 0, fuel: 0 },
    throttle,
    ...(mission === 'export'
      ? { buyer, payPassage: passage, ...(shippingLot ? { carryLot: true } : {}) }
      : {}),
    ...(confirmBreak ? { breakCharter: true } : {}),
  };
  const breaksCharter =
    state.charter.standing !== 'broken' &&
    ((mission === 'export' && buyer === 'independent') ||
      ((mission === 'raid' || mission === 'occupy') &&
        Object.values(state.houses.colonies).some(
          (c) => c.house === 'lambda' && c.system === system && c.slot === slot,
        )));

  const hasShips = Object.keys(chosen).length > 0;
  const plan = hasShips ? planFleet(state, content, planet, cmd) : null;
  // Cargo space of the chosen ships (CargoFields shows what is loaded and what each Fill adds).
  const capacity = plan?.cargoCapacity ?? 0;
  const quote =
    mission === 'export'
      ? exportQuote(
          state,
          planet,
          cargo,
          buyer,
          { passage, lot: shippingLot, capacity, fuel: plan?.fuel ?? 0 },
          content,
        )
      : null;
  if (quote && !quote.canPay) cmd.payPassage = false;
  const blocker = fleetBlocker(state, content, cmd);
  const stock = resourcesAt(planet, state.time);
  const targetIntel = state.intel[coordKey(cmd.target)];
  const loot =
    mission === 'raid' && plan
      ? lootForecast(state, cmd.target, plan.cargoCapacity, content)
      : null;
  const forecast =
    (mission === 'raid' || mission === 'occupy') && hasShips
      ? battleForecast(state, chosen, cmd.target, content)
      : null;

  // Why the mission cannot launch, always in words: a disabled button alone explains nothing.
  const reason = (() => {
    if (blocker === null) return null;
    if (blocker !== 'fleetSlotsFull') return t(`error.${blocker}`);
    // A slot frees when a fleet is home, or when a one-way fleet arrives. Trade routes hold theirs
    // until they are ended.
    const missions = Object.values(state.fleets).filter((f) => !f.route);
    if (missions.length === 0) return t('fleet.slotsHeldByRoutes');
    const free = Math.min(
      ...missions.map(
        (f) =>
          f.returnAt ??
          (f.mission === 'station' || f.mission === 'colonise'
            ? f.arriveAt
            : 2 * f.arriveAt - f.departAt),
      ),
    );
    return t('fleet.slotsFullUntil', { time: formatDuration(Math.max(0, free - state.time)) });
  })();
  // Origin, destination, mission, arrival, and when the ships are home again.
  const summary = [
    `${planetName(state, planet.id)} → ${placeName(state, target)}`,
    t(`mission.${mission}.name`),
    ...(plan
      ? [
          t('fleet.arrivesAt', { when: formatWhen(state, plan.seconds) }),
          ...(isRoundTrip(mission)
            ? [t('fleet.homeAt', { when: formatWhen(state, 2 * plan.seconds) })]
            : []),
        ]
      : []),
  ].join(' · ');
  // Presets fill a draft the player reviews (USABILITY_PLAN.md 3.1). They never launch.
  const fill = (
    m: Mission,
    at: { system: number; slot: number },
    sh: UnitCounts,
    cg: ResourceAmounts,
  ) => {
    setMission(m);
    setSystem(at.system);
    setSlot(at.slot);
    setShips(sh);
    setCargo(cg);
    const load = cg.metal + cg.crystal + cg.fuel;
    setMessage(
      t('preset.filled', {
        mission: t(`mission.${m}.name`),
        target: placeName(state, at),
        ships: formatUnits(sh),
        cargo: load > 0 ? t('preset.withCargo', { cargo: formatAmounts(cg) }) : '',
      }),
    );
  };
  const freight = Object.fromEntries(
    Object.entries(planet.ships).filter(([id, n]) => {
      const ship = content.shipsById[id];
      return n > 0 && ship?.freight === true;
    }),
  );
  const fullLoad = (sh: UnitCounts, keepFuel: number): ResourceAmounts => {
    const space = planFleet(state, content, planet, { ...cmd, ships: sh }).cargoCapacity;
    const load = { metal: 0, crystal: 0, fuel: 0 };
    let left = space;
    for (const r of RESOURCES) {
      const spare = Math.max(0, Math.floor(stock[r] - (r === 'fuel' ? keepFuel : 0)));
      load[r] = Math.min(left, spare);
      left -= load[r];
    }
    return load;
  };
  const nearestProbe = defaultTarget(state, content, planet, 'probe');
  const roomiest = defaultTarget(state, content, planet, 'transport');
  const nextContract = [...state.traders.contracts].sort((a, b) => a.deadline - b.deadline)[0];
  const last = readLast();
  const presets = [
    {
      id: 'probe',
      available: nearestProbe !== null && (planet.ships.probe ?? 0) > 0,
      apply: () => {
        if (nearestProbe)
          fill('probe', nearestProbe, { probe: 1 }, { metal: 0, crystal: 0, fuel: 0 });
      },
    },
    {
      id: 'freight',
      available: roomiest !== null && Object.keys(freight).length > 0,
      apply: () => {
        if (!roomiest) return;
        const trip = planFleet(state, content, planet, {
          ...cmd,
          mission: 'transport',
          target: roomiest,
          ships: freight,
        }).fuel;
        fill('transport', roomiest, freight, fullLoad(freight, trip));
      },
    },
    {
      id: 'repeat',
      available: last !== null && last.origin === planet.id,
      apply: () => {
        if (!last) return;
        // Ships and cargo are taken again from what is here now; anything short is cut down.
        const sh = Object.fromEntries(
          Object.entries(last.ships).map(([id, n]) => [id, Math.min(n, planet.ships[id] ?? 0)]),
        );
        const cg = { ...last.cargo };
        for (const r of RESOURCES) cg[r] = Math.min(cg[r], Math.floor(stock[r]));
        fill(last.mission, last.target, sh, cg);
        const cut = Object.entries(last.ships).some(([id, n]) => (planet.ships[id] ?? 0) < n);
        if (cut) setMessage((m) => `${m ?? ''} ${t('preset.cut')}`);
      },
    },
    {
      id: 'deliver',
      available: nextContract !== undefined && Object.keys(freight).length > 0,
      apply: () => {
        if (!nextContract) return;
        fill('deliver', nextContract.target, freight, {
          metal: 0,
          crystal: 0,
          fuel: 0,
          [nextContract.resource]: Math.min(
            nextContract.amount,
            Math.floor(stock[nextContract.resource]),
          ),
        });
      },
    },
  ];
  const collection =
    params.has('collection') && mission === 'transport'
      ? collectionForecast(state, content)
      : undefined;
  const pickupTrip =
    collection &&
    destination?.id === collection.current.id &&
    String(state.charter.period + 1) === params.get('collection')
      ? collection
      : undefined;
  const launch = () => {
    const error = store.dispatch(cmd);
    if (error) {
      setMessage(t(`error.${error}`));
      return;
    }
    try {
      localStorage.setItem(LAST_KEY, JSON.stringify(cmd));
    } catch {
      // Without storage there is no "repeat".
    }
    setShips({});
    setCargo({ metal: 0, crystal: 0, fuel: 0 });
    const carried = cmd.cargo.metal + cmd.cargo.crystal + cmd.cargo.fuel;
    setMessage(
      carried > 0
        ? t('fleet.launchedWith', { cargo: formatAmounts(cmd.cargo) })
        : t('fleet.launchedEmpty'),
    );
  };
  const launchButton = (
    <button
      type="button"
      className="launch"
      disabled={blocker !== null}
      title={reason ?? undefined}
      onClick={launch}
    >
      <Icon name="nav/fleet" />
      {t('fleet.launch')}
    </button>
  );

  return (
    <div className="screen">
      {params.has('collection') && mission === 'transport' && (
        <div className="panel" role="status">
          <p
            className={
              pickupTrip && plan && state.time + plan.seconds < pickupTrip.plan.pickupAt
                ? 'hint'
                : 'warning'
            }
          >
            {!pickupTrip || !draft
              ? t('collection.draftExpired')
              : message && !hasShips
                ? t('collection.dispatched')
                : plan && state.time + plan.seconds >= pickupTrip.plan.pickupAt
                  ? t('collection.tooLate')
                  : t('collection.draft', {
                      world: planetName(state, pickupTrip.current.id),
                      when: formatWhen(state, pickupTrip.plan.pickupAt - state.time),
                    })}
          </p>
          <a href="#home?section=charter">{t('aim.viewCollection')}</a>
        </div>
      )}
      <header className="screen-header">
        <h2>{t('fleet.title')}</h2>
        <p className="stats">
          <span>
            <Icon name="ui/fleet_slot" />
            {t('fleet.slots', {
              used: usedFleetSlots(state, content),
              total: fleetSlots(state, content),
            })}
          </span>
        </p>
        <div className="segmented tabs-inline" role="tablist">
          {(['missions', 'routes'] as const).map((k) => (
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
              {t(k === 'missions' ? 'fleet.tab.missions' : 'fleet.routes')}
            </button>
          ))}
        </div>
      </header>

      {tab === 'routes' ? (
        <TradeRoutes />
      ) : (
        <>
          <IncomingList />
          <EarthDesk key={planet.id} />

          <section>
            <h2 className="section-title">{t('fleet.inFlight')}</h2>
            <InFlight />
          </section>

          <section className="panel mission-form">
            {/* A second launch at the top, so a ready mission needs no scrolling. */}
            {withCargo && !reason && <CollectionCost cost={cmd.cargo} />}
            <div className="mission-head">
              <h3>{t('fleet.newMission')}</h3>
              <div className="mission-head-launch">
                {reason ? (
                  <span className="blocked">{reason}</span>
                ) : (
                  <span className="hint">{message ?? summary}</span>
                )}
                {launchButton}
              </div>
            </div>
            <div className="chips presets" role="group" aria-label={t('preset.label')}>
              {presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="quiet"
                  disabled={!p.available}
                  onClick={p.apply}
                >
                  {t(`preset.${p.id}`)}
                </button>
              ))}
            </div>
            <fieldset>
              <legend>{t('fleet.mission')}</legend>
              <div className="mission-choices">
                {MISSIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={m === mission ? 'selected' : undefined}
                    aria-pressed={m === mission}
                    disabled={m !== mission && !reachable(m)}
                    title={m !== mission && !reachable(m) ? t('fleet.noTargetFor') : undefined}
                    onClick={() => {
                      chooseMission(m);
                    }}
                  >
                    <Icon name={MISSION_ICON[m]} />
                    {t(`mission.${m}.name`)}
                  </button>
                ))}
              </div>
              <p className="hint">{t(`mission.${mission}.description`)}</p>
              {mission === 'colonise' && <p className="hint">{t('sheet.anchorWatch')}</p>}
              {mission === 'export' && <KitGuide topic="export" />}
              {mission === 'export' && quote && (
                <ExportDesk
                  quote={{
                    ...quote,
                    qualifies:
                      quote.qualifies && (blocker === null || blocker === 'wouldBreakCharter'),
                  }}
                  buyer={buyer}
                  setBuyer={setBuyer}
                  passage={passage}
                  setPassage={setPassage}
                  carryLot={carryLot}
                  setCarryLot={setCarryLot}
                  cargo={cargo}
                />
              )}
              {breaksCharter && (
                <div className="impound-notice">
                  <p>{t(mission === 'export' ? 'export.impound' : 'export.attackLambda')}</p>
                  <p className="hint">{t('export.impoundSign')}</p>
                  <BreakConsequence />
                  <label>
                    <input
                      type="checkbox"
                      checked={confirmBreak}
                      onChange={(e) => {
                        setConfirmBreak(e.target.checked);
                      }}
                    />{' '}
                    {t('export.confirmBreak')}
                  </label>
                </div>
              )}
              {/* Greyed-out missions say why in words: a phone shows no tooltip. */}
              {MISSIONS.some((m) => m !== mission && !reachable(m)) && (
                <p className="hint">
                  {t('fleet.noTargetList', {
                    missions: MISSIONS.filter((m) => m !== mission && !reachable(m))
                      .map((m) => t(`mission.${m}.name`))
                      .join(', '),
                  })}
                </p>
              )}
            </fieldset>

            <fieldset>
              <legend>{t('fleet.target')}</legend>
              <div className="inline-fields">
                <label>
                  {t('fleet.system')}
                  <NumberInput min={1} max={planets.systems} value={system} onValue={setSystem} />
                </label>
                <label>
                  {t('fleet.slot')}
                  <NumberInput
                    min={1}
                    max={planets.slotsPerSystem}
                    value={slot}
                    onValue={setSlot}
                  />
                </label>
              </div>
              {field && (
                <p className="hint">{t('galaxy.debris', { debris: formatAmounts(field) })}</p>
              )}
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
              {wrongTarget && (
                <p className="blocked">
                  {t(`error.${wrongTarget}`)}
                  {repairTarget && (
                    <button
                      type="button"
                      className="quiet"
                      onClick={() => {
                        setSystem(repairTarget.system);
                        setSlot(repairTarget.slot);
                      }}
                    >
                      {t('fleet.chooseValidTarget')}
                    </button>
                  )}
                </p>
              )}
              {contract && (
                <p className="hint">
                  {contract.guarantee
                    ? t('fleet.guaranteed', {
                        amount: formatExact(contract.amount),
                        time: formatDuration(contract.deadline - state.time),
                      })
                    : t('fleet.contract', {
                        amount: formatNumber(contract.amount),
                        resource: t(`resource.${contract.resource}`).toLowerCase(),
                        reward: formatNumber(contract.reward.amount),
                        rewardResource: contract.reward.inNotes
                          ? t('notes.word')
                          : t(`resource.${contract.reward.resource}`).toLowerCase(),
                        time: formatDuration(contract.deadline - state.time),
                      })}
                </p>
              )}
            </fieldset>

            <fieldset>
              <legend>{t('fleet.ships')}</legend>
              {stationed.length === 0 && <p className="empty">{t('fleet.none')}</p>}
              <ul className="ship-picker">
                {stationed.map(([id, n]) => {
                  const takes = missionAccepts(mission, id);
                  return (
                    <li key={id} className={takes ? undefined : 'not-taken'}>
                      <UnitImage id={id} className="thumb small" />
                      <span>{t(`unit.${id}.name`)}</span>
                      <span className="level">/ {formatNumber(n)}</span>
                      {takes ? (
                        <>
                          <NumberInput
                            max={n}
                            value={ships[id] ?? 0}
                            aria-label={t(`unit.${id}.name`)}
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
                        </>
                      ) : (
                        <span className="not-taken-why">
                          {t('fleet.notTaken', { mission: t(`mission.${mission}.name`) })}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </fieldset>

            {withCargo && (
              <fieldset>
                <legend>{t('fleet.cargo')}</legend>
                {destination && (mission === 'transport' || mission === 'station') && (
                  <DeliveryRoom planet={destination} cargo={cargo} />
                )}
                <CargoFields
                  cargo={cargo}
                  onCargo={setCargo}
                  capacity={quote?.room ?? capacity}
                  stock={stock}
                  flightFuel={plan?.fuel ?? 0}
                />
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
                <dd>{formatMoment(state.time + plan.seconds)}</dd>
                <dt>{t('fleet.fuel')}</dt>
                <dd>{formatNumber(plan.fuel)}</dd>
                <dt>{t('fleet.capacity')}</dt>
                <dd>{formatNumber(plan.cargoCapacity)}</dd>
              </dl>
            )}

            {(mission === 'raid' || mission === 'occupy') && (
              <div className="target-intel">
                <strong>{t('fleet.intel')}</strong>
                {targetIntel ? (
                  <IntelSummary intel={targetIntel} dated />
                ) : (
                  <p className="hint">{t('fleet.noIntel')}</p>
                )}
                {loot && (
                  <p className="hint">
                    {t(loot.capped ? 'fleet.lootCapped' : 'fleet.loot', {
                      loot: formatAmounts(loot.loot),
                    })}
                  </p>
                )}
              </div>
            )}

            {(mission === 'raid' || mission === 'occupy') && hasShips && (
              <p className="hint">
                <strong>
                  {targetIntel
                    ? t('fleet.forecastFrom', {
                        age: formatDuration(state.time - targetIntel.time),
                      })
                    : t('fleet.forecast')}
                  :{' '}
                </strong>
                {forecast
                  ? t('fleet.forecastResult', {
                      outcome: t(`outcome.${forecast.outcome}`),
                      ours: formatNumber(countsValue(forecast.attackerLost, content)),
                      theirs: formatNumber(countsValue(forecast.defenderLost, content)),
                    })
                  : t('fleet.forecastNone')}
                {forecast?.outcome === 'draw' && (
                  <> {t('fleet.drawLimit', { rounds: content.combat.rounds })}</>
                )}
                {mission === 'occupy' &&
                  forecast?.outcome === 'attacker' &&
                  (forecast.attackerLost.garrisonShip ?? 0) >= (chosen.garrisonShip ?? 0) && (
                    <> {t('fleet.noGarrison')}</>
                  )}
              </p>
            )}

            {/* The one control that commits: set apart, on the right, after everything that can change. */}
            <div className="launch-row">
              <div className="launch-summary">
                {withCargo && !reason && <CollectionCost cost={cmd.cargo} />}
                {reason && <p className="blocked">{reason}</p>}
                {message && <p className="hint">{message}</p>}
                <p className="hint">{summary}</p>
              </div>
              {launchButton}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
