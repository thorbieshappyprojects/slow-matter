import { sandboxOf } from './state';
import type { Content, Drive, ResearchEffect } from '@slow-matter/content';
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
  sum(s, c, 'production', (e) => e.percentPerLevel) + sandboxProductionPercent(s, c);

/** After an ending: the Open Seam and the Third Chair produce more (CAMPAIGN.md section 11). */
function sandboxProductionPercent(s: GameState, c: Content): number {
  const ending = sandboxOf(s);
  return ending === 'raise'
    ? c.vigil.sandbox.raiseProductionPercent
    : ending === 'sail'
      ? c.vigil.sandbox.sailProductionPercent
      : 0;
}
export const cargoBonusPercent = (s: GameState, c: Content) =>
  sum(s, c, 'cargo', (e) => e.percentPerLevel);
export const debrisBonusPercent = (s: GameState, c: Content) =>
  sum(s, c, 'debris', (e) => e.percentPerLevel);
export const sensorsLevel = (s: GameState, c: Content) => sum(s, c, 'sensors', () => 1);
export const fleetSlots = (s: GameState, c: Content) =>
  c.travel.baseFleetSlots + sum(s, c, 'fleetSlots', (e) => e.perLevel);
export const coloniesAllowed = (s: GameState, c: Content) =>
  sum(s, c, 'colonies', (e) => e.perLevel);
export const researchNetworkLevel = (s: GameState, c: Content) =>
  sum(s, c, 'researchNetwork', (e) => e.perLevel);

export function drivePercent(state: GameState, content: Content, drive: Drive): number {
  let total = 0;
  for (const r of content.research) {
    for (const e of r.effects) {
      if (e.type === 'driveSpeed' && e.drive === drive)
        total += e.percentPerLevel * researchLevel(state, r.id);
    }
  }
  return total;
}

/** Fleet fuel reduction in percent, capped. */
export function fuelReductionPercent(state: GameState, content: Content): number {
  let total = 0;
  for (const r of content.research) {
    for (const e of r.effects) {
      if (e.type === 'fleetFuel')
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
