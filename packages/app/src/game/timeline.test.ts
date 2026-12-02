import { describe, expect, it } from 'vitest';
import { MAX_MARKS, drifted, realTimeAt, withMark } from './timeline';

const H = 3600;
const START = 1_700_000_000_000;

describe('timeline', () => {
  it('has no answer without marks', () => {
    expect(realTimeAt([], 100)).toBeNull();
  });

  it('runs on from a mark at its rate, past and ahead', () => {
    const marks = [{ time: 0, real: START, rate: 1 }];
    expect(realTimeAt(marks, H)).toBe(START + H * 1000);
    expect(realTimeAt(marks, 10 * H)).toBe(START + 10 * H * 1000);
  });

  it('skips a pause: game time stands still while real time moves on', () => {
    let marks = [{ time: 0, real: START, rate: 1 }];
    marks = withMark(marks, { time: 2 * H, real: START + 2 * H * 1000, rate: 0 });
    // Unpaused a day later.
    marks = withMark(marks, { time: 2 * H, real: START + 26 * H * 1000, rate: 1 });
    expect(realTimeAt(marks, H)).toBe(START + H * 1000);
    expect(realTimeAt(marks, 2 * H)).toBe(START + 2 * H * 1000);
    expect(realTimeAt(marks, 3 * H)).toBe(START + 27 * H * 1000);
  });

  it('follows a clock-rate change', () => {
    let marks = [{ time: 0, real: START, rate: 1 }];
    marks = withMark(marks, { time: H, real: START + H * 1000, rate: 100 });
    // An hour of game time after the change is 36 real seconds.
    expect(realTimeAt(marks, 2 * H)).toBe(START + H * 1000 + 36_000);
    expect(realTimeAt(marks, H / 2)).toBe(START + (H / 2) * 1000);
  });

  it('adds nothing when a mark says nothing new, and keeps the newest', () => {
    const marks = [{ time: 0, real: START, rate: 1 }];
    expect(withMark(marks, { time: H, real: START + H * 1000, rate: 1 })).toHaveLength(1);
    let many = marks;
    for (let i = 1; i <= MAX_MARKS + 10; i++)
      many = withMark(many, { time: i, real: START + i * 5000, rate: 1 });
    expect(many).toHaveLength(MAX_MARKS);
    expect(many[many.length - 1]?.time).toBe(MAX_MARKS + 10);
  });

  it('notices a clock that strayed', () => {
    const marks = [{ time: 0, real: START, rate: 1 }];
    expect(drifted(marks, H, START + H * 1000 + 5000)).toBe(false);
    expect(drifted(marks, H, START + 3 * H * 1000)).toBe(true);
    expect(drifted([], H, START)).toBe(true);
  });
});
