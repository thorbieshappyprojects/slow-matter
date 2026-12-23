import { useState } from 'react';
import { TEST_MODE } from '../testMode';
import { BuildHistory } from '../components/BuildHistory';
import { GamesPanel } from '../components/GamesPanel';
import { ScoresPanel } from '../components/ScoresPanel';
import { Glossary } from '../components/StoryLists';
import { useClockRate, useGame, useSnapshot } from '../game/hooks';
import { setClockRate, toRealTime } from '../game/timeRate';
import { formatDuration } from '../format';
import { content, t } from '../i18n';
import {
  alertState,
  disableAlerts,
  enableAlerts,
  isNativeAlerts,
  type AlertState,
} from '../game/alerts';

export function Settings({ onIntro }: { onIntro: () => void }) {
  const { state, store } = useGame();
  const { saveFailed, savedAt } = useSnapshot();
  const clock = (ms: number) =>
    new Date(ms).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
  const paused = state.settings.paused;
  const [alerts, setAlerts] = useState<AlertState>(alertState);
  // The clock rate and the admin link are hidden in a release build: a few taps on "Game time" show
  // them. Once the rate is above x1 it stays in view.
  const rate = useClockRate();
  const [taps, setTaps] = useState(0);
  const showRate = rate !== 1 || taps >= content.settings.clockRateRevealTaps;

  return (
    <div className="screen">
      <header className="screen-header">
        <h2>{t('settings.title')}</h2>
        <div className="actions">
          <a
            className="button"
            href={content.settings.privacyPolicyUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t('settings.privacyPolicy')}
          </a>
          <a
            className="button"
            href={content.settings.termsOfServiceUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t('settings.termsOfService')}
          </a>
        </div>
      </header>

      <section className="panel">
        <h3>{t('settings.pause.title')}</h3>
        <p>{t('settings.pause.body')}</p>
        <button
          type="button"
          className={paused ? 'primary' : undefined}
          onClick={() => {
            store.dispatch({ type: paused ? 'unpause' : 'pause' });
          }}
        >
          {t(paused ? 'settings.resume.action' : 'settings.pause.action')}
        </button>
      </section>

      <section className="panel">
        <h3>{t(isNativeAlerts() ? 'settings.alerts.title.native' : 'settings.alerts.title')}</h3>
        <p>{t(isNativeAlerts() ? 'settings.alerts.body.native' : 'settings.alerts.body')}</p>
        {alerts === 'unsupported' && <p className="hint">{t('settings.alerts.unsupported')}</p>}
        {alerts === 'denied' && (
          <p className="hint">
            {t(isNativeAlerts() ? 'dispatch.alerts.denied.native' : 'dispatch.alerts.denied')}
          </p>
        )}
        {(alerts === 'on' || alerts === 'off' || alerts === 'unasked') && (
          <>
            <p className="hint">
              {t(alerts === 'on' ? 'settings.alerts.on' : 'settings.alerts.off')}
            </p>
            <button
              type="button"
              onClick={() => {
                if (alerts === 'on') {
                  disableAlerts();
                  setAlerts(alertState());
                } else void enableAlerts().then(setAlerts);
              }}
            >
              {t(alerts === 'on' ? 'settings.alerts.disable' : 'settings.alerts.enable')}
            </button>
          </>
        )}
      </section>

      <section className="panel settings-reference">
        <Glossary />
        <BuildHistory />
      </section>

      <section className="panel">
        <h3>{t('settings.game.title')}</h3>
        <dl className="facts">
          <dt>{t('settings.game.difficulty')}</dt>
          <dd>{t(`difficulty.${state.settings.difficulty}.name`)}</dd>
          <dt>{t('settings.game.speed')}</dt>
          <dd>{state.settings.gameSpeed}</dd>
          <dt
            onClick={() => {
              setTaps((n) => n + 1);
            }}
          >
            {t('settings.game.time')}
          </dt>
          <dd>{formatDuration(state.time)}</dd>
          <dt>{t('settings.game.seed')}</dt>
          <dd>{state.seed}</dd>
        </dl>
        {showRate && (
          <div className="clock-rate-setting">
            <h4>{t('settings.clockRate.title')}</h4>
            <p className="hint">{t('settings.clockRate.body')}</p>
            <div
              className="segmented two-rows five"
              role="radiogroup"
              aria-label={t('settings.clockRate.label')}
            >
              {content.settings.clockRates.map((r) => (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={rate === r}
                  className={rate === r ? 'selected' : undefined}
                  onClick={() => {
                    // Up to the change the game catches up at the old rate; the save and the
                    // notification schedule follow.
                    store.current();
                    setClockRate(r);
                    store.clockRateChanged();
                  }}
                >
                  {t('settings.clockRate.option', { rate: r })}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <GamesPanel />

      <section className="panel">
        <h3>{t('settings.saves.title')}</h3>
        <p>{t('settings.saves.body')}</p>
        <p className="hint">
          {savedAt !== null &&
            t('settings.saves.savedAt', { time: clock(toRealTime(savedAt)) })}{' '}
        </p>
        {saveFailed && (
          <p className="notice" role="alert">
            {t('settings.saves.failed')}
          </p>
        )}
        {saveFailed && (
          <button
            type="button"
            onClick={() => {
              store.persist();
            }}
          >
            {t('settings.saves.retry')}
          </button>
        )}
      </section>

      <ScoresPanel />

      <section className="panel">
        <h3>{t('intro.label')}</h3>
        <p>{t('intro.replayHint')}</p>
        <div className="actions">
          <button type="button" onClick={onIntro}>
            {t('intro.replay')}
          </button>
        </div>
      </section>

      {(TEST_MODE || showRate) && (
        <section className="panel">
          <h3>{t('admin.title')}</h3>
          <p className="hint">{t('admin.link')}</p>
          <a className="button" href="#admin">
            {t('admin.open')}
          </a>
        </section>
      )}
    </div>
  );
}
