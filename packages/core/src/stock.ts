import type { GameTime, Stock } from './state';

/** Only actual new output is split. Transfers and existing stores are never taxed as mining. */
export function diverted(stock: Stock, produced: number): number {
  const b = stock.reserve;
  if (!b || produced <= 0) return 0;
  return Math.min(b.target - b.saved, Math.floor((produced * b.percent + b.fraction) / 100));
}

export function reservedAt(stock: Stock, t: GameTime): number {
  const produced = Math.floor((stock.ratePerHour * Math.max(0, t - stock.since)) / 3600);
  return (stock.reserve?.saved ?? 0) + diverted(stock, produced);
}

/** Current spendable rate, before any future change in the reserve or storage limit. */
export function spendableRate(stock: Stock, now: GameTime): number {
  const have = amountAt(stock, now);
  if (stock.ratePerHour <= 0) return have === 0 ? 0 : stock.ratePerHour;
  if (have >= stock.capacity) return 0;
  const b = stock.reserve;
  if (!b || reservedAt(stock, now) >= b.target) return stock.ratePerHour;
  return Math.round((stock.ratePerHour * (100 - b.percent)) / 100);
}

/** Invert the same split used by amountAt. Even at 100%, free output resumes at the cap. */
export function reachesStock(stock: Stock, need: number): number {
  const free = need - stock.amount;
  const b = stock.reserve;
  let gross = free;
  if (b && b.percent > 0) {
    const untilFull = free + b.target - b.saved;
    // n - floor((n * p + f) / 100) >= free
    gross =
      b.percent === 100
        ? untilFull
        : Math.min(untilFull, Math.floor((100 * (free - 1) + b.fraction) / (100 - b.percent)) + 1);
  }
  return stock.since + Math.ceil((gross * 3600) / stock.ratePerHour);
}

export function amountAt(stock: Stock, t: GameTime): number {
  const elapsed = Math.max(0, t - stock.since);
  if (stock.ratePerHour <= 0) {
    return Math.max(0, stock.amount + Math.floor((stock.ratePerHour * elapsed) / 3600));
  }
  if (stock.amount >= stock.capacity) return stock.amount;
  const gross = Math.floor((stock.ratePerHour * elapsed) / 3600);
  return Math.min(stock.capacity, stock.amount + gross - diverted(stock, gross));
}
