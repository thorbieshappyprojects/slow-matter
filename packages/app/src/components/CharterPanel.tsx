import { anyOre } from './collectionAdvice';
import { EarthPassage } from './EarthPassage';
import { useState } from 'react';
import {
  charterView,
  collectionForecast,
  oreCredit,
  readAccount,
  type PlanetId,
} from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatAmounts, formatExact, formatWhen } from '../format';
import { content, t } from '../i18n';
import { planetName } from './reportText';
import { CollectionReserve } from './CollectionReserve';
import { storyImage } from './storyArt';

/**
 * The charter on Home: what is still owed, when Lambda collects next, what the pads are short of,
 * and any arrears, with a make-up delivery for each.
 */
export function CharterPanel() {
  const { state, store, planet } = useGame();
  const v = charterView(state, content);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const recovery = Object.values(state.hostiles).find((h) => h.demand === 'collectionDefault');
  const outlook = collectionForecast(state, content);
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
      <p className={v.standing === 'good' && !recovery ? 'hint' : 'warning'}>
        {recovery
          ? t('charter.recovery', { when: formatWhen(state, recovery.arriveAt - state.time) })
          : t(`charter.standing.${v.standing}`)}
      </p>
      <EarthPassage />
      <ul className="compact">
        <li>
          <span>{t('charter.loan')}</span>
          <span>
            {t('charter.loanLeft', {
              left: formatExact(v.principal),
              total: formatExact(v.loanTotal),
            })}
          </span>
        </li>
        {v.standing !== 'broken' && (
          <>
            {!v.manifestOpen && (
              <li>
                <span>{t('charter.manifest')}</span>
                <span>{formatWhen(state, v.manifestAt - state.time)}</span>
              </li>
            )}
            <li>
              <span>{t('charter.pickup')}</span>
              <span>{formatWhen(state, v.nextPickupAt - state.time)}</span>
            </li>
          </>
        )}
        <li>
          <span>{t('charter.delivered')}</span>
          <span>
            {t('charter.deliveredValue', {
              royalty: formatExact(v.delivered.royalty),
              loan: formatExact(v.delivered.loan),
            })}
          </span>
        </li>
        {escrow && (
          <li>
            <span>{t('charter.escrow')}</span>
            <span>{formatExact(escrow.royalty + escrow.loan)}</span>
          </li>
        )}
        {v.standing !== 'broken' && v.carried > 0 && (
          <li>
            <span>{t('charter.carried')}</span>
            <span>{formatExact(v.carried)}</span>
          </li>
        )}
        {v.standing !== 'broken' && (
          <li>
            <span>{t('charter.oreCredit')}</span>
            <span>
              {t('charter.oreCreditValue', {
                percent: Number(((credit.num * 100) / credit.den).toFixed(2)),
              })}
            </span>
          </li>
        )}
      </ul>
      {v.standing !== 'broken' && (
        <>
          <label className="reserve-select">
            {t(v.manifestOpen ? 'collection.nextNotes' : 'charter.payment')}
            <select
              disabled={state.settings.paused || !!state.charter.refusePickup}
              value={fromNotes ? 'notes' : 'ore'}
              onChange={(e) => {
                store.dispatch({
                  type: 'setCollectionPayment',
                  fromNotes: e.target.value === 'notes',
                });
              }}
            >
              <option value="notes">{t('charter.notesFirst')}</option>
              <option value="ore">{t('charter.oreOnly')}</option>
            </select>
          </label>
          {!state.charter.refusePickup && (
            <p className="hint">
              {t(fromNotes ? 'charter.payFromNotes' : 'charter.keepNotes', {
                notes: formatExact(readAccount(state).notes),
              })}
            </p>
          )}
        </>
      )}
      {v.standing !== 'broken' && (
        <CollectionReserve
          key={state.charter.period}
          pad={v.short.map((s) => (
            <p key={s.planetId} className="charter-short">
              {t(outlook?.current.onTrack ? 'collection.padFilling' : 'charter.short', {
                planet: planetName(state, s.planetId),
                missing: formatAmounts(s.missing),
              })}{' '}
              <button
                type="button"
                className={outlook?.current.onTrack ? 'quiet' : 'primary'}
                disabled={state.settings.paused || !outlook || !anyOre(outlook.current.load)}
                onClick={() => {
                  makeUp(s.planetId);
                }}
              >
                {t('charter.load')}
              </button>
            </p>
          ))}
        />
      )}
      {paymentError && (
        <p className="notice" role="alert">
          {t(`error.${paymentError}`)}
        </p>
      )}
      {v.standing !== 'broken' && v.carried > 0 && (
        <p className="hint">{t('collection.carryHelp')}</p>
      )}
      {v.standing !== 'broken' && v.arrears > 0 && (
        <p className="hint">{t('collection.arrearsHelp')}</p>
      )}
      {v.standing !== 'broken' && v.arrears > 0 && (
        <p className="charter-short">
          {t('charter.arrears', { value: formatExact(v.arrears) })}{' '}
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
