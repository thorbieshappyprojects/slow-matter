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
