import { useEffect, useRef, useState } from 'react';
import { Icon } from './components/Icon';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Intro } from './components/Intro';
import { AwaySummary } from './components/AwaySummary';
import { Dispatches } from './components/Dispatches';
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
  focusCharter,
  focusDecision,
  hashFor,
  routeFromHash,
  type Route,
  type ScreenId,
} from './screens/screens';
import { Shipyard } from './screens/Shipyard';
import { Settings } from './screens/Settings';
import { System } from './screens/System';
import { Admin } from './screens/Admin';
import { setClockRate } from './game/timeRate';
import { activeGame, openGame, returnGame } from './game/games';
import { publishScores } from './game/scores';
import { Changes } from './screens/Changes';
import { Trade } from './screens/Trade';
import { Sites } from './screens/Sites';
import { planetName } from './components/reportText';
import { sortedPlanets, usePlanetOrder } from './game/planetOrder';
import { campaignOver, currentAim, planetMark } from '@slow-matter/core';
import { content } from './i18n';
import { useUnread } from './game/unread';
import { ConvoyBadge } from './components/ConvoyBadge';
import { CollectionAim } from './components/CollectionAim';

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
    if (route.screen === 'home' && route.params.get('section') === 'charter') focusCharter();
    const decision = route.params.get('decision');
    if (route.screen === 'home' && decision) focusDecision(decision);
    const offer = route.params.get('offer');
    const rescue = route.params.get('section') === 'rescue';
    const panelId = rescue ? 'rescue' : offer && 'offer-' + offer;
    if (route.screen === 'home' && panelId) {
      const panel = document.getElementById(panelId);
      panel?.focus({ preventScroll: true });
      panel?.scrollIntoView({ block: 'center' });
    }
  }, [route]);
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
  const planets = sortedPlanets(state, usePlanetOrder());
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
            {p.holding && t('planet.annexMark') + ' '}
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

function Shell({ onIntro }: { onIntro: () => void }) {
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
        <AimLine />
        <ScorePublisher />
        <ResourceBar />
        <HostileBanner />
        <ConvoyBadge />
        {state.settings.paused && state.campaign.ending?.kind !== 'returned' && (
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
          {screen === 'settings' && <Settings onIntro={onIntro} />}
          {screen === 'admin' && <Admin />}
          {screen === 'changes' && <Changes />}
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

/** One aim the player can act on, or the ending once the charter's story is told (wave 7). */
function AimLine() {
  const { state } = useGame();
  const ending = state.campaign.ending;
  // After the Independent Charter, until the House is founded: the last aim, with its help (3.0).
  if (ending?.kind === 'independent' && !state.campaign.houseName)
    return (
      <details className="aim aim-how">
        <summary title={t('aim.label')}>{t('aim.found')}</summary>
        <p>{t('aim.how.found')}</p>
      </details>
    );
  if (ending)
    return (
      <p className={`aim ending ending-${ending.kind}`} title={t('aim.label')}>
        {t(`aim.ending.${ending.kind}`, {
          house: ending.house ? t(`house.${ending.house}.name`) : '',
        })}
      </p>
    );
  const aim = currentAim(state);
  if (!aim) return null;
  if (aim === 'firstCollection') return <CollectionAim />;
  if (!AIM_HOW.has(aim))
    return (
      <p className="aim" title={t('aim.label')}>
        {t(`aim.${aim}`)}
      </p>
    );
  // The later aims say how on a tap, and the export aims open the export form.
  return (
    <details className="aim aim-how">
      <summary title={t('aim.label')}>{t(`aim.${aim}`)}</summary>
      <p>{t(`aim.how.${aim}`)}</p>
      {aim !== 'seats' && (
        <a href={hashFor('fleet', { mission: 'export', buyer: 'independent' })}>
          {t('aim.openExport')}
        </a>
      )}
    </details>
  );
}

/** Posts records and achievements when they change, if the player publishes them. */
function ScorePublisher() {
  const { state } = useGame();
  useEffect(() => {
    void publishScores(state);
  }, [state]);
  return null;
}

/** Aims with a line on how to reach them (aim.how.*). */
const AIM_HOW = new Set<string>(['tender', 'seats', 'shipment']);

export function App() {
  const store = useStore();
  const { state, loadError, away, saveFailed, recovered } = useSnapshot();
  const [intro, setIntro] = useState(false);

  const showAway = away !== null && state !== null && !campaignOver(state);
  // An empty game (games.ts): a new charter, or back to the game the player came from.
  if (state === null) {
    const back = returnGame();
    return (
      <NewGame
        loadError={loadError}
        onStart={(options) => {
          // A new game runs at the speed chosen for it: the test clock rate goes back to x1.
          setClockRate(1);
          store.newGame(options);
          setIntro(true);
          window.location.hash = 'system';
        }}
        {...(back !== null && back !== activeGame()
          ? {
              onBack: () => {
                openGame(back);
              },
            }
          : {})}
      />
    );
  }
  return (
    <>
      {saveFailed && (
        <div role="alert" className="notice">
          {t('settings.saves.failed')}{' '}
          <button
            type="button"
            onClick={() => {
              store.persist();
            }}
          >
            {t('settings.saves.retry')}
          </button>
        </div>
      )}
      {recovered && (
        <p role="status" className="notice">
          {t('settings.saves.recovered')}
        </p>
      )}
      <Shell
        onIntro={() => {
          setIntro(true);
        }}
      />
      {!intro && showAway && <AwaySummary />}
      {/* Keyed by seed: a new game starts from its own inbox. */}
      <Dispatches key={state.seed} blocked={intro || showAway} />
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
