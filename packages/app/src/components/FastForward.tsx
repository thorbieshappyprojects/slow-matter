import { useEffect, useState } from 'react';
import { useGame } from '../game/hooks';
import { content, t } from '../i18n';
import { TEST_MODE } from '../testMode';

const STEP_MS = 100;
/** Save every few seconds while fast-forwarding: a lot of game time passes. */
const SAVE_EVERY = 30;

/**
 * Test mode, test speeds only: a switch between the game's own speed and faster overall speeds
 * (x100, x1000). It only moves the clock, the same way time away does, so no rule changes. Not
 * saved: a reload returns to the game's own speed.
 */
export function FastForward() {
  const { state, store } = useGame();
  const [boost, setBoost] = useState<number | null>(null);
  const speed = content.settings.gameSpeeds.find((s) => s.id === state.settings.gameSpeed);
  const multiplier = speed ? speed.multiplier.num / speed.multiplier.den : 1;
  const usable = TEST_MODE && speed?.test === true && !state.settings.paused;
  const factor = boost === null ? 1 : boost / multiplier;

  useEffect(() => {
    if (!usable || factor <= 1) return;
    let ticks = 0;
    const timer = window.setInterval(() => {
      store.fastForward(STEP_MS * (factor - 1));
      ticks += 1;
      if (ticks % SAVE_EVERY === 0) store.persist();
    }, STEP_MS);
    return () => {
      window.clearInterval(timer);
      store.persist();
    };
  }, [usable, factor, store]);

  if (!usable) return null;
  const options: (number | null)[] = [
    null,
    ...content.settings.testBoostMultipliers.filter((m) => m > multiplier),
  ];
  return (
    <div
      className="segmented fast-forward"
      role="radiogroup"
      aria-label={t('fastForward.label')}
      title={t('fastForward.title')}
    >
      {options.map((m) => (
        <button
          key={m ?? 'own'}
          type="button"
          role="radio"
          aria-checked={boost === m}
          className={`${boost === m ? 'selected' : ''} ${m !== null ? 'boost' : ''}`}
          onClick={() => {
            setBoost(m);
          }}
        >
          {t('fastForward.speed', { speed: m ?? multiplier })}
        </button>
      ))}
    </div>
  );
}
