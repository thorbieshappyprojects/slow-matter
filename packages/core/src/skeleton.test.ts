import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { loadContent } from '@slow-matter/content';

describe('skeleton', () => {
  it('loads content with an English locale', () => {
    expect(loadContent().locale['game.title']).toBe('Slow Matter');
  });

  it('runs property tests', () => {
    fc.assert(fc.property(fc.integer(), fc.integer(), (a, b) => a + b === b + a));
  });
});
