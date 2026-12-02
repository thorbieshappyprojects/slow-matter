import { RESOURCES } from '@slow-matter/content';
import { useState } from 'react';
import {
  battleForecast,
  forecastsStills,
  fleetBlocker,
  planetList,
  targetBlocker,
  planFleet,
  probePurpose,
  siteEffects,
  type GameState,
  type Mission,
  type SendFleet,
  type SlotView,
} from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatAmounts, formatMoment, formatDuration, formatNumber, formatUnits } from '../format';
import { content, t } from '../i18n';
import { planetName } from './reportText';
import { MissionSheet } from './MissionSheet';

const signed = (n: number) => (n > 0 ? `+${String(n)}%` : n < 0 ? `−${String(-n)}%` : '±0%');

/** What the planet's distance from the star and its trait do to output, once it has been surveyed. */
function SiteLine({ state, s }: { state: GameState; s: SlotView }) {
  const own = s.planetId ? state.planets[s.planetId] : undefined;
  const trait = own ? own.trait : s.content.kind === 'planet' ? s.content.trait : null;
  if (!own && s.content.kind !== 'planet') return null;
  const e = siteEffects(content, s.slot, trait, own?.homeworld === true);
  if (!e) return null;
  const parts = [
    t('site.solar', { value: signed(e.solar) }),
    t('site.refinery', { value: signed(e.refinery) }),
    ...RESOURCES.flatMap((r) => {
      const v = e.trait[r];
      return v === undefined
        ? []
        : [t('site.trait', { resource: t(`resource.${r}`), value: signed(v) })];
    }),
  ];
  return (
    <span className="hint site-effects" title={t('site.explain')}>
      {parts.join(' · ')}
    </span>
  );
}

/** After a probe: the target's defence against the armed ships the active planet could send. */
function Matchup({ system, slot, floor }: { system: number; slot: number; floor: boolean }) {
  const { state, planet } = useGame();
  // Against stills the tables match only once the Temper record is held.
  if (floor && !forecastsStills(state))
    return <span className="hint">{t('forecast.noTable')}</span>;
  const armed = Object.fromEntries(
    Object.entries(planet.ships).filter(([id, n]) => n > 0 && content.shipsById[id]?.armed),
  );
  if (Object.keys(armed).length === 0)
    return (
      <span className="hint">{t('galaxy.noArmed', { planet: planetName(state, planet.id) })}</span>
    );
  const forecast = battleForecast(state, armed, { system, slot }, content);
  if (!forecast) return null;
  return (
    <span className="hint">
      {t('galaxy.matchup', {
        planet: planetName(state, planet.id),
        outcome: t(`outcome.${forecast.outcome}`),
      })}
    </span>
  );
}

/** Debris, probe reports, and waiting consignments at a slot. */
export function SlotHints({ system, s }: { system: number; s: SlotView }) {
  const { state } = useGame();
  const contracts = state.traders.contracts.filter((c) => c.target.system === system);
  return (
    <>
      <SiteLine state={state} s={s} />
      {s.stillStanding && <span className="hint">{t('slot.stillStanding')}</span>}
      {s.debris && (
        <span className="hint">{t('galaxy.debris', { debris: formatAmounts(s.debris) })}</span>
      )}
      {s.intel && (s.base || s.houseColony || s.floor) && (
        <Matchup system={system} slot={s.slot} floor={s.floor} />
      )}
      {s.intel && (
        <span className="hint">
          {t('galaxy.intel', { time: formatMoment(s.intel.time) })}
          {s.intel.stock && `: ${formatAmounts(s.intel.stock)}`}
          {s.intel.ships && ` · ${t('intel.ships')} ${formatUnits(s.intel.ships)}`}
          {s.intel.defences && ` · ${t('intel.defences')} ${formatUnits(s.intel.defences)}`}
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
    </>
  );
}

/**
 * One probe, sent at once from the chosen planet. Without a probe there the button is off and says
 * where probes are (`probesElsewhere`). Anything bigger is a mission on the Fleet screen.
 */
function quickProbe(state: GameState, from: string, target: { system: number; slot: number }) {
  const origin = state.planets[from];
  if (!origin || origin.occupation || (origin.ships.probe ?? 0) < 1) return null;
  const cmd: SendFleet = {
    type: 'sendFleet',
    origin: origin.id,
    mission: 'probe',
    target,
    ships: { probe: 1 },
    cargo: { metal: 0, crystal: 0, fuel: 0 },
    throttle: 100,
  };
  return { origin, cmd };
}

/** The missions and choices a slot offers. */
export function SlotActions({
  system,
  s,
  discovered,
  onSelect,
}: {
  system: number;
  s: SlotView;
  discovered: boolean;
  /** Called after an own planet is chosen with "Show". */
  onSelect?: () => void;
}) {
  const { state, planet, store } = useGame();
  const contracts = state.traders.contracts.filter((c) => c.target.system === system);
  // Missions open a sheet here; the full Fleet form is one link away from it.
  const [sheet, setSheet] = useState<Mission | null>(null);
  const own = s.planetId !== null && s.planetId !== planet.id && !s.occupiedBy;
  const [message, setMessage] = useState<string | null>(null);
  // The probe button sends from the chosen planet only: off when it has none.
  const hasProbe = (planet.ships.probe ?? 0) > 0;
  const probesAt = hasProbe
    ? undefined
    : planetList(state).find((p) => !p.occupation && (p.ships.probe ?? 0) > 0);
  const sendProbe = () => {
    const target = { system, slot: s.slot };
    const quick = quickProbe(state, planet.id, target);
    if (!quick) {
      setMessage(t('galaxy.noProbes'));
      return;
    }
    const blocker = fleetBlocker(state, content, quick.cmd);
    if (blocker) {
      setMessage(t(`error.${blocker}`));
      return;
    }
    const plan = planFleet(state, content, quick.origin, quick.cmd);
    const error = store.dispatch(quick.cmd);
    setMessage(
      error
        ? t(`error.${error}`)
        : t('galaxy.probeSent', {
            planet: planetName(state, quick.origin.id),
            time: formatDuration(plan.seconds),
          }),
    );
  };
  // Occupy is refused for the target itself (the colony limit, most often): say so on the map.
  const occupyBlocked =
    s.houseColony || s.occupiedBy
      ? targetBlocker(state, content, planet, 'occupy', { system, slot: s.slot })
      : null;
  const view = { discovered };
  const probe =
    s.planetId && !s.occupiedBy ? null : probePurpose(state, { system, slot: s.slot }, content);
  return (
    <div className="slot-actions">
      {s.planetId && s.planetId !== planet.id && !s.occupiedBy && (
        <button
          type="button"
          className="quiet"
          onClick={() => {
            if (s.planetId) store.selectPlanet(s.planetId);
            onSelect?.();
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
          <button
            type="button"
            className="quiet"
            onClick={() => {
              setSheet('colonise');
            }}
          >
            {t('galaxy.colonise')}
          </button>
        )}
      {contracts.some((c) => c.target.slot === s.slot) && (
        <button
          type="button"
          className="quiet"
          onClick={() => {
            setSheet('deliver');
          }}
        >
          {t('galaxy.deliver')}
        </button>
      )}
      {probe && (
        <>
          <button type="button" className="quiet" onClick={sendProbe} disabled={!hasProbe}>
            {t(
              probe === 'survey'
                ? 'galaxy.probe'
                : s.intel
                  ? 'galaxy.probeAgain'
                  : 'galaxy.probeRead',
            )}
          </button>
          {!hasProbe && (
            <span className="hint">
              {probesAt
                ? t('galaxy.probesElsewhere', { planet: planetName(state, probesAt.id) })
                : t('galaxy.noProbes')}
            </span>
          )}
        </>
      )}
      {(s.houseColony ?? s.occupiedBy) && (
        <>
          <button
            type="button"
            className="quiet"
            disabled={occupyBlocked !== null}
            onClick={() => {
              setSheet('occupy');
            }}
          >
            {t(s.occupiedBy ? 'galaxy.retake' : 'galaxy.occupy')}
          </button>
          {occupyBlocked && <span className="hint">{t(`error.${occupyBlocked}`)}</span>}
        </>
      )}
      {s.houseColony && (
        <button
          type="button"
          className="quiet"
          onClick={() => {
            setSheet('raid');
          }}
        >
          {t('galaxy.raid')}
        </button>
      )}
      {((s.base && !s.base.destroyed) || s.floor) && (
        <button
          type="button"
          className="quiet"
          onClick={() => {
            setSheet('raid');
          }}
        >
          {t('galaxy.raid')}
        </button>
      )}
      {s.debris && (
        <button
          type="button"
          className="quiet"
          onClick={() => {
            setSheet('salvage');
          }}
        >
          {t('galaxy.salvage')}
        </button>
      )}
      {own && (
        <button
          type="button"
          className="quiet"
          onClick={() => {
            setSheet('transport');
          }}
        >
          {t('galaxy.sendTo')}
        </button>
      )}
      {message && (
        <span className="hint slot-message" role="status">
          {message}
        </span>
      )}
      {sheet && (
        <MissionSheet
          key={sheet}
          target={{ system, slot: s.slot }}
          initial={sheet}
          onClose={() => {
            setSheet(null);
          }}
        />
      )}
    </div>
  );
}
