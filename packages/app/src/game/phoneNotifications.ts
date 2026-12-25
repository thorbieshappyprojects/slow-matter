import { LocalNotifications } from '@capacitor/local-notifications';
import type { Content } from '@slow-matter/core';
import {
  alertState,
  alertsChanged,
  onAlertsChange,
  setNativeAlerts,
  type NativePermission,
} from './alerts';
import type { GameStore } from './gameStore';
import {
  NotificationScheduler,
  forecastWhileOpen,
  type Notifier,
  type Timed,
} from './notifications';
import { activeGame, gameLabel, savedGames } from './games';
import { gameClockNow, onClockRateChange, toRealTime } from './timeRate';

const CHECK_WAIT_MS = 1500;

const asPermission = (display: string): NativePermission =>
  display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'prompt';

const notifier: Notifier = {
  async replace(list) {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((n) => ({ id: n.id })),
      });
    }
    if (list.length === 0) return;
    await LocalNotifications.schedule({
      notifications: list.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        // Planned on the game clock; the phone needs the real time (the clock rate, timeRate.ts).
        schedule: { at: new Date(toRealTime(n.at)), allowWhileIdle: true },
        // Android: up to about an hour late is fine (ARCHITECTURE.md section 10). Exact alarms would
        // send the player to the "Alarms & reminders" settings screen on every schedule.
        isExactNotification: false,
        // While the game is open, dispatches tell it in the page.
        foreground: false,
      })),
    });
  },
};

/**
 * On a phone: read the notification permission, and schedule from the forecast after every save
 * (ARCHITECTURE.md section 10). Call before the store starts, so the first schedule follows the load.
 */
export async function startPhoneNotifications(store: GameStore, content: Content): Promise<void> {
  // The check can take its time (on the simulator it may not answer at all). The game does not
  // wait for it: until it answers, notifications count as not yet asked.
  const checked = LocalNotifications.checkPermissions()
    .then((s) => asPermission(s.display))
    .catch(() => 'prompt' as const);
  const first = await Promise.race([
    checked,
    new Promise<null>((resolve) =>
      setTimeout(() => {
        resolve(null);
      }, CHECK_WAIT_MS),
    ),
  ]);
  const alerts = {
    permission: first ?? 'prompt',
    async request() {
      const asked = await LocalNotifications.requestPermissions();
      alerts.permission = asPermission(asked.display);
      return alerts.permission;
    },
  };
  setNativeAlerts(alerts);
  if (first === null)
    void checked.then((permission) => {
      alerts.permission = permission;
      alertsChanged();
    });
  // The games not open now run on too: their warnings are worked out once from their saves.
  let others: Timed[] = [];
  const scheduler = new NotificationScheduler(
    notifier,
    content,
    () => store.current(),
    () => alertState() === 'on',
    gameClockNow,
    undefined,
    () => others,
  );
  let revision = 0;
  const refreshOthers = async () => {
    const run = ++revision;
    others = [];
    if (alertState() !== 'on') return;
    const games = await savedGames(content.settings.maxGames);
    const current = () => run === revision && alertState() === 'on';
    const list: Timed[] = [];
    for (const g of games) {
      if (!current()) return;
      if (g.id === activeGame() || !g.state || g.anchor === null || g.state.settings.paused)
        continue;
      list.push(
        ...(await forecastWhileOpen(
          g.state,
          g.anchor,
          content,
          gameClockNow(),
          current,
          gameLabel(g.id),
        )),
      );
    }
    if (!current()) return;
    others = list;
    if (others.length > 0) await scheduler.othersChanged();
  };
  void refreshOthers().catch(() => undefined);
  store.onSaved((_, leaving) => {
    scheduler.saved(leaving);
  });
  onAlertsChange(() => {
    void refreshOthers().catch(() => undefined);
    void scheduler.run();
  });
  onClockRateChange(() => {
    void scheduler.run();
  });
}
