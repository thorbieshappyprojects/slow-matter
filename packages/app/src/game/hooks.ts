import { useContext, useSyncExternalStore } from 'react';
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
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}

/** For screens that only render with a game loaded. */
export function useGame(): { state: GameState; homeworld: Planet; store: GameStore } {
  const store = useStore();
  const { state } = useSnapshot();
  const homeworld = state?.planets[HOMEWORLD_ID];
  if (!state || !homeworld) throw new Error('useGame without a loaded game');
  return { state, homeworld, store };
}
