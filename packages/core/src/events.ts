import type { GameState, ScheduledEvent } from './state';

type Unsequenced = ScheduledEvent extends unknown ? Omit<ScheduledEvent, 'seq'> : never;

/** Adds an event in (time, seq) order. Events can never be scheduled in the past. Mutates the draft. */
export function schedule(draft: GameState, event: Unsequenced): void {
  if (!Number.isInteger(event.time) || event.time < draft.time) {
    throw new RangeError(
      `cannot schedule ${event.kind} at ${String(event.time)}, now is ${String(draft.time)}`,
    );
  }
  const seq = draft.nextEventSeq++;
  const full = { ...event, seq } as ScheduledEvent;
  // seq is the largest so far, so the event goes after every event at the same time.
  let i = draft.events.length;
  while (i > 0 && (draft.events[i - 1]?.time ?? 0) > full.time) i--;
  draft.events.splice(i, 0, full);
}

export function unschedule(draft: GameState, match: (event: ScheduledEvent) => boolean): void {
  draft.events = draft.events.filter((e) => !match(e));
}
