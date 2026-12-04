import { describe, expect, it } from 'vitest';
import { claimOf, rivalOf } from './territory';
import { content } from './testing';

describe('the sector chart', () => {
  it('has ten recognized systems and thirty disputed, each with one rival', () => {
    const claims = Array.from({ length: content.planets.systems }, (_, i) =>
      claimOf(i + 1, content),
    );
    expect(claims.filter((c) => c.recognized)).toHaveLength(10);
    expect(claims.filter((c) => c.recognized).every((c) => c.house === 'lambda')).toBe(true);
    const rivals = claims.filter((c) => !c.recognized).map((c) => c.house);
    expect(rivals).toHaveLength(30);
    expect(new Set(rivals)).toEqual(new Set(['orrel', 'vale', 'quench']));
  });

  it('puts home and the exit in recognized systems, Forge with Quench', () => {
    expect(rivalOf(content.planets.homeSystem, content)).toBeNull();
    expect(rivalOf(content.planets.exitSystem, content)).toBeNull();
    expect(rivalOf(40, content)).toBe('quench');
    expect(rivalOf(10, content)).toBe('orrel');
    expect(rivalOf(25, content)).toBe('vale');
  });
});
