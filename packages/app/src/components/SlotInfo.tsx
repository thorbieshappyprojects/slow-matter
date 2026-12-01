import { RESOURCES } from '@slow-matter/content';
import { probePurpose, siteEffects, type GameState, type SlotView } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatAmounts, formatClock, formatNumber, formatUnits } from '../format';
import { content, t } from '../i18n';
import { hashFor } from '../screens/screens';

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
        <a className="button quiet" href={link('probe', s.slot)}>
          {t(
            probe === 'survey'
              ? 'galaxy.probe'
              : s.intel
                ? 'galaxy.probeAgain'
                : 'galaxy.probeRead',
          )}
        </a>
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
    </div>
  );
}
