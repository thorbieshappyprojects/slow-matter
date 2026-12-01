export const SCREENS = [
  'system',
  'planet',
  'overview',
  'dashboard',
  'research',
  'shipyard',
  'fleet',
  'galaxy',
  'trade',
  'inbox',
  'settings',
  'admin',
  'changes',
] as const;

/** Screens reached by link only, not shown in the navigation. */
export const HIDDEN_SCREENS: readonly string[] = ['admin', 'changes'];
export type ScreenId = (typeof SCREENS)[number];

export interface Route {
  screen: ScreenId;
  params: URLSearchParams;
}

/** "#fleet?mission=raid&system=12&slot=4" */
export function routeFromHash(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#/, '').split('?');
  const screen = (SCREENS as readonly string[]).includes(path) ? (path as ScreenId) : 'system';
  return { screen, params: new URLSearchParams(query) };
}

export function hashFor(screen: ScreenId, params: Record<string, string | number> = {}): string {
  const query = new URLSearchParams(
    Object.entries(params).map(([k, v]) => [k, String(v)]),
  ).toString();
  return `#${screen}${query ? `?${query}` : ''}`;
}
