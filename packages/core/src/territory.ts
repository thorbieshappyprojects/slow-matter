import type { Content } from '@slow-matter/content';

/** One run of the sector chart: who claims these systems, and whether Lambda's claim is recognized. */
export interface Claim {
  house: string;
  recognized: boolean;
}

/**
 * Who claims a system (the sector chart in docs/story): Lambda by agreement in the recognized
 * systems, or the named rival House in a disputed one. Lambda's paper claim covers all forty.
 */
export function claimOf(system: number, content: Content): Claim {
  const run = content.houses.territory.find((r) => system >= r.from && system <= r.to);
  if (!run) throw new Error(`system ${String(system)} is not on the sector chart`);
  return { house: run.house, recognized: run.recognized };
}

/** The rival House that disputes a system, or null in recognized territory. */
export function rivalOf(system: number, content: Content): string | null {
  const claim = claimOf(system, content);
  return claim.recognized ? null : claim.house;
}
