import { describe, expect, it } from 'vitest';
import { cloneState } from './clone';
import { campaignCheck, independenceCheck } from './campaign';
import { makePlanet } from './colonies';
import { recompute } from './economy';
import { breakCharter } from './exports';
import { probePurpose } from './fleets';
import { leadsOnProbe } from './leads';
import { newGame } from './newGame';
import type { GameState } from './state';
import { content, home } from './testing';

const DAY = 86_400;

const letters = (s: GameState) =>
  s.inbox.flatMap((r) => (r.kind === 'letter' ? [`${r.sender}.${r.letter}`] : []));

function withSeat(s: GameState, id: string, name: string, system: number): void {
  const p = makePlanet(
    id,
    { system, slot: 9, fields: 200, trait: null },
    false,
    s.time,
    content,
    undefined,
    `houseColony.${name}`,
  );
  s.planets[id] = p;
  recompute(s, p, content);
}

/** Runs the daily checks from the current day to `to`. */
function daysTo(s: GameState, to: number): void {
  for (let d = Math.floor(s.time / DAY); d <= to; d++) {
    s.time = d * DAY + 1;
    campaignCheck(s, content);
    campaignCheck(s, content);
  }
}

describe('letters that fit the run (audit result, 2026-12-14)', () => {
  it('after a break before any pickup: no buyers letter, the tender acknowledges independence, the captain has not met the founder', () => {
    const s = cloneState(newGame(3, content));
    home(s).buildings.metalMine = 2;
    campaignCheck(s, content);
    breakCharter(s, content);
    withSeat(s, 'p2', 'forge', 40);
    s.campaign.milestones.push('ownFreighter');
    daysTo(s, 12);
    const sent = letters(s);
    expect(sent).not.toContain('lambda.buyers');
    expect(sent).toContain('assay.tenderIndependent');
    expect(sent).toContain('lambda.collectorOrdersEarly');
    expect(sent).not.toContain('lambda.collectorOrders');
  });

  it('sends Orrel and Vale clues before the surveys, and testimony after', () => {
    const before = cloneState(newGame(3, content));
    daysTo(before, 16);
    expect(letters(before)).toEqual(
      expect.arrayContaining(['orrel.junctionClue', 'vale.tankFarmClue']),
    );
    const after = cloneState(newGame(3, content));
    for (const [letter, milestone] of [
      ['junctionClue', 'lead:anik:orders'],
      ['tankFarmClue', 'lead:neri:receipt'],
    ] as const) {
      const clue = before.inbox.find((r) => r.kind === 'letter' && r.letter === letter);
      if (clue?.kind !== 'letter' || !clue.target) throw new Error(letter);
      expect(probePurpose(after, clue.target, content)).toBe('intel');
      leadsOnProbe(after, clue.target);
      expect(after.campaign.milestones).toContain(milestone);
    }
    daysTo(after, 16);
    expect(letters(after)).toEqual(
      expect.arrayContaining(['orrel.junctionRecord', 'vale.tankFarm']),
    );
  });

  it('writes the epilogue from the run: Quench to the holder of Forge, the captain by the loan', () => {
    const s = cloneState(newGame(3, content));
    withSeat(s, 'p2', 'forge', 40);
    withSeat(s, 'p3', 'registry', 1);
    s.charter.period = 3;
    s.time = 20 * DAY;
    independenceCheck(s, true);
    daysTo(s, 40);
    const sent = letters(s);
    expect(sent).toContain('quench.yardTaken');
    expect(sent).toContain('lambda.captainLastOwed');
    expect(sent).not.toContain('lambda.captainLast');
  });
});
