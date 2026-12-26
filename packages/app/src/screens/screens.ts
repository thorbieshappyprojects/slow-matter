import type { Coordinates } from '@slow-matter/core';
export const SCREENS = [
  'home',
  'system',
  'planet',
  'overview',
  'dashboard',
  'research',
  'shipyard',
  'fleet',
  'galaxy',
  'sites',
  'trade',
  'inbox',
  'settings',
  'admin',
  'changes',
] as const;

/** Screens reached by link only, not shown in the navigation. */
export const HIDDEN_SCREENS: readonly string[] = ['admin', 'changes'];
export type ScreenId = (typeof SCREENS)[number];

/**
 * The five destinations (USABILITY_PLAN.md D1): each opens its first screen and stays lit for the
 * screens it holds. Old links keep working because every old screen lives under one of them.
 */
export const DESTINATIONS: readonly { id: string; icon: string; screens: readonly ScreenId[] }[] = [
  { id: 'home', icon: 'nav/overview', screens: ['home', 'overview', 'dashboard'] },
  { id: 'planet', icon: 'nav/planet', screens: ['planet', 'research', 'shipyard', 'trade'] },
  { id: 'map', icon: 'nav/galaxy', screens: ['system', 'galaxy', 'sites'] },
  { id: 'fleet', icon: 'nav/fleet', screens: ['fleet'] },
  { id: 'inbox', icon: 'nav/inbox', screens: ['inbox'] },
];

/** Tabs inside a destination (D2, D4). */
export const SUB_TABS: Partial<Record<string, readonly ScreenId[]>> = {
  planet: ['planet', 'research', 'shipyard', 'trade'],
  map: ['system', 'galaxy', 'sites'],
};

export function destinationOf(screen: ScreenId): string | null {
  return DESTINATIONS.find((d) => d.screens.includes(screen))?.id ?? null;
}

export interface Route {
  screen: ScreenId;
  params: URLSearchParams;
}

/** Called after Home mounts, or directly when the same link is followed again. */
export function focusDecision(id: string) {
  const panel = document.getElementById('decision-' + id);
  panel?.focus({ preventScroll: true });
  panel?.scrollIntoView({ block: 'center' });
}

export function focusCharter() {
  const panel =
    document.querySelector<HTMLElement>('#charter .collection-reserve') ??
    document.getElementById('charter');
  panel?.focus({ preventScroll: true });
  panel?.scrollIntoView({ block: 'start' });
}

/** "#fleet?mission=raid&system=12&slot=4" */
export function routeFromHash(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#/, '').split('?');
  const screen = (SCREENS as readonly string[]).includes(path) ? (path as ScreenId) : 'home';
  return { screen, params: new URLSearchParams(query) };
}

export function hashFor(screen: ScreenId, params: Record<string, string | number> = {}): string {
  const query = new URLSearchParams(
    Object.entries(params).map(([k, v]) => [k, String(v)]),
  ).toString();
  return `#${screen}${query ? `?${query}` : ''}`;
}

export function salvageHref(target: Coordinates) {
  return hashFor('fleet', {
    mission: 'salvage',
    system: target.system,
    slot: target.slot,
    wreck: 1,
  });
}
