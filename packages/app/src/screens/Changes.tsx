import changelog from '../../../../docs/CHANGELOG.md?raw';
import { t } from '../i18n';

/** `code` and **bold** inside a line, nothing else. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('`') ? (
          <code key={i}>{p.slice(1, -1)}</code>
        ) : p.startsWith('**') ? (
          <strong key={i}>{p.slice(2, -2)}</strong>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

interface Section {
  title: string;
  items: string[];
}

/** docs/CHANGELOG.md: "## date" headings and "- " lines. */
function parse(markdown: string): { intro: string[]; sections: Section[] } {
  const intro: string[] = [];
  const sections: Section[] = [];
  for (const line of markdown.split('\n')) {
    if (line.startsWith('## ')) sections.push({ title: line.slice(3).trim(), items: [] });
    else if (line.startsWith('- ')) sections.at(-1)?.items.push(line.slice(2).trim());
    else if (line.trim() && !line.startsWith('#') && sections.length === 0) intro.push(line.trim());
  }
  return { intro, sections };
}

/** Admin: the latest changes, newest first. */
export function Changes() {
  const { intro, sections } = parse(changelog);
  return (
    <div className="screen changes">
      <header className="screen-header">
        <h2>{t('changes.title')}</h2>
        {intro.map((p, i) => (
          <p key={i} className="hint">
            <Inline text={p} />
          </p>
        ))}
      </header>
      {sections.map((s) => (
        <section key={s.title} className="panel">
          <h3>{s.title}</h3>
          <ul className="changes-list">
            {s.items.map((item, i) => (
              <li key={i}>
                <Inline text={item} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p>
        <a className="button quiet" href="#admin">
          {t('changes.back')}
        </a>
      </p>
    </div>
  );
}
