import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/jost';
import { App } from './App';
import { GameProvider } from './game/context';
import { clockRate, gameClockNow } from './game/timeRate';
import { setTimeline } from './format';
import { GameStore } from './game/gameStore';
import { Capacitor } from '@capacitor/core';
import { StorageSaveStore, type SaveStore } from './game/saveStore';
import { FileSaveStore } from './game/fileSaveStore';
import { capacitorFiles, preparePrivateFiles } from './game/capacitorFiles';
import { startPhoneNotifications } from './game/phoneNotifications';
import {
  activeGame,
  markAutoPaused,
  markPlayed,
  saveFilesOf,
  saveKeyOf,
  wasAutoPaused,
} from './game/games';
import { content, t } from './i18n';
import './index.css';

function browserStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  const probe = '__slow-matter-probe__';
  window.localStorage.setItem(probe, probe);
  window.localStorage.removeItem(probe);
  return window.localStorage;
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
  void start().catch(() => {
    const root = document.getElementById('root');
    if (!root) return;
    const retry = document.createElement('button');
    retry.textContent = t('settings.saves.retry');
    retry.onclick = () => {
      window.location.reload();
    };
    root.replaceChildren(t('settings.saves.unavailable'), retry);
  });
}

/** The open game's save (games.ts): on a phone in the app's files, on the web in browser storage. */
async function saveStore(): Promise<SaveStore> {
  const id = activeGame();
  if (!Capacitor.isNativePlatform()) return new StorageSaveStore(browserStorage(), saveKeyOf(id));
  await preparePrivateFiles();
  return FileSaveStore.open(
    capacitorFiles,
    (error) => {
      console.error('Saving to the device failed', error);
    },
    saveFilesOf(id),
  );
}

async function start(): Promise<void> {
  const store = new GameStore(content, await saveStore(), gameClockNow, undefined, {
    now: () => Date.now(),
    rate: clockRate,
  });
  setTimeline((time) => store.realTimeOf(time));
  if (Capacitor.isNativePlatform()) {
    try {
      await startPhoneNotifications(store, content);
    } catch (error) {
      // No notifications: the game plays on, and warnings still wait in the inbox.
      console.error('Notifications are not available', error);
    }
  }
  store.start();
  // A game paused by switching to another one runs again when it is opened (2026-12-14).
  if (wasAutoPaused(activeGame())) {
    markAutoPaused(activeGame(), false);
    store.dispatch({ type: 'unpause' });
  }
  // For the Games list: when this game was last opened.
  markPlayed();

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
