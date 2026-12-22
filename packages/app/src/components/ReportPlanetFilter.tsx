import { planetList } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { t } from '../i18n';
import { planetName } from './reportText';

export function ReportPlanetFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (planetId: string) => void;
}) {
  const { state } = useGame();
  return (
    <label className="inbox-planet">
      <span className="visually-hidden">{t('inbox.planetFilter')}</span>
      <select
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
        }}
      >
        <option value="">{t('inbox.allPlanets')}</option>
        {planetList(state).map((p) => (
          <option key={p.id} value={p.id}>
            {planetName(state, p.id)}
          </option>
        ))}
      </select>
    </label>
  );
}
