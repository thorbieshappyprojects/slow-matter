import {
  alertsAhead,
  notificationPlan,
  type Alert,
  type Content,
  type GameState,
} from '@slow-matter/core';
import { dispatchFor, isUrgent } from '../components/dispatch';
import { planetName, reportText } from '../components/reportText';
import { t } from '../i18n';
import { quoteShipNames } from '../components/shipNameText';

/** A notification for the phone to show at a wall time, even with the app closed. */
export interface Scheduled {
  id: number;
  /** Wall time in ms. */
  at: number;
  title: string;
  body: string;
}

/** The phone's notification service, or a stand-in in tests. */
export interface Notifier {
  /** Cancels everything pending and schedules these instead. */
  replace(list: readonly Scheduled[]): Promise<void>;
}

/** ARCHITECTURE.md section 10: two weeks ahead, under the iOS limit of 64 pending. */
export const HORIZON_SECONDS = 14 * 86_400;
export const LIMIT = 60;

interface Planned {
  time: number;
  hostile: boolean;
  title: string;
  body: string;
}

function told(alert: Alert, state: GameState): Planned | null {
  if (alert.kind === 'idle') {
    return {
      time: alert.time,
      hostile: false,
      title: t(`notify.idle.${alert.queue}.title`),
      body: t(`notify.idle.${alert.queue}`, { planet: planetName(state, alert.planetId) }),
    };
  }
  if (alert.kind === 'full') {
    return {
      time: alert.time,
      hostile: false,
      title: t('notify.full.title'),
      body: t('notify.full', {
        planet: planetName(state, alert.planetId),
        resource: t(`resource.${alert.resource}`).toLowerCase(),
      }),
    };
  }
  const report = alert.report;
  if (isUrgent(report)) {
    const d = dispatchFor(report, state);
    if (!d) return null;
    return { time: alert.time, hostile: true, title: d.title, body: d.body };
  }
  // Convoys keep their offers for hours: worth a word. Consignments come too often.
  if (report.kind === 'convoyArrived') {
    return {
      time: alert.time,
      hostile: false,
      title: t('alert.convoyArrived'),
      // Plain text: the ship's name in quotes, not italics.
      body: quoteShipNames(reportText(report, state)),
    };
  }
  return null;
}

/**
 * What to tell the player while away, from the forecast: everything that needs an answer first,
 * then the soonest of the rest. `anchor` is the wall time (ms) at which game time is `state.time`.
 * Paused: nothing, since nothing happens.
 */
export function planNotifications(
  state: GameState,
  anchor: number,
  content: Content,
  wallNow: number,
): Scheduled[] {
  const wallAt = (time: number) => anchor + (time - state.time) * 1000;
  const planned = alertsAhead(state, HORIZON_SECONDS, content)
    .map((a) => told(a, state))
    .filter((p): p is Planned => p !== null && wallAt(p.time) > wallNow + 1000);
  return notificationPlan(planned, LIMIT).map((p, i) => ({
    id: i + 1,
    at: wallAt(p.time),
    title: p.title,
    body: p.body,
  }));
}

/**
 * Keeps the phone's schedule in step with the game: after a command (once things settle) and at
 * once when the app goes to the background. Each run replaces the whole schedule, one at a time.
 */
export class NotificationScheduler {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private chain: Promise<void> = Promise.resolve();

  constructor(
    private readonly notifier: Notifier,
    private readonly content: Content,
    private readonly source: () => { state: GameState; anchor: number } | null,
    private readonly enabled: () => boolean,
    private readonly wallNow: () => number = () => Date.now(),
    private readonly settleMs = 2000,
  ) {}

  /** A save happened. */
  saved(leaving: boolean): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    if (leaving) void this.run();
    else
      this.timer = setTimeout(() => {
        this.timer = null;
        void this.run();
      }, this.settleMs);
  }

  /** Replaces the schedule now. Resolves when the phone has it. */
  run(): Promise<void> {
    const current = this.source();
    const list =
      current && this.enabled()
        ? planNotifications(current.state, current.anchor, this.content, this.wallNow())
        : [];
    this.chain = this.chain
      .then(() => this.notifier.replace(list))
      .catch((error: unknown) => {
        console.error('Scheduling notifications failed', error);
      });
    return this.chain;
  }
}
