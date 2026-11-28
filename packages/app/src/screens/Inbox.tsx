import { ReportList } from '../components/ReportList';
import { useGame } from '../game/hooks';
import { t } from '../i18n';

export function Inbox() {
  const { state } = useGame();
  const reports = [...state.inbox].reverse();
  return (
    <div className="screen">
      <header className="screen-header">
        <h2>{t('inbox.title')}</h2>
      </header>
      {reports.length === 0 ? (
        <p className="empty">{t('inbox.empty')}</p>
      ) : (
        <ReportList reports={reports} />
      )}
    </div>
  );
}
