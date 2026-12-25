import { FIRST_SUPPORTED_SCHEMA } from './saveMigrations';
import { describe, expect, it } from 'vitest';
import { newGame } from './newGame';
import { SaveError, decodeSave, encodeSave } from './save';
import { SCHEMA_VERSION } from './state';
import { content, home, must, queue, withBuildings } from './testing';

describe('save files', () => {
  it('round-trip the state and wall anchor', () => {
    const state = queue(newGame(5, content), 'metalMine');
    const file = {
      format: 'slow-matter-save' as const,
      state,
      wall: { anchor: 1_700_000_000_000 },
    };
    expect(decodeSave(encodeSave(file))).toStrictEqual(file);
  });

  it('round-trip the wall marks, and drop marks that do not read', () => {
    const state = newGame(5, content);
    const marks = [
      { time: 0, real: 1_700_000_000_000, rate: 1 },
      { time: 3600, real: 1_700_003_600_000, rate: 0 },
    ];
    const file = { format: 'slow-matter-save' as const, state, wall: { anchor: 1, marks } };
    expect(decodeSave(encodeSave(file))).toStrictEqual(file);
    const bad = { ...file, wall: { anchor: 1, marks: [{ time: 'x', real: 1, rate: 1 }] } };
    expect(decodeSave(JSON.stringify(bad)).wall).toStrictEqual({ anchor: 1 });
  });

  it('accept saves without wall bookkeeping', () => {
    const state = newGame(5, content);
    expect(decodeSave(JSON.stringify({ format: 'slow-matter-save', state }))).toStrictEqual({
      format: 'slow-matter-save',
      state,
    });
  });

  it.each([
    ['not json', 'not valid JSON'],
    ['{"format":"other"}', 'not a Slow Matter save'],
    ['{"format":"slow-matter-save"}', 'save has no state'],
    ['{"format":"slow-matter-save","state":{}}', 'save has no schema version'],
    [
      `{"format":"slow-matter-save","state":{"schemaVersion":${String(SCHEMA_VERSION + 1)}}}`,
      'save is from a newer version',
    ],
  ])('reject %s', (text, message) => {
    expect(() => decodeSave(text)).toThrow(SaveError);
    expect(() => decodeSave(text)).toThrow(message);
  });
});

it.each([1, 20, 100, FIRST_SUPPORTED_SCHEMA - 1])(
  'rejects schema %i even with a valid current payload',
  (schemaVersion) => {
    const state = { ...newGame(5, content), schemaVersion };
    expect(() => decodeSave(JSON.stringify({ format: 'slow-matter-save', state }))).toThrow(
      'unsupported save version',
    );
  },
);

it('rejects parseable saves with invalid structure, clock, references or event order', () => {
  const state = newGame(1, content);
  const file = { format: 'slow-matter-save', state };
  for (const value of [
    { ...file, state: { schemaVersion: SCHEMA_VERSION } },
    { ...file, state: { ...state, account: undefined } },
    { ...file, state: { ...state, charter: { ...state.charter, fare: undefined } } },
    { ...file, state: { ...state, campaign: { ...state.campaign, records: undefined } } },
    { ...file, wall: { anchor: -1 } },
    { ...file, state: { ...state, events: [...state.events].reverse() } },
    { ...file, state: { ...state, fleets: { f1: { id: 'f1', origin: 'p999' } } } },
    { ...file, state: { ...state, planets: {} } },
    { ...file, state: { ...state, inbox: [null] } },
    {
      ...file,
      state: {
        ...state,
        charter: { ...state.charter, arrears: { loan: { metal: -1, crystal: 0 } } },
      },
    },
    { ...file, state: { ...state, account: { notes: 200, earned: -200, receipts: [] } } },
  ])
    expect(() => decodeSave(JSON.stringify(value))).toThrow(SaveError);
});

describe('scheduled work in saves', () => {
  const queued = queue(newGame(5, content), 'metalMine');
  const completion = queued.events.find((e) => e.kind === 'buildComplete');
  if (!completion) throw new Error('expected active work');
  const read = (events: unknown[]) =>
    decodeSave(JSON.stringify({ format: 'slow-matter-save', state: { ...queued, events } }));
  it.each([
    { kind: 'buildTypo' },
    { kind: 'sample' },
    { planetId: 'p2' },
    { itemId: 'q999' },
    { itemId: undefined },
    { time: completion.time + 1 },
  ])('rejects a damaged completion %j', (damage) => {
    const events = queued.events.map((e) => (e.kind === 'buildComplete' ? { ...e, ...damage } : e));
    expect(() => read(events)).toThrow(SaveError);
  });
  it('rejects a missing completion, an orphan and a duplicate with a fresh sequence', () => {
    expect(() => read(queued.events.filter((x) => x !== completion))).toThrow(SaveError);
    const duplicate = { ...completion, seq: queued.nextEventSeq };
    const events = [...queued.events, duplicate].sort((a, b) => a.time - b.time || a.seq - b.seq);
    for (const state of [
      { ...queued, events, nextEventSeq: queued.nextEventSeq + 1 },
      { ...queued, planets: newGame(5, content).planets },
    ])
      expect(() => decodeSave(encodeSave({ format: 'slow-matter-save', state }))).toThrow(
        SaveError,
      );
  });
  it('rejects unknown and malformed events even without a job', () => {
    const state = newGame(1, content);
    for (const event of [
      { kind: 'unknown' },
      { kind: 'mineSalvage' },
      { kind: 'raidDetection' },
      { kind: 'pickup', step: 'typo', order: 'x' },
    ]) {
      const events = state.events.map((e, i) => (i ? e : { time: e.time, seq: e.seq, ...event }));
      expect(() =>
        decodeSave(JSON.stringify({ format: 'slow-matter-save', state: { ...state, events } })),
      ).toThrow(SaveError);
    }
  });
});

describe('queue payloads before catch-up and backup rotation', () => {
  function jobs(stock: number) {
    const world = withBuildings({ shipyard: 1, researchLab: 1, solarArray: 6 }, stock, {
      research: { keelCutting: 1 },
    });
    const lab = must(queue(world, 'metalMine'), {
      type: 'queueResearch',
      planetId: 'p1',
      research: 'energySystems',
    });
    return must(lab, { type: 'orderUnits', planetId: 'p1', unit: 'interceptor', count: 2 });
  }
  it.each([0, 100000])('validates waiting and running jobs with stock %i', (stock) => {
    const state = jobs(stock);
    const file = { format: 'slow-matter-save' as const, state };
    expect(decodeSave(encodeSave(file))).toEqual(file);
    const planet = home(state);
    const cases = [
      [
        planet.queue[0],
        [
          { building: undefined },
          { building: 'unknown' },
          { level: undefined },
          { level: 0 },
          { cost: {} },
        ],
      ],
      [
        state.research.queue[0],
        [{ research: 'unknown' }, { research: undefined }, { level: 1.5 }, { cost: undefined }],
      ],
      [
        planet.shipyard[0],
        [
          { unit: undefined },
          { unit: 'unknown' },
          { kind: 'defence' },
          { built: -1 },
          { built: 2 },
          { total: 0 },
          { unitCost: { metal: 1, crystal: 2, fuel: -1 } },
          { unitSeconds: 0 },
        ],
      ],
    ] as const;
    for (const [job, damages] of cases) {
      if (!job) throw new Error('missing job');
      for (const damage of [...damages, { seq: 0.1 }, { id: 'bad' }]) {
        const original = { ...job };
        Object.assign(job, damage);
        expect(() => decodeSave(JSON.stringify(file))).toThrow(SaveError);
        expect(() => encodeSave(file)).toThrow(SaveError);
        for (const key of Object.keys(damage)) Reflect.deleteProperty(job, key);
        Object.assign(job, original);
      }
    }
  });
});
