import { describe, expect, it } from 'vitest';
import { WALL, parseClock, readClock, realTimeOf, withRate } from './timeRate';

describe('clock rate', () => {
  it('reads the wall clock by default', () => {
    expect(readClock(WALL, 1_000_000)).toBe(1_000_000);
    expect(realTimeOf(WALL, 1_000_000)).toBe(1_000_000);
  });

  it('runs faster from the change on and stays continuous', () => {
    const fast = withRate(WALL, 10, 5_000);
    expect(readClock(fast, 5_000)).toBe(5_000);
    expect(readClock(fast, 6_000)).toBe(15_000);
    // Back to x1 keeps what was gained.
    const back = withRate(fast, 1, 6_000);
    expect(readClock(back, 6_000)).toBe(15_000);
    expect(readClock(back, 7_000)).toBe(16_000);
  });

  it('turns a game-clock time into the real time it falls on', () => {
    const fast = withRate(WALL, 100, 0);
    // An hour of game clock is 36 real seconds at x100.
    expect(realTimeOf(fast, 3_600_000)).toBe(36_000);
    expect(readClock(fast, realTimeOf(fast, 123_456))).toBeCloseTo(123_456);
  });

  it('falls back to the wall clock for anything it cannot read', () => {
    expect(parseClock(null)).toBe(WALL);
    expect(parseClock('nonsense')).toBe(WALL);
    expect(parseClock('{"rate":0,"real":1,"virtual":1}')).toBe(WALL);
    expect(parseClock('{"rate":5,"real":1,"virtual":2}')).toEqual({ rate: 5, real: 1, virtual: 2 });
  });
});
