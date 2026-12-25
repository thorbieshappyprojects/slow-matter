import { RESOURCES, type Content, type Ratio } from '@slow-matter/content';
import { resolveBattle, type BattleResult } from './combat';
import { difficultyOf } from './economy';
import { floorToNumber, product } from './fraction';
import { debrisBonusPercent, type CombatResearch } from './modifiers';
import { drawInt } from './rng';
import {
  coordKey,
  type Coordinates,
  type Debris,
  type GameState,
  type ResourceAmounts,
  type UnitCounts,
} from './state';
import { cleanCounts, unitOf } from './units';

export interface BattleInput {
  location: Coordinates;
  attacker: {
    owner: 'player' | 'pirates' | 'house' | 'vigil';
    ships: UnitCounts;
    research: CombatResearch;
  };
  defender: {
    owner: 'player' | 'pirates' | 'traders' | 'house' | 'vigil';
    ships: UnitCounts;
    defences: UnitCounts;
    research: CombatResearch;
    /** Extra percentage points of defences rebuilt (Salvage Yard, Fortification). */
    rebuildPoints: number;
    /** Percent of own ships lost in orbit that a Salvage Yard recovers. */
    recoveryPercent: number;
  };
}

export interface BattleOutcome extends BattleResult {
  /** Defender losses split back into ships and defences, after rebuild and recovery. */
  defenderShipsLost: UnitCounts;
  defenderDefencesLost: UnitCounts;
  rebuilt: UnitCounts;
  debris: Debris;
}

function split(lost: UnitCounts, content: Content) {
  const ships: UnitCounts = {};
  const defences: UnitCounts = {};
  for (const [id, n] of Object.entries(lost)) {
    if (unitOf(content, id).kind === 'ship') ships[id] = n;
    else defences[id] = n;
  }
  return { ships, defences };
}

export function spreadBounds(content: Content): [number, number] {
  const toPerMille = (r: Ratio) => floorToNumber(product(1000, r));
  return [toPerMille(content.combat.spreadMin), toPerMille(content.combat.spreadMax)];
}

/** Resolves a battle with spread from the `combat` stream and works out debris and rebuilds. Mutates draft counters only. */
export function fight(draft: GameState, input: BattleInput, content: Content): BattleOutcome {
  const [min, max] = spreadBounds(content);
  const result = resolveBattle(
    { units: input.attacker.ships, research: input.attacker.research },
    {
      units: { ...input.defender.ships, ...input.defender.defences },
      research: input.defender.research,
    },
    content,
    () => drawInt(draft, 'combat', min, max),
  );
  const difficulty = difficultyOf(draft, content);
  const lost = split(result.defenderLost, content);

  // Debris: a share of the metal and crystal cost of destroyed ships, both sides. Defences leave none.
  const playerWon =
    (result.outcome === 'attacker' && input.attacker.owner === 'player') ||
    (result.outcome === 'defender' && input.defender.owner === 'player');
  const bonus = playerWon ? debrisBonusPercent(draft, content) : 0;
  const debris: Debris = { metal: 0, crystal: 0 };
  for (const [id, n] of [...Object.entries(result.attackerLost), ...Object.entries(lost.ships)]) {
    const cost = unitOf(content, id).cost;
    for (const r of ['metal', 'crystal'] as const) {
      debris[r] += floorToNumber(
        product(cost[r] * n, difficulty.debrisShare, { num: 100 + bonus, den: 100 }),
      );
    }
  }

  // A share of destroyed defences is rebuilt for free, up to the ceiling.
  const base = difficulty.defencesRebuilt;
  const ceiling = content.combat.defenceRebuildCeiling;
  let share: Ratio = {
    num: base.num * 100 + input.defender.rebuildPoints * base.den,
    den: base.den * 100,
  };
  if (share.num * ceiling.den > ceiling.num * share.den) share = ceiling;
  const rebuilt: UnitCounts = {};
  const defencesLost: UnitCounts = {};
  for (const [id, n] of Object.entries(lost.defences)) {
    const back = floorToNumber(product(n, share));
    if (back > 0) rebuilt[id] = back;
    if (n - back > 0) defencesLost[id] = n - back;
  }
  const shipsLost: UnitCounts = {};
  for (const [id, n] of Object.entries(lost.ships)) {
    const back = Math.floor((n * input.defender.recoveryPercent) / 100);
    if (back > 0) rebuilt[id] = back;
    if (n - back > 0) shipsLost[id] = n - back;
  }

  return {
    ...result,
    attackerLost: cleanCounts(result.attackerLost),
    defenderShipsLost: cleanCounts(shipsLost),
    defenderDefencesLost: cleanCounts(defencesLost),
    rebuilt: cleanCounts(rebuilt),
    debris,
  };
}

export function addDebris(draft: GameState, at: Coordinates, debris: Debris): void {
  if (debris.metal === 0 && debris.crystal === 0) return;
  const key = coordKey(at);
  const field = draft.debris[key] ?? { metal: 0, crystal: 0 };
  draft.debris[key] = {
    metal: field.metal + debris.metal,
    crystal: field.crystal + debris.crystal,
  };
}

/** Takes `share` of each available resource, then scales everything down to fit the cargo space. */
export function takeLoot(available: ResourceAmounts, share: Ratio, cargo: number): ResourceAmounts {
  const want = {
    metal: floorToNumber(product(available.metal, share)),
    crystal: floorToNumber(product(available.crystal, share)),
    fuel: floorToNumber(product(available.fuel, share)),
  };
  const total = want.metal + want.crystal + want.fuel;
  if (total <= cargo) return want;
  const scaled = { metal: 0, crystal: 0, fuel: 0 };
  for (const r of RESOURCES) scaled[r] = total === 0 ? 0 : Math.floor((want[r] * cargo) / total);
  return scaled;
}
