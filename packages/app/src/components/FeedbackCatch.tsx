import { useEffect, useState } from 'react';
import { useStore } from '../game/hooks';
import {
  onScreenshot,
  shareFeedback,
  snapshot,
  testBuild,
  uploadFeedback,
  type BuildInfo,
} from '../game/feedback';
import { content, t } from '../i18n';

/**
 * Test builds only: after a screenshot, offers to send the game screen, a note and the save to the
 * developer's inbox (game/feedback.ts). Nothing leaves the phone unless the player sends it.
 */
export function FeedbackCatch() {
  const store = useStore();
  const [build, setBuild] = useState<BuildInfo | null>(null);
  const [picture, setPicture] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    void testBuild().then(setBuild);
  }, []);

  useEffect(() => {
    if (build === null) return;
    return onScreenshot(() => {
      // Picture the screen first, before the sheet covers it.
      void snapshot()
        .then((png) => {
          setPicture(png);
          setNote('');
          setFailed(null);
        })
        .catch(() => undefined);
    });
  }, [build]);

  if (build === null || picture === null) return null;

  const close = () => {
    setPicture(null);
  };
  const currentSave = () => {
    try {
      return store.exportSave();
    } catch {
      // No game yet (the new game screen): the picture and note still go.
      return null;
    }
  };
  const send = async (how: 'upload' | 'share') => {
    setBusy(true);
    setFailed(null);
    try {
      if (how === 'upload')
        await uploadFeedback(content.settings.feedbackUrl, picture, note, currentSave(), build);
      else await shareFeedback(picture, note, currentSave(), build);
      close();
    } catch (err) {
      // Closing the share sheet without picking a place also lands here; the sheet stays open.
      setFailed(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="away" role="dialog" aria-modal="true" aria-labelledby="feedback-title">
      <article className="away-card feedback-card">
        <h2 id="feedback-title">{t('feedback.title')}</h2>
        <p className="hint">{t('feedback.body')}</p>
        <img className="feedback-shot" src={`data:image/png;base64,${picture}`} alt="" />
        <textarea
          value={note}
          rows={3}
          maxLength={2000}
          aria-label={t('feedback.note')}
          placeholder={t('feedback.note')}
          onChange={(e) => {
            setNote(e.target.value);
          }}
        />
        {failed && <p className="hint">{t('feedback.failed', { reason: failed })}</p>}
        <div className="actions">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              void send('upload');
            }}
          >
            {busy ? t('feedback.sending') : t('feedback.send')}
          </button>
          {failed && (
            <button
              type="button"
              className="quiet"
              disabled={busy}
              onClick={() => {
                void send('share');
              }}
            >
              {t('feedback.share')}
            </button>
          )}
          <button type="button" className="quiet" onClick={close}>
            {t('feedback.dismiss')}
          </button>
        </div>
      </article>
    </div>
  );
}
