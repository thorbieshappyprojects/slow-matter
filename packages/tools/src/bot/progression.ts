import type { RunResult } from './model';

/** Nulls rank after the horizon, never as fast runs or omitted observations. */
export function progression(runs: readonly Pick<RunResult, 'firstColonyDay' | 'milestones'>[]) {
  const days = runs.map((r) => r.firstColonyDay ?? Infinity).sort((a, b) => a - b);
  const mid = (days.length - 1) / 2;
  const median = ((days[Math.floor(mid)] ?? Infinity) + (days[Math.ceil(mid)] ?? Infinity)) / 2;
  const p90 = days[Math.ceil(days.length * 0.9) - 1] ?? Infinity;
  const stages = { locked: 0, unlocked: 0, ordered: 0, launched: 0, founded: 0 };
  for (const { firstColonyDay, milestones } of runs) {
    if (firstColonyDay !== null) stages.founded++;
    else if (milestones.outpostLaunched !== undefined) stages.launched++;
    else if (milestones.outpostOrdered !== undefined) stages.ordered++;
    else if (milestones['unlock:colonyShip'] !== undefined) stages.unlocked++;
    else stages.locked++;
  }
  return {
    median: Number.isFinite(median) ? median : null,
    p90: Number.isFinite(p90) ? p90 : null,
    unfinished: days.length - stages.founded,
    stages,
  };
}
