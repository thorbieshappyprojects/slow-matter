/**
 * Browser alerts for dispatches while the tab is in the background. The web has no scheduled local
 * notifications without a server, so alerts come only while the page is open (ARCHITECTURE.md 10).
 * On a phone the same choice turns on notifications scheduled ahead from the forecast instead
 * (see phoneNotifications.ts); the phone's permission takes the browser's place.
 */

const KEY = 'slow-matter.alerts';

export type NativePermission = 'granted' | 'denied' | 'prompt';

/** The phone's notification permission, read at start and after each request. */
export interface NativeAlerts {
  permission: NativePermission;
  request(): Promise<NativePermission>;
}

let native: NativeAlerts | null = null;
const changeListeners = new Set<() => void>();

export function setNativeAlerts(alerts: NativeAlerts | null): void {
  native = alerts;
}

export const isNativeAlerts = (): boolean => native !== null;

/** Called whenever the player turns alerts on or off, or the permission changes. */
export function onAlertsChange(listener: () => void): () => void {
  changeListeners.add(listener);
  return () => changeListeners.delete(listener);
}

/** Tells the listeners that the choice or the permission changed. */
export const alertsChanged = (): void => {
  for (const listener of changeListeners) listener();
};
const changed = alertsChanged;

export const alertsSupported = (): boolean =>
  native !== null || (typeof window !== 'undefined' && 'Notification' in window);

function stored(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function store(value: 'on' | 'off'): void {
  try {
    localStorage.setItem(KEY, value);
  } catch {
    // Storage off: the choice lasts until the page closes.
  }
}

export type AlertState = 'unsupported' | 'denied' | 'on' | 'off' | 'unasked';

export function alertState(): AlertState {
  if (native) {
    if (native.permission === 'denied') return 'denied';
    const choice = stored();
    if (native.permission === 'granted') return choice === 'off' ? 'off' : 'on';
    return choice === 'off' ? 'off' : 'unasked';
  }
  if (!alertsSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  const choice = stored();
  if (Notification.permission === 'granted') return choice === 'off' ? 'off' : 'on';
  return choice === 'off' ? 'off' : 'unasked';
}

/** Asks the browser, from a click. Resolves to the state afterwards. */
export async function enableAlerts(): Promise<AlertState> {
  if (native) {
    const permission = native.permission === 'prompt' ? await native.request() : native.permission;
    if (permission === 'granted') store('on');
    changed();
    return alertState();
  }
  if (!alertsSupported()) return 'unsupported';
  const permission =
    Notification.permission === 'default'
      ? await Notification.requestPermission()
      : Notification.permission;
  if (permission === 'granted') store('on');
  return alertState();
}

export function disableAlerts(): void {
  store('off');
  changed();
}

/** Shows an alert if the player wants them and is looking elsewhere. */
export function alert(title: string, body: string, tag: string): void {
  // A phone is told ahead, by scheduled notifications.
  if (native || alertState() !== 'on' || document.visibilityState !== 'hidden') return;
  try {
    const n = new Notification(title, { body, tag });
    n.onclick = () => {
      window.focus();
      n.close();
    };
  } catch {
    // Some browsers allow alerts only from a service worker: the pop-up waits in the page instead.
  }
}
