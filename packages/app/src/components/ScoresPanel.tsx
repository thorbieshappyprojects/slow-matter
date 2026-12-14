import { Fragment, useState } from 'react';
import { ACHIEVEMENTS, BOARDS, boardValues, readRecords } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import {
  cleanName,
  notPublishedWhy,
  publishScores,
  scorePrefs,
  setScorePrefs,
  NAME_MAX,
} from '../game/scores';
import { Icon } from './Icon';
import { storyImage } from './storyArt';
import { formatNumber } from '../format';
import { content, t } from '../i18n';

/**
 * Scores in Settings: this game's records and achievements, and the choice to publish them under a
 * name on playslowmatter.com. Off until the player turns it on (GAME_DESIGN.md section 11.2f).
 */
export function ScoresPanel() {
  const { state } = useGame();
  const [prefs, setPrefs] = useState(scorePrefs);
  const [name, setName] = useState(prefs.name);
  const [message, setMessage] = useState<string | null>(null);
  const why = notPublishedWhy(state);
  const values = boardValues(state);
  const earned = readRecords(state).earned;
  const valid = cleanName(name);

  const save = (on: boolean) => {
    const next = { ...prefs, on, name: valid ?? prefs.name };
    setScorePrefs(next);
    setPrefs(next);
    setMessage(null);
    if (on) void publishScores(state, true);
  };

  return (
    <section className="panel scores">
      <img className="story-art panel-art" src={storyImage('scoresHeader') ?? ''} alt="" />
      <h3>{t('scores.title')}</h3>
      <dl className="facts">
        {BOARDS.map((b) => {
          const v = values[b.id];
          return v === undefined ? null : (
            <Fragment key={b.id}>
              <dt>{t(`scores.board.${b.id}`)}</dt>
              <dd>
                {b.id.endsWith('Days') ? t('scores.days', { days: v.toFixed(1) }) : formatNumber(v)}
              </dd>
            </Fragment>
          );
        })}
      </dl>
      <h4>{t('scores.achievements')}</h4>
      <ul className="achievements">
        {ACHIEVEMENTS.map((a) => (
          <li key={a} className={earned[a] !== undefined ? 'earned' : 'open'}>
            <Icon
              name={`achievements/${a}${earned[a] !== undefined ? '' : '_unearned'}`}
              className="badge"
            />
            <strong>{t(`achievement.${a}.name`)}</strong>
            <span className="hint">{t(`achievement.${a}.text`)}</span>
          </li>
        ))}
      </ul>

      <h4>{t('scores.publish.title')}</h4>
      <p>{t('scores.publish.body')}</p>
      <label className="field">
        <span>{t('scores.publish.name')}</span>
        <input
          type="text"
          value={name}
          maxLength={NAME_MAX}
          autoComplete="off"
          onChange={(e) => {
            setName(e.target.value);
          }}
        />
      </label>
      {name !== '' && valid === null && <p className="hint">{t('scores.publish.nameRule')}</p>}
      <div className="actions">
        {prefs.on ? (
          <>
            <button
              type="button"
              disabled={valid === null}
              onClick={() => {
                const next = { ...prefs, name: valid ?? prefs.name };
                setScorePrefs(next);
                setPrefs(next);
                void publishScores(state, true).then((ok) => {
                  setMessage(t(ok ? 'scores.publish.sent' : 'scores.publish.notSent'));
                });
              }}
            >
              {t('scores.publish.now')}
            </button>
            <button
              type="button"
              className="quiet"
              onClick={() => {
                save(false);
              }}
            >
              {t('scores.publish.off')}
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={valid === null}
            onClick={() => {
              save(true);
            }}
          >
            {t('scores.publish.on')}
          </button>
        )}
        <a href={content.settings.scoresPageUrl} target="_blank" rel="noreferrer">
          {t('scores.publish.page')}
        </a>
      </div>
      {prefs.on && why && <p className="hint">{t(`scores.publish.not.${why}`)}</p>}
      {message && <p className="hint">{message}</p>}
    </section>
  );
}
