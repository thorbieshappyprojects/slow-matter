import { describe, expect, it } from 'vitest';
import {
  ContentError,
  bundledContent,
  loadContent,
  parseDecimal,
  translate,
  validateContent,
} from './index';

describe('content', () => {
  it('bundled content is valid', () => {
    expect(loadContent().buildings.length).toBeGreaterThan(0);
  });

  it('parses decimals exactly', () => {
    expect(parseDecimal('1.35')).toEqual({ num: 27, den: 20 });
    expect(parseDecimal('2.0')).toEqual({ num: 2, den: 1 });
    expect(parseDecimal('0.05')).toEqual({ num: 1, den: 20 });
  });

  it('reports every problem with its file and path', () => {
    const buildings = JSON.parse(JSON.stringify(bundledContent.buildings)) as {
      id: string;
      growth: unknown;
      requires?: unknown;
    }[];
    const [first, second] = buildings;
    if (!first || !second) throw new Error('expected buildings');
    first.growth = 1.35;
    second.requires = { buildings: { missingBuilding: 1 } };
    const locale = { ...(bundledContent.locale as Record<string, string>) };
    delete locale['building.solarArray.name'];

    let problems: readonly string[] = [];
    try {
      validateContent({ ...bundledContent, buildings, locale });
    } catch (err) {
      if (err instanceof ContentError) problems = err.problems;
    }
    expect(problems).toEqual([
      `data/buildings.json: 0.growth: Invalid input: expected string, received number`,
    ]);

    first.growth = '1.35';
    try {
      validateContent({ ...bundledContent, buildings, locale });
    } catch (err) {
      if (err instanceof ContentError) problems = err.problems;
    }
    expect(problems).toEqual([
      'data/buildings.json: crystalMine requires unknown building "missingBuilding"',
      'locales/en.json: missing "building.solarArray.name"',
    ]);
  });

  it('fills placeholders and falls back to the key', () => {
    const locale = { hello: '{who} owes {amount}.' };
    expect(translate(locale, 'hello', { who: 'The charter', amount: 5 })).toBe(
      'The charter owes 5.',
    );
    expect(translate(locale, 'missing.key')).toBe('missing.key');
  });
});
