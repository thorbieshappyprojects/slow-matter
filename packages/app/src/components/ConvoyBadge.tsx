import { useGame } from '../game/hooks';
import { formatWhen } from '../format';
import { t } from '../i18n';
import { Icon } from './Icon';
import { planetName } from './reportText';
import { ShipNames } from './ShipNames';

/** While a convoy holds in orbit, a countdown on every screen (USABILITY_PLAN.md 1.5). */
export function ConvoyBadge() {
  const { state } = useGame();
  const convoy = state.traders.convoy;
  if (!convoy || convoy.leaveAt <= state.time) return null;
  return (
    <a className="convoy-badge" href="#trade">
      <Icon name="nav/trade" />
      <ShipNames
        text={t('convoy.badge', {
          convoy: t(convoy.nameKey),
          planet: planetName(state, convoy.planetId),
          when: formatWhen(state, convoy.leaveAt - state.time),
        })}
      />
    </a>
  );
}
