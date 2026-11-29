import { performance } from 'node:perf_hooks';
import { expect, it } from 'vitest';
import { loadContent } from '@slow-matter/content';
import { HOMEWORLD_ID, advance, applyCommand, newGame, type GameState } from '@slow-matter/core';

/** ARCHITECTURE.md section 6: opening the app after a week calls advance once, well under a second. */
it('a week offline advances in well under a second', () => {
  const content = loadContent();
  let state: GameState = newGame(1, content);
  for (const building of ['solarArray', 'metalMine', 'crystalMine', 'solarArray', 'metalMine']) {
    const result = applyCommand(
      state,
      { type: 'queueBuilding', planetId: HOMEWORLD_ID, building },
      content,
    );
    if (!result.ok) throw new Error(result.error);
    state = result.state;
  }
  const began = performance.now();
  state = advance(state, 7 * 24 * 3600, content);
  expect(performance.now() - began).toBeLessThan(250);
  // A week with pirates active, so raids are processed too.
  expect(state.inbox.filter((r) => r.kind === 'buildComplete')).toHaveLength(5);
});
