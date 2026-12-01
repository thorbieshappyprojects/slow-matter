import type { GameState } from '@slow-matter/core';
import { content, t, unitName } from './i18n';

/**
 * One number format (USABILITY_PLAN.md 1.3): exact below 100,000, above that three significant
 * digits with a unit: 205k, 4.11M, 18.7M.
 */
export function formatNumber(value: number): string {
  const abs = Math.abs(value);
  if (abs < 100_000) return Math.round(value).toLocaleString('en-US');
  const steps: [number, string][] = [
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'k'],
  ];
  for (let i = 0; i < steps.length; i++) {
    const [div, unit] = steps[i] as [number, string];
    if (abs < div) continue;
    const n = abs / div;
    const digits = n >= 100 ? 0 : n >= 10 ? 1 : 2;
    const text = n.toFixed(digits);
    // 999,999 rounds to "1000k": say "1.00M" instead.
    if (Number(text) >= 1000 && i > 0) {
      const [upDiv, upUnit] = steps[i - 1] as [number, string];
      return `${value < 0 ? '-' : ''}${(abs / upDiv).toFixed(2)}${upUnit}`;
    }
    return `${value < 0 ? '-' : ''}${text}${unit}`;
  }
  return Math.round(value).toLocaleString('en-US');
}

/** The exact figure, for a tap or a title next to a rounded one. */
export function formatExact(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}

/** Kept for older call sites: the same format as formatNumber. */
export const formatCompact = formatNumber;

/**
 * Something in the future: a countdown and the local clock time it falls on, "in 11h 49m, at
 * 03:20". Game time runs at the game speed, so the clock time is wall time.
 */
export function formatWhen(state: GameState, seconds: number): string {
  const left = Math.max(0, seconds);
  if (state.settings.paused) return t('time.inPaused', { time: formatDuration(left) });
  const speed = content.settings.gameSpeeds.find((g) => g.id === state.settings.gameSpeed);
  const multiplier = speed ? Number(speed.multiplier) : 1;
  const at = new Date(Date.now() + (left * 1000) / (multiplier > 0 ? multiplier : 1));
  const clock = at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const today = new Date().toDateString() === at.toDateString();
  return t(today ? 'time.inAt' : 'time.inAtDay', {
    time: formatDuration(left),
    clock,
    day: at.toLocaleDateString('en-GB', { weekday: 'short' }),
  });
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

/** "12 Interceptors, 1 Freighter", or "nothing". */
export function formatUnits(counts: Readonly<Record<string, number>>): string {
  const parts = Object.entries(counts)
    .filter(([, n]) => n > 0)
    .map(([id, n]) => `${formatNumber(n)} ${unitName(id, n)}`);
  return parts.length > 0 ? parts.join(', ') : t('list.none');
}

export function formatCoords(c: { system: number; slot: number }): string {
  return t('coords', { system: c.system, slot: c.slot });
}
