import { LocalNotifications } from '@capacitor/local-notifications';
import type { Content } from '@slow-matter/core';
import { alertState, onAlertsChange, setNativeAlerts, type NativePermission } from './alerts';
import type { GameStore } from './gameStore';
import { NotificationScheduler, type Notifier } from './notifications';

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
        schedule: { at: new Date(n.at), allowWhileIdle: true },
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
  const status = await LocalNotifications.checkPermissions();
  const alerts = {
    permission: asPermission(status.display),
    async request() {
      const asked = await LocalNotifications.requestPermissions();
      alerts.permission = asPermission(asked.display);
      return alerts.permission;
    },
  };
  setNativeAlerts(alerts);
  const scheduler = new NotificationScheduler(
    notifier,
    content,
    () => store.current(),
    () => alertState() === 'on',
  );
  store.onSaved((_, leaving) => {
    scheduler.saved(leaving);
  });
  onAlertsChange(() => {
    void scheduler.run();
  });
}
