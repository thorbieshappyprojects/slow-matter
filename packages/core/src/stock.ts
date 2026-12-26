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

/** Current hourly split for display. A full depot can still supply the pickup pad.
 * Route burn is an estimate across repeated trips, never a second charge to stock. */
export function stockFlow(stock: Stock, now: GameTime, routes = 0) {
  const have = amountAt(stock, now);
  const b = stock.reserve;
  const percent = b && stock.ratePerHour > 0 && reservedAt(stock, now) < b.target ? b.percent : 0;
  const local = have === 0 ? Math.max(0, stock.ratePerHour) : stock.ratePerHour;
  const free = percent ? Math.round((local * (100 - percent)) / 100) : local;
  const net = free - routes;
  const capped = have >= stock.capacity ? Math.max(0, net) : 0;
  return { percent, pickup: local - free, routes, capped, net: net - capped };
}

/** Current spendable rate, before any future change in the reserve or storage limit. */
export function spendableRate(stock: Stock, now: GameTime): number {
  return stockFlow(stock, now).net;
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
