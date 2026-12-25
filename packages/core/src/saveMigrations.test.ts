import { expect, it } from 'vitest';
import fixture from './fixtures/schema-102.json';
import { advance } from './advance';
import { decodeSave, encodeSave, NewerSaveError, SaveError } from './save';
import { FIRST_SUPPORTED_SCHEMA, migrateState, migrations } from './saveMigrations';
import { SCHEMA_VERSION } from './state';
import { content, deepFreeze, home } from './testing';

it('requires a contiguous migration chain and a fixture for each supported version', () => {
  const versions = Array.from(
    { length: SCHEMA_VERSION - FIRST_SUPPORTED_SCHEMA + 1 },
    (_, i) => FIRST_SUPPORTED_SCHEMA + i,
  );
  expect(versions).toEqual([fixture.state.schemaVersion]);
  expect(Object.keys(migrations).map(Number)).toEqual(versions.slice(0, -1));
});

it('loads the checked-in campaign, completes the pending job and reopens without losing history', () => {
  const file = decodeSave(JSON.stringify(fixture));
  expect(file.state.schemaVersion).toBe(SCHEMA_VERSION);
  expect(file.wall).toEqual(fixture.wall);
  expect(file.state.inbox).toEqual(fixture.state.inbox);
  expect(file.state.rngCounters).toEqual(fixture.state.rngCounters);
  const end = home(file.state).queue[0]?.endsAt;
  if (!end) throw new Error('missing active build');
  const later = advance(deepFreeze(file.state), end, content);
  expect(home(later).buildings.crystalMine).toBe(1);
  expect(home(later).queue).toEqual([]);
  expect(decodeSave(encodeSave({ ...file, state: later })).state).toEqual(later);
});

it('runs each migration in order, preserves the source and rejects gaps or downgrades', () => {
  const v = FIRST_SUPPORTED_SCHEMA;
  const before = deepFreeze({ schemaVersion: v, original: 7 });
  const result = migrateState(before, v + 2, {
    [v]: (state) => ({ ...state, added: state.original }),
    [v + 1]: (state) => ({ ...state, history: [state.schemaVersion, state.added] }),
  });
  expect(result).toEqual({ schemaVersion: v + 2, original: 7, added: 7, history: [v + 1, 7] });
  expect(before).toEqual({ schemaVersion: v, original: 7 });
  expect(() => migrateState(before, v + 2, { [v]: (s) => s })).toThrow('missing save migration');
  expect(() => migrateState(result, v)).toThrow('unsupported save version');
  const save = (schemaVersion: number) =>
    decodeSave(JSON.stringify({ ...fixture, state: { ...fixture.state, schemaVersion } }));
  expect(() => save(v - 1)).toThrow(SaveError);
  expect(() => save(SCHEMA_VERSION + 1)).toThrow(NewerSaveError);
});
