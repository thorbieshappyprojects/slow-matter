import { expect, it } from 'vitest';
import { Limiter } from './server.ts';
it('a limiter forgets hits outside its window', () => {
  const limit = new Limiter(1000, 1);
  expect(limit.take('a', 0)).toBe(true);
  expect(limit.take('a', 500)).toBe(false);
  expect(limit.take('a', 1500)).toBe(true);
});
