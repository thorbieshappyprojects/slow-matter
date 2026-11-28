import { useEffect, useState } from 'react';
import { Icon } from './components/Icon';
import { ResourceBar } from './components/ResourceBar';
import { useGame, useSnapshot, useStore } from './game/hooks';
import { formatClock } from './format';
import { t } from './i18n';
import { Inbox } from './screens/Inbox';
import { NewGame } from './screens/NewGame';
import { Overview } from './screens/Overview';
import { Planet } from './screens/Planet';
import { SCREENS, screenFromHash, type ScreenId } from './screens/screens';
import { Settings } from './screens/Settings';

function useScreen(): [ScreenId, (screen: ScreenId) => void] {
  const [screen, setScreen] = useState(() => screenFromHash(window.location.hash));
  useEffect(() => {
    const onHash = () => {
      setScreen(screenFromHash(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('hashchange', onHash);
    };
  }, []);
  return [
    screen,
    (next) => {
      window.location.hash = next;
    },
  ];
}

function Shell({ onNewGame }: { onNewGame: () => void }) {
  const { state, store } = useGame();
  const [screen, go] = useScreen();
  return (
    <div className="shell">
      <header className="top">
        <div className="top-line">
          <span className="brand">{t('game.title')}</span>
          <span className="clock">{formatClock(state.time)}</span>
        </div>
        <ResourceBar />
        {state.settings.paused && (
          <div className="paused-banner" role="status">
            <Icon name="ui/vacation" />
            <span className="paused-text">{t('paused.banner')}</span>
            <button type="button" onClick={() => store.dispatch({ type: 'unpause' })}>
              {t('paused.resume')}
            </button>
          </div>
        )}
      </header>

      <main>
        {screen === 'overview' && <Overview go={go} />}
        {screen === 'planet' && <Planet />}
        {screen === 'inbox' && <Inbox />}
        {screen === 'settings' && <Settings onNewGame={onNewGame} />}
      </main>

      <nav className="tabs" aria-label="Main">
        {SCREENS.map((id) => (
          <a key={id} href={`#${id}`} aria-current={id === screen ? 'page' : undefined}>
            <Icon name={`nav/${id}`} />
            <span>{t(`nav.${id}`)}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}

export function App() {
  const store = useStore();
  const { state, loadError } = useSnapshot();
  const [creating, setCreating] = useState(false);

  if (state === null || creating) {
    return (
      <NewGame
        loadError={loadError}
        onStart={(options) => {
          store.newGame(options);
          setCreating(false);
          window.location.hash = 'overview';
        }}
        {...(state === null
          ? {}
          : {
              onBack: () => {
                setCreating(false);
              },
            })}
      />
    );
  }
  return (
    <Shell
      onNewGame={() => {
        setCreating(true);
      }}
    />
  );
}
