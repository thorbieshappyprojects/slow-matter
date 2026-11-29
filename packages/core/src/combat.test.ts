import { describe, expect, it } from 'vitest';
import { resolveBattle } from './combat';
import { uniformCombatResearch } from './modifiers';
import { content } from './testing';
import { countsValue, unitValue } from './units';

const none = uniformCombatResearch(0, content);
const VALUE = 2_000_000;
const fleet = (unit: string) => ({
  units: { [unit]: Math.floor(VALUE / unitValue(content, unit)) },
  research: none,
});
/** Share of each side's value lost, in percent, with the spread fixed at 100%. */
function fight(a: string, d: string): { attacker: number; defender: number } {
  const r = resolveBattle(fleet(a), fleet(d), content, () => 1000);
  return {
    attacker: (countsValue(r.attackerLost, content) * 100) / VALUE,
    defender: (countsValue(r.defenderLost, content) * 100) / VALUE,
  };
}

/** GAME_DESIGN.md section 9, "Equal-value matchups": row attacks column. Only Win and Lose cells. */
const SHIPS = [
  'interceptor',
  'striker',
  'cruiser',
  'battleship',
  'lancer',
  'siegeShip',
  'dreadnought',
];
const TABLE = [
  ['Even', 'Behind', 'Lose', 'Lose', 'Win', 'Win', 'Lose'],
  ['Edge', 'Even', 'Win', 'Behind', 'Win', 'Win', 'Lose'],
  ['Win', 'Lose', 'Even', 'Lose', 'Even', 'Win', 'Lose'],
  ['Win', 'Edge', 'Win', 'Even', 'Lose', 'Win', 'Lose'],
  ['Lose', 'Lose', 'Even', 'Win', 'Even', 'Win', 'Win'],
  ['Lose', 'Lose', 'Lose', 'Lose', 'Lose', 'Even', 'Lose'],
  ['Win', 'Win', 'Win', 'Win', 'Lose', 'Win', 'Even'],
];
const DEFENCES = [
  'flakBattery',
  'lanceTurret',
  'heavyLance',
  'thermalSink',
  'railBattery',
  'plasmaBattery',
];
const VS_DEFENCES = [
  ['Lose', 'Lose', 'Lose', 'Behind', 'Lose', 'Lose'],
  ['Lose', 'Lose', 'Lose', 'Even', 'Lose', 'Lose'],
  ['Lose', 'Lose', 'Lose', 'Lose', 'Lose', 'Lose'],
  ['Behind', 'Lose', 'Lose', 'Even', 'Lose', 'Lose'],
  ['Lose', 'Lose', 'Lose', 'Lose', 'Lose', 'Lose'],
  ['Win', 'Win', 'Win', 'Win', 'Win', 'Lose'],
  ['Even', 'Behind', 'Lose', 'Edge', 'Lose', 'Lose'],
];

function cases(rows: string[][], columns: string[]) {
  return SHIPS.flatMap((a, i) => columns.map((d, j) => [a, d, rows[i]?.[j] ?? ''] as const));
}

/**
 * The table's verdicts compare the share of value each side loses: Win and Edge mean the attacker
 * loses the smaller share, Lose and Behind the larger, Even means within 20 points.
 */
function check(a: string, d: string, cell: string) {
  const lost = fight(a, d);
  if (cell === 'Win' || cell === 'Edge') expect(lost.attacker).toBeLessThan(lost.defender);
  else if (cell === 'Lose' || cell === 'Behind')
    expect(lost.attacker).toBeGreaterThan(lost.defender);
  else expect(Math.abs(lost.attacker - lost.defender)).toBeLessThanOrEqual(20);
}

describe('combat matches the balance model in GAME_DESIGN.md', () => {
  it.each(cases(TABLE, SHIPS))('%s attacking %s: %s', check);
  it.each(cases(VS_DEFENCES, DEFENCES))('%s attacking %s: %s', check);
});
