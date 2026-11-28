import { content } from './i18n';

export const ONE_HUNDRED_PERCENT = 100;

/** The share refunded when cancelling work already started, as a whole percent. */
export function refundPercent(): number {
  const { num, den } = content.economy.cancelRefundStarted;
  return Math.floor((num * 100) / den);
}
