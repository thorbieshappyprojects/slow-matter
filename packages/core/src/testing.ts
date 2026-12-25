/** Test helpers. Not exported from the package. */
import { loadContent, type Content } from '@slow-matter/content';
import { applyCommand, type Command } from './commands';
import { cloneState } from './clone';
import { newGame } from './newGame';
import { releaseReserves } from './collection';
import { recompute } from './economy';
import type { GameState, Planet } from './state';

export const content: Content = loadContent();

export function home(state: GameState): Planet {
  const p = state.planets.p1;
  if (!p) throw new Error('no homeworld');
  return p;
}

/** Applies a command that must succeed. */
export function must(state: GameState, command: Command, c: Content = content): GameState {
  const result = applyCommand(state, command, c);
  if (!result.ok) throw new Error(`${command.type} failed: ${result.error}`);
  return result.state;
}

export function queue(state: GameState, building: string): GameState {
  return must(state, { type: 'queueBuilding', planetId: 'p1', building });
}

/** A fixture with the homeworld's buildings set directly and stock topped up. For formula checks only. */
export function withBuildings(
  levels: Record<string, number>,
  stock = 1_000_000,
  options: { difficulty?: string; gameSpeed?: string; research?: Record<string, number> } = {},
): GameState {
  const state = cloneState(newGame(1, content, options));
  state.research.levels = { ...options.research };
  const p = home(state);
  p.buildings = { ...p.buildings, ...levels };
  p.fields = 10_000;
  for (const s of Object.values(p.stocks)) s.amount = stock;
  recompute(state, p, content);
  return state;
}

export function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value)) deepFreeze(v);
  }
  return value;
}

/** A game without pirate or House checks, traders, letters, flares, or collections, for tests of the economy alone. */
export function peaceful(state: GameState): GameState {
  const copy = cloneState(state);
  releaseReserves(copy, content);
  copy.events = copy.events.filter(
    (e) =>
      e.kind !== 'mineSalvage' &&
      e.kind !== 'pirateCheck' &&
      e.kind !== 'houseCheck' &&
      e.kind !== 'sample' &&
      e.kind !== 'convoyArrive' &&
      e.kind !== 'contractOffer' &&
      e.kind !== 'solarFlare' &&
      e.kind !== 'collectionManifest' &&
      e.kind !== 'collectionPickup' &&
      e.kind !== 'seamEvent',
  );
  copy.inbox = copy.inbox.filter((r) => r.kind !== 'letter');
  return copy;
}
