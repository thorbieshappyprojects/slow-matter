import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand } from './commands';
import { cloneState } from './clone';
import { colonyCount, makePlanet } from './colonies';
import { difficultyOf, planetEconomy, recompute, resourcesAt } from './economy';
import { newGame } from './newGame';
import { content, home, must, peaceful } from './testing';
import { scheduleVigil } from './vigil';
import { orderUnitCost } from './units';
import type { GameState, Planet } from './state';

const DAY = 86_400;
const HOUR = 3600;

/** A quiet game at the Commitment floor, with the four lower Lambda records held. */
function atFloor(): GameState {
  let s = cloneState(peaceful(newGame(9, content)));
  scheduleVigil(s, content);
  const d = difficultyOf(s, content);
  s = advance(s, (d.conquestStartDay + d.commitmentFloorDays) * DAY - 1, content);
  s = cloneState(s);
  s.story.act = 5;
  s.story.records = ['tally', 'proof', 'seal', 'standard'];
  return s;
}

const registry = (s: GameState) =>
  Object.values(s.houses.colonies).find((c) => c.nameKey === 'houseColony.registry');

/** The player holds Forge: a planet with the seat's name, strongly defended. */
function holdForge(s: GameState): Planet {
  const p = makePlanet(
    'p9',
    { system: 39, slot: 3, fields: 200, trait: null },
    false,
    s.time,
    content,
    undefined,
    'houseColony.forge',
  );
  p.defences = { plasmaBattery: 2000 };
  s.planets[p.id] = p;
  recompute(s, p, content);
  return p;
}

function readyToChoose(): GameState {
  let s = advance(atFloor(), atFloor().time + 2, content);
  s = cloneState(s);
  s.story.records = [...s.story.records, 'registry'];
  holdForge(s);
  return s;
}

const choose = (s: GameState, ending: 'cap' | 'raise' | 'sail') =>
  must(s, { type: 'chooseEnding', ending });

const strike = (s: GameState) =>
  Object.values(s.hostiles).find((h) => h.kind === 'vigil' && h.operation);

describe('the Commitment', () => {
  it('begins with the four records at the floor, rises a step a day to five, and wears the seats', () => {
    let s = atFloor();
    const seat = registry(s);
    const before = Object.values(seat?.defences ?? {}).reduce((a, b) => a + b, 0);
    s = advance(s, s.time + 2, content);
    expect(s.story.act).toBe(6);
    expect(s.vigil.commitmentStep).toBe(1);
    expect(s.story.sent).toEqual(
      expect.arrayContaining([
        'commitmentQuench',
        'commitmentLambda',
        'commitmentAssay',
        'rising1',
      ]),
    );
    const worn = Object.values(registry(s)?.defences ?? {}).reduce((a, b) => a + b, 0);
    expect(worn).toBeLessThan(before);
    s = advance(s, s.time + 10 * DAY, content);
    expect(s.vigil.commitmentStep).toBe(5);
    expect(s.story.sent).toContain('rising5');
  });

  it('keeps the seats out of the colony limit', () => {
    const s = cloneState(atFloor());
    const n = colonyCount(s);
    holdForge(s);
    expect(colonyCount(s)).toBe(n);
  });
});

describe('the choice', () => {
  it('opens with the Registry record and Forge held, and is made once', () => {
    const closed = advance(atFloor(), atFloor().time + 2, content);
    expect(applyCommand(closed, { type: 'chooseEnding', ending: 'cap' }, content)).toEqual({
      ok: false,
      error: 'choiceNotOpen',
    });
    const s = readyToChoose();
    const after = advance(s, s.time + 13 * HOUR, content);
    expect(after.story.sent).toContain('beforeChoice');
    const chosen = choose(after, 'raise');
    expect(chosen.vigil.ending).toBe('raise');
    expect(applyCommand(chosen, { type: 'chooseEnding', ending: 'cap' }, content)).toEqual({
      ok: false,
      error: 'choiceMade',
    });
  });
});

describe('the last operation', () => {
  it('Cap it: two strikes on Forge, the second after the first is met; then the Quiet Seam', () => {
    let s = choose(readyToChoose(), 'cap');
    const first = strike(s);
    if (!first) throw new Error('no strike');
    expect(first.target).toBe('p9');
    expect(first.arriveAt - first.warnedAt).toBeGreaterThanOrEqual(12 * HOUR);
    s = advance(s, first.arriveAt, content);
    expect(s.vigil.operation?.halves).toBe(1);
    const second = strike(s);
    if (!second) throw new Error('no second strike');
    expect(second.value).toBeLessThan(first.value);
    s = advance(s, second.arriveAt, content);
    expect(s.vigil.operationDone).toBe(true);
    expect(s.story.act).toBe(7);
    expect(s.story.sent).toEqual(expect.arrayContaining(['epilogueCapLog', 'epilogueCapChair']));
    expect(s.events.some((e) => e.kind === 'vigilCheck' || e.kind === 'vigilWorld')).toBe(false);
    const cruiser = content.shipsById.cruiser?.cost.metal ?? 0;
    expect(orderUnitCost(s, content, 'cruiser').metal).toBe(Math.floor((cruiser * 115) / 100));
  });

  it('Raise the anchors: a strike at home that is repeated a day later while it wins', () => {
    let s = choose(readyToChoose(), 'raise');
    home(s).ships = {};
    home(s).defences = {};
    const first = strike(s);
    if (!first) throw new Error('no strike');
    expect(first.target).toBe('p1');
    s = advance(s, first.arriveAt, content);
    expect(s.vigil.operationDone).toBe(false);
    expect(s.vigil.operation?.attempt).toBe(2);
    s = cloneState(s);
    home(s).defences = { plasmaBattery: 5000 };
    s = advance(s, s.time + 24 * HOUR, content);
    const again = strike(s);
    if (!again) throw new Error('no repeat');
    s = advance(s, again.arriveAt, content);
    expect(s.vigil.operationDone).toBe(true);
    expect(planetEconomy(s, home(s), content).ratePerHour.metal).toBeGreaterThan(0);
  });

  it('Sail it: the Floor beyond the chart, broken by a raid; then the payout', () => {
    let s = choose(readyToChoose(), 'sail');
    const floor = s.vigil.floor;
    if (!floor) throw new Error('no floor');
    expect(floor.system).toBe(content.planets.systems);
    expect(s.discovered).toContain(floor.system);
    s = cloneState(s);
    home(s).ships = { lancer: 3000, dreadnought: 600 };
    home(s).stocks.fuel.amount = 50_000_000;
    home(s).stocks.fuel.capacity = 50_000_000;
    const before = resourcesAt(home(s), s.time).metal;
    s = must(s, {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'raid',
      target: { system: floor.system, slot: floor.slot },
      ships: { lancer: 3000, dreadnought: 600 },
      cargo: { metal: 0, crystal: 0, fuel: 0 },
      throttle: 100,
    });
    const fleet = Object.values(s.fleets)[0];
    if (!fleet) throw new Error('no fleet');
    s = advance(s, fleet.arriveAt, content);
    expect(s.vigil.operationDone).toBe(true);
    expect(s.vigil.floor).toBeNull();
    expect(resourcesAt(home(s), s.time).metal).toBeGreaterThan(before);
    expect(s.story.sent).toContain('epilogueSailChair');
  });
});
