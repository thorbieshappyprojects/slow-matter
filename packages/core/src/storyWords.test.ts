import { describe, expect, it } from 'vitest';
import { cloneState } from './clone';
import { statement } from './letters';
import { newGame } from './newGame';
import type { GameState, Report } from './state';
import { content } from './testing';
import { keelsRecoverable, recordTextKey } from './views';

type Battle = Extract<Report, { kind: 'battle' }>;

describe('story wave 2', () => {
  it('prints the stay fees of the period on the statement and starts the next period at zero', () => {
    const s = cloneState(newGame(4, content));
    s.correspondence.stayFees = 41_200;
    statement(s, { kind: 'statement', time: s.time, period: 1, seq: 0 } as never, content);
    const letter = s.inbox.at(-1) as Extract<Report, { kind: 'letter' }>;
    expect(letter.letter).toBe('statement1');
    expect(letter.fees).toBe(41_200);
    expect(s.correspondence.stayFees).toBe(0);
    expect(s.story.terms).toContain('lien');
  });

  it('counts keels recoverable as the wreck field share of the hulls lost, ships only', () => {
    const s = newGame(4, content);
    const side = (lost: Record<string, number>) => ({
      owner: 'player' as const,
      start: lost,
      lost,
      research: 0,
    });
    const report = {
      kind: 'battle',
      attacker: side({ interceptor: 7 }),
      defender: { ...side({ flakBattery: 20, cruiser: 3 }), owner: 'pirates' as const },
    } as unknown as Battle;
    const k = keelsRecoverable(s, report, content);
    expect(k.hulls).toBe(10);
    // Steady: three tenths of the hulls lost.
    expect(k.keels).toBe(3);
  });

  it('shows a neutral record text until the records it names are held', () => {
    const s: GameState = cloneState(newGame(4, content));
    s.story.records = ['seal'];
    expect(recordTextKey(s, 'seal', content)).toBe('textEarly');
    s.story.records = ['seal', 'proof', 'tally'];
    expect(recordTextKey(s, 'seal', content)).toBe('text');
    expect(recordTextKey(s, 'tally', content)).toBe('text');
  });
});
