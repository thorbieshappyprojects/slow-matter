import type { Content, ResearchEffect } from '@slow-matter/content';
import type { GameState } from './state';

/** Effects of research levels. Research applies everywhere at once. */

export function researchLevel(state: GameState, id: string): number {
  return state.research.levels[id] ?? 0;
}

/** Sum of `value(effect) x level` over every research effect of the given type. */
function sum<T extends ResearchEffect['type']>(
  state: GameState,
  content: Content,
  type: T,
  value: (effect: Extract<ResearchEffect, { type: T }>) => number,
): number {
  let total = 0;
  for (const r of content.research) {
    const level = researchLevel(state, r.id);
    if (level === 0) continue;
    for (const effect of r.effects) {
      if (effect.type === type)
        total += value(effect as Extract<ResearchEffect, { type: T }>) * level;
    }
  }
  return total;
}

export const fusionBonusPercent = (s: GameState, c: Content) =>
  sum(s, c, 'fusionOutput', (e) => e.percentPerLevel);
export const solarBonusPercent = (s: GameState, c: Content) =>
  sum(s, c, 'solarOutput', (e) => e.percentPerLevel);
export const productionBonusPercent = (s: GameState, c: Content) =>
  sum(s, c, 'production', (e) => e.percentPerLevel);
export const cargoBonusPercent = (s: GameState, c: Content) =>
  sum(s, c, 'cargo', (e) => e.percentPerLevel);
export const debrisBonusPercent = (s: GameState, c: Content) =>
  sum(s, c, 'debris', (e) => e.percentPerLevel);
export const sensorsLevel = (s: GameState, c: Content) => sum(s, c, 'sensors', () => 1);
export const automatedRoutes = (s: GameState, c: Content) =>
  researchLevel(s, 'logistics') >= c.travel.automatedRoutesLevel;
export const usedFleetSlots = (s: GameState, c: Content) =>
  Object.values(s.fleets).filter((f) => !f.route || !automatedRoutes(s, c)).length;
export const fleetSlots = (s: GameState, c: Content) =>
  c.travel.baseFleetSlots + sum(s, c, 'fleetSlots', (e) => e.perLevel);
export const coloniesAllowed = (s: GameState, c: Content) =>
  sum(s, c, 'colonies', (e) => e.perLevel);
export const researchNetworkLevel = (s: GameState, c: Content) =>
  sum(s, c, 'researchNetwork', (e) => e.perLevel);

/** Flight speed bonus for every ship, in percent (Depth). */
export const speedPercent = (s: GameState, c: Content) =>
  sum(s, c, 'speed', (e) => e.percentPerLevel);

export const fuelReductionPercent = (s: GameState, c: Content) => cappedPercent(s, c, 'fleetFuel');
export const disassemblyRecoveryPercent = (s: GameState, c: Content) =>
  cappedPercent(s, c, 'disassemblyRecovery');

function cappedPercent(
  state: GameState,
  content: Content,
  type: 'fleetFuel' | 'disassemblyRecovery',
): number {
  let total = 0;
  for (const r of content.research) {
    for (const e of r.effects) {
      if (e.type === type)
        total = Math.min(e.maxPercent, total + e.percentPerLevel * researchLevel(state, r.id));
    }
  }
  return total;
}

export interface CombatResearch {
  heatOutput: number;
  cooling: number;
  heatCapacity: number;
  /** Extra heat capacity for defences only. */
  defenceCapacity: number;
  rebuildPoints: number;
}

/** Percent bonuses from the player's research. */
export function playerCombatResearch(state: GameState, content: Content): CombatResearch {
  const stat = (name: 'heatOutput' | 'cooling' | 'heatCapacity') =>
    sum(state, content, 'combatStat', (e) => (e.stat === name ? e.percentPerLevel : 0));
  return {
    heatOutput: stat('heatOutput'),
    cooling: stat('cooling'),
    heatCapacity: stat('heatCapacity'),
    defenceCapacity: sum(state, content, 'fortification', (e) => e.heatCapacityPercentPerLevel),
    rebuildPoints: sum(state, content, 'fortification', (e) => e.rebuildPointsPerLevel),
  };
}

/** The research ids behind the three combat fields, in data order. */
export function combatResearchIds(content: Content): string[] {
  return content.research
    .filter((r) => r.effects.some((e) => e.type === 'combatStat'))
    .map((r) => r.id);
}

/** Average of the player's three combat fields, rounded down. Opponents are set relative to it. */
export function averageCombatLevel(state: GameState, content: Content): number {
  const ids = combatResearchIds(content);
  if (ids.length === 0) return 0;
  return Math.floor(ids.reduce((a, id) => a + researchLevel(state, id), 0) / ids.length);
}

/** Percent bonuses for an opponent with the same level in every combat field. */
export function uniformCombatResearch(level: number, content: Content): CombatResearch {
  const perLevel = (name: 'heatOutput' | 'cooling' | 'heatCapacity') => {
    for (const r of content.research) {
      for (const e of r.effects)
        if (e.type === 'combatStat' && e.stat === name) return e.percentPerLevel;
    }
    return 0;
  };
  return {
    heatOutput: perLevel('heatOutput') * level,
    cooling: perLevel('cooling') * level,
    heatCapacity: perLevel('heatCapacity') * level,
    defenceCapacity: 0,
    rebuildPoints: 0,
  };
}
