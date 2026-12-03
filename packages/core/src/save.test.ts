import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { newGame } from './newGame';
import { SaveError, decodeSave, encodeSave } from './save';
import { SCHEMA_VERSION } from './state';
import { content, queue } from './testing';

describe('save files', () => {
  it('round-trip the state and wall anchor', () => {
    const state = queue(newGame(5, content), 'metalMine');
    const file = {
      format: 'slow-matter-save' as const,
      state,
      wall: { anchor: 1_700_000_000_000 },
    };
    expect(decodeSave(encodeSave(file), content)).toStrictEqual(file);
  });

  it('round-trip the wall marks, and drop marks that do not read', () => {
    const state = newGame(5, content);
    const marks = [
      { time: 0, real: 1_700_000_000_000, rate: 1 },
      { time: 3600, real: 1_700_003_600_000, rate: 0 },
    ];
    const file = { format: 'slow-matter-save' as const, state, wall: { anchor: 1, marks } };
    expect(decodeSave(encodeSave(file), content)).toStrictEqual(file);
    const bad = { ...file, wall: { anchor: 1, marks: [{ time: 'x', real: 1, rate: 1 }] } };
    expect(decodeSave(JSON.stringify(bad), content).wall).toStrictEqual({ anchor: 1 });
  });

  it('accept saves without wall bookkeeping', () => {
    const state = newGame(5, content);
    expect(
      decodeSave(JSON.stringify({ format: 'slow-matter-save', state }), content),
    ).toStrictEqual({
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
    expect(() => decodeSave(text, content)).toThrow(SaveError);
    expect(() => decodeSave(text, content)).toThrow(message);
  });
});

describe('migrations', () => {
  it('load a schema 1 save from milestone 2 or 3 and add the Seam', () => {
    const v1 = {
      schemaVersion: 1,
      seed: 9,
      time: 500,
      nextEventSeq: 1,
      nextId: 2,
      events: [{ kind: 'buildComplete', time: 572, seq: 0, planetId: 'p1', itemId: 'q1' }],
      rngCounters: { map: 1 },
      planets: {
        p1: {
          id: 'p1',
          homeworld: true,
          system: 20,
          slot: 5,
          fields: 230,
          trait: null,
          buildings: { anchorStation: 1 },
          stocks: {
            metal: { amount: 2420, since: 500, ratePerHour: 40, capacity: 10000 },
            crystal: { amount: 1480, since: 500, ratePerHour: 20, capacity: 10000 },
            fuel: { amount: 500, since: 500, ratePerHour: 10, capacity: 10000 },
          },
          queue: [
            {
              id: 'q1',
              building: 'metalMine',
              level: 1,
              cost: { metal: 80, crystal: 20, fuel: 0 },
              startedAt: 500,
              endsAt: 572,
            },
          ],
        },
      },
      research: { levels: {} },
      inbox: [],
      settings: { difficulty: 'standard', gameSpeed: 'x1', paused: false },
    };
    const { state } = decodeSave(
      JSON.stringify({ format: 'slow-matter-save', state: v1 }),
      content,
    );
    expect(state.schemaVersion).toBe(SCHEMA_VERSION);
    expect(state.discovered).toEqual([20]);
    expect(Object.keys(state.pirates.bases)).toHaveLength(10);
    expect(state.planets.p1?.ships).toEqual({});
    expect(state.planets.p1?.mercenaries).toEqual([]);
    expect(state.traders.contracts).toEqual([]);
    expect(state.events.some((e) => e.kind === 'convoyArrive')).toBe(true);
    expect(state.events.some((e) => e.kind === 'contractOffer')).toBe(true);
    // The pending build still completes.
    const later = advance(state, 600, content);
    expect(later.planets.p1?.buildings.metalMine).toBe(1);
  });
});

describe('story migrations (schema 16 to 18)', () => {
  it('loads a schema 16 save with no act causes and keeps the cards it has seen', () => {
    const state = newGame(9, content);
    const old = JSON.parse(JSON.stringify(state)) as Record<string, unknown>;
    old.schemaVersion = 16;
    const story = old.story as Record<string, unknown>;
    delete story.actBegan;
    story.cardsShown = [1];
    const loaded = decodeSave(JSON.stringify({ format: 'slow-matter-save', state: old }), content);
    expect(loaded.state.schemaVersion).toBe(SCHEMA_VERSION);
    expect(loaded.state.story.actBegan).toEqual({});
    // Wave 2 (schema 18): no stay fees booked before.
    expect(loaded.state.correspondence.stayFees).toBe(0);
    expect(loaded.state.story.cardsShown).toEqual([1]);
    expect(decodeSave(encodeSave(loaded), content)).toStrictEqual(loaded);
  });
});
