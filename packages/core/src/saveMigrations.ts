import { SCHEMA_VERSION } from './state';

// Earlier playtest campaigns use a different storage namespace and cannot be reconstructed.
export const FIRST_SUPPORTED_SCHEMA = 102;
type RawState = Record<string, unknown>;
type Migration = (state: Readonly<RawState>) => RawState;

// Key each one-step conversion by its input version. The runner owns version increments.
export const migrations: Readonly<Partial<Record<number, Migration>>> = {};

export function migrateState(
  state: RawState,
  target = SCHEMA_VERSION,
  steps = migrations,
): RawState {
  const first = state.schemaVersion;
  if (
    typeof first !== 'number' ||
    !Number.isSafeInteger(first) ||
    first < FIRST_SUPPORTED_SCHEMA ||
    first > target
  )
    throw new Error('unsupported save version');
  let current = state;
  for (let version = first; version < target; version++) {
    const step = steps[version];
    if (!step) throw new Error('missing save migration');
    current = { ...step(current), schemaVersion: version + 1 };
  }
  return current;
}
