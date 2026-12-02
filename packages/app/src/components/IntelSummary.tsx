import type { ProbeIntel } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatAmounts, formatMoment, formatUnits } from '../format';
import { t } from '../i18n';

/** The reading depth at which each part shows (GAME_DESIGN.md, probe report detail). */
const DEPTH = { stock: 0, ships: 1, defences: 2, level: 3, research: 4 } as const;

/**
 * What a probe report read: stock, fleet, defences, the yard's tier or the holding's level, and
 * research. It says how deep the reading went and what a deeper one would add.
 */
export function IntelSummary({ intel, dated = false }: { intel: ProbeIntel; dated?: boolean }) {
  const { state } = useGame();
  const units = (u: Readonly<Record<string, number>> | null) =>
    u === null ? t('intel.hidden') : formatUnits(u);
  const yard = Object.values(state.pirates.bases).some(
    (b) => b.system === intel.target.system && b.slot === intel.target.slot,
  );
  const depth = Math.max(-1, Math.min(4, intel.detail));
  const next = depth + 1;
  return (
    <div className="intel">
      {dated && <p className="hint">{t('galaxy.intel', { time: formatMoment(intel.time) })}</p>}
      <p className="hint">
        {depth < DEPTH.stock ? t('intel.faint') : t('intel.depth', { detail: depth })}
      </p>
      <p>
        {t('intel.stock')}: {intel.stock ? formatAmounts(intel.stock) : t('intel.hidden')}
      </p>
      <p>
        {t('intel.ships')}: {units(intel.ships)}
      </p>
      <p>
        {t('intel.defences')}: {units(intel.defences)}
      </p>
      {intel.level !== undefined && intel.level !== null && (
        <p>{t(yard ? 'intel.level.yard' : 'intel.level.holding', { level: intel.level })}</p>
      )}
      {intel.research !== null && <p>{t('intel.research', { level: intel.research })}</p>}
      {next >= 1 && next <= DEPTH.research && (
        <p className="hint">{t('intel.more', { next: t(`intel.step.${String(next)}`) })}</p>
      )}
    </div>
  );
}
