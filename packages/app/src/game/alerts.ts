/**
 * Browser alerts for dispatches while the tab is in the background. The web has no scheduled local
 * notifications without a server, so alerts come only while the page is open (ARCHITECTURE.md 10).
 */

const KEY = 'slow-matter.alerts';

export const alertsSupported = (): boolean =>
  typeof window !== 'undefined' && 'Notification' in window;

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
  if (!alertsSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  const choice = stored();
  if (Notification.permission === 'granted') return choice === 'off' ? 'off' : 'on';
  return choice === 'off' ? 'off' : 'unasked';
}

/** Asks the browser, from a click. Resolves to the state afterwards. */
export async function enableAlerts(): Promise<AlertState> {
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
}

/** Shows an alert if the player wants them and is looking elsewhere. */
export function alert(title: string, body: string, tag: string): void {
  if (alertState() !== 'on' || document.visibilityState !== 'hidden') return;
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
