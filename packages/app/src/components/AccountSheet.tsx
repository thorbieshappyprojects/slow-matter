import { readAccount, type Receipt } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatAmounts, formatMoment, formatNumber } from '../format';
import { t } from '../i18n';
import { storyImage } from './storyArt';
import { Icon } from './Icon';

const HOUSES = new Set(['lambda', 'quench', 'vale', 'orrel']);

/** Who a receipt names: a House by its name, an export buyer or the convoy by its label. */
function partyName(r: Receipt): string {
  if (!r.party) return '';
  if (r.kind === 'broker') return t(r.party);
  if (r.kind === 'export') return t(`notes.party.${r.party}`);
  if (HOUSES.has(r.party)) return t(`house.${r.party}.name`);
  return r.party === 'convoy' ? t('notes.party.convoy') : '';
}

function receiptText(r: Receipt): string {
  return t(`notes.receipt.${r.kind}`, {
    party: partyName(r),
    order: r.order ?? '',
    sold: r.sold ? formatAmounts({ ...r.sold, fuel: 0 }) : '',
    research: r.research ? t(`research.${r.research}.name`) : '',
    level: r.level ?? 0,
  });
}

/**
 * The Assay account (GAME_DESIGN.md section 3): what is on account, what was earned since the
 * first sale, and the receipts, newest first. Opened from the Notes tile in the resource bar.
 */
export function AccountSheet() {
  const { state } = useGame();
  const account = readAccount(state);
  return (
    <section className="account-sheet" aria-label={t('notes.account')}>
      <h3>
        <Icon name="resource/notes" /> {t('notes.account')}
      </h3>
      <img className="story-art panel-art" src={storyImage('ledger') ?? ''} alt="" />
      <p className="hint">{t('notes.body')}</p>
      {account.receipts.length === 1 && account.receipts[0]?.kind === 'advance' && (
        <p className="hint">{t('notes.advanceHint')}</p>
      )}
      <dl className="facts">
        <dt>{t('notes.available')}</dt>
        <dd>{formatNumber(account.notes)}</dd>
        {(account.reserved ?? 0) > 0 && (
          <>
            <dt>{t('notes.reserved')}</dt>
            <dd>{formatNumber(account.reserved ?? 0)}</dd>
          </>
        )}
        <dt>
          {t(state.campaign.ending?.kind === 'independent' ? 'notes.fortune' : 'notes.earned')}
        </dt>
        <dd>{formatNumber(account.earned)}</dd>
      </dl>
      <h4>{t('notes.receipts')}</h4>
      {account.receipts.length === 0 ? (
        <p className="hint">{t('notes.noReceipts')}</p>
      ) : (
        <ul className="receipts">
          {account.receipts.map((r) => (
            <li key={r.id}>
              <span className="hint">{formatMoment(r.time)}</span>
              <span>{receiptText(r)}</span>
              <span className={r.notes >= 0 ? 'in' : 'out'}>
                {r.notes >= 0 ? '+' : '−'}
                {formatNumber(Math.abs(r.notes))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
