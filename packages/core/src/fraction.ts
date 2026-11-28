import type { Ratio } from '@slow-matter/content';

/**
 * An exact fraction with BigInt parts. Growth formulas such as `base x 1.35^L` go through this
 * instead of `Math.pow`, whose precision differs between JavaScript engines. Every formula is
 * computed exactly and rounded down once, so it gives the same integer on every device.
 */
export interface Fraction {
  readonly n: bigint;
  readonly d: bigint;
}

export type Factor = number | Ratio | Fraction;

export const ONE: Ratio = { num: 1, den: 1 };

function toFraction(f: Factor): Fraction {
  if (typeof f === 'number') return { n: BigInt(f), d: 1n };
  if ('n' in f) return f;
  return { n: BigInt(f.num), d: BigInt(f.den) };
}

export function product(...factors: readonly Factor[]): Fraction {
  let n = 1n;
  let d = 1n;
  for (const factor of factors) {
    const f = toFraction(factor);
    n *= f.n;
    d *= f.d;
  }
  return { n, d };
}

export function power(base: Ratio, exponent: number): Fraction {
  if (!Number.isInteger(exponent) || exponent < 0)
    throw new RangeError(`bad exponent ${String(exponent)}`);
  const e = BigInt(exponent);
  return { n: BigInt(base.num) ** e, d: BigInt(base.den) ** e };
}

export function invert(r: Ratio): Fraction {
  return { n: BigInt(r.den), d: BigInt(r.num) };
}

/** Rounds down to an integer, capped at Number.MAX_SAFE_INTEGER so huge late levels stay exact integers. */
export function floorToNumber(f: Fraction): number {
  let q = f.n / f.d;
  if (f.n % f.d !== 0n && f.n < 0n !== f.d < 0n) q -= 1n;
  const max = BigInt(Number.MAX_SAFE_INTEGER);
  if (q > max) return Number.MAX_SAFE_INTEGER;
  if (q < -max) return -Number.MAX_SAFE_INTEGER;
  return Number(q);
}
