import { useEffect, useState } from 'react';
import { gameIds, openGame, activeGame, savedGames, gameLabel } from '../game/games';
import type { NewGameOptions } from '@slow-matter/core';
import { charterTerms } from '../format';
import { Icon } from '../components/Icon';
import { KitChoice } from '../components/KitGuide';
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
            <fieldset>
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
                    <span className="choice-text">{t(`difficulty.${d.id}.description`)}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <KitChoice value={guidance} change={setGuidance} />
            <fieldset>
              <legend>{t('newGame.speed')}</legend>
              <div
                className={`segmented${speeds.length > 4 ? ' two-rows' : ''}`}
                style={
                  speeds.length > 4
                    ? {
                        gridTemplateColumns: `repeat(${String(Math.ceil(speeds.length / 2))}, 1fr)`,
                      }
                    : undefined
                }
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

            <p className="charter-lines">{t('newGame.charter', charterTerms())}</p>
            <div className="actions">
              <button
                type="button"
                className="primary"
                onClick={() => {
                  rememberGuidance(guidance);
                  onStart({ difficulty, gameSpeed, guidance });
                }}
              >
                {t('newGame.start')}
              </button>
              {onBack && (
                <button type="button" className="quiet" onClick={onBack}>
                  {t('newGame.back')}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
