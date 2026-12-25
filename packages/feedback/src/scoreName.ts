// Shared by the game and the standalone scores server. Keep this module dependency-free.
export const NAME_MIN = 3;
export const NAME_MAX = 24;
// The input element limits raw UTF-16 units. The public length counts normalized code points.
export const RAW_NAME_MAX = 200;

/**
 * The public name: trimmed, runs of spaces collapsed, 3 to 24 characters of letters, digits,
 * space and . ' - _, with at least one letter or digit. Null when it does not qualify.
 */
export function cleanName(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length > RAW_NAME_MAX) return null;
  const name = raw.normalize('NFC').replace(/\s+/g, ' ').trim();
  const length = Array.from(name).length;
  if (length < NAME_MIN || length > NAME_MAX) return null;
  if (!/^[\p{L}\p{M}\p{Nd} .'\-_]+$/u.test(name)) return null;
  if (!/[\p{L}\p{Nd}]/u.test(name)) return null;
  return name;
}
