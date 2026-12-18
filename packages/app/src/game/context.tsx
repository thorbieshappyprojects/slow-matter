import { useEffect, type ReactNode } from 'react';
import type { GameStore } from './gameStore';
import { alertState, isNativeAlerts } from './alerts';
import { StoreContext } from './storeContext';

/** Ticks the store every second and saves when the app goes to the background. */
export function GameProvider({ store, children }: { store: GameStore; children: ReactNode }) {
  useEffect(() => {
    let timer: number | undefined;
    const resume = () => {
      if (timer === undefined)
        timer = window.setInterval(() => {
          store.tick();
        }, 1000);
    };
    const stop = () => {
      window.clearInterval(timer);
      timer = undefined;
    };
    if (!document.hidden) resume();
    const onVisibility = () => {
      if (document.hidden) {
        if (timer !== undefined) store.leave();
        if (isNativeAlerts() || alertState() !== 'on') stop();
      } else {
        store.comeBack();
        resume();
      }
    };
    const onPageHide = () => {
      if (timer !== undefined) {
        store.leave();
        stop();
      }
    };
    const onPageShow = () => {
      if (timer === undefined && !document.hidden) onVisibility();
    };
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pageshow', onPageShow);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [store]);
  return <StoreContext value={store}>{children}</StoreContext>;
}
