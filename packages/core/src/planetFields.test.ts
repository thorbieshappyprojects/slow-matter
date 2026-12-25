import { describe, expect, it } from 'vitest';
import { mapSlot } from './map';
import { newGame } from './newGame';
import { content } from './testing';

const original = { ...content, planets: { ...content.planets, fieldBonusPercent: 0 } };

describe('building fields for storage', () => {
  it('keeps the original sites and adds 5% before applying fixed traits', () => {
    const s = newGame(11, content);
    for (let system = 1; system <= content.planets.systems; system++) {
      for (const { slot } of content.planets.slots) {
        const before = mapSlot(s, original, { system, slot });
        const after = mapSlot(s, content, { system, slot });
        if (before.kind === 'empty') {
          expect(after).toEqual(before);
          continue;
        }
        const offset = before.trait === 'dense' ? 20 : before.trait === 'barren' ? -20 : 0;
        const bonus = Math.round((before.fields - offset) / 20);
        expect(after).toEqual({ ...before, fields: before.fields + bonus });
      }
    }
  });
});
