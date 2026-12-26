import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { campaignOver, type GameState, type Report } from '@slow-matter/core';
import { alert, alertState, enableAlerts, isNativeAlerts, onAlertsChange } from '../game/alerts';
import { useGame } from '../game/hooks';
import { dispatchArt, endingArt, houseFoundedArt } from './storyArt';
import { formatMoment } from '../format';
import { t } from '../i18n';
import { dispatchFor, isAlertOnly, isUrgent, needsDispatch } from './dispatch';
import { reportText } from './reportText';
import { quoteShipNames } from './shipNameText';
import { gameKey } from '../game/gameSlot';
import { hashFor, focusDecision } from '../screens/screens';
import { CollectionLink } from './CollectionAim';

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
  const latest = state.inbox.reduce((n, r) => Math.max(n, seq(r)), 0);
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
  const alerts = useSyncExternalStore(onAlertsChange, alertState, alertState);
  const alerted = useRef(seen);
  const button = useRef<HTMLButtonElement>(null);

  const waiting = state.inbox.filter((r) => seq(r) > seen && needsDispatch(r, state));

  useEffect(() => {
    for (const r of state.inbox) {
      if (seq(r) <= alerted.current) continue;
      if (isAlertOnly(r) && !campaignOver(state)) {
        if (r.kind === 'convoyArrived' && state.traders.convoy?.leaveAt !== r.leaveAt) continue;
        if (
          r.kind === 'contractOffered' &&
          !state.traders.contracts.some((c) => c.id === r.contract.id)
        )
          continue;
        alerted.current = seq(r);
        alert(t(`alert.${r.kind}`), quoteShipNames(reportText(r, state)), r.id);
        continue;
      }
      // Only time-critical collection advice warrants an alert outside the game.
      if ((r.kind === 'letter' && !isUrgent(r)) || !needsDispatch(r, state)) continue;
      alerted.current = seq(r);
      const d = dispatchFor(r, state);
      if (d) alert(d.title, d.body, r.id);
    }
  }, [state]);

  const recent = new Set(waiting.slice(-SHOWN));
  const shown = waiting.filter(
    (r) =>
      recent.has(r) ||
      (r.kind === 'letter' &&
        (r.letter.startsWith('collection') ||
          r.letter === 'distress' ||
          r.letter === 'fareEarned' ||
          r.letter.startsWith('flagship'))) ||
      (r.kind === 'conquestLaunched' && r.recovery) ||
      r.kind === 'campaignEnded' ||
      r.kind === 'houseFounded',
  );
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

  const currentId = dispatch ? current?.id : undefined;
  useEffect(() => {
    if (blocked || !currentId) return;
    const previous = document.activeElement;
    button.current?.focus();
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [blocked, currentId]);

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
      onKeyDown={(e) => {
        if (e.key !== 'Tab') return;
        const controls = e.currentTarget.querySelectorAll<HTMLElement>(
          'button:not(:disabled),a[href]',
        );
        const first = controls[0],
          last = controls[controls.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }}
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
        {alerts === 'unasked' && current.kind !== 'letter' && (
          <button
            type="button"
            className="quiet"
            onClick={() => {
              void enableAlerts();
            }}
          >
            {t(isNativeAlerts() ? 'dispatch.alerts.offer.native' : 'dispatch.alerts.offer')}
          </button>
        )}
        <div className="intro-actions">
          {current.kind === 'decisionOffered' ? (
            <a
              className="button quiet"
              href={hashFor('home', { decision: current.decisionId })}
              onClick={() => {
                acknowledge();
                if (window.location.hash === hashFor('home', { decision: current.decisionId }))
                  requestAnimationFrame(() => {
                    focusDecision(current.decisionId);
                  });
              }}
            >
              {t('decisions.review')}
            </a>
          ) : current.kind === 'letter' && current.letter === 'distress' ? (
            <a className="button quiet" href="#home?section=rescue" onClick={acknowledge}>
              {t('rescue.review')}
            </a>
          ) : current.kind === 'letter' &&
            (current.letter === 'firstCollection' ||
              current.letter === 'shortPayment' ||
              current.letter === 'repaymentPlan' ||
              current.letter.startsWith('collection') ||
              current.letter === 'fareEarned' ||
              current.letter.startsWith('flagship')) ? (
            <CollectionLink onFollow={acknowledge} />
          ) : (
            <a className="button quiet" href="#inbox" onClick={acknowledge}>
              {t('dispatch.inbox')}
            </a>
          )}
          <button ref={button} type="button" className="primary" onClick={acknowledge}>
            {more > 0 ? t('dispatch.next', { count: more }) : t('dispatch.acknowledge')}
          </button>
        </div>
      </article>
    </div>
  );
}
