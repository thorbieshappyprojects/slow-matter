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
import { unpaidReason, unpaidText } from './waitText';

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

  it('counts only eligible orders and updates the priority when a queue frees up', () => {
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
    expect(reason()).toContain('Metal Mine 1');
    expect(reason()).not.toContain('Solar Array 1');
    // The research takes priority while the builder is busy.
    // The reserve takes its share before the next construction payment.
    const at = state.events.find((e) => e.kind === 'queueAffordable')?.time;
    if (!at) throw new Error('Missing affordability alarm');
    state = advance(state, at + 30, content);
    expect(state.planets[HOMEWORLD_ID]?.queue[0]?.startedAt).not.toBeNull();
    expect(reason()).toBe('');
    expect(unpaidText(state, state.planets[HOMEWORLD_ID], research.id)).toContain('No. 1');
    state = advance(state, at + 54, content);
    expect(reason()).toContain('Crystal Mine 1');
  });
});

it('never gives both a waiting building and a defence order first place', () => {
  let s = newGame(13, content);
  const p = s.planets.p1;
  if (!p) throw Error('missing planet');
  p.buildings.shipyard = 1;
  p.stocks.metal.amount = 225;
  s = apply(s, { type: 'queueBuilding', planetId: 'p1', building: 'metalMine' });
  s = apply(s, { type: 'queueBuilding', planetId: 'p1', building: 'solarArray' });
  s = apply(s, { type: 'orderUnits', planetId: 'p1', unit: 'flakBattery', count: 1 });
  const solar = s.planets.p1?.queue[1],
    flak = s.planets.p1?.shipyard[0];
  if (!solar || !flak) throw Error('missing orders');
  const label = (id: string) => unpaidText(s, s.planets.p1, id);
  expect(label(solar.id)).not.toContain('No. 1');
  expect(label(flak.id)).toContain('No. 1');
  expect(unpaidReason(s, s.planets.p1, flak.id)).toBeNull();
  s = advance(s, 54, content);
  expect(label(solar.id)).toContain('No. 1');
  expect(label(flak.id)).toContain('No. 2');
});
