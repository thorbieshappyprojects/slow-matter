import { KitGuide } from '../components/KitGuide';
import { Attention } from '../components/Attention';
import { EmpireTable } from '../components/EmpireTable';
import { t } from '../i18n';
import { Dashboard } from './Dashboard';
import { Overview } from './Overview';
import type { ScreenId } from './screens';

/**
 * Home (USABILITY_PLAN.md D3): what needs attention first, then the empire, and the former Dashboard
 * charts collapsed at the bottom as Trends. Nothing here is about one planet alone (QUESTIONS 127).
 */
export function Home({ go, trends }: { go: (screen: ScreenId) => void; trends: boolean }) {
  return (
    <div className="screen home">
      <Attention />
      <KitGuide topic="home" />
      <EmpireTable />
      <Overview go={go} />
      <details className="trends" open={trends}>
        <summary>{t('home.trends')}</summary>
        <Dashboard />
      </details>
    </div>
  );
}
