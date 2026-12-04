import { useGame } from '../game/hooks';
import { t } from '../i18n';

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
