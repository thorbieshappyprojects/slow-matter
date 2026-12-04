import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { aimKey } from './story';
import { content, peaceful, queue, withBuildings } from './testing';

describe('the aim under the day counter', () => {
  it('names the capped bore only once the first works have found it', () => {
    const s = peaceful(withBuildings({}));
    expect(aimKey(s)).toBe('aim.1.before');
    const built = queue(s, 'metalMine');
    const head = built.planets.p1?.queue[0];
    if (!head?.endsAt) throw new Error('queue');
    const later = advance(built, head.endsAt + 24 * 3600, content);
    expect(later.story.act).toBe(1);
    expect(aimKey(later)).toBe('aim.1');
  });
});
