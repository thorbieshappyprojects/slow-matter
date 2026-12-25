import { useSyncExternalStore } from 'react';
import { planetList, type GameState } from '@slow-matter/core';
import { planetName } from '../components/reportText';

export const orders = ['acquired', 'name', 'orbit'] as const;
type Order = (typeof orders)[number];
const key = 'slow-matter.planetOrder';
const listeners = new Set<() => void>();
function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}
function read(): Order {
  try {
    return orders.find((order) => order === window.localStorage.getItem(key)) ?? 'acquired';
  } catch {
    return 'acquired';
  }
}
let current = read();
export function setPlanetOrder(value: string) {
  const order = orders.find((o) => o === value);
  if (!order) return;
  current = order;
  try {
    window.localStorage.setItem(key, order);
  } catch {
    /* Keep the selection for this session. */
  }
  for (const notify of listeners) notify();
}
const snapshot = () => current;
export const usePlanetOrder = () => useSyncExternalStore(subscribe, snapshot, snapshot);

export function sortedPlanets(state: GameState, order: Order) {
  const list = planetList(state).filter((p) => !p.occupation);
  if (order === 'name')
    list.sort((a, b) =>
      planetName(state, a.id).localeCompare(planetName(state, b.id), 'en', {
        numeric: true,
        sensitivity: 'base',
      }),
    );
  if (order === 'orbit') list.sort((a, b) => a.system - b.system || a.slot - b.slot);
  return list;
}
