import { coordKey, salvagePlan, type Coordinates } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { content, t } from '../i18n';
import { salvageHref } from '../screens/screens';

/** Old notices stay readable after the last Salvager has stripped the field. */
export function SalvageLink({ target }: { target: Coordinates }) {
  const { state, planet, store } = useGame();
  if (!state.debris[coordKey(target)]) return null;
  const { command, error } = salvagePlan(state, target, content, planet.id);
  if (!command) return <span className="hint">{t(`error.${error}`)}</span>;
  return (
    <a
      className="button quiet"
      href={salvageHref(target)}
      onClick={() => {
        store.selectPlanet(command.origin);
      }}
    >
      {t('decisions.planSalvage')}
    </a>
  );
}
