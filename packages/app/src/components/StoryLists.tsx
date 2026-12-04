import { content, t } from '../i18n';

/** The glossary: each term with its one-clause explanation, in the order of the content list. */
export function Terms() {
  return (
    <dl className="terms">
      {content.glossary.terms.map((term) => (
        <div key={term}>
          <dt>{t(`term.${term}.name`)}</dt>
          <dd>{t(`term.${term}.text`)}</dd>
        </div>
      ))}
    </dl>
  );
}
