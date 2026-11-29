import { t } from './i18n';

export function formatNumber(value: number): string {
  if (value >= 10_000_000) return `${(value / 1_000_000).toFixed(value >= 100_000_000 ? 0 : 1)}M`;
  return value.toLocaleString('en-US');
}

/** "45s", "4m 12s", "2h 05m", "3d 4h". Two units at most. */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const units: [string, number][] = [
    ['d', Math.floor(s / 86_400)],
    ['h', Math.floor((s % 86_400) / 3600)],
    ['m', Math.floor((s % 3600) / 60)],
    ['s', s % 60],
  ];
  const first = units.findIndex(([, n]) => n > 0);
  if (first === -1) return t('time.units.s', { n: 0 });
  return units
    .slice(first, first + 2)
    .filter(([, n], i) => i === 0 || n > 0)
    .map(([unit, n], i) => t(`time.units.${unit}`, { n: i === 0 ? n : String(n).padStart(2, '0') }))
    .join(' ');
}

/** "Day 3, 14:02". */
export function formatClock(time: number): string {
  const rest = time % 86_400;
  const hh = String(Math.floor(rest / 3600)).padStart(2, '0');
  const mm = String(Math.floor((rest % 3600) / 60)).padStart(2, '0');
  return `${t('time.day', { day: Math.floor(time / 86_400) })}, ${hh}:${mm}`;
}

const RESOURCE_ORDER = ['metal', 'crystal', 'fuel'] as const;

/** "12,000 metal, 4,000 crystal", or "nothing". */
export function formatAmounts(
  amounts: Partial<Record<(typeof RESOURCE_ORDER)[number], number>>,
): string {
  const parts = RESOURCE_ORDER.filter((r) => (amounts[r] ?? 0) > 0).map(
    (r) => `${formatNumber(amounts[r] ?? 0)} ${t(`resource.${r}`).toLowerCase()}`,
  );
  return parts.length > 0 ? parts.join(', ') : t('list.none');
}

/** "12 Interceptor, 2 Freighter", or "nothing". */
export function formatUnits(counts: Readonly<Record<string, number>>): string {
  const parts = Object.entries(counts)
    .filter(([, n]) => n > 0)
    .map(([id, n]) => `${formatNumber(n)} ${t(`unit.${id}.name`)}`);
  return parts.length > 0 ? parts.join(', ') : t('list.none');
}

export function formatCoords(c: { system: number; slot: number }): string {
  return t('coords', { system: c.system, slot: c.slot });
}
