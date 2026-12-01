import { useEffect, type ReactNode } from 'react';
import type { GameStore } from './gameStore';
import { StoreContext } from './storeContext';

/** Ticks the store every second and saves when the app goes to the background. */
export function GameProvider({ store, children }: { store: GameStore; children: ReactNode }) {
  useEffect(() => {
    const timer = window.setInterval(() => {
      store.tick();
    }, 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') store.leave();
      else store.comeBack();
    };
    const onPageHide = () => {
      store.persist();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [store]);
  return <StoreContext value={store}>{children}</StoreContext>;
}
