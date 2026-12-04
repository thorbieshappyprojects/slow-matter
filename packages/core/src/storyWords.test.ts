import { describe, expect, it } from 'vitest';
import { cloneState } from './clone';
import { statement } from './letters';
import { newGame } from './newGame';
import type { GameState, Report } from './state';
import { content } from './testing';
import {
  assayWeights,
  assessTarget,
  assessmentKey,
  factorNameKey,
  keelsRecoverable,
  recordTextKey,
} from './views';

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

describe('story wave 4', () => {
  it('shows the Assay weights from act 2, a trace apart', () => {
    const s = cloneState(newGame(4, content));
    const report = {
      id: 'r42',
      time: 10,
      kind: 'contractFulfilled',
      contract: { amount: 30_000 },
    } as unknown as Extract<Report, { kind: 'contractFulfilled' }>;
    expect(assayWeights(s, report)).toBeNull();
    s.story.act = 2;
    s.story.actBegan = { 2: { time: 5, cause: 'anchorSet', target: null } };
    const w = assayWeights(s, report);
    expect(w?.out).toBe(30_000);
    expect(30_000 - (w?.in ?? 0)).toBeGreaterThan(0);
    expect(30_000 - (w?.in ?? 0)).toBeLessThanOrEqual(5);
  });
});

describe('story wave 5: the Factor', () => {
  const target = { system: 9, slot: 4 };
  /** A probe reading of the target, and the given fleet at the homeworld. */
  function reading(ships: Record<string, number>, defences: Record<string, number>) {
    const s = cloneState(newGame(4, content));
    const home = Object.values(s.planets).find((p) => p.homeworld);
    if (!home) throw new Error('no homeworld');
    home.ships = ships;
    s.intel['9:4'] = {
      target,
      time: 0,
      detail: 4,
      stock: { metal: 0, crystal: 0, fuel: 0 },
      ships: {},
      defences,
      level: null,
      research: 0,
    };
    return { s, home };
  }

  it('reads the forecast in words: light, heavy, beyond, or no reading', () => {
    let r = reading({ battleship: 20 }, { flakBattery: 2 });
    expect(assessTarget(r.s, r.home, target, content)).toBe('light');
    r = reading({ interceptor: 1 }, { flakBattery: 40, lanceTurret: 10 });
    expect(['heavy', 'beyond']).toContain(assessTarget(r.s, r.home, target, content));
    r = reading({}, { flakBattery: 1 });
    expect(assessTarget(r.s, r.home, target, content)).toBe('beyond');
    const s = cloneState(newGame(4, content));
    const home = Object.values(s.planets).find((p) => p.homeworld);
    if (home) expect(assessTarget(s, home, target, content)).toBe('none');
  });

  it('picks one of three wordings by id, the same every time, and names the Factor by seed', () => {
    expect(assessmentKey('light', 'r12')).toBe(assessmentKey('light', 'r12'));
    expect(assessmentKey('light', 'r12')).toMatch(/^factor\.assess\.light\.[123]$/);
    expect(assessmentKey('none', 'x')).toBe('factor.assess.none');
    const a = factorNameKey(newGame(4, content), content);
    expect(a).toBe(factorNameKey(newGame(4, content), content));
    expect(a in content.locale).toBe(true);
  });
});
