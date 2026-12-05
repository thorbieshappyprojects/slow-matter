import { useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { shareSave } from '../game/phoneExport';
import { TEST_MODE } from '../testMode';
import { Icon } from '../components/Icon';
import { useClockRate, useGame, useSnapshot } from '../game/hooks';
import { setClockRate, toRealTime } from '../game/timeRate';
import { formatDuration } from '../format';
import { content, t } from '../i18n';
import { exportedAt, markExported } from '../game/exported';
import {
  alertState,
  disableAlerts,
  enableAlerts,
  isNativeAlerts,
  type AlertState,
} from '../game/alerts';

export function Settings({ onNewGame, onIntro }: { onNewGame: () => void; onIntro: () => void }) {
  const { state, store } = useGame();
  const { saveFailed, savedAt } = useSnapshot();
  const clock = (ms: number) =>
    new Date(ms).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
  const [message, setMessage] = useState<string | null>(null);
  const [confirmNew, setConfirmNew] = useState(false);
  // A chosen save file waits here until the player confirms it may replace this game.
  const [pending, setPending] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const paused = state.settings.paused;
  const [alerts, setAlerts] = useState<AlertState>(alertState);
  // The clock rate is hidden: a few taps on "Game time" show it. Once above x1 it stays in view.
  const rate = useClockRate();
  const [taps, setTaps] = useState(0);
  const showRate = rate !== 1 || taps >= content.settings.clockRateRevealTaps;

  const exportSave = () => {
    const fileName = `slow-matter-day-${String(Math.floor(state.time / 86_400))}.json`;
    if (Capacitor.isNativePlatform()) {
      shareSave(store.exportSave(), fileName).then(
        (sent) => {
          if (sent) markExported();
        },
        (err: unknown) => {
          setMessage(
            t('settings.saves.exportFailed', {
              reason: err instanceof Error ? err.message : String(err),
            }),
          );
        },
      );
      return;
    }
    const blob = new Blob([store.exportSave()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    markExported();
  };

  const importSave = async (file: File) => {
    try {
      store.importSave(await file.text());
      setMessage(t('settings.saves.imported'));
    } catch (err) {
      setMessage(
        t('settings.saves.importFailed', {
          reason: err instanceof Error ? err.message : String(err),
        }),
      );
    }
  };

  return (
    <div className="screen">
      <header className="screen-header">
        <h2>{t('settings.title')}</h2>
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
          <Icon name="ui/vacation" />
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

      <section className="panel">
        <h3>{t('settings.game.title')}</h3>
        <dl className="facts">
          <dt>{t('settings.game.difficulty')}</dt>
          <dd>
            <Icon name={`difficulty/${state.settings.difficulty}`} />
            {t(`difficulty.${state.settings.difficulty}.name`)}
          </dd>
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

      <section className="panel">
        <h3>{t('settings.saves.title')}</h3>
        <p>{t('settings.saves.body')}</p>
        <p className="hint">
          {savedAt !== null && t('settings.saves.savedAt', { time: clock(toRealTime(savedAt)) })}{' '}
          {t('settings.saves.exportedAt', { time: clock(exportedAt()) })}
        </p>
        {saveFailed && (
          <p className="notice" role="alert">
            {t('settings.saves.failed')}
          </p>
        )}
        <div className="actions">
          <button type="button" onClick={exportSave}>
            <Icon name="ui/save_export" />
            {t('settings.saves.export')}
          </button>
          <button type="button" onClick={() => fileInput.current?.click()}>
            <Icon name="ui/save_import" />
            {t('settings.saves.import')}
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) setPending(file);
            }}
          />
        </div>
        {pending && (
          <>
            <p className="hint">{t('settings.saves.importConfirm', { file: pending.name })}</p>
            <div className="actions">
              <button
                type="button"
                className="danger"
                onClick={() => {
                  void importSave(pending);
                  setPending(null);
                }}
              >
                {t('settings.newGame.confirm')}
              </button>
              <button
                type="button"
                className="quiet"
                onClick={() => {
                  setPending(null);
                }}
              >
                {t('settings.newGame.keep')}
              </button>
            </div>
          </>
        )}
        {message && <p className="hint">{message}</p>}
      </section>

      <section className="panel">
        <h3>{t('intro.label')}</h3>
        <p>{t('intro.replayHint')}</p>
        <div className="actions">
          <button type="button" onClick={onIntro}>
            {t('intro.replay')}
          </button>
        </div>
      </section>

      <section className="panel">
        <h3>{t('settings.newGame.title')}</h3>
        <p>{t('settings.newGame.body')}</p>
        <div className="actions">
          {confirmNew ? (
            <>
              <button type="button" className="danger" onClick={onNewGame}>
                {t('settings.newGame.confirm')}
              </button>
              <button
                type="button"
                className="quiet"
                onClick={() => {
                  setConfirmNew(false);
                }}
              >
                {t('settings.newGame.keep')}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setConfirmNew(true);
              }}
            >
              {t('settings.newGame.action')}
            </button>
          )}
        </div>
      </section>
      {TEST_MODE && (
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
