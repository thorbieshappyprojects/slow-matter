import { describe, expect, it } from 'vitest';
import { quoteShipNames, splitShipNames } from './shipNameText';

describe('ship names', () => {
  it('finds a convoy name in a sentence', () => {
    expect(splitShipNames('Convoy Late But Whole holds at First Light for 6h.')).toEqual([
      'Convoy ',
      'Late But Whole',
      ' holds at First Light for 6h.',
    ]);
  });

  it('leaves text without a name alone', () => {
    expect(splitShipNames('Metal Mine level 5 complete.')).toEqual([
      'Metal Mine level 5 complete.',
    ]);
  });

  it('quotes names for plain text', () => {
    expect(quoteShipNames('Convoy Fair Weight at Far Lamp.')).toBe(
      'Convoy “Fair Weight” at Far Lamp.',
    );
  });
});
