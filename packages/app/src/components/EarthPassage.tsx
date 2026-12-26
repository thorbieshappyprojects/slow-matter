import { useState } from 'react';
import { campaignOver } from '@slow-matter/core';
import { charterTerms, formatExact, formatUnits } from '../format';
import { content, t } from '../i18n';
import { useGame } from '../game/hooks';
import { planetName } from './reportText';

export function BreakConsequence() {
  const { state } = useGame();
  return (
    <p className="warning">
      {t(state.charter.fare === 'earned' ? 'fare.keep' : 'fare.forfeit', {
        balance: formatExact(state.charter.principal),
      })}
    </p>
  );
}

export function EarthPassage() {
  const { state, store } = useGame();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fare = state.charter.fare;
  const home = Object.values(state.planets).find((p) => p.homeworld);
  const over = campaignOver(state);
  return (
    <div className="earth-passage">
      <h3>{t('fare.title')}</h3>
      <p>
        {t(
          state.campaign.returnedByShip
            ? 'fare.byShip'
            : over && fare !== 'redeemed'
              ? 'fare.closed'
              : `fare.${fare}`,
        )}
      </p>
      {!over && state.charter.standing !== 'broken' && (
        <p className="hint">
          {t(state.charter.principal === 0 ? 'fare.royalty' : 'fare.terms', charterTerms())}
        </p>
      )}
      <details>
        <summary>{t('fare.receipt')}</summary>
        <p>
          {t('fare.equipment', {
            ...charterTerms(state.charter.startingNotes ?? 0),
            world: planetName(state, home?.id ?? null),
            ships: formatUnits(content.economy.startShips),
          })}
        </p>
        {!!state.charter.startingNotes && (
          <p>{t('fare.advance', charterTerms(state.charter.startingNotes))}</p>
        )}
        <p>{t('fare.clause')}</p>
      </details>
      {!over &&
        fare === 'earned' &&
        state.campaign.earth?.kind !== 'return' &&
        state.campaign.rescue?.status !== 'distress' &&
        (confirm ? (
          <div className="impound-notice">
            <p>{t('fare.confirm')}</p>
            <div className="actions">
              <button
                type="button"
                className="quiet"
                onClick={() => {
                  setConfirm(false);
                  setError(null);
                }}
              >
                {t('fare.stay')}
              </button>
              <button
                type="button"
                className="primary"
                onClick={() => {
                  setError(store.dispatch({ type: 'returnToEarth', confirmed: true }));
                }}
              >
                {t('fare.depart')}
              </button>
            </div>
            {error && <p role="alert">{t(`error.${error}`)}</p>}
          </div>
        ) : (
          <button
            type="button"
            className="quiet"
            onClick={() => {
              setConfirm(true);
            }}
          >
            {t('fare.request')}
          </button>
        ))}
    </div>
  );
}
