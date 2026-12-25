import { useContext, useSyncExternalStore } from 'react';
import { clockRate, onClockRateChange } from './timeRate';
import { HOMEWORLD_ID, type GameState, type Planet } from '@slow-matter/core';
import type { GameStore, Snapshot } from './gameStore';
import { StoreContext } from './storeContext';

export function useStore(): GameStore {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore outside GameProvider');
  return store;
}

export function useSnapshot(): Snapshot {
  const store = useStore();
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}

/**
 * For screens that only render with a game loaded. `planet` is the selected planet, which the
 * screens show and command; it falls back to the homeworld.
 */
export function useGame(): {
  state: GameState;
  planet: Planet;
  homeworld: Planet;
  store: GameStore;
} {
  const store = useStore();
  const { state, planetId } = useSnapshot();
  const homeworld = state?.planets[HOMEWORLD_ID];
  if (!state || !homeworld) throw new Error('useGame without a loaded game');
  const selected = state.planets[planetId];
  // An occupied planet cannot be commanded: show the homeworld instead.
  const planet = selected && !selected.occupation ? selected : homeworld;
  return { state, planet, homeworld, store };
}

/** The hidden clock rate, live (timeRate.ts). */
export function useClockRate(): number {
  return useSyncExternalStore(onClockRateChange, clockRate, clockRate);
}
