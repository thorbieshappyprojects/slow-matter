import { useEffect, useRef, useState } from 'react';
import type { GameState, Report } from '@slow-matter/core';
import { alert, alertState, enableAlerts, isNativeAlerts, type AlertState } from '../game/alerts';
import { useGame } from '../game/hooks';
import { dispatchArt, endingArt, houseFoundedArt } from './storyArt';
import { formatMoment } from '../format';
import { t } from '../i18n';
import { dispatchFor, isAlertOnly, isUrgent } from './dispatch';
import { reportText } from './reportText';
import { quoteShipNames } from './shipNameText';
import { gameKey } from '../game/gameSlot';

const SEEN_KEY = gameKey('slow-matter.dispatchSeen');
/** At most this many dispatches are shown after a long absence; the rest wait in the inbox. */
const SHOWN = 3;

const seq = (r: Report) => Number(r.id.slice(1));

/** The newest report the player has acknowledged, per game. A new game starts from its own inbox. */
function readSeen(state: GameState): number {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    const saved = raw ? (JSON.parse(raw) as { seed?: number; seq?: number }) : null;
    if (saved?.seed === state.seed && typeof saved.seq === 'number') return saved.seq;
  } catch {
    // Unreadable: start from now.
  }
  const latest = Math.max(0, ...state.inbox.map(seq));
  writeSeen(state, latest);
  return latest;
}

function writeSeen(state: GameState, value: number): void {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify({ seed: state.seed, seq: value }));
  } catch {
    // Storage off: dispatches are acknowledged for this visit only.
  }
}

/**
 * Battles, raid warnings, and changes of hand arrive as dispatches: one at a time, in order, until
 * acknowledged. While the tab is hidden they also go out as browser alerts.
 */
export function Dispatches({
  blocked,
  onShowing,
}: {
  blocked: boolean;
  /** Told whether a dispatch is on screen, so a chapter card can wait for it. */
  onShowing?: (showing: boolean) => void;
}) {
  const { state } = useGame();
  const [seen, setSeen] = useState(() => readSeen(state));
  const [alerts, setAlerts] = useState<AlertState>(alertState);
  const alerted = useRef(seen);
  const button = useRef<HTMLButtonElement>(null);

  const waiting = state.inbox.filter((r) => seq(r) > seen && isUrgent(r));

  useEffect(() => {
    for (const r of state.inbox) {
      if (seq(r) <= alerted.current) continue;
      if (isAlertOnly(r)) {
        alerted.current = seq(r);
        alert(t(`alert.${r.kind}`), quoteShipNames(reportText(r, state)), r.id);
        continue;
      }
      if (!isUrgent(r)) continue;
      alerted.current = seq(r);
      const d = dispatchFor(r, state);
      if (d) alert(d.title, d.body, r.id);
    }
  }, [state]);

  const shown = waiting.slice(-SHOWN);
  const earlier = waiting.length - shown.length;
  const current = shown[0];
  const dispatch = current ? dispatchFor(current, state) : null;
  const art = current ? dispatchArt(current) : null;
  // The story's end is told once, full screen, over its own card (N23, N24).
  const ending =
    current?.kind === 'campaignEnded'
      ? endingArt(current.ending)
      : current?.kind === 'houseFounded'
        ? houseFoundedArt()
        : null;

  useEffect(() => {
    if (!blocked && dispatch) button.current?.focus();
  }, [blocked, dispatch]);

  const showing = !blocked && dispatch !== null && current !== undefined;
  useEffect(() => {
    onShowing?.(showing);
  }, [showing, onShowing]);

  if (blocked || !current || !dispatch) return null;

  const acknowledge = () => {
    // Acknowledging the first one shown also files any earlier ones left in the inbox.
    setSeen(seq(current));
    writeSeen(state, seq(current));
  };
  const more = shown.length - 1;

  return (
    <div
      className={ending ? 'away dispatch ending' : 'away dispatch'}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="dispatch-title"
    >
      {ending && (
        <picture className="ending-art">
          <source media="(min-aspect-ratio: 1/1)" srcSet={ending.wide} />
          <img src={ending.tall} alt="" />
        </picture>
      )}
      <article
        className={ending ? 'away-card dispatch-card ending-card' : 'away-card dispatch-card'}
      >
        {art && <img className="story-art" src={art} alt="" />}
        <p className="intro-log away-log">
          {t('dispatch.label')} · {formatMoment(current.time)} · {dispatch.from}
        </p>
        <h2 id="dispatch-title">{dispatch.title}</h2>
        <p className="dispatch-body">{dispatch.body}</p>
        {earlier > 0 && <p className="hint">{t('dispatch.earlier', { count: earlier })}</p>}
        {alerts === 'unasked' && (
          <button
            type="button"
            className="quiet"
            onClick={() => {
              void enableAlerts().then(setAlerts);
            }}
          >
            {t(isNativeAlerts() ? 'dispatch.alerts.offer.native' : 'dispatch.alerts.offer')}
          </button>
        )}
        <div className="intro-actions">
          <a className="button quiet" href="#inbox" onClick={acknowledge}>
            {t('dispatch.inbox')}
          </a>
          <button ref={button} type="button" className="primary" onClick={acknowledge}>
            {more > 0 ? t('dispatch.next', { count: more }) : t('dispatch.acknowledge')}
          </button>
        </div>
      </article>
    </div>
  );
}
