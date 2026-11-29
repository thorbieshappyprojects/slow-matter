import { useEffect, useRef, useState } from 'react';
import { Icon } from './components/Icon';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HostileBanner } from './components/HostileBanner';
import { ResourceBar } from './components/ResourceBar';
import { useGame, useSnapshot, useStore } from './game/hooks';
import { formatClock } from './format';
import { t } from './i18n';
import { Inbox } from './screens/Inbox';
import { NewGame } from './screens/NewGame';
import { Overview } from './screens/Overview';
import { Planet } from './screens/Planet';
import { Fleet } from './screens/Fleet';
import { Galaxy } from './screens/Galaxy';
import { Research } from './screens/Research';
import { SCREENS, routeFromHash, type Route, type ScreenId } from './screens/screens';
import { Shipyard } from './screens/Shipyard';
import { Settings } from './screens/Settings';
import { Trade } from './screens/Trade';
import { planetName } from './components/reportText';
import { planetList } from '@slow-matter/core';

function useRoute(): [Route, (screen: ScreenId) => void] {
  const [route, setRoute] = useState(() => routeFromHash(window.location.hash));
  useEffect(() => {
    const onHash = () => {
      setRoute(routeFromHash(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('hashchange', onHash);
    };
  }, []);
  return [
    route,
    (next) => {
      window.location.hash = next;
    },
  ];
}

/** Keeps --top-height in step with the sticky header, which grows with warnings. */
function useHeaderHeight() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      document.documentElement.style.setProperty('--top-height', `${String(el.offsetHeight)}px`);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, []);
  return ref;
}

/** Switches the planet the screens show. Hidden until there is a colony. */
function PlanetSwitcher() {
  const { state, planet, store } = useGame();
  const planets = planetList(state).filter((p) => !p.occupation);
  if (planets.length < 2) return null;
  return (
    <label className="planet-switcher">
      <span className="visually-hidden">{t('app.planet')}</span>
      <select
        value={planet.id}
        onChange={(e) => {
          store.selectPlanet(e.target.value);
        }}
      >
        {planets.map((p) => (
          <option key={p.id} value={p.id}>
            {planetName(state, p.id)}
          </option>
        ))}
      </select>
    </label>
  );
}

function Shell({ onNewGame }: { onNewGame: () => void }) {
  const { state, store } = useGame();
  const header = useHeaderHeight();
  const [route, go] = useRoute();
  const { screen, params } = route;
  return (
    <div className="shell">
      <header className="top" ref={header}>
        <div className="top-line">
          <span className="brand">{t('game.title')}</span>
          <PlanetSwitcher />
          <span className="clock">{formatClock(state.time)}</span>
        </div>
        <ResourceBar />
        <HostileBanner />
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
        <ErrorBoundary key={screen}>
          {screen === 'overview' && <Overview go={go} />}
          {screen === 'planet' && <Planet />}
          {screen === 'research' && <Research />}
          {screen === 'shipyard' && <Shipyard />}
          {screen === 'fleet' && <Fleet key={window.location.hash} params={params} />}
          {screen === 'galaxy' && <Galaxy key={window.location.hash} params={params} />}
          {screen === 'trade' && <Trade />}
          {screen === 'inbox' && <Inbox />}
          {screen === 'settings' && <Settings onNewGame={onNewGame} />}
        </ErrorBoundary>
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
