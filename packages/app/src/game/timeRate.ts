/**
 * The hidden clock rate (QUESTIONS.md point 82): this device's game clock can run faster than the
 * wall clock, as if real time ran 2 to 300 times as fast. Everything follows, raids and
 * warnings included, also while the app is closed, because the game reads only this clock. No rule
 * changes: like time away, it only moves the clock.
 *
 * The rate is a device setting, not part of the save. Changing it keeps the clock continuous, so
 * the game catches up at the old rate up to the change and at the new rate after it.
 */

/** At real time `real` (ms) the game clock read `virtual` (ms); since then it runs at `rate`. */
export interface RateClock {
  rate: number;
  real: number;
  virtual: number;
}

/** The plain wall clock. */
export const WALL: RateClock = { rate: 1, real: 0, virtual: 0 };

/** The game clock at real time `realNow`. */
export function readClock(clock: RateClock, realNow: number): number {
  return clock.virtual + (realNow - clock.real) * clock.rate;
}

/** The real time at which the game clock reaches `virtual`. For notifications and clock times. */
export function realTimeOf(clock: RateClock, virtual: number): number {
  return clock.real + (virtual - clock.virtual) / clock.rate;
}

/** The same clock from `realNow` on, at a new rate. */
export function withRate(clock: RateClock, rate: number, realNow: number): RateClock {
  return { rate, real: realNow, virtual: readClock(clock, realNow) };
}

/** A stored clock, or the wall clock if there is none or it does not read. */
export function parseClock(raw: string | null): RateClock {
  if (raw === null) return WALL;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return WALL;
    const { rate, real, virtual } = value as Record<string, unknown>;
    if (
      typeof rate === 'number' &&
      rate >= 1 &&
      rate <= 300 &&
      Number.isFinite(rate) &&
      typeof real === 'number' &&
      Number.isSafeInteger(real) &&
      real >= 0 &&
      typeof virtual === 'number' &&
      Number.isSafeInteger(virtual) &&
      virtual >= 0
    )
      return { rate, real, virtual };
  } catch {
    // Unreadable: the wall clock.
  }
  return WALL;
}

const KEY = 'slow-matter.clockRate';
const listeners = new Set<() => void>();

function load(): RateClock {
  try {
    return parseClock(localStorage.getItem(KEY));
  } catch {
    return WALL;
  }
}

let current = load();

/** The game clock now (ms). The one clock the game store and the notification schedule read. */
export function gameClockNow(): number {
  return readClock(current, Date.now());
}

/** The real time (ms) at which the game clock reads `virtual`. */
export function toRealTime(virtual: number): number {
  return realTimeOf(current, virtual);
}

export function clockRate(): number {
  return current.rate;
}

/**
 * At ×1, virtual is the instant the last accelerated interval ended, in the
 * same units as a save anchor. setClockRate never rewrites it for ×1 → ×1.
 * This persists across reloads even when another campaign changed the rate.
 */
export function acceleratedSince(anchor: number, clock = current): boolean {
  return clock.rate > 1 || clock.virtual > anchor;
}

export function setClockRate(rate: number): void {
  if (rate === current.rate) return;
  current = withRate(current, rate, Date.now());
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Storage off: the rate holds until the app closes.
  }
  for (const listener of listeners) listener();
}

export function onClockRateChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
