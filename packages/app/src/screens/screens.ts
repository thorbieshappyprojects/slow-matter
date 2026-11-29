export const SCREENS = [
  'overview',
  'planet',
  'research',
  'shipyard',
  'fleet',
  'galaxy',
  'trade',
  'inbox',
  'settings',
] as const;
export type ScreenId = (typeof SCREENS)[number];

export interface Route {
  screen: ScreenId;
  params: URLSearchParams;
}

/** "#fleet?mission=raid&system=12&slot=4" */
export function routeFromHash(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#/, '').split('?');
  const screen = (SCREENS as readonly string[]).includes(path) ? (path as ScreenId) : 'overview';
  return { screen, params: new URLSearchParams(query) };
}

export function hashFor(screen: ScreenId, params: Record<string, string | number> = {}): string {
  const query = new URLSearchParams(
    Object.entries(params).map(([k, v]) => [k, String(v)]),
  ).toString();
  return `#${screen}${query ? `?${query}` : ''}`;
}
