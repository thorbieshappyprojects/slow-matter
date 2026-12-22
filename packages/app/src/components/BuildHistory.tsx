import { useState } from 'react';
import { useGame } from '../game/hooks';
import { reportGroup } from '../game/reportGroup';
import { t } from '../i18n';
import { ReportList } from './ReportList';
import { ReportPlanetFilter } from './ReportPlanetFilter';

const PAGE_SIZE = 20;

/** Reuse the saved reports, including completions from before history had its own view. */
export function BuildHistory() {
  const { state } = useGame();
  const [planetId, setPlanetId] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const history = state.inbox.filter(
    (r) =>
      reportGroup(r) === 'history' && (!planetId || ('planetId' in r && r.planetId === planetId)),
  );
  return (
    <details>
      <summary>
        <h3>
          {t('settings.history.title')}
          <span>{t('settings.history.preview')}</span>
        </h3>
      </summary>
      <ReportPlanetFilter
        value={planetId}
        onChange={(id) => {
          setPlanetId(id);
          setLimit(PAGE_SIZE);
        }}
      />
      {history.length === 0 ? (
        <p className="empty">{t('settings.history.empty')}</p>
      ) : (
        <ReportList reports={history.slice(-limit).reverse()} />
      )}
      {history.length > limit && (
        <button
          type="button"
          className="link"
          onClick={() => {
            setLimit(limit + PAGE_SIZE);
          }}
        >
          {t('settings.history.older')}
        </button>
      )}
    </details>
  );
}
