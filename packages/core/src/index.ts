/**
 * Pure game logic. See docs/ARCHITECTURE.md sections 5 to 11.
 * No I/O, no DOM, no clock, no Math.random. Time and randomness are passed in.
 */

/** Integer seconds since the save was created. */
export type GameTime = number;

export type { Content } from '@slow-matter/content';
