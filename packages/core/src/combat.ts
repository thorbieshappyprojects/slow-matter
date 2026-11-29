import type { Content } from '@slow-matter/content';
import type { CombatResearch } from './modifiers';
import type { UnitCounts } from './state';
import { combatStats, type CombatStats } from './units';

/**
 * Battle resolution, GAME_DESIGN.md section 9. Weapons are heat. Up to `rounds` rounds; in each,
 * both sides fire at once using the counts from the start of the round. Fire is split across enemy
 * stacks in proportion to their total heat capacity. Each stack sheds its cooling, keeps the rest
 * as accumulated heat, and loses floor(accumulated / capacity) units in total. Exact integers.
 */

export interface Combatant {
  units: UnitCounts;
  research: CombatResearch;
}

export interface BattleResult {
  rounds: number;
  outcome: 'attacker' | 'defender' | 'draw';
  attackerLost: UnitCounts;
  defenderLost: UnitCounts;
}

interface Stack extends CombatStats {
  count: number;
  alive: number;
  heat: bigint;
}

function stacks(side: Combatant, content: Content): Stack[] {
  return Object.keys(side.units)
    .sort()
    .filter((id) => (side.units[id] ?? 0) > 0)
    .map((id) => ({
      ...combatStats(content, id, side.research),
      count: side.units[id] ?? 0,
      alive: side.units[id] ?? 0,
      heat: 0n,
    }));
}

const armedAlive = (side: Stack[]) => side.some((s) => s.armed && s.alive > 0);

/** Heat each target stack receives from one side's fire this round. */
function incoming(attackers: Stack[], targets: Stack[], spreadPerMille: number): bigint[] {
  const heat = targets.map(() => 0n);
  const totalCapacity = targets.reduce(
    (sum, t) => sum + BigInt(t.alive) * BigInt(t.heatCapacity),
    0n,
  );
  if (totalCapacity === 0n) return heat;
  for (const a of attackers) {
    if (a.alive === 0 || a.heatOutput === 0) continue;
    const fire = BigInt(a.alive) * BigInt(a.heatOutput) * BigInt(spreadPerMille);
    targets.forEach((t, i) => {
      if (t.alive === 0) return;
      const bonus = a.bonus[t.class];
      const num = fire * BigInt(t.alive) * BigInt(t.heatCapacity) * BigInt(bonus?.num ?? 1);
      const den = 1000n * totalCapacity * BigInt(bonus?.den ?? 1);
      heat[i] = (heat[i] ?? 0n) + num / den;
    });
  }
  return heat;
}

function absorb(side: Stack[], heat: bigint[]): void {
  side.forEach((s, i) => {
    if (s.alive === 0) return;
    const shed = BigInt(s.alive) * BigInt(s.cooling);
    const net = (heat[i] ?? 0n) - shed;
    if (net > 0n) s.heat += net;
  });
  for (const s of side) {
    const lost = s.heat / BigInt(s.heatCapacity);
    s.alive = Math.max(0, s.count - Number(lost > BigInt(s.count) ? BigInt(s.count) : lost));
  }
}

function losses(side: Stack[]): UnitCounts {
  const out: UnitCounts = {};
  for (const s of side) if (s.count > s.alive) out[s.unit] = s.count - s.alive;
  return out;
}

/**
 * `spread(round, side)` returns the side's spread factor in per mille (900 to 1100).
 * Pass a constant 1000 for the battle forecast.
 */
export function resolveBattle(
  attacker: Combatant,
  defender: Combatant,
  content: Content,
  spread: (round: number, side: 'attacker' | 'defender') => number,
): BattleResult {
  const a = stacks(attacker, content);
  const d = stacks(defender, content);
  let rounds = 0;
  for (let round = 1; round <= content.combat.rounds; round++) {
    if (!armedAlive(a) || !armedAlive(d)) break;
    rounds = round;
    const toDefender = incoming(a, d, spread(round, 'attacker'));
    const toAttacker = incoming(d, a, spread(round, 'defender'));
    absorb(d, toDefender);
    absorb(a, toAttacker);
  }
  const aArmed = armedAlive(a);
  const dArmed = armedAlive(d);
  const outcome = aArmed && !dArmed ? 'attacker' : dArmed && !aArmed ? 'defender' : 'draw';
  return { rounds, outcome, attackerLost: losses(a), defenderLost: losses(d) };
}
