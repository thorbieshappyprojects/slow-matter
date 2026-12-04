import { describe, expect, it } from 'vitest';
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

describe('version 1 saves', () => {
  it('are refused: 2.0 starts a new game', () => {
    const old = { ...newGame(5, content), schemaVersion: 20 };
    const text = JSON.stringify({ format: 'slow-matter-save', state: old });
    expect(() => decodeSave(text)).toThrow('save is from Slow Matter 1');
  });
});
