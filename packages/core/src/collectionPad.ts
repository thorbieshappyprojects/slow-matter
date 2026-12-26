import type { GameState, Planet } from './state';
import type { Ratio, Content } from '@slow-matter/content';
import { takeLoot } from './battle';
import { reservedAt } from './stock';
import { settle, scheduleAffordable } from './economy';

export type Pair = { metal: number; crystal: number };
export const pair = (p: Partial<Pair> = {}): Pair => ({
  metal: p.metal ?? 0,
  crystal: p.crystal ?? 0,
});
export const add = (a: Pair, b: Pair): Pair => ({
  metal: a.metal + b.metal,
  crystal: a.crystal + b.crystal,
});
export const sub = (a: Pair, b: Pair): Pair => ({
  metal: a.metal - b.metal,
  crystal: a.crystal - b.crystal,
});
export const isZero = (a: Pair) => a.metal <= 0 && a.crystal <= 0;

/**
 * Breakers take a share of a pad only while Lambda does not guard it: after two short pickups, or
 * after the break. Returns what was taken. Mutates.
 */
export function lootPad(
  draft: GameState,
  planet: Planet,
  share: Ratio,
  cargo: number,
  content: Content,
): { metal: number; crystal: number; fuel: number } {
  if (draft.charter.standing === 'good' || cargo <= 0) return { metal: 0, crystal: 0, fuel: 0 };
  if (draft.charter.manifest) packSavings(draft, content, planet);
  const pad = planet.pad ?? pair();
  if (isZero(pad)) return { metal: 0, crystal: 0, fuel: 0 };
  const taken = takeLoot({ ...pad, fuel: 0 }, share, cargo);
  planet.pad = sub(pad, taken);
  return taken;
}

export const ORE = ['metal', 'crystal'] as const;

export function savings(p: Planet, now: number): Pair {
  return { metal: reservedAt(p.stocks.metal, now), crystal: reservedAt(p.stocks.crystal, now) };
}

export function pledged(p: Planet | undefined, now: number): Pair {
  return p && !p.occupation ? add(p.pad ?? pair(), savings(p, now)) : pair();
}

/** A deposit made after the bill goes straight to the pad, even on an offline advance. */
export function packSavings(draft: GameState, content: Content, world?: Planet): void {
  for (const p of world ? [world] : Object.values(draft.planets)) {
    if (!ORE.some((r) => p.stocks[r].reserve)) continue;
    settle(p, draft.time);
    if (!p.occupation) p.pad = pledged(p, draft.time);
    for (const r of ORE) delete p.stocks[r].reserve;
    scheduleAffordable(draft, p, content);
  }
}
