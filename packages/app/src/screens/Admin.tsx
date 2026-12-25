import { useState } from 'react';
import { bundledContent } from '@slow-matter/content';
import { clearAdmin, offeredSpeeds, readAdmin, writeAdmin, type AdminConfig } from '../admin';
import { Icon } from '../components/Icon';
import { useGame } from '../game/hooks';
import { content, t } from '../i18n';
import { TEST_MODE } from '../testMode';

const bundledEconomy = bundledContent.economy as {
  buildQueueBaseSlots: number;
  researchQueueSlots: number;
};

function NumberSetting({
  label,
  hint,
  value,
  fallback,
  min,
  max,
  onChange,
}: {
  label: string;
  hint: string;
  value: number | undefined;
  fallback: number;
  min: number;
  max: number;
  onChange: (value: number | undefined) => void;
}) {
  return (
    <label className="admin-setting">
      <span className="admin-label">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        value={value ?? fallback}
        onChange={(e) => {
          const n = Math.floor(Number(e.target.value));
          onChange(Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : undefined);
        }}
      />
      <span className="hint">
        {hint} {t('admin.default', { value: fallback })}
      </span>
    </label>
  );
}

/**
 * Settings for playtesting, kept in this browser. Rule overrides apply after a reload; the running
 * game's speed changes at once. Reached through Settings or #admin; not in the navigation. A
 * release build shows it after the hidden taps in Settings, with the current game's controls only:
 * its rule overrides would do nothing there (admin.ts), and its speeds leave out the test ones.
 */
export function Admin() {
  const { state, store } = useGame();
  const [config, setConfig] = useState<AdminConfig>(() => readAdmin());
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const speeds = content.settings.gameSpeeds.filter((s) => TEST_MODE || !s.test);
  const offered = offeredSpeeds(content, config);
  const update = (patch: Partial<AdminConfig>) => {
    setConfig({ ...config, ...patch });
    setSaved(false);
  };

  return (
    <div className="screen admin">
      <header className="screen-header">
        <h2>{t('admin.title')}</h2>
        <p className="hint">{t('admin.intro')}</p>
        <a className="button quiet" href="#changes">
          {t('changes.open')}
        </a>
      </header>

      <section className="panel">
        <h3>{t('admin.currentGame')}</h3>
        <div className="admin-setting" role="group" aria-label={t('admin.currentSpeed')}>
          <span className="admin-label">{t('admin.currentSpeed')}</span>
          <div className="segmented tabs-inline admin-speeds">
            {speeds.map((s) => (
              <button
                key={s.id}
                type="button"
                className={state.settings.gameSpeed === s.id ? 'selected' : undefined}
                onClick={() => {
                  const error = store.dispatch({ type: 'setGameSpeed', gameSpeed: s.id });
                  setMessage(
                    error ? t(`error.${error}`) : t('admin.speedChanged', { speed: s.id }),
                  );
                }}
              >
                {s.id}
              </button>
            ))}
          </div>
          <span className="hint">{t('admin.currentSpeedHint')}</span>
        </div>
        <label className="admin-setting">
          <input
            type="checkbox"
            checked={state.settings.testInstant === true}
            onChange={(e) => {
              const error = store.dispatch({ type: 'setTestInstant', on: e.target.checked });
              if (error) setMessage(t(`error.${error}`));
            }}
          />{' '}
          {t('admin.instant')}
        </label>
        <span className="hint">{t('admin.instantHint')}</span>
        {message && <p className="hint">{message}</p>}
      </section>

      {TEST_MODE && (
        <section className="panel">
          <h3>{t('admin.rules')}</h3>
          <NumberSetting
            label={t('admin.buildQueue')}
            hint={t('admin.buildQueueHint')}
            value={config.buildQueueBaseSlots}
            fallback={bundledEconomy.buildQueueBaseSlots}
            min={1}
            max={50}
            onChange={(v) => {
              update({ buildQueueBaseSlots: v });
            }}
          />
          <NumberSetting
            label={t('admin.researchQueue')}
            hint={t('admin.researchQueueHint')}
            value={config.researchQueueSlots}
            fallback={bundledEconomy.researchQueueSlots}
            min={1}
            max={20}
            onChange={(v) => {
              update({ researchQueueSlots: v });
            }}
          />
          <fieldset className="admin-setting">
            <legend className="admin-label">{t('admin.speeds')}</legend>
            <div className="admin-checks">
              {speeds.map((s) => (
                <label key={s.id}>
                  <input
                    type="checkbox"
                    checked={offered.includes(s.id)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...offered, s.id]
                        : offered.filter((id) => id !== s.id);
                      update({
                        gameSpeeds: speeds.map((x) => x.id).filter((id) => next.includes(id)),
                      });
                    }}
                  />
                  {s.id}
                  {s.test && <span className="tag">{t('newGame.test')}</span>}
                </label>
              ))}
            </div>
            <span className="hint">{t('admin.speedsHint')}</span>
          </fieldset>
          <div className="admin-actions">
            <button
              type="button"
              className="primary"
              onClick={() => {
                writeAdmin(config);
                setSaved(true);
              }}
            >
              <Icon name="ui/confirm" />
              {t('admin.save')}
            </button>
            <button
              type="button"
              onClick={() => {
                store.persist();
                window.location.reload();
              }}
            >
              {t('admin.reload')}
            </button>
            <button
              type="button"
              className="quiet"
              onClick={() => {
                clearAdmin();
                setConfig({});
                setSaved(true);
              }}
            >
              {t('admin.reset')}
            </button>
          </div>
          {saved && <p className="hint">{t('admin.saved')}</p>}
        </section>
      )}
    </div>
  );
}
