import { RescuePanel } from './EarthDesk';
import { useState } from 'react';
import { planetName } from './reportText';
import {
  guaranteePlan,
  ownsFlagship,
  readAccount,
  HOUSE_NAME_MAX,
  charterCost,
  foundingOf,
  type CommandErrorCode,
} from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { DeliveryLink } from './DeliveryLink';
import { formatExact, formatCoords, formatMoment, formatNumber } from '../format';
import { content, t } from '../i18n';
import { storyImage } from './storyArt';

/**
 * After the Independent Charter (3.0): the crew's guaranteed supply run, then the first charter
 * written under the founder's House name, then the House itself.
 */
export function FoundingPanel() {
  const { state, store } = useGame();
  const [name, setName] = useState('');
  const [error, setError] = useState<CommandErrorCode | null>(null);
  if (state.campaign.ending?.kind !== 'independent') return null;
  const f = foundingOf(state);
  const c = content.notes.founding;
  const cost = charterCost(content);
  const available = readAccount(state).notes;
  const plan = guaranteePlan(state, content);
  const world = plan?.route.bestPlanet;
  const staging = plan && world && !plan.flight && (
    <div className="hint">
      <p>
        {t(plan.spaceGap > 0 ? 'founding.stageShips' : 'founding.stage', {
          world: planetName(state, world),
          fuel: formatExact(plan.fuelGap),
          space: formatExact(plan.spaceGap),
        })}{' '}
        {plan.spaceGap > 0 &&
          plan.freighters !== null &&
          t('founding.needsShips', { count: plan.freighters })}{' '}
        {plan.latest !== null &&
          plan.latest >= state.time &&
          t(plan.signed ? 'founding.launch' : 'founding.latest', {
            when: formatMoment(plan.latest),
          })}{' '}
        {plan.route.blocker && t(`error.${plan.route.blocker}`)}
      </p>
      {plan.spaceGap === 0 && plan.fuelGap > 0 && (
        <p>
          {t('founding.consolidate')} {t('founding.source')}
        </p>
      )}
    </div>
  );
  const house = state.campaign.houseName;
  const art = house
    ? 'houseFoundedWide'
    : f?.stage === 'honoured'
      ? 'crewRequest'
      : 'assaySupplyGuarantee';
  return (
    <section className="founding-panel">
      <h2 className="section-title">{t('founding.title')}</h2>
      <p className="hint">
        {t('founding.count', {
          done: state.campaign.independentExports,
          need: c.qualifyingExports,
        })}
      </p>
      <img className="story-art panel-art" src={storyImage(art) ?? ''} alt="" />
      {f &&
        (f.stage === 'guaranteeOffered' ||
          (f.stage === 'guaranteeActive' && !plan?.flight) ||
          f.stage === 'honoured') && (
          <p className="warning">
            {t(
              f.stage === 'honoured'
                ? 'founding.kitHouse'
                : f.stage === 'guaranteeActive'
                  ? 'founding.kitActive'
                  : 'founding.kitOffer',
            )}
          </p>
        )}
      {house ? (
        <>
          <p>{t('founding.founded', { house })}</p>
          <RescuePanel />
        </>
      ) : !f ? (
        <p className="hint">{t('founding.waiting', { count: c.qualifyingExports })}</p>
      ) : f.stage === 'guaranteeOffered' ? (
        <>
          <p>
            {t('founding.guarantee', {
              coords: formatCoords(f.site),
              amount: formatExact(f.amount),
              hours: c.guaranteeHours,
              fee: formatNumber(f.fee),
              covered: formatNumber(f.covered),
            })}
          </p>
          <p>
            {t('founding.budget', {
              deadline: formatMoment(f.deadline),
              need: formatExact(plan?.required ?? 0),
              have: formatExact(available),
              gap: formatExact(plan?.gap ?? 0),
            })}
          </p>
          {staging}
          <button
            type="button"
            disabled={
              !plan || plan.gap > 0 || plan.route.state !== 'ready' || state.settings.paused
            }
            onClick={() => {
              setError(store.dispatch({ type: 'signGuarantee' }));
            }}
          >
            {t('founding.sign')}
          </button>
        </>
      ) : f.stage === 'guaranteeActive' ? (
        <>
          <p>
            {t('founding.active', {
              amount: formatExact(f.amount),
              coords: formatCoords(f.site),
              when: formatMoment(f.deadline),
            })}
          </p>
          {staging}
          {plan && <DeliveryLink contract={plan.contract} origin={plan.route.bestPlanet} />}
        </>
      ) : f.stage === 'expired' ? (
        <p className="hint">{t('founding.expired')}</p>
      ) : f.stage === 'defaulted' ? (
        <p className="hint">{t('founding.defaulted')}</p>
      ) : f.stage === 'honoured' ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setError(store.dispatch({ type: 'offerCharter', houseName: name }));
          }}
        >
          <p>
            {t('founding.charter', {
              advance: formatExact(cost.advance),
              reserve: formatExact(cost.reserve),
              fee: formatExact(cost.fee),
            })}
          </p>
          <p>
            {t('founding.total', {
              need: formatExact(cost.advance + cost.reserve + cost.fee),
              have: formatExact(available),
            })}
          </p>
          <dl className="facts">
            <dt>{t('founding.yourTerms')}</dt>
            <dd>{t('founding.lambdaTerms')}</dd>
            <dt>{t('founding.crewTerms')}</dt>
            <dd>
              {t('founding.compare', {
                royalty: formatExact(c.royaltyPerWeek),
                hours: c.crewAnswerHours,
              })}
            </dd>
          </dl>
          {!ownsFlagship(state) && <p className="warning">{t('founding.drive')}</p>}
          <label className="field">
            <span>{t('founding.houseName')}</span>
            <input
              type="text"
              value={name}
              maxLength={HOUSE_NAME_MAX}
              onChange={(e) => {
                setName(e.target.value);
              }}
            />
          </label>
          <button
            type="submit"
            disabled={
              !ownsFlagship(state) ||
              state.settings.paused ||
              name.trim() === '' ||
              available < cost.advance + cost.reserve + cost.fee
            }
          >
            {t('founding.send')}
          </button>
        </form>
      ) : (
        <p className="hint">
          {t('founding.sent', {
            when: formatMoment(
              state.events.find((e) => e.kind === 'crewAnswer')?.time ?? state.time,
            ),
          })}
        </p>
      )}
      {error && <p className="notice">{t(`error.${error}`)}</p>}
    </section>
  );
}
