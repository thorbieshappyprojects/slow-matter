import { hashFor } from '../screens/screens';
import { formatExact } from '../format';
import { campaignOver, leadsView, lotReady, freightFee, maraLedger } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { leadArt } from './storyArt';
import { content, t } from '../i18n';

/** Preview the first few names from the same ordered glossary the player can expand. */
export function Glossary() {
  const { terms } = content.glossary;
  return (
    <details>
      <summary>
        <h3>
          {t('settings.glossary.title')}
          <span>
            {terms
              .slice(0, 3)
              .map((term) => t(`term.${term}.name`))
              .join(' · ')}
          </span>
        </h3>
      </summary>
      <dl className="terms">
        {terms.map((term) => (
          <div key={term}>
            <dt>{t(`term.${term}.name`)}</dt>
            <dd>{t(`term.${term}.text`)}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

/** The leads: what is known about the former charters, step by step, in any order found. */
export function Leads() {
  const { state } = useGame();
  const leads = leadsView(state, content);
  const ledger = maraLedger(content);
  if (leads.length === 0) return <p className="empty">{t('leads.empty')}</p>;
  return (
    <dl className="terms leads">
      {leads.map((l) => (
        <div key={l.lead}>
          <dt>{t(`lead.${l.lead}.name`)}</dt>
          {l.steps.map((step) => {
            const art = leadArt(l.lead, step);
            return (
              <dd key={step} className={art ? 'with-art' : undefined}>
                {art ? (
                  <details className="lead-detail">
                    <summary>
                      <img className="lead-art" src={art} alt="" />
                      {t(`lead.${l.lead}.${step}`)}
                    </summary>
                    <img className="lead-full" src={art} alt="" />
                  </details>
                ) : (
                  t(`lead.${l.lead}.${step}`)
                )}
              </dd>
            );
          })}
          {l.lead === 'mara' && l.steps.includes('meeting') && (
            <dd>
              <p>
                {t('lead.mara.ledger', {
                  cash: formatExact(ledger.cash),
                  total: formatExact(ledger.total),
                  due: formatExact(ledger.due),
                })}
              </p>
              <p>
                {t(
                  campaignOver(state) && state.charter.fare !== 'redeemed'
                    ? 'fare.closed'
                    : `lead.mara.fare.${state.charter.fare}`,
                )}
              </p>
              {lotReady(state) && !campaignOver(state) && (
                <a
                  className="button quiet"
                  href={hashFor('fleet', { mission: 'export', lot: '18' })}
                >
                  {t('lead.mara.export', {
                    amount: formatExact(content.leads.lotMetal),
                    fee: formatExact(freightFee(content)),
                  })}
                </a>
              )}
            </dd>
          )}
        </div>
      ))}
    </dl>
  );
}
