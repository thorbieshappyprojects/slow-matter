import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand } from './commands';
import { cloneState } from './clone';
import { nextColonyNameKey } from './colonies';
import { sendLetter } from './letters';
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

  it('sends at most one letter per sender every three days', () => {
    const s = cloneState(newGame(3, content));
    expect(sendLetter(s, content, 'lambda', 'statement')).toBe(false);
    expect(sendLetter(s, content, 'quench', 'conquestBegins')).toBe(true);
    s.time = 3 * DAY;
    expect(sendLetter(s, content, 'lambda', 'statement')).toBe(true);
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
