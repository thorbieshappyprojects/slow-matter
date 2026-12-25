import {
  collectionSpendingRisk,
  collectionReserve,
  collectionForecast,
  readAccount,
  type ResourceAmounts,
} from '@slow-matter/core';
import { content, t } from '../i18n';
import { useGame } from '../game/hooks';
import { formatExact } from '../format';
import { anyOre, oreText } from './collectionAdvice';

export function CollectionCost({ cost }: { cost: ResourceAmounts }) {
  const { state, planet } = useGame();
  const risk = collectionSpendingRisk(state, content, planet.id, cost);
  if (!risk) return null;
  return (
    <p className="warning">
      {t(risk.critical ? 'collection.spendDanger' : 'collection.spend', {
        amount: oreText(anyOre(risk.additional) ? risk.additional : risk.gap),
      })}{' '}
      <a href="#home?section=charter">{t('aim.viewCollection')}</a>
    </p>
  );
}

export function CollectionNotesCost({ price }: { price: number }) {
  const { state } = useGame();
  if (
    state.charter.manifest ||
    state.charter.refusePickup ||
    state.charter.standing === 'broken' ||
    state.charter.payFromNotes === false
  )
    return null;
  const balance = readAccount(state).notes;
  const plan = collectionReserve(state, content);
  const lost = plan.notes - (balance - price);
  if (lost <= 0 || balance < price) return null;
  const after = collectionForecast(
    { ...state, account: { ...state.account, notes: balance - price } },
    content,
  );
  if (
    !after ||
    (state.settings.guidance === 'low' && !after.current.critical) ||
    (state.settings.guidance === 'medium' && after.current.onTrack)
  )
    return null;
  return (
    <p className="warning">
      {t('collection.spendNotes', { value: formatExact(lost) })}{' '}
      <a href="#home?section=charter">{t('aim.viewCollection')}</a>
    </p>
  );
}
