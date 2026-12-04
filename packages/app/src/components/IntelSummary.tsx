import { assessTarget, assessmentKey, factorNameKey, type ProbeIntel } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatAmounts, formatMoment, formatUnits } from '../format';
import { content, t } from '../i18n';

/** The reading depth at which each part shows (GAME_DESIGN.md, probe report detail). */
const DEPTH = { stock: 0, ships: 1, defences: 2, level: 3, research: 4 } as const;

/**
 * What a probe report read: stock, fleet, defences, the yard's tier or the holding's level, and
 * research. It says how deep the reading went and what a deeper one would add.
 */
export function IntelSummary({ intel, dated = false }: { intel: ProbeIntel; dated?: boolean }) {
  const { state, planet } = useGame();
  const units = (u: Readonly<Record<string, number>> | null) =>
    u === null ? t('intel.hidden') : formatUnits(u);
  const depth = Math.max(-1, Math.min(4, intel.detail));
  const next = depth + 1;
  // The Factor reads strength against the fleet at hand; the figures stay below (STORY_PLAN.md 9).
  const band = assessTarget(state, planet, intel.target, content);
  const reading =
    intel.ships && intel.defences
      ? t(
          assessmentKey(
            band,
            `${String(intel.time)}:${String(intel.target.system)}:${String(intel.target.slot)}`,
          ),
        )
      : null;
  return (
    <div className="intel">
      {reading && <FactorLine text={reading} />}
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
      {intel.research !== null && <p>{t('intel.research', { level: intel.research })}</p>}
      {next >= 1 && next <= DEPTH.research && (
        <p className="hint">{t('intel.more', { next: t(`intel.step.${String(next)}`) })}</p>
      )}
    </div>
  );
}

/** One line in the Factor's voice, signed. */
export function FactorLine({ text }: { text: string }) {
  const { state } = useGame();
  return (
    <p className="factor-line">
      <span className="factor-name">
        {t('letter.from.factor', { name: t(factorNameKey(state, content)) })}:
      </span>{' '}
      {text}
    </p>
  );
}
