import type { GameState } from './state';

/**
 * Counter-based randomness (ARCHITECTURE.md section 8). A value is a hash of the save seed, a
 * stream name, and that stream's counter, so a new draw in one system never shifts another.
 */
function mix32(x: number): number {
  let h = x >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

function hashString(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function randomUint32(seed: number, stream: string, counter: number): number {
  let h = mix32((seed ^ 0x9e3779b9) >>> 0);
  h = mix32(h ^ hashString(stream));
  h = mix32(h ^ (counter >>> 0));
  return mix32((h + 0x6a09e667) >>> 0);
}

/**
 * Flares and Seam events historically use the next object id as their counter.
 * Each one-off guidance letter takes one id. Ignore those ids so adding a tutorial
 * preserves existing saves' event choices, even after the inbox is cleared.
 */
export function worldEventCounter(state: GameState): number {
  const guidance = state.correspondence.occasions.filter((id) => id.startsWith('guidance:'));
  return state.nextId - guidance.length;
}

/** Draws an integer in [min, max] and advances the stream's counter. Mutates the draft. */
export function drawInt(draft: GameState, stream: string, min: number, max: number): number {
  const counter = draft.rngCounters[stream] ?? 0;
  draft.rngCounters[stream] = counter + 1;
  const u = randomUint32(draft.seed, stream, counter);
  return min + Math.floor((u * (max - min + 1)) / 2 ** 32);
}
