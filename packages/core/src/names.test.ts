import { describe, expect, it } from 'vitest';
import { cloneState } from './clone';
import { nextColonyNameKey } from './colonies';
import { newGame } from './newGame';
import { content } from './testing';

const key = (n: string) => `colonyName.${n}`;

describe('outpost names', () => {
  it('give Icy worlds ice names and other worlds the general pool, never twice', () => {
    const s = cloneState(newGame(7, content));
    const icy = nextColonyNameKey(s, content, 'cryogenic');
    const plain = nextColonyNameKey(s, content, 'oreRich');
    expect(content.planets.icyColonyNames.map(key)).toContain(icy);
    expect(content.planets.colonyNames.map(key)).toContain(plain);
    const all = [icy, plain];
    for (let i = 0; i < 40; i++)
      all.push(nextColonyNameKey(s, content, i % 2 ? 'cryogenic' : null));
    const named = all.filter((n): n is string => n !== null);
    expect(new Set(named).size).toBe(named.length);
    // Both pools used up: 24 general and 12 ice names, then coordinates.
    expect(named).toHaveLength(36);
  });
});
