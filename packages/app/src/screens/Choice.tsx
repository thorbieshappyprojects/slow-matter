import { useState } from 'react';
import { finaleView, type Ending } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatCoords } from '../format';
import { t } from '../i18n';

/** The order is fixed and nothing is highlighted or recommended (CAMPAIGN.md section 9). */
const ENTRIES: readonly Ending[] = ['cap', 'raise', 'sail'];

/** Disposal of the Seam: one screen, three entries, confirmed twice, never changed. */
export function Choice() {
  const { state, store } = useGame();
  const f = finaleView(state);
  const [picked, setPicked] = useState<Ending | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  if (f.ending !== null) {
    return (
      <div className="screen disposal">
        <h2>{t('choice.heading')}</h2>
        <p className="choice-chosen">
          {t('choice.chosen', { entry: t(`choice.${f.ending}.title`) })}
        </p>
        <p>{t(`choice.${f.ending}.line`)}</p>
        <p className="hint">
          {f.done
            ? t('operation.done')
            : t(`operation.${f.ending}`, {
                done: f.halves,
                coords: f.floor ? formatCoords(f.floor) : '',
              })}
        </p>
      </div>
    );
  }
  if (!f.choiceOpen)
    return (
      <div className="screen disposal">
        <p className="empty">{t('error.choiceNotOpen')}</p>
      </div>
    );

  return (
    <div className="screen disposal">
      <h2>{t('choice.heading')}</h2>
      <ul className="choice-entries">
        {ENTRIES.map((e) => (
          <li key={e} className={picked === e ? 'picked' : undefined}>
            <h3>{t(`choice.${e}.title`)}</h3>
            <p>{t(`choice.${e}.line`)}</p>
            {picked !== e && (
              <button
                type="button"
                onClick={() => {
                  setPicked(e);
                  setConfirmed(false);
                }}
              >
                {t('choice.choose')}
              </button>
            )}
            {picked === e && (
              <div className="choice-confirm">
                {confirmed ? (
                  <button
                    type="button"
                    className="danger"
                    onClick={() => store.dispatch({ type: 'chooseEnding', ending: e })}
                  >
                    {t('choice.confirmAgain')}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmed(true);
                    }}
                  >
                    {t('choice.confirm', { entry: t(`choice.${e}.title`) })}
                  </button>
                )}
                <button
                  type="button"
                  className="quiet"
                  onClick={() => {
                    setPicked(null);
                    setConfirmed(false);
                  }}
                >
                  {t('choice.back')}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
