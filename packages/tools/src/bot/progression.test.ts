import { it, expect } from 'vitest';
import { loadContent } from '@slow-matter/content';
import { progression } from './progression';
import { RecoveryBot, recoveryRun } from './recovery';
import { runBot } from './model';

const content = loadContent();

it('keeps runs with no arrival in the denominator and reports their last stage', () => {
  const results = [4, 5, 6, null].map((firstColonyDay) => ({
    firstColonyDay,
    milestones: { outpostOrdered: 3 },
  }));
  expect(progression(results)).toMatchObject({
    median: 5.5,
    p90: null,
    unfinished: 1,
    stages: { ordered: 1, founded: 3 },
  });
});

it('uses an absolute recovery setting for comparisons without changing live Brutal', () => {
  const bonus = (source: typeof content) =>
    source.settings.difficulties.find((d) => d.id === 'brutal')?.openingRaidRecoveryHours;
  for (const hours of [0, 8]) {
    const bot = new RecoveryBot(1, 'brutal', content, 'expansion', hours);
    expect(bonus(bot.content)).toBe(hours);
  }
  expect(bonus(content)).toBe(8);
});

it.each([8, 55, 57, 62, 68, 96])(
  'expands on Brutal seed %i without extra raid protection',
  (seed) => {
    const result = recoveryRun(new RecoveryBot(seed, 'brutal', content, 'expansion', 0), 10);
    expect(result.first).not.toBeNull();
    expect(result.first).toBeLessThan(10);
  },
  15000,
);

it('compares expansion with passive Freight and recovery on a Hard losing streak', () => {
  // Seed 13 predates Quick Start. Seed 26 still exposes successive losses with the live queues.
  const config = { seed: 26, difficulty: 'hard', days: 8, activeCollections: false };
  const run = runBot(content, { ...config, policy: 'expansion' });
  expect(run.firstColonyDay).toBe(6.03);
  expect(run.milestones.outpostOrdered).toBeDefined();
  expect(run.milestones.outpostLaunched).toBeDefined();
  const control = recoveryRun(new RecoveryBot(26, 'hard', content, 'freight', 0, false), 20);
  expect(control.first).toBeCloseTo(11.7);
  expect(control.triggers).toBe(2);
  const protectedRun = recoveryRun(new RecoveryBot(26, 'hard', content, 'freight', 8, false), 20);
  expect(protectedRun.first).toBeCloseTo(10.65);
  expect(content.settings.difficulties.find((d) => d.id === 'hard')?.raidPauseHours).toBe(12);
}, 20000);

it('a draw breaks the losing streak even when there are two losses before founding', () => {
  const a = recoveryRun(new RecoveryBot(1, 'brutal', content, 'expansion', 0, false), 10);
  const b = recoveryRun(new RecoveryBot(1, 'brutal', content, 'expansion', 8, false), 10);
  expect(a).toMatchObject({ losses: 2, triggers: 0 });
  expect(b).toEqual(a);
}, 15000);
