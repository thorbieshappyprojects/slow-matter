import { useGame } from '../game/hooks';
import { charterDay, formatCoords, formatMoment } from '../format';
import { t } from '../i18n';
import chapter1 from '../assets/story/chapter_1.jpg';
import chapter2 from '../assets/story/chapter_2.jpg';
import chapter3 from '../assets/story/chapter_3.jpg';
import chapter4 from '../assets/story/chapter_4.jpg';
import chapter5 from '../assets/story/chapter_5.jpg';
import chapter6 from '../assets/story/chapter_6.jpg';
import chapter7 from '../assets/story/chapter_7.jpg';

/** Art behind each act's card. */
const ART: Partial<Record<number, string>> = {
  1: chapter1,
  2: chapter2,
  3: chapter3,
  4: chapter4,
  5: chapter5,
  6: chapter6,
  7: chapter7,
};

/**
 * One full-screen card when an act begins (CAMPAIGN.md section 2): numeral, title, one line, and
 * what opened the act and when (STORY_PLAN.md 1.5). It comes in the same session, once the report
 * that opened the act and any dispatch are acknowledged; after an absence, after the summary.
 */
export function ChapterCard({ blocked }: { blocked: boolean }) {
  const { state, store } = useGame();
  const pending = state.story.cardsShown.includes(state.story.act) ? null : state.story.act;
  if (blocked || pending === null) return null;
  const act = String(pending);
  const art = ART[pending];
  const began = state.story.actBegan[pending];
  const close = () => {
    store.dispatch({ type: 'seenChapter', act: pending });
  };
  const cause =
    began && began.cause !== 'day'
      ? t(`chapter.cause.${began.cause}`, {
          coords: began.target ? formatCoords(began.target) : '',
        })
      : null;
  return (
    <div
      className="chapter-card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chapter-title"
      onClick={close}
      style={art ? { backgroundImage: `url(${art})` } : undefined}
    >
      <div className="chapter-text">
        <p className="chapter-numeral">{t(`chapter.${act}.numeral`)}</p>
        <h2 id="chapter-title">{t(`chapter.${act}.title`)}</h2>
        <p className="chapter-line">{t(`chapter.${act}.line`)}</p>
        {began && (
          <p className="chapter-cause">
            {cause && `${cause} `}
            {t('chapter.when', { day: charterDay(began.time), moment: formatMoment(began.time) })}
          </p>
        )}
        <button type="button" className="quiet" onClick={close} autoFocus>
          {t('chapter.continue')}
        </button>
      </div>
    </div>
  );
}
