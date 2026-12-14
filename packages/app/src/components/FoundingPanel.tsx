import { useState } from 'react';
import { HOUSE_NAME_MAX, charterCost, foundingOf, type CommandErrorCode } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatCoords, formatMoment, formatNumber } from '../format';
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
  const house = state.campaign.houseName;
  const art = house
    ? 'houseFoundedWide'
    : f?.stage === 'honoured'
      ? 'crewRequest'
      : 'assaySupplyGuarantee';
  return (
    <section className="founding-panel">
      <h2 className="section-title">{t('founding.title')}</h2>
      <img className="story-art panel-art" src={storyImage(art) ?? ''} alt="" />
      {house ? (
        <p>{t('founding.founded', { house, royalty: formatNumber(c.royaltyPerWeek) })}</p>
      ) : !f ? (
        <p className="hint">{t('founding.waiting', { count: c.qualifyingExports })}</p>
      ) : f.stage === 'guaranteeOffered' ? (
        <>
          <p>
            {t('founding.guarantee', {
              coords: formatCoords(f.site),
              amount: formatNumber(f.amount),
              hours: c.guaranteeHours,
              fee: formatNumber(f.fee),
              covered: formatNumber(f.covered),
            })}
          </p>
          <button
            type="button"
            onClick={() => {
              setError(store.dispatch({ type: 'signGuarantee' }));
            }}
          >
            {t('founding.sign')}
          </button>
        </>
      ) : f.stage === 'guaranteeActive' ? (
        <p>
          {t('founding.active', {
            amount: formatNumber(f.amount),
            coords: formatCoords(f.site),
            when: formatMoment(f.deadline),
          })}
        </p>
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
              advance: formatNumber(cost.advance),
              reserve: formatNumber(cost.reserve),
              fee: formatNumber(cost.fee),
            })}
          </p>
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
          <button type="submit" disabled={name.trim() === ''}>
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
