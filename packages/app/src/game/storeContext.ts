import { createContext } from 'react';
import type { GameStore } from './gameStore';

export const StoreContext = createContext<GameStore | null>(null);
