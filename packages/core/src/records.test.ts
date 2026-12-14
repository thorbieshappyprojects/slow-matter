import { describe, expect, it } from 'vitest';
import { cloneState } from './clone';
import { campaignCheck, independenceCheck } from './campaign';
import { makePlanet } from './colonies';
import { recompute } from './economy';
import { newGame } from './newGame';
import { boardValues, readRecords } from './records';
import type { GameState } from './state';
import { content, home } from './testing';

const DAY = 86_400;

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

describe('records and achievements', () => {
  it('reads a save from before records as a fresh start', () => {
    const s = cloneState(newGame(3, content));
    Reflect.deleteProperty(s.campaign, 'records');
    expect(readRecords(s).earned).toEqual({});
    expect(boardValues(s).worlds).toBe(1);
  });

  it('keeps the flagship day, the most worlds and achievements as they happen', () => {
    const s = cloneState(newGame(3, content));
    s.time = 20 * DAY;
    home(s).ships.flagship = 1;
    withSeat(s, 'p2', 'forge', 40);
    withSeat(s, 'p3', 'registry', 1);
    campaignCheck(s, content);
    const r = readRecords(s);
    expect(r.flagshipAt).toBe(20 * DAY);
    expect(r.maxWorlds).toBe(3);
    expect(Object.keys(r.earned)).toEqual(
      expect.arrayContaining(['flagship', 'flagshipBy30', 'yardAndExit']),
    );
    // A world lost later does not lower the record.
    Reflect.deleteProperty(s.planets, 'p3');
    campaignCheck(s, content);
    expect(boardValues(s).worlds).toBe(3);
    expect(boardValues(s).flagshipDays).toBe(20);
  });

  it('sends the letter of each aim once, when it first becomes the aim', () => {
    const s = cloneState(newGame(3, content));
    home(s).buildings.metalMine = 2;
    s.charter.period = 1;
    campaignCheck(s, content);
    campaignCheck(s, content);
    const buyers = s.inbox.filter((r) => r.kind === 'letter' && r.letter === 'buyers');
    expect(buyers).toHaveLength(1);
  });

  it('sends the letter of an aim passed without being shown', () => {
    const s = cloneState(newGame(3, content));
    campaignCheck(s, content);
    home(s).buildings.metalMine = 2;
    campaignCheck(s, content);
    // A second world before the first collection: the second-outpost aim is never shown.
    withSeat(s, 'p2', 'forge', 40);
    s.charter.period = 1;
    campaignCheck(s, content);
    const letters = s.inbox.flatMap((r) => (r.kind === 'letter' ? [r.letter] : []));
    expect(letters).toContain('buyers');
  });

  it('runs on as a sandbox after the Independent Charter', () => {
    const s = cloneState(newGame(3, content));
    withSeat(s, 'p2', 'forge', 40);
    withSeat(s, 'p3', 'registry', 1);
    s.time = 25 * DAY;
    independenceCheck(s, true);
    campaignCheck(s, content);
    expect(readRecords(s).earned.houseFounded).toBeUndefined();
    expect(boardValues(s).independentCharterDays).toBe(25);
    // No forced sale and no other ending from here on.
    home(s).occupation = { house: 'orrel' } as never;
    campaignCheck(s, content);
    expect(s.campaign.ending?.kind).toBe('independent');
  });
});
