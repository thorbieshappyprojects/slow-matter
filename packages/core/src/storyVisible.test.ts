import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { cloneState } from './clone';
import { makePlanet } from './colonies';
import { recompute } from './economy';
import { logOnce, sendOnce } from './letters';
import { newGame } from './newGame';
import type { GameState } from './state';
import { content } from './testing';

const DAY = 86_400;

/** Letters that reached the inbox, as "sender.letter", in order. */
const letters = (s: GameState) =>
  s.inbox.flatMap((r) => (r.kind === 'letter' ? [`${r.sender}.${r.letter}`] : []));

/** A new game whose first holding is anchored on the given day, then run to `until`. */
function firstHoldingOn(day: number, until: number, difficulty = 'standard'): GameState {
  let s = newGame(5, content, { difficulty });
  s = advance(s, day * DAY, content);
  s = cloneState(s);
  const holding = makePlanet(
    'p2',
    { system: 3, slot: 6, fields: 180, trait: null },
    false,
    s.time,
    content,
  );
  s.planets.p2 = holding;
  recompute(s, holding, content);
  // What founding a holding sends (colonies.ts coloniseArrives).
  sendOnce(s, content, 'firstColony', 'lambda', 'firstColony', { planetId: 'p2' });
  logOnce(s, content, 'firstColony', { planetId: 'p2' });
  return advance(s, until * DAY, content);
}

describe('story wave 1: the story reaches the player', () => {
  it('delivers every business letter of the first two weeks, with the first holding on day 5', () => {
    const got = letters(firstHoldingOn(5, 15));
    for (const expected of [
      'lambda.charter',
      'lambda.firstColony',
      'lambda.statement1',
      'quench.quenchHello',
      'quench.reviewsAhead',
      'lambda.reviewsAhead',
      'lambda.statement2',
    ])
      expect(got).toContain(expected);
  });

  it('lets the second Chair introduce itself before it gives notice, on every preset', () => {
    for (const difficulty of content.settings.difficulties.map((d) => d.id)) {
      const s = advance(newGame(5, content, { difficulty }), 16 * DAY, content);
      const got = letters(s);
      const hello = got.indexOf('quench.quenchHello');
      const notice = got.indexOf('quench.reviewsAhead');
      expect(hello, difficulty).toBeGreaterThanOrEqual(0);
      if (notice >= 0) expect(hello, difficulty).toBeLessThan(notice);
    }
  });

  it('records what opened an act: the second card names the anchor that was set', () => {
    const s = firstHoldingOn(5, 6);
    expect(s.story.act).toBeGreaterThanOrEqual(2);
    expect(s.story.actBegan[2]).toMatchObject({
      cause: 'anchorSet',
      target: { system: 3, slot: 6 },
    });
  });
});
