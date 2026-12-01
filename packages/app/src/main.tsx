import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/jost';
import { App } from './App';
import { GameProvider } from './game/context';
import { GameStore } from './game/gameStore';
import { MemoryStorage, StorageSaveStore } from './game/saveStore';
import { content } from './i18n';
import './index.css';

function browserStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  try {
    const probe = '__slow-matter-probe__';
    window.localStorage.setItem(probe, probe);
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    // Private browsing or storage disabled: play on, but nothing survives a reload.
    return new MemoryStorage();
  }
}

declare global {
  interface Window {
    slowMatterStarted?: boolean;
  }
}

if (window.slowMatterStarted) {
  // Development only: a hot update reached this entry (content data, texts, the store). Running it
  // again would start a second game and mount a second root on the same element, which leaves a
  // blank page. Start clean instead. The save is in storage, so nothing is lost.
  window.location.reload();
} else {
  window.slowMatterStarted = true;
  try {
    // A good start: the next failed start may retry again (see index.html).
    sessionStorage.removeItem('slow-matter.startRetry');
  } catch {
    // Storage off: no retry flag to clear.
  }
  const store = new GameStore(content, new StorageSaveStore(browserStorage()));
  store.start();

  const root = document.getElementById('root');
  if (!root) throw new Error('Missing #root element');

  createRoot(root).render(
    <StrictMode>
      <GameProvider store={store}>
        <App />
      </GameProvider>
    </StrictMode>,
  );
}
