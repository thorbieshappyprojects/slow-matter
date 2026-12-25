import type { Content } from '@slow-matter/content';
import type { ResourceAmounts, GameState } from './state';
import { power, floorToNumber, product } from './fraction';
import { researchLevel } from './modifiers';

/** What a level of a field needs: its own entry for a field with levels, else the field's. */
export function researchRequires(content: Content, id: string, level: number) {
  const r = content.researchById[id];
  if (!r) throw new Error(`unknown research "${id}"`);
  return r.levels?.[level - 1]?.requires ?? r.requires;
}

export function researchCost(content: Content, id: string, level: number): ResourceAmounts {
  const r = content.researchById[id];
  if (!r) throw new Error(`unknown research "${id}"`);
  const own = r.levels?.[level - 1];
  if (own) return { ...own.cost };
  const g = power(r.growth, level - 1);
  return {
    metal: floorToNumber(product(r.cost.metal, g)),
    crystal: floorToNumber(product(r.cost.crystal, g)),
    fuel: floorToNumber(product(r.cost.fuel, g)),
  };
}

export function nextResearchLevel(state: GameState, id: string): number {
  return (
    researchLevel(state, id) + state.research.queue.filter((q) => q.research === id).length + 1
  );
}
