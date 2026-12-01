import { describe, expect, it } from 'vitest';
import { loadContent } from '@slow-matter/content';
import { runBot } from './bot/model';

const content = loadContent();

describe('balance bot', () => {
  it('plays deterministically and grows the economy', () => {
    const a = runBot(content, { seed: 3, difficulty: 'standard', days: 4 });
    const b = runBot(content, { seed: 3, difficulty: 'standard', days: 4 });
    expect(a).toStrictEqual(b);
    const [first, last] = [a.days[0], a.days[a.days.length - 1]];
    expect(last?.productionPerDay).toBeGreaterThan(first?.productionPerDay ?? 0);
    expect(last?.homeMetalMine).toBeGreaterThan(5);
    expect(a.commands).toBeGreaterThan(50);
  });
});
