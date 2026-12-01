import { RESOURCES } from '@slow-matter/content';
import { useState } from 'react';
import {
  battleForecast,
  fleetBlocker,
  planetList,
  planFleet,
  probePurpose,
  siteEffects,
  type GameState,
  type SendFleet,
  type SlotView,
} from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatAmounts, formatClock, formatDuration, formatNumber, formatUnits } from '../format';
import { content, t } from '../i18n';
import { hashFor } from '../screens/screens';
import { planetName } from './reportText';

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
function Matchup({ system, slot }: { system: number; slot: number }) {
  const { state, planet } = useGame();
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
      {s.debris && (
        <span className="hint">{t('galaxy.debris', { debris: formatAmounts(s.debris) })}</span>
      )}
      {s.intel && (s.base || s.houseColony) && <Matchup system={system} slot={s.slot} />}
      {s.intel && (
        <span className="hint">
          {t('galaxy.intel', { time: formatClock(s.intel.time) })}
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
 * One probe, sent at once: from the chosen planet if it has one, else from the nearest planet that
 * does. Anything bigger is a mission on the Fleet screen.
 */
function quickProbe(state: GameState, from: string, target: { system: number; slot: number }) {
  const withProbes = planetList(state).filter((p) => !p.occupation && (p.ships.probe ?? 0) > 0);
  const away = (p: { system: number; slot: number }) =>
    p.system === target.system
      ? Math.abs(p.slot - target.slot)
      : 1000 * Math.abs(p.system - target.system);
  const origin =
    withProbes.find((p) => p.id === from) ?? [...withProbes].sort((a, b) => away(a) - away(b))[0];
  if (!origin) return null;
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
  const link = (mission: string, slot: number) => hashFor('fleet', { mission, system, slot });
  const [message, setMessage] = useState<string | null>(null);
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
          <a className="button quiet" href={link('colonise', s.slot)}>
            {t('galaxy.colonise')}
          </a>
        )}
      {contracts.some((c) => c.target.slot === s.slot) && (
        <a className="button quiet" href={link('deliver', s.slot)}>
          {t('galaxy.deliver')}
        </a>
      )}
      {probe && (
        <button type="button" className="quiet" onClick={sendProbe}>
          {t(
            probe === 'survey'
              ? 'galaxy.probe'
              : s.intel
                ? 'galaxy.probeAgain'
                : 'galaxy.probeRead',
          )}
        </button>
      )}
      {(s.houseColony ?? s.occupiedBy) && (
        <a className="button quiet" href={link('occupy', s.slot)}>
          {t(s.occupiedBy ? 'galaxy.retake' : 'galaxy.occupy')}
        </a>
      )}
      {s.houseColony && (
        <a className="button quiet" href={link('raid', s.slot)}>
          {t('galaxy.raid')}
        </a>
      )}
      {s.base && !s.base.destroyed && (
        <a className="button quiet" href={link('raid', s.slot)}>
          {t('galaxy.raid')}
        </a>
      )}
      {s.debris && (
        <a className="button quiet" href={link('salvage', s.slot)}>
          {t('galaxy.salvage')}
        </a>
      )}
      {message && (
        <span className="hint slot-message" role="status">
          {message}
        </span>
      )}
    </div>
  );
}
