import { useEffect, useState } from 'react';
import type { Guidance } from '@slow-matter/core';
import { t } from '../i18n';
import { useGame } from '../game/hooks';
import { focusCharter } from '../screens/screens';
import { Icon } from './Icon';
import { lessonFor, levels, type Topic } from './kitLessons';
export function KitChoice({
  value,
  change,
}: {
  value: Guidance;
  change: (level: Guidance) => void;
}) {
  return (
    <fieldset className="panel">
      <legend>{t('kit.level')}</legend>
      <div className="segmented kit-levels">
        {levels.map((l) => (
          <button
            type="button"
            className={value === l ? 'selected' : undefined}
            aria-pressed={value === l}
            key={l}
            onClick={() => {
              change(l);
            }}
          >
            {t(`kit.level.${l}`)}
          </button>
        ))}
      </div>
      <p className="hint" aria-live="polite">
        {t(`kit.detail.${value}`)}
      </p>
    </fieldset>
  );
}

export function KitGuide({ topic }: { topic: Topic }) {
  const { store, state, planet } = useGame();
  const [asked, ask] = useState('');
  const [visible, show] = useState('');
  const job = lessonFor(state, planet, topic);
  const level = state.settings.guidance;
  const id = job?.id ?? '';
  const history = state.settings.lessons[id];
  useEffect(() => {
    if (!id || level === 'low' || history) return;
    const timer = window.setTimeout(() => {
      show(id);
      store.dispatch({ type: 'lesson', topic: id, status: 'seen' });
    }, 350);
    return () => {
      window.clearTimeout(timer);
    };
  }, [id, store, history, level]);
  if (!job) return null;
  const open =
    asked === id ||
    (level !== 'low' &&
      history !== 'skipped' &&
      (visible === id || (level === 'high' && history === 'seen')));
  if (!open)
    return (
      <button
        type="button"
        className="quiet"
        onClick={() => {
          ask(id);
        }}
      >
        {t('kit.ask')}
      </button>
    );
  return (
    <aside className="kit-guide" role="status">
      <Icon name="senders/kit" className="sender-mark" />
      <div>
        <strong>{t('letter.from.kit')}</strong>
        <p>{job.text}</p>
        {job.href && (
          <a
            href={job.href}
            onClick={() => {
              if (job.href === '#home?section=charter' && window.location.hash === job.href)
                requestAnimationFrame(focusCharter);
              ask('');
              show('');
              store.dispatch({ type: 'lesson', topic: id, status: 'done' });
            }}
          >
            {t('kit.go')}
          </a>
        )}
      </div>
      <button
        type="button"
        className="quiet"
        onClick={() => {
          ask('');
          show('');
          store.dispatch({ type: 'lesson', topic: id, status: 'skipped' });
        }}
      >
        {t('kit.skip')}
      </button>
    </aside>
  );
}
