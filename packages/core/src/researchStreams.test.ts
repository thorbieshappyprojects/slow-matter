import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand } from './commands';
import { cloneState } from './clone';
import { makePlanet } from './colonies';
import { recompute } from './economy';
import type { GameState } from './state';
import { content, home, must, peaceful, withBuildings } from './testing';

/** A homeworld and one colony, both with a lab and full stores. */
function twoLabs(research: Record<string, number> = {}): GameState {
  const s = cloneState(peaceful(withBuildings({ researchLab: 4 }, 1_000_000, { research })));
  const colony = makePlanet(
    'p2',
    { system: 2, slot: 5, fields: 200, trait: null },
    false,
    s.time,
    content,
  );
  colony.buildings.researchLab = 4;
  colony.buildings.metalDepot = 10;
  colony.buildings.crystalDepot = 10;
  colony.buildings.fuelTank = 10;
  s.planets.p2 = colony;
  recompute(s, colony, content);
  for (const st of Object.values(colony.stocks)) st.amount = 1_000_000;
  recompute(s, home(s), content);
  return s;
}

const research = (s: GameState, planetId: string, id: string) =>
  must(s, { type: 'queueResearch', planetId, research: id });
const running = (s: GameState) =>
  s.research.queue.filter((q) => q.startedAt !== null).map((q) => [q.planetId, q.research]);

describe('research on several worlds', () => {
  it('runs one at a time without Research Network: the second world waits, already paid', () => {
    let s = research(twoLabs(), 'p1', 'energySystems');
    s = research(s, 'p2', 'logistics');
    expect(running(s)).toEqual([['p1', 'energySystems']]);
    expect(s.research.queue.find((q) => q.planetId === 'p2')?.paid).toBe(true);
    const end = s.research.queue[0]?.endsAt ?? 0;
    s = advance(s, end, content);
    expect(running(s)).toEqual([['p2', 'logistics']]);
  });

  it('runs one more at the same time per Research Network level, each at its own lab', () => {
    let s = research(twoLabs({ researchNetwork: 1 }), 'p1', 'energySystems');
    s = research(s, 'p2', 'logistics');
    expect(running(s)).toEqual([
      ['p1', 'energySystems'],
      ['p2', 'logistics'],
    ]);
    // A world's own queue still runs one item at a time.
    s = research(s, 'p1', 'hullCapacity');
    expect(running(s)).toHaveLength(2);
  });

  it('keeps a field at the lab that has it queued', () => {
    const s = research(twoLabs({ researchNetwork: 1 }), 'p1', 'energySystems');
    const r = applyCommand(
      s,
      { type: 'queueResearch', planetId: 'p2', research: 'energySystems' },
      content,
    );
    expect(r.ok ? null : r.error).toBe('researchElsewhere');
  });

  it('gives each world its own queue slots', () => {
    let s = twoLabs();
    for (const id of ['energySystems', 'logistics', 'hullCapacity']) s = research(s, 'p1', id);
    expect(
      applyCommand(
        s,
        { type: 'queueResearch', planetId: 'p1', research: 'heatProjection' },
        content,
      ),
    ).toMatchObject({ ok: false });
    s = research(s, 'p2', 'heatProjection');
    expect(s.research.queue).toHaveLength(4);
  });
});
