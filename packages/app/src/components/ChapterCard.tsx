import { useEffect, useState } from 'react';
import { useGame } from '../game/hooks';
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
 * One full-screen card when an act begins (CAMPAIGN.md section 2): numeral, title, one line.
 * Shown once, the next time the game is opened after the act begins. One tap dismisses it.
 */
export function ChapterCard({ blocked }: { blocked: boolean }) {
  const { state, store } = useGame();
  // Decided when the page opens or comes back, not while it is in use.
  const [pending, setPending] = useState<number | null>(() =>
    state.story.cardsShown.includes(state.story.act) ? null : state.story.act,
  );
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      const s = store.getSnapshot().state;
      if (s && !s.story.cardsShown.includes(s.story.act)) setPending(s.story.act);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [store]);
  if (blocked || pending === null || state.story.cardsShown.includes(pending)) return null;
  const act = String(pending);
  const art = ART[pending];
  const close = () => {
    store.dispatch({ type: 'seenChapter', act: pending });
    setPending(null);
  };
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
        <button type="button" className="quiet" onClick={close} autoFocus>
          {t('chapter.continue')}
        </button>
      </div>
    </div>
  );
}
