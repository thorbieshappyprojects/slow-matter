import type { GameTime, Stock } from './state';

export function amountAt(stock: Stock, t: GameTime): number {
  const elapsed = Math.max(0, t - stock.since);
  if (stock.ratePerHour <= 0) {
    return Math.max(0, stock.amount + Math.floor((stock.ratePerHour * elapsed) / 3600));
  }
  if (stock.amount >= stock.capacity) return stock.amount;
  return Math.min(stock.capacity, stock.amount + Math.floor((stock.ratePerHour * elapsed) / 3600));
}
