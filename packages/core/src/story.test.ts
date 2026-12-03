import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand } from './commands';
import { cloneState } from './clone';
import { nextColonyNameKey } from './colonies';
import { sendLetter, sendOnce } from './letters';
import { grantRecord, meetingHeld } from './story';
import { newGame } from './newGame';
import { decodeSave } from './save';
import { SCHEMA_VERSION, type GameState, type Report } from './state';
import { content, must, peaceful, queue, withBuildings } from './testing';

const DAY = 86_400;
const letters = (s: GameState) =>
  s.inbox.filter((r): r is Extract<Report, { kind: 'letter' }> => r.kind === 'letter');

describe('names', () => {
  it('the homeworld is First Light by default and can be renamed', () => {
    let s = newGame(3, content);
    expect(s.planets.p1?.nameKey).toBe('planet.homeworld');
    expect(content.locale['planet.homeworld']).toBe('First Light');
    s = must(s, { type: 'renamePlanet', planetId: 'p1', name: '  Cold   Harbour ' });
    expect(s.planets.p1?.name).toBe('Cold Harbour');
    for (const bad of ['', '   ', 'x'.repeat(25)]) {
      expect(applyCommand(s, { type: 'renamePlanet', planetId: 'p1', name: bad }, content)).toEqual(
        { ok: false, error: 'invalidName' },
      );
    }
    s = must(s, { type: 'renamePlanet', planetId: 'p1', name: null });
    expect(s.planets.p1?.name).toBeNull();
  });

  it('colonies take every default name once, in an order set by the seed, then none', () => {
    const s = cloneState(newGame(3, content));
    const keys = content.planets.colonyNames.map(() => nextColonyNameKey(s, content));
    expect(new Set(keys).size).toBe(content.planets.colonyNames.length);
    expect(keys.every((k) => k !== null && k in content.locale)).toBe(true);
    expect(nextColonyNameKey(s, content)).toBeNull();
  });

  it('house colonies carry their fixed names', () => {
    const s = newGame(3, content);
    for (const c of Object.values(s.houses.colonies))
      expect(c.nameKey in content.locale).toBe(true);
  });
});

describe('correspondence', () => {
  it('the charter is recorded at once and statements follow weekly', () => {
    const s = newGame(3, content);
    expect(letters(s)).toMatchObject([{ sender: 'lambda', letter: 'charter', time: 0 }]);
    const later = advance(s, 7 * DAY, content);
    expect(letters(later).filter((l) => l.letter.startsWith('statement'))).toMatchObject([
      { sender: 'lambda', letter: 'statement1', period: 1, time: 7 * DAY, planetId: 'p1' },
    ]);
  });

  it('always sends business letters, and flavour letters at most every three days', () => {
    const s = cloneState(newGame(3, content));
    // The charter letter went out on day 0: a statement is business and goes anyway.
    expect(sendLetter(s, content, 'lambda', 'statement')).toBe(true);
    expect(sendLetter(s, content, 'lambda', 'raidSurvived')).toBe(false);
    expect(sendLetter(s, content, 'quench', 'conquestBegins')).toBe(true);
    s.time = 3 * DAY;
    expect(sendLetter(s, content, 'lambda', 'raidSurvived')).toBe(true);
  });

  it('marks a one-time occasion only when its letter went out', () => {
    const s = cloneState(newGame(3, content));
    sendOnce(s, content, 'raidSurvived', 'lambda', 'raidSurvived');
    expect(s.correspondence.occasions).not.toContain('raidSurvived');
    s.time = 3 * DAY;
    sendOnce(s, content, 'raidSurvived', 'lambda', 'raidSurvived');
    expect(s.correspondence.occasions).toContain('raidSurvived');
  });

  it('every letter the game can send has text for its sender', () => {
    const kinds = [
      'charter',
      'statement',
      'statement1',
      'statement2',
      'statement3',
      'firstColony',
      'raidSurvived',
      'exposed',
      'conquestBegins',
      'scouts',
      'ultimatum',
      'launched',
      'occupied',
      'closed',
      'paid',
      'defeated',
      'colonyRaided',
      'colonyTaken',
      'reviewsAhead',
    ];
    const charter = [
      'charter',
      'statement',
      'statement1',
      'statement2',
      'statement3',
      'firstColony',
      'raidSurvived',
      'exposed',
    ];
    for (const house of content.houses.houses) {
      for (const k of kinds) {
        if (charter.includes(k) && house.id !== content.houses.charterHouse) continue;
        expect(`letter.${house.id}.${k}` in content.locale, `letter.${house.id}.${k}`).toBe(true);
      }
    }
  });
});

describe('story in play: the log', () => {
  const beats = [
    'firstBuild',
    'firstResearch',
    'firstSurvey',
    'breakers',
    'clockDrift',
    'fieldsTight',
    'firstColony',
    'firstYard',
    'yardBroken',
    'raidRepelled',
    'raidLost',
    'fleetLost',
    'yardReturned',
  ];

  it('every beat has text', () => {
    for (const b of beats) expect(`letter.log.${b}` in content.locale, b).toBe(true);
  });

  it('logs the first build once, and is not held back by the letter interval', () => {
    let s = peaceful(withBuildings({}, 100_000));
    s = queue(s, 'metalMine');
    s = queue(s, 'metalMine');
    s = advance(s, DAY, content);
    const log = letters(s).filter((l) => l.sender === 'log');
    expect(log.filter((l) => l.letter === 'firstBuild')).toHaveLength(1);
  });

  it('the Chairs write ahead of conquest reviews: a week and three days before', () => {
    const s = advance(newGame(3, content), 12 * DAY, content);
    const ahead = letters(s).filter((l) => l.letter === 'reviewsAhead');
    // Standard: reviews begin on day 14.
    expect(ahead.map((l) => [l.sender, l.time / DAY])).toEqual([
      ['quench', 7],
      ['lambda', 11],
    ]);
  });

  it('notes the slow clock on the charter world after two days', () => {
    const s = advance(newGame(3, content), 2 * DAY + 3600, content);
    expect(letters(s).some((l) => l.sender === 'log' && l.letter === 'clockDrift')).toBe(true);
  });
});

describe('schema 5 migration', () => {
  it('renames the placeholder houses and names existing planets', () => {
    const s = cloneState(newGame(3, content)) as unknown as Record<string, unknown> & GameState;
    // Rebuild what a schema 4 save looked like.
    const old = JSON.parse(
      JSON.stringify(s).replaceAll('"lambda"', '"first"').replaceAll('"quench"', '"far"'),
    ) as Record<string, unknown> & {
      planets: Record<string, Record<string, unknown>>;
      houses: { colonies: Record<string, Record<string, unknown>> };
    };
    old.schemaVersion = 4;
    Reflect.deleteProperty(old, 'correspondence');
    Reflect.deleteProperty(old, 'nextColonyName');
    for (const p of Object.values(old.planets)) {
      Reflect.deleteProperty(p, 'name');
      Reflect.deleteProperty(p, 'nameKey');
    }
    for (const c of Object.values(old.houses.colonies)) Reflect.deleteProperty(c, 'nameKey');
    const { state } = decodeSave(
      JSON.stringify({ format: 'slow-matter-save', state: old }),
      content,
    );
    expect(state.schemaVersion).toBe(SCHEMA_VERSION);
    expect(Object.keys(state.houses.houses).sort()).toEqual(['lambda', 'quench']);
    expect(Object.values(state.houses.colonies).map((c) => c.nameKey)).toEqual(
      Object.values(s.houses.colonies).map((c) => c.nameKey),
    );
    expect(state.planets.p1?.nameKey).toBe('planet.homeworld');
    expect(state.events.some((e) => e.kind === 'houseCheck' && e.house === 'lambda')).toBe(true);
    expect(state.events.some((e) => e.kind === 'statement')).toBe(true);
  });
});

describe('the story layer', () => {
  const entries = (s: GameState) => letters(s).filter((l) => l.sender === 'log');

  it('sends an action beat at once, numbered, and opens its item', () => {
    let s = peaceful(withBuildings({}, 100_000));
    s = queue(s, 'metalMine');
    s = advance(s, DAY / 2, content);
    const first = entries(s).find((l) => l.letter === 'firstBuild');
    expect(first?.entry).toBe(201);
    expect(s.story.sent).toContain('firstBuild');
    expect(s.story.openItems[2]).toBe('open');
    expect(s.story.openItems[1]).toBe('open');
  });

  it('spaces day beats, keeps their order, and lets the log skip an entry on purpose', () => {
    const s = advance(newGame(3, content), 3 * DAY + 3 * 3600, content);
    const log = entries(s);
    const drift = log.find((l) => l.letter === 'clockDrift');
    const gap = log.find((l) => l.letter === 'logGap');
    expect(drift && gap).toBeTruthy();
    if (!drift || !gap) return;
    expect(gap.time - drift.time).toBeGreaterThanOrEqual(2 * 3600);
    // The gap entry takes two numbers: that is the gap.
    expect((gap.entry ?? 0) - (drift.entry ?? 0)).toBeGreaterThanOrEqual(2);
    expect(s.story.openItems[4]).toBe('open');
  });

  it('gives the first statement a figure, and opens the question of the return', () => {
    // A new game as it stands: base income alone gives the return a figure.
    const s = advance(newGame(3, content), 7 * DAY + 60, content);
    const statement = letters(s).find((l) => l.letter === 'statement1');
    expect(statement?.figure).toBeGreaterThan(0);
    expect(s.story.openItems[6]).toBe('open');
    expect(s.story.terms).toContain('return');
  });

  it('begins act 2 with the first colony and has the second Chair write by day 6', () => {
    let s = cloneState(newGame(3, content));
    expect(s.story.act).toBe(1);
    s = advance(s, 6 * DAY + 3 * 3600, content);
    expect(letters(s).some((l) => l.sender === 'quench' && l.letter === 'quenchHello')).toBe(true);
    expect(s.story.openItems[7]).toBe('open');
    const colony = cloneState(s);
    const home = colony.planets.p1;
    if (!home) throw new Error('no homeworld');
    colony.planets.p2 = { ...home, id: 'p2', homeworld: false, slot: home.slot === 1 ? 2 : 1 };
    expect(must(colony, { type: 'pause' }).story.act).toBe(2);
  });

  it('migrates a schema 12 save: sent log beats stay sent, past day beats are not delivered', () => {
    const s = advance(newGame(3, content), 4 * DAY, content);
    const old = JSON.parse(JSON.stringify(s)) as Record<string, unknown>;
    old.schemaVersion = 12;
    Reflect.deleteProperty(old, 'story');
    (old.correspondence as { occasions: string[] }).occasions.push('log:firstBuild');
    const file = JSON.stringify({ format: 'slow-matter-save', state: old });
    const loaded = decodeSave(file, content).state;
    expect(loaded.schemaVersion).toBe(SCHEMA_VERSION);
    expect(loaded.story.sent).toEqual(
      expect.arrayContaining(['firstBuild', 'clockDrift', 'logGap']),
    );
    expect(loaded.story.openItems[2]).toBe('open');
    expect(loaded.story.cardsShown).toEqual([]);
  });
});

describe('records and the meeting', () => {
  it('Proof credits research time to the research under way', () => {
    let s = cloneState(peaceful(withBuildings({ researchLab: 1 }, 100_000)));
    s = must(s, { type: 'queueResearch', planetId: 'p1', research: 'energySystems' });
    const before = s.research.queue[0]?.endsAt ?? 0;
    const draft = cloneState(s);
    grantRecord(draft, content, 'proof', { system: 1, slot: 1 });
    const after = draft.research.queue[0]?.endsAt ?? 0;
    expect(before - after).toBe(Math.min(before - s.time, 41 * 3600));
    expect(draft.story.openItems[10]).toBe('open');
  });

  it('a broken yard brings a carried note a day later, and the meeting pays in a notebook', () => {
    const s = cloneState(newGame(3, content));
    s.story.yardBrokenAt = 7 * DAY;
    const noted = advance(s, 9 * DAY, content);
    const meeting = noted.traders.contracts.find((c) => c.special === 'meeting');
    expect(meeting).toBeDefined();
    if (!meeting) return;
    expect(meeting.resource).toBe('fuel');
    expect(noted.discovered).toContain(meeting.target.system);
    // The note is act 3's gate; acts still open in order, so a game without a colony waits.
    expect(noted.story.sent).toContain('carriedNote');
    const kinds = letters(noted).map((l) => l.letter);
    expect(kinds).toEqual(
      expect.arrayContaining(['carriedNote', 'carriedNoteText', 'handwriting']),
    );
    const met = cloneState(noted);
    meetingHeld(met, content, meeting.target);
    expect(met.story.records).toContain('notebook1');
    expect(met.story.openItems[2]).toBe('closed');
  });
});
