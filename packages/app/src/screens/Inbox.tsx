import { useState } from 'react';
import { ReportList } from '../components/ReportList';
import { useGame } from '../game/hooks';
import { t } from '../i18n';

/** Reports from the player's own instruments, and correspondence under its own heading (STORY.md). */
export function Inbox() {
  const { state } = useGame();
  const [tab, setTab] = useState<'reports' | 'correspondence'>('reports');
  const all = [...state.inbox].reverse();
  const letters = all.filter((r) => r.kind === 'letter');
  const reports = all.filter((r) => r.kind !== 'letter');
  const shown = tab === 'reports' ? reports : letters;
  return (
    <div className="screen">
      <header className="screen-header">
        <h2>{t('inbox.title')}</h2>
        <div className="segmented tabs-inline" role="tablist">
          {(['reports', 'correspondence'] as const).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={tab === id ? 'selected' : undefined}
              onClick={() => {
                setTab(id);
              }}
            >
              {t(`inbox.${id}`)}
            </button>
          ))}
        </div>
      </header>
      {shown.length === 0 ? (
        <p className="empty">{t(tab === 'reports' ? 'inbox.empty' : 'inbox.noLetters')}</p>
      ) : (
        <ReportList reports={shown} />
      )}
    </div>
  );
}
