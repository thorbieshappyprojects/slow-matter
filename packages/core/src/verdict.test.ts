import { describe, expect, it } from 'vitest';
import type { Report } from './state';
import { content } from './testing';
import { readBattle } from './verdict';

type Battle = Extract<Report, { kind: 'battle' }>;

function battle(
  ours: [number, number],
  theirs: [number, number],
  outcome: Battle['outcome'],
  attacking = true,
): Battle {
  const side = (owner: 'player' | 'house', [start, lost]: [number, number]) => ({
    owner,
    start: { interceptor: start },
    lost: lost ? { interceptor: lost } : {},
    research: 0,
  });
  const player = side('player', ours);
  const enemy = side('house', theirs);
  return {
    id: 'r1',
    time: 0,
    kind: 'battle',
    location: { system: 1, slot: 1 },
    planetId: null,
    attacker: attacking ? player : enemy,
    defender: attacking ? enemy : player,
    outcome,
    rounds: 3,
    loot: { metal: 0, crystal: 0, fuel: 0 },
    debris: { metal: 0, crystal: 0 },
    rebuilt: {},
    baseDestroyed: false,
  } as Battle;
}

describe('battle reading', () => {
  it('grades a win by what it cost', () => {
    expect(readBattle(battle([100, 0], [50, 50], 'attacker'), content)?.verdict).toBe('flawless');
    expect(readBattle(battle([100, 10], [50, 50], 'attacker'), content)?.verdict).toBe('easy');
    expect(readBattle(battle([100, 30], [50, 50], 'attacker'), content)?.verdict).toBe('hard');
    expect(readBattle(battle([100, 80], [50, 50], 'attacker'), content)?.verdict).toBe('narrow');
  });

  it('grades a loss by what it took from them, from either side of the fight', () => {
    expect(readBattle(battle([10, 10], [100, 60], 'defender'), content)?.verdict).toBe('close');
    expect(readBattle(battle([10, 10], [100, 5], 'defender'), content)?.verdict).toBe('outmatched');
    expect(readBattle(battle([10, 10], [100, 0], 'attacker', false), content)?.verdict).toBe(
      'crushed',
    );
    expect(readBattle(battle([10, 2], [10, 2], 'draw'), content)?.verdict).toBe('stalemate');
  });

  it('gives the loss shares by value', () => {
    const r = readBattle(battle([100, 25], [40, 10], 'attacker'), content);
    expect(r?.oursLostPercent).toBe(25);
    expect(r?.theirsLostPercent).toBe(25);
  });
});
