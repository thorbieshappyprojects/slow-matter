export const SCREENS = ['overview', 'planet', 'inbox', 'settings'] as const;
export type ScreenId = (typeof SCREENS)[number];

export function screenFromHash(hash: string): ScreenId {
  const id = hash.replace(/^#/, '');
  return (SCREENS as readonly string[]).includes(id) ? (id as ScreenId) : 'overview';
}
