import { HOUR } from './time';
import type { RateShift, GameTime, GameState, Planet } from './state';
import { type Content, type ResourceId, RESOURCES } from '@slow-matter/content';
import { difficultyOf, planetEconomy } from './economy';
import { floorToNumber, product } from './fraction';
import { empireDayValue } from './empireValue';

/** Exchange rates for traders, GAME_DESIGN.md section 11.3. */

/** The rate shift now, in per mille. It decays towards 0 by a fixed amount per hour. */
export function shiftAt(shift: RateShift, t: GameTime, content: Content): number {
  const decay = Math.floor(
    (content.traders.rateDecayPermillePerHour * Math.max(0, t - shift.since)) / HOUR,
  );
  const size = Math.max(0, Math.abs(shift.permille) - decay);
  return shift.permille < 0 ? -size : size;
}

/** Trader fee in percent at this planet: difficulty fee less Trade Port, floored, raised after a convoy raid. */
export function feePercent(state: GameState, planet: Planet, content: Content): number {
  const tr = content.traders;
  const base = difficultyOf(state, content).traderFeePercent;
  const port = planetEconomy(state, planet, content).tradePortLevel;
  const fee = Math.max(tr.minFeePercent, base - port * tr.tradePortFeeCutPercentPerLevel);
  return state.time < state.traders.feeRaisedUntil ? fee * tr.convoyRaidFeeMultiplier : fee;
}

export interface ExchangeQuote {
  receive: number;
  feePercent: number;
  /** Per mille shift of each resource's price after this trade. */
  shiftsAfter: Record<ResourceId, number>;
}

/**
 * What selling `amount` of one resource for another yields at this planet. A resource's price is
 * its value weight times (1 + shift). Selling makes a resource cheaper and buying makes it dearer,
 * by value traded / (2 days of empire production), capped.
 */
export function exchangeQuote(
  state: GameState,
  planet: Planet,
  sell: ResourceId,
  buy: ResourceId,
  amount: number,
  content: Content,
  handling = 0,
): ExchangeQuote {
  const tr = content.traders;
  const w = content.economy.valueWeights;
  const now: Record<ResourceId, number> = { metal: 0, crystal: 0, fuel: 0 };
  for (const r of RESOURCES) now[r] = shiftAt(state.traders.shifts[r], state.time, content);
  const fee = feePercent(state, planet, content) + handling;
  const receive = floorToNumber(
    product(
      amount,
      w[sell],
      { num: 1000 + now[sell], den: 1000 },
      { num: w[buy].den, den: w[buy].num },
      { num: 1000, den: 1000 + now[buy] },
      { num: Math.max(0, 100 - fee), den: 100 },
    ),
  );
  const traded = floorToNumber(product(amount, w[sell]));
  const scale = tr.rateShiftDays * empireDayValue(state, content);
  const delta =
    scale <= 0
      ? tr.rateShiftCapPermille
      : Math.min(tr.rateShiftCapPermille, Math.floor((traded * 1000) / scale));
  const cap = (n: number) =>
    Math.max(-tr.rateShiftCapPermille, Math.min(tr.rateShiftCapPermille, n));
  const after = { ...now };
  after[sell] = cap(now[sell] - delta);
  after[buy] = cap(now[buy] + delta);
  return { receive, feePercent: fee, shiftsAfter: after };
}
