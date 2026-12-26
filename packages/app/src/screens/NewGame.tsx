import { useEffect, useState } from 'react';
import { gameIds, openGame, activeGame, savedGames, gameLabel } from '../game/games';
import type { NewGameOptions } from '@slow-matter/core';
import { charterTerms } from '../format';
import { Icon } from '../components/Icon';
import { KitChoice } from '../components/KitGuide';
import { CharterSignature } from '../components/CharterSignature';
import { preferredGuidance, rememberGuidance } from '../components/kitLessons';
import { offeredSpeeds, readAdmin, selectedSpeed } from '../admin';
import { content, t } from '../i18n';
import { useClockRate } from '../game/hooks';
import heroTall from '../assets/hero_tall.jpg';
import heroWide from '../assets/hero_wide.jpg';

interface Props {
  loadError: string | null;
  onStart: (options: NewGameOptions) => void;
  onBack?: () => void;
}

export function NewGame({ loadError, onStart, onBack }: Props) {
  const { settings } = content;
  const offered = offeredSpeeds(content, readAdmin());
  const speeds = settings.gameSpeeds.filter((s) => offered.includes(s.id));
  const speedColumns = speeds.length > 4 ? Math.ceil(speeds.length / 2) : speeds.length;
  const [difficulty, setDifficulty] = useState(settings.defaultDifficulty);
  const [guidance, setGuidance] = useState(preferredGuidance);
  const [selection, setGameSpeed] = useState(settings.defaultGameSpeed);
  const gameSpeed = selectedSpeed(offered, selection, settings.defaultGameSpeed);
  const clockRate = useClockRate();
  const [slots, setSlots] = useState<string[]>([]);
  useEffect(() => {
    if (!loadError) return;
    void savedGames(settings.maxGames)
      .then((games) => {
        const free = gameIds(settings.maxGames).find(
          (id) => id !== activeGame() && !games.some((g) => g.id === id),
        );
        setSlots([
          ...games.filter((g) => g.id !== activeGame() && g.state).map((g) => g.id),
          ...(free ? [free] : []),
        ]);
      })
      .catch(() => {
        setSlots([]);
      });
  }, [loadError, settings.maxGames]);

  return (
    <div className="new-game">
      <picture className="backdrop" aria-hidden>
        <source media="(min-aspect-ratio: 1/1)" srcSet={heroWide} />
        <img src={heroTall} alt="" />
      </picture>
      <div className="new-game-panel">
        <header className="title">
          <h1>{t('game.title')}</h1>
          <p>{t('game.tagline')}</p>
        </header>

        {loadError ? (
          <section role="alert">
            <p className="notice">
              {t(loadError === 'newerVersion' ? 'newGame.newerVersion' : 'newGame.loadError')}
            </p>
            <button
              type="button"
              onClick={() => {
                window.location.reload();
              }}
            >
              {t('settings.saves.retry')}
            </button>
            {slots.map((id) => (
              <button
                type="button"
                key={id}
                onClick={() => {
                  openGame(id);
                }}
              >
                {gameLabel(id)}
              </button>
            ))}
          </section>
        ) : (
          <>
            <fieldset className="panel">
              <legend>{t('newGame.difficulty')}</legend>
              <div className="choices">
                {settings.difficulties.map((d) => (
                  <label key={d.id} className={`choice ${d.id === difficulty ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="difficulty"
                      value={d.id}
                      checked={d.id === difficulty}
                      onChange={() => {
                        setDifficulty(d.id);
                      }}
                    />
                    <Icon name={`difficulty/${d.id}`} />
                    <span className="choice-name">{t(`difficulty.${d.id}.name`)}</span>
                  </label>
                ))}
              </div>
              <p className="hint" aria-live="polite">
                {t(`difficulty.${difficulty}.description`)}
              </p>
            </fieldset>

            <KitChoice value={guidance} change={setGuidance} />
            <fieldset className="panel">
              <legend>{t('newGame.speed')}</legend>
              <div
                className={`segmented${speeds.length > 4 ? ' two-rows' : ''}`}
                style={{ gridTemplateColumns: `repeat(${String(speedColumns)}, minmax(0, 1fr))` }}
              >
                {speeds.map((s) => (
                  <label key={s.id} className={s.id === gameSpeed ? 'selected' : undefined}>
                    <input
                      type="radio"
                      name="speed"
                      value={s.id}
                      checked={s.id === gameSpeed}
                      onChange={() => {
                        setGameSpeed(s.id);
                      }}
                    />
                    {s.id}
                    {s.test && <span className="tag">{t('newGame.test')}</span>}
                  </label>
                ))}
              </div>
              <p className="hint">{t('newGame.speedNote')}</p>
              {clockRate !== 1 && (
                <p className="hint">{t('newGame.clockRateReset', { rate: clockRate })}</p>
              )}
            </fieldset>

            <fieldset className="panel">
              <legend>{t('newGame.charterTitle')}</legend>
              <p className="charter-lines">{t('newGame.charter', charterTerms())}</p>
              <details>
                <summary>{t('newGame.terms')}</summary>
                <p>{t('fare.clause')}</p>
              </details>
              <CharterSignature
                onSign={() => {
                  rememberGuidance(guidance);
                  onStart({ difficulty, gameSpeed, guidance });
                }}
              />
            </fieldset>
            {onBack && (
              <button type="button" className="quiet" onClick={onBack}>
                {t('newGame.back')}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
