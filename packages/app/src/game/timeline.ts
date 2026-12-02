import type { WallMark } from '@slow-matter/core';

/**
 * Game time to real time (ARCHITECTURE.md section 6). The save keeps fixed points between the two
 * (`WallMark`): one at every pause, unpause, and clock-rate change, and one whenever the clock has
 * drifted from the last. Between two marks the game ran at a known rate, so any game time, past or
 * ahead, falls on one real time. Shown to the player as the local clock time.
 */

/** Oldest marks go first beyond this; times before the oldest kept mark are extrapolated. */
export const MAX_MARKS = 400;

/** How far the real clock may stray from the timeline before a new mark is set. */
export const DRIFT_MS = 60_000;

/**
 * The real time (ms) at which the game stood at `time`, or null without any mark. Marks are in game
 * time order; the last one before `time` holds the rate that carried the game to it.
 */
export function realTimeAt(marks: readonly WallMark[], time: number): number | null {
  const first = marks[0];
  if (!first) return null;
  let mark = first;
  for (const m of marks) {
    if (m.time < time) mark = m;
    else break;
  }
  if (mark.rate > 0) return mark.real + ((time - mark.time) * 1000) / mark.rate;
  // Paused at `time` itself, or a time before the first mark: the wall clock as the best guess.
  return time < mark.time ? mark.real + (time - mark.time) * 1000 : mark.real;
}

/** The timeline with a new mark, unless it says nothing new. Keeps at most MAX_MARKS. */
export function withMark(marks: readonly WallMark[], mark: WallMark): WallMark[] {
  const last = marks[marks.length - 1];
  if (last && last.rate === mark.rate && mark.time >= last.time) {
    const predicted = realTimeAt(marks, mark.time);
    if (predicted !== null && Math.abs(predicted - mark.real) < 1000) return [...marks];
  }
  // A mark never goes back in game time: a later one at the same time replaces what came after.
  const kept = marks.filter((m) => m.time <= mark.time);
  return [...kept, mark].slice(-MAX_MARKS);
}

/** True when the real clock has strayed from the timeline at `time` (a clock change, a lost save). */
export function drifted(marks: readonly WallMark[], time: number, realNow: number): boolean {
  const predicted = realTimeAt(marks, time);
  return predicted === null || Math.abs(predicted - realNow) > DRIFT_MS;
}
