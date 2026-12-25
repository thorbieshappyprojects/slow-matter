import {
  alertsAhead,
  alertSteps,
  campaignOver,
  notificationPlan,
  type Alert,
  type Content,
  type GameState,
} from '@slow-matter/core';
import { dispatchFor, isUrgent } from '../components/dispatch';
import { planetName, reportText } from '../components/reportText';
import { t } from '../i18n';
import { formatWallMoment } from '../format';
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

function told(alert: Alert, state: GameState, moment: (at: number) => string): Planned | null {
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
    // A scheduled notification may be read much later. Use the actual arrival time.
    const d = dispatchFor(report, state, moment);
    if (!d) return null;
    // Reserve scarce slots for warnings the player can still act on.
    const hostile = [
      'raidWarning',
      'conquestScouts',
      'conquestUltimatum',
      'conquestLaunched',
      'saleWarning',
      'decisionOffered',
      'fleetSighting',
    ].includes(report.kind);
    return { time: alert.time, hostile, title: d.title, body: d.body };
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

/** A notification at a wall time (ms), before it is given an id. */
export interface Timed {
  /** Wall time in ms. */
  time: number;
  hostile: boolean;
  title: string;
  body: string;
}

/**
 * Everything worth telling from one game's forecast, at wall times. `anchor` is the wall time (ms)
 * at which game time is `state.time`. Paused: nothing, since nothing happens. With `game`, a game
 * the player is not looking at: its name goes before each title.
 */
export function forecastNotifications(
  state: GameState,
  anchor: number,
  content: Content,
  wallNow: number,
  game?: string,
): Timed[] {
  if (state.settings.paused || campaignOver(state)) return [];
  return timedAlerts(alertsAhead(state, HORIZON_SECONDS, content), state, anchor, wallNow, game);
}

/** Yield between event groups during foreground work. A newer save can abandon this private copy. */
export async function forecastWhileOpen(
  state: GameState,
  anchor: number,
  content: Content,
  wallNow: number,
  current: () => boolean,
  game?: string,
): Promise<Timed[]> {
  if (state.settings.paused || campaignOver(state)) return [];
  const steps = alertSteps(state, HORIZON_SECONDS, content);
  const sliceMs = 6;
  while (current()) {
    const deadline = performance.now() + sliceMs;
    do {
      const result = steps.next();
      if (result.done) return timedAlerts(result.value, state, anchor, wallNow, game);
    } while (performance.now() < deadline);
    await new Promise<void>((resume) => setTimeout(resume, 0));
  }
  return [];
}

function timedAlerts(
  alerts: Alert[],
  state: GameState,
  anchor: number,
  wallNow: number,
  game?: string,
): Timed[] {
  const wallAt = (time: number) => anchor + (time - state.time) * 1000;
  // Other saves have their own anchors, independent of the visible game's timeline.
  const moment = (at: number) => formatWallMoment(wallAt(at));
  const end = alerts.find(
    (a) =>
      a.kind === 'report' && a.report.kind === 'campaignEnded' && a.report.ending !== 'independent',
  );
  return alerts
    .filter((a) => !end || a.time < end.time || a === end)
    .map((a) => told(a, state, moment))
    .filter((p): p is Planned => p !== null && wallAt(p.time) > wallNow + 1000)
    .map((p) => ({
      time: wallAt(p.time),
      hostile: p.hostile,
      title: game === undefined ? p.title : t('notify.otherGame', { game, title: p.title }),
      body: p.body,
    }));
}

/**
 * What to tell the player while away, from the forecast of the open game and of the others:
 * everything that needs an answer first, then the soonest of the rest.
 */
export function planNotifications(
  state: GameState,
  anchor: number,
  content: Content,
  wallNow: number,
  others: readonly Timed[] = [],
): Scheduled[] {
  return schedule(forecastNotifications(state, anchor, content, wallNow), others, wallNow);
}

function schedule(active: readonly Timed[], others: readonly Timed[], now: number): Scheduled[] {
  const planned = [...active, ...others].filter((o) => o.time > now + 1000);
  return notificationPlan(planned, LIMIT).map((p, i) => ({
    id: i + 1,
    at: p.time,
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
  private revision = 0;
  private active: Timed[] | null = null;

  constructor(
    private readonly notifier: Notifier,
    private readonly content: Content,
    private readonly source: () => { state: GameState; anchor: number } | null,
    private readonly enabled: () => boolean,
    private readonly wallNow: () => number = () => Date.now(),
    private readonly settleMs = 2000,
    /** The other games' notifications, worked out once from their saves (games.ts). */
    private readonly others: () => readonly Timed[] = () => [],
  ) {}

  /** Invalidate an in-progress forecast immediately, even while the next save settles. */
  saved(leaving: boolean): void {
    this.revision++;
    this.active = null;
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    if (leaving) void this.run(true);
    else
      this.timer = setTimeout(() => {
        this.timer = null;
        void this.run();
      }, this.settleMs);
  }

  /** A newly loaded shelf can reuse the open game's forecast. A pending run reads the latest shelf. */
  async othersChanged(): Promise<void> {
    if (this.active) await this.replace(this.revision, this.active);
  }

  /** Only native replacements are serialized. Leaving must never wait for a suspended UI timer. */
  async run(leaving = false): Promise<void> {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    const revision = ++this.revision;
    this.active = null;
    try {
      const current = this.enabled() ? this.source() : null;
      let active: Timed[] = [];
      if (current) {
        const { state, anchor } = current;
        active = leaving
          ? forecastNotifications(state, anchor, this.content, this.wallNow())
          : await forecastWhileOpen(
              state,
              anchor,
              this.content,
              this.wallNow(),
              () => revision === this.revision && this.enabled(),
            );
      }
      if (revision !== this.revision) return;
      this.active = active;
      await this.replace(revision, active);
    } catch (error) {
      console.error('Forecasting notifications failed', error);
    }
  }

  private replace(revision: number, active: Timed[]): Promise<void> {
    this.chain = this.chain
      .then(async () => {
        if (revision !== this.revision) return;
        await this.notifier.replace(
          this.enabled() ? schedule(active, this.others(), this.wallNow()) : [],
        );
      })
      .catch((error: unknown) => {
        console.error('Scheduling notifications failed', error);
      });
    return this.chain;
  }
}
