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

export const alertsSupported = (): boolean =>
  native !== null || (typeof window !== 'undefined' && 'Notification' in window);

type Choice = 'on' | 'off';
let unsaved: Choice | null = null;
let requestRevision = 0;
export const alertPreferenceUnsaved = () => unsaved !== null;

function stored(): string | null {
  if (unsaved !== null) return unsaved;
  try {
    return localStorage.getItem(KEY);
  } catch {
    // Permission alone cannot override an opt-out we cannot read.
    return 'off';
  }
}

function store(value: Choice): void {
  unsaved = value;
  try {
    localStorage.setItem(KEY, value);
    unsaved = null;
  } catch {
    // Keep the new choice for this session and offer a retry in Settings.
  }
  alertsChanged();
}

export function retryAlertPreference(): void {
  if (unsaved !== null) store(unsaved);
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
  const revision = ++requestRevision;
  if (native) {
    const permission = native.permission === 'prompt' ? await native.request() : native.permission;
    if (revision !== requestRevision) return alertState();
    if (permission === 'granted') store('on');
    else alertsChanged();
    return alertState();
  }
  if (!alertsSupported()) return 'unsupported';
  const permission =
    Notification.permission === 'default'
      ? await Notification.requestPermission()
      : Notification.permission;
  if (revision !== requestRevision) return alertState();
  if (permission === 'granted') store('on');
  else alertsChanged();
  return alertState();
}

export function disableAlerts(): void {
  requestRevision++;
  store('off');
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
