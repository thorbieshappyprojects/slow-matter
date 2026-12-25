import { describe, expect, it } from 'vitest';
import { keyOf } from './gameSlot';

describe('game slots', () => {
  it('use a separate campaign key for every game', () => {
    expect(keyOf('slow-matter.save', '1')).toBe('slow-matter.save.campaign.g1');
    expect(keyOf('slow-matter.save', '3')).toBe('slow-matter.save.campaign.g3');
    expect(keyOf('slow-matter.inboxSeen', '2')).toBe('slow-matter.inboxSeen.campaign.g2');
  });
});
