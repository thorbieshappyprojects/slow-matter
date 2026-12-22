import { useState } from 'react';
import { charterView, oreCredit, readAccount, type PlanetId } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatAmounts, formatNumber, formatWhen } from '../format';
import { content, t } from '../i18n';
import { planetName } from './reportText';
import { storyImage } from './storyArt';

/**
 * The charter on Home: what is still owed, when Lambda collects next, what the pads are short of,
 * and any arrears, with a make-up delivery for each.
 */
export function CharterPanel() {
  const { state, store, planet } = useGame();
  const v = charterView(state, content);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const escrow = state.charter.manifest?.notes;
  const credit = oreCredit(state, content);
  const fromNotes = state.charter.payFromNotes !== false;
  const makeUp = (planetId: PlanetId) => {
    setPaymentError(store.dispatch({ type: 'makeUpDelivery', planetId }));
  };
  return (
    <section className="charter-panel" id="charter" tabIndex={-1} aria-labelledby="charter-title">
      <h2 className="section-title" id="charter-title">
        {t('charter.title')}
      </h2>
      {v.standing !== 'broken' && (
        <img className="story-art panel-art" src={storyImage('collectionShip') ?? ''} alt="" />
      )}
      <p className={v.standing === 'good' ? 'hint' : 'warning'}>
        {t(`charter.standing.${v.standing}`)}
      </p>
      <ul className="compact">
        <li>
          <span>{t('charter.loan')}</span>
          <span>
            {t('charter.loanLeft', {
              left: formatNumber(v.principal),
              total: formatNumber(v.loanTotal),
            })}
          </span>
        </li>
        {v.standing !== 'broken' && (
          <li>
            <span>{t(v.manifestOpen ? 'charter.pickup' : 'charter.manifest')}</span>
            <span>
              {formatWhen(state, (v.manifestOpen ? v.nextPickupAt : v.manifestAt) - state.time)}
            </span>
          </li>
        )}
        <li>
          <span>{t('charter.delivered')}</span>
          <span>
            {t('charter.deliveredValue', {
              royalty: formatNumber(v.delivered.royalty),
              loan: formatNumber(v.delivered.loan),
            })}
          </span>
        </li>
        {escrow && (
          <li>
            <span>{t('charter.escrow')}</span>
            <span>{formatNumber(escrow.royalty + escrow.loan)}</span>
          </li>
        )}
        {v.standing !== 'broken' && v.carried > 0 && (
          <li>
            <span>{t('charter.carried')}</span>
            <span>{formatNumber(v.carried)}</span>
          </li>
        )}
        {v.standing !== 'broken' && (
          <li>
            <span>{t('charter.oreCredit')}</span>
            <span>
              {t('charter.oreCreditValue', {
                percent: Math.round((credit.num * 100) / credit.den),
              })}
            </span>
          </li>
        )}
      </ul>
      {v.standing !== 'broken' && (
        <label className="charter-notes">
          <input
            type="checkbox"
            checked={fromNotes}
            onChange={(e) => {
              store.dispatch({ type: 'setCollectionPayment', fromNotes: e.target.checked });
            }}
          />{' '}
          {t('charter.payFromNotes', { notes: formatNumber(readAccount(state).notes) })}
        </label>
      )}
      {v.pads.length > 0 && (
        <details>
          <summary>{t('charter.pads')}</summary>
          {v.pads.map((p) => (
            <p key={p.planetId}>
              <strong>{planetName(state, p.planetId)}</strong>{' '}
              {t('charter.padLine', {
                loaded: formatAmounts(p.loaded),
                required: formatAmounts(p.required),
              })}
            </p>
          ))}
        </details>
      )}
      {v.short.map((s) => (
        <p key={s.planetId} className="charter-short">
          {t('charter.short', {
            planet: planetName(state, s.planetId),
            missing: formatAmounts(s.missing),
          })}{' '}
          <button
            type="button"
            className="quiet"
            onClick={() => {
              makeUp(s.planetId);
            }}
          >
            {t('charter.load')}
          </button>
        </p>
      ))}
      {paymentError && (
        <p className="notice" role="alert">
          {t(`error.${paymentError}`)}
        </p>
      )}
      {v.standing !== 'broken' && v.arrears > 0 && (
        <p className="charter-short">
          {t('charter.arrears', { value: formatNumber(v.arrears) })}{' '}
          <button
            type="button"
            className="quiet"
            onClick={() => {
              makeUp(planet.id);
            }}
          >
            {t('charter.payArrears', { planet: planetName(state, planet.id) })}
          </button>{' '}
          {readAccount(state).notes > 0 && (
            <button
              type="button"
              className="quiet"
              onClick={() => {
                setPaymentError(store.dispatch({ type: 'payArrearsNotes' }));
              }}
            >
              {t('charter.payArrearsNotes')}
            </button>
          )}
        </p>
      )}
    </section>
  );
}
