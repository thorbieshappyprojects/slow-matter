import { recordTextKey } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatCoords } from '../format';
import { content, t } from '../i18n';

const ITEMS = 10;

/**
 * The instruments' open items (USABILITY_PLAN.md and STORY.md): one question and a lead each. A
 * answered item is struck through and says what answered it. Items not yet opened are not shown.
 */
export function OpenItems() {
  const { state } = useGame();
  const home = Object.values(state.planets).find((p) => p.homeworld);
  const params = { home: home ? formatCoords(home) : '' };
  const shown = Array.from({ length: ITEMS }, (_, i) => i + 1).filter(
    (n) => state.story.openItems[n] !== undefined,
  );
  if (shown.length === 0) return <p className="empty">{t('openItems.empty')}</p>;
  return (
    <ol className="open-items">
      {shown.map((n) => {
        const closed = state.story.openItems[n] === 'closed';
        const by = state.story.closedBy[n];
        return (
          <li key={n} className={closed ? 'closed' : undefined}>
            <span className="open-item-question">
              {t(`openItem.${String(n)}.question`, params)}
            </span>
            {closed ? (
              by && (
                <span className="hint">{t('openItems.closedBy', { by: t(`closedBy.${by}`) })}</span>
              )
            ) : (
              <span className="hint">{t(`openItem.${String(n)}.lead`, params)}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Terms met so far, each with its one-clause explanation, in the order they came up. */
export function Terms() {
  const { state } = useGame();
  if (state.story.terms.length === 0) return <p className="empty">{t('terms.empty')}</p>;
  return (
    <dl className="terms">
      {state.story.terms.map((term) => (
        <div key={term}>
          <dt>{t(`term.${term}.name`)}</dt>
          <dd>{t(`term.${term}.text`)}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Records held, readable at any time: the documents recovered, and the notebook. */
export function Records() {
  const { state } = useGame();
  const home = Object.values(state.planets).find((p) => p.homeworld);
  const params = { home: home ? formatCoords(home) : '' };
  if (state.story.records.length === 0) return <p className="empty">{t('records.empty')}</p>;
  return (
    <ul className="records">
      {state.story.records.map((r) => (
        <li key={r}>
          <h3>{t(`record.${r}.title`)}</h3>
          <p className="record-text">
            {t(`record.${r}.${recordTextKey(state, r, content)}`, params)}
          </p>
        </li>
      ))}
    </ul>
  );
}
