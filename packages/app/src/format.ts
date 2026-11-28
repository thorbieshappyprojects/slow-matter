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
