import { describe, expect, it } from 'vitest';
import { loadContent } from '@slow-matter/content';
import {
  HOMEWORLD_ID,
  advance,
  applyCommand,
  isUnpaid,
  newGame,
  type Command,
  type GameState,
} from '@slow-matter/core';
import { unpaidReason } from './waitText';

const content = loadContent();

function apply(state: GameState, command: Command): GameState {
  const r = applyCommand(state, command, content);
  if (!r.ok) throw new Error(r.error);
  return r.state;
}

describe('why a queue is not worked on', () => {
  it('separates research and the Shipyard when both are ahead of a building', () => {
    let state = newGame(1, content);
    const home = state.planets[HOMEWORLD_ID];
    if (!home) throw new Error('no homeworld');
    home.buildings.researchLab = 1;
    home.buildings.shipyard = 1;
    state.research.levels.keelCutting = 1;
    for (const stock of Object.values(home.stocks)) stock.amount = 0;
    state = apply(state, {
      type: 'queueResearch',
      planetId: HOMEWORLD_ID,
      research: 'energySystems',
    });
    state = apply(state, {
      type: 'orderUnits',
      planetId: HOMEWORLD_ID,
      unit: 'interceptor',
      count: 1,
    });
    state = apply(state, { type: 'queueBuilding', planetId: HOMEWORLD_ID, building: 'metalMine' });
    const planet = state.planets[HOMEWORLD_ID];
    const mine = planet?.queue[0];
    if (!mine) throw new Error('no mine');
    expect(unpaidReason(state, planet, mine.id)).toContain(
      '2 items queued earlier in research and the Shipyard',
    );
  });

  it('names research queued earlier that the planet pays first', () => {
    let state = newGame(1, content);
    const home = () => {
      const p = state.planets[HOMEWORLD_ID];
      if (!p) throw new Error('no homeworld');
      return p;
    };
    state = apply(state, {
      type: 'queueBuilding',
      planetId: HOMEWORLD_ID,
      building: 'researchLab',
    });
    state = advance(state, home().queue[0]?.endsAt ?? 0, content);
    // Both queues idle and the stock empty: research is queued first, then a mine. Both wait
    // unpaid at the head of their queues, and the planet pays the research first.
    state = structuredClone(state);
    for (const stock of Object.values(home().stocks)) stock.amount = 0;
    state = apply(state, {
      type: 'queueResearch',
      planetId: HOMEWORLD_ID,
      research: 'energySystems',
    });
    state = apply(state, { type: 'queueBuilding', planetId: HOMEWORLD_ID, building: 'metalMine' });
    const planet = state.planets[HOMEWORLD_ID];
    if (!planet) throw new Error('no homeworld');
    const mine = planet.queue.find((q) => q.building === 'metalMine' && isUnpaid(q));
    const research = state.research.queue.find(isUnpaid);
    expect(mine && isUnpaid(mine)).toBe(true);
    expect(research).toBeDefined();
    if (!mine) return;
    // The mine heads the idle build queue and waits for the research queued before it.
    const reason = unpaidReason(state, planet, mine.id);
    expect(reason).toContain('Energy Systems');
    expect(reason).toContain('research');
    // The research item that is paid next has no reason in another queue.
    if (research) expect(unpaidReason(state, planet, research.id)).toBeNull();
  });

  it('names every building queued before the research, not only the top one', () => {
    let state = newGame(1, content);
    state = apply(state, {
      type: 'queueBuilding',
      planetId: HOMEWORLD_ID,
      building: 'researchLab',
    });
    state = advance(state, state.planets[HOMEWORLD_ID]?.queue[0]?.endsAt ?? 0, content);
    state = structuredClone(state);
    for (const stock of Object.values(state.planets[HOMEWORLD_ID]?.stocks ?? {})) stock.amount = 0;
    for (const building of ['metalMine', 'crystalMine', 'solarArray'])
      state = apply(state, { type: 'queueBuilding', planetId: HOMEWORLD_ID, building });
    state = apply(state, {
      type: 'queueResearch',
      planetId: HOMEWORLD_ID,
      research: 'energySystems',
    });
    const research = state.research.queue[0];
    if (!research) throw new Error('no research');
    const reason = () => unpaidReason(state, state.planets[HOMEWORLD_ID], research.id) ?? '';
    expect(reason()).toContain('3 items');
    expect(reason()).toContain('Solar Array 1');
    // With the first mine under way, the two behind it are still paid before the research.
    // The reserve takes its share before the next construction payment.
    const at = state.events.find((e) => e.kind === 'queueAffordable')?.time;
    if (!at) throw new Error('Missing affordability alarm');
    state = advance(state, at + 30, content);
    expect(state.planets[HOMEWORLD_ID]?.queue[0]?.startedAt).not.toBeNull();
    expect(reason()).toContain('Crystal Mine 1');
  });
});
