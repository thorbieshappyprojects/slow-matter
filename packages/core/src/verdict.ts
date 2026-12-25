import type { Content } from '@slow-matter/content';
import type { BattleSide, Report } from './state';
import { countsValue } from './units';

/**
 * How a fight went for the player, read from a battle report: who won, and what each side lost as
 * a share of the value it brought. The thresholds are in `combat.json` (`verdict`).
 */
export type BattleVerdict =
  'flawless' | 'easy' | 'hard' | 'narrow' | 'stalemate' | 'close' | 'outmatched' | 'crushed';

export interface BattleReading {
  verdict: BattleVerdict;
  /** Percent of the value the player brought (ships and defences) that was lost, 0 to 100. */
  oursLostPercent: number;
  theirsLostPercent: number;
  oursValueLost: number;
  theirsValueLost: number;
}

function lostPercent(side: BattleSide, content: Content): { percent: number; value: number } {
  const start = countsValue(side.start, content);
  const value = countsValue(side.lost, content);
  return { percent: start > 0 ? Math.floor((value * 100) / start) : 0, value };
}

/** The reading of a battle the player fought, or null when the player was not in it. */
export function readBattle(
  report: Extract<Report, { kind: 'battle' }>,
  content: Content,
): BattleReading | null {
  if (report.rounds === 0) return null;
  const attacking = report.attacker.owner === 'player';
  if (!attacking && report.defender.owner !== 'player') return null;
  const ours = lostPercent(attacking ? report.attacker : report.defender, content);
  const theirs = lostPercent(attacking ? report.defender : report.attacker, content);
  const v = content.combat.verdict;
  const won = report.outcome === (attacking ? 'attacker' : 'defender');
  const verdict: BattleVerdict =
    report.outcome === 'draw'
      ? 'stalemate'
      : won
        ? ours.value === 0
          ? 'flawless'
          : ours.percent < v.easyLossPercent
            ? 'easy'
            : ours.percent < v.hardLossPercent
              ? 'hard'
              : 'narrow'
        : theirs.percent >= v.closeKillPercent
          ? 'close'
          : theirs.value > 0
            ? 'outmatched'
            : 'crushed';
  return {
    verdict,
    oursLostPercent: ours.percent,
    theirsLostPercent: theirs.percent,
    oursValueLost: ours.value,
    theirsValueLost: theirs.value,
  };
}
