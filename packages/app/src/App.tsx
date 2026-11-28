import { loadContent } from '@slow-matter/content';

const { locale } = loadContent();

function t(key: string): string {
  return locale[key] ?? key;
}

export function App() {
  return (
    <main className="shell">
      <h1>{t('game.title')}</h1>
      <p>{t('game.tagline')}</p>
    </main>
  );
}
