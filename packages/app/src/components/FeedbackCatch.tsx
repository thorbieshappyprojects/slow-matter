import { useEffect, useState } from 'react';
import { useStore } from '../game/hooks';
import { onScreenshot, sendFeedback, snapshot, testBuild, type BuildInfo } from '../game/feedback';
import { t } from '../i18n';

/**
 * Test builds only: after a screenshot, offers to send the game screen, a note and the save to the
 * developer (game/feedback.ts). Nothing leaves the phone unless the player sends it.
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
  const send = async () => {
    setBusy(true);
    setFailed(null);
    let save: string | null = null;
    try {
      save = store.exportSave();
    } catch {
      // No game yet (the new game screen): the picture and note still go.
    }
    try {
      await sendFeedback(picture, note, save, build);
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
        {failed && <p className="hint">{t('feedback.failed')}</p>}
        <div className="actions">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              void send();
            }}
          >
            {t('feedback.send')}
          </button>
          <button type="button" className="quiet" onClick={close}>
            {t('feedback.dismiss')}
          </button>
        </div>
      </article>
    </div>
  );
}
