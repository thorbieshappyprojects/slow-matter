import { expect, it } from 'vitest';
import { loadContent } from '@slow-matter/content';
import { ACHIEVEMENTS, BOARDS } from '@slow-matter/core';
import { SCORES } from '../../feedback/src/scores.ts';

const { settings } = loadContent();

it('matches campaign boards, ordering, achievements and release settings', () => {
  expect(
    Object.entries(SCORES.boards).map(([id, board]) => ({
      id,
      lower: board.direction === 'lower',
    })),
  ).toEqual(BOARDS);
  expect(Object.keys(SCORES.achievements)).toEqual(ACHIEVEMENTS);
  expect(Object.keys(SCORES.difficulties)).toEqual(settings.difficulties.map((d) => d.id));
  expect(Object.keys(SCORES.speeds)).toEqual(
    settings.gameSpeeds.filter((s) => !s.test).map((s) => s.id),
  );
});
