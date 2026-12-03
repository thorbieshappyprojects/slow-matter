import { useEffect, useRef, useState } from 'react';
import { Icon } from './components/Icon';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Intro } from './components/Intro';
import { AwaySummary } from './components/AwaySummary';
import { Dispatches } from './components/Dispatches';
import { ChapterCard } from './components/ChapterCard';
import { FastForward } from './components/FastForward';
import { HostileBanner } from './components/HostileBanner';
import { ResourceBar } from './components/ResourceBar';
import { useClockRate, useGame, useSnapshot, useStore } from './game/hooks';
import { formatNow } from './format';
import { t } from './i18n';
import { Inbox } from './screens/Inbox';
import { NewGame } from './screens/NewGame';
import { Home } from './screens/Home';
import { Planet } from './screens/Planet';
import { Fleet } from './screens/Fleet';
import { Galaxy } from './screens/Galaxy';
import { Research } from './screens/Research';
import {
  DESTINATIONS,
  SUB_TABS,
  destinationOf,
  routeFromHash,
  type Route,
  type ScreenId,
} from './screens/screens';
import { Shipyard } from './screens/Shipyard';
import { Settings } from './screens/Settings';
import { System } from './screens/System';
import { Admin } from './screens/Admin';
import { TEST_MODE } from './testMode';
import { Changes } from './screens/Changes';
import { Choice } from './screens/Choice';
import { Trade } from './screens/Trade';
import { Sites } from './screens/Sites';
import { planetName } from './components/reportText';
import { planetList, planetMark } from '@slow-matter/core';
import { content } from './i18n';
import { useUnread } from './game/unread';
import { ConvoyBadge } from './components/ConvoyBadge';

/** The tabs inside Planet and Map. Switching keeps the active planet and the map selection. */
function SubTabs({ screen }: { screen: ScreenId }) {
  const dest = destinationOf(screen);
  const tabs = dest ? SUB_TABS[dest] : undefined;
  if (!tabs) return null;
  // The map keeps its selected system when toggling between System and Seam.
  const system = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('system');
  return (
    <nav className="sub-tabs segmented tabs-inline" aria-label={t(`nav.${dest ?? ''}`)}>
      {tabs.map((id) => (
        <a
          key={id}
          href={`#${id}${system && dest === 'map' ? `?system=${system}` : ''}`}
          aria-current={id === screen ? 'page' : undefined}
          className={id === screen ? 'selected' : undefined}
        >
          {t(`tab.${id}`)}
        </a>
      ))}
    </nav>
  );
}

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
/** While the hidden clock rate is above x1, the header says so (timeRate.ts). */
function ClockRateMark() {
  const rate = useClockRate();
  if (rate === 1) return null;
  return (
    <a
      className="clock-rate"
      href="#settings"
      aria-label={t('clock.rateLabel', { rate: String(rate) })}
    >
      {t('clock.rate', { rate: String(rate) })}
    </a>
  );
}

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
            {(() => {
              const mark = planetMark(state, p, content);
              return mark ? ` · ${t(`mark.${mark}`)}` : '';
            })()}
          </option>
        ))}
      </select>
    </label>
  );
}

function Shell({ onNewGame, onIntro }: { onNewGame: () => void; onIntro: () => void }) {
  const { state, planet, store } = useGame();
  const unread = useUnread(state);
  const header = useHeaderHeight();
  const [route, go] = useRoute();
  const { screen, params } = route;
  return (
    <div className="shell">
      <header className="top" ref={header}>
        <div className="top-line">
          <span className="brand">{t('game.title')}</span>
          <PlanetSwitcher />
          <span className="clock">
            <FastForward />
            <ClockRateMark />
            {formatNow(state)}
            <a
              className="gear"
              href="#settings"
              aria-label={t('nav.settings')}
              aria-current={screen === 'settings' ? 'page' : undefined}
            >
              <Icon name="nav/settings" />
            </a>
          </span>
        </div>
        {state.story.act <= 6 && (
          <p className="aim" title={t('aim.label')}>
            {t(`aim.${String(state.story.act)}`)}
          </p>
        )}
        <ResourceBar />
        <HostileBanner />
        <ConvoyBadge />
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
          <SubTabs screen={screen} />
          {(screen === 'home' || screen === 'overview' || screen === 'dashboard') && (
            <Home go={go} trends={screen === 'dashboard'} />
          )}
          {screen === 'system' && <System key={window.location.hash} params={params} />}
          {screen === 'planet' && <Planet />}
          {screen === 'research' && <Research />}
          {screen === 'shipyard' && <Shipyard />}
          {screen === 'fleet' && <Fleet key={window.location.hash} params={params} />}
          {screen === 'galaxy' && <Galaxy key={window.location.hash} params={params} />}
          {screen === 'trade' && <Trade />}
          {screen === 'sites' && <Sites />}
          {screen === 'inbox' && <Inbox />}
          {screen === 'settings' && <Settings onNewGame={onNewGame} onIntro={onIntro} />}
          {screen === 'admin' && TEST_MODE && <Admin />}
          {screen === 'changes' && <Changes />}
          {screen === 'choice' && <Choice />}
        </ErrorBoundary>
      </main>

      <nav className="tabs" aria-label="Main">
        {DESTINATIONS.map(({ id, icon, screens }) => (
          <a
            key={id}
            href={`#${screens[0] ?? id}`}
            aria-current={screens.includes(screen) ? 'page' : undefined}
          >
            <Icon name={icon} />
            {id === 'inbox' && unread.reports + unread.letters > 0 && (
              <span
                className="count-badge"
                aria-label={t('nav.unread', { count: unread.reports + unread.letters })}
              >
                {unread.reports + unread.letters}
              </span>
            )}
            {id === 'planet' && planet.queue.length === 0 && !planet.occupation && (
              <span
                className="dot-badge"
                title={t('nav.queueEmpty')}
                aria-label={t('nav.queueEmpty')}
              />
            )}
            <span>{t(`nav.${id}`)}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}

export function App() {
  const store = useStore();
  const { state, loadError, away } = useSnapshot();
  const [creating, setCreating] = useState(false);
  const [intro, setIntro] = useState(false);
  // A chapter card waits for any dispatch on screen to be acknowledged.
  const [dispatchShowing, setDispatchShowing] = useState(false);

  if (state === null || creating) {
    return (
      <NewGame
        loadError={loadError}
        onStart={(options) => {
          store.newGame(options);
          setCreating(false);
          setIntro(true);
          window.location.hash = 'system';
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
    <>
      <Shell
        onNewGame={() => {
          setCreating(true);
        }}
        onIntro={() => {
          setIntro(true);
        }}
      />
      {!intro && <AwaySummary />}
      {/* Keyed by seed: a new game or an imported save starts from its own inbox. */}
      <Dispatches
        key={state.seed}
        blocked={intro || away !== null}
        onShowing={setDispatchShowing}
      />
      <ChapterCard
        key={`card-${String(state.seed)}`}
        blocked={intro || away !== null || dispatchShowing}
      />
      {intro && (
        <Intro
          onDone={() => {
            setIntro(false);
          }}
        />
      )}
    </>
  );
}
