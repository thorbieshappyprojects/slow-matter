import { type Contract, deliveryUnderway } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatMoment } from '../format';
import { t } from '../i18n';
import { hashFor } from '../screens/screens';

export function DeliveryLink({ contract, origin }: { contract: Contract; origin: string | null }) {
  const { state, store } = useGame();
  const flight = deliveryUnderway(state, contract);
  if (flight)
    return (
      <span className="hint">{t('trade.underway', { when: formatMoment(flight.arriveAt) })}</span>
    );
  return (
    <a
      className="button quiet"
      onClick={() => {
        if (origin) store.selectPlanet(origin);
      }}
      href={hashFor('fleet', {
        mission: 'deliver',
        contract: contract.id,
        system: contract.target.system,
        slot: contract.target.slot,
      })}
    >
      {t('galaxy.deliver')}
    </a>
  );
}
