import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { RESOURCES } from '@slow-matter/content';
import { advance } from './advance';
import { cloneState } from './clone';
import { applyCommand, type Command } from './commands';
import {
  affordableAt,
  difficultyOf,
  planetEconomy,
  recompute,
  resourcesAt,
  settle,
} from './economy';
import { nextToPay } from './payments';
import { forecast } from './forecast';
import { colonyCount, makePlanet } from './colonies';
import { mapSlot } from './map';
import { coloniesAllowed, fleetSlots } from './modifiers';
import { newGame } from './newGame';
import { content, deepFreeze } from './testing';
import { MISSIONS, type GameState } from './state';

/**
 * Property tests across research, shipyard, fleets, combat, and pirates, starting mid-game.
 * Checks determinism, composition, the hostile-action invariants (ARCHITECTURE.md section 11),
 * and that no quantity ever goes negative.
 */

const HOUR = 3600;
const WARNING_FLOOR = content.settings.pirateWarningFloorHours * HOUR;
const CONQUEST_FLOOR = content.settings.conquestWarningFloorHours * HOUR;

function midGame(seed: number, difficulty: string): GameState {
  const s = cloneState(newGame(seed, content, { difficulty }));
  const p = s.planets.p1;
  if (!p) throw new Error('no homeworld');
  p.buildings = {
    ...p.buildings,
    solarArray: 18,
    metalMine: 14,
    crystalMine: 12,
    fuelRefinery: 10,
    shipyard: 5,
    researchLab: 5,
    metalDepot: 4,
    crystalDepot: 4,
    fuelTank: 4,
  };
  p.fields = 400;
  s.research.levels = {
    energySystems: 4,
    keelCutting: 6,
    hullCapacity: 2,
    heatProjection: 2,
    sensors: 3,
    logistics: 2,
    salvageTechniques: 1,
    anchorTheory: 2,
  };
  // Lightly defended, so pirates raid within the scripts' time span.
  p.ships = {
    interceptor: 4,
    probe: 4,
    freighter: 2,
    salvager: 1,
    colonyShip: 2,
    garrisonShip: 1,
    cruiser: 6,
  };
  p.defences = { flakBattery: 2 };
  for (const stock of Object.values(p.stocks)) stock.amount = 60_000;
  settle(p, 0);
  recompute(s, p, content);
  // An undefended colony, so houses act within the scripts' time span.
  const site = freePlanets(s)[0];
  if (site) {
    const colony = makePlanet('p2', { ...site, fields: 300, trait: null }, false, 0, content, {
      metal: 20_000,
      crystal: 20_000,
      fuel: 5_000,
    });
    colony.buildings = { ...colony.buildings, solarArray: 14, metalMine: 12, crystalMine: 10 };
    s.planets.p2 = colony;
    recompute(s, colony, content);
  }
  // Start a few hours before conquest checks begin.
  const start = difficultyOf(s, content).conquestStartDay * 86_400 - 6 * HOUR;
  return advance(s, start, content);
}

const midGames = new Map<string, GameState>();
function midGameCached(seed: number, difficulty: string): GameState {
  const key = `${String(seed)}:${difficulty}`;
  let s = midGames.get(key);
  if (!s) {
    s = deepFreeze(midGame(seed, difficulty));
    midGames.set(key, s);
  }
  return s;
}

type Step =
  | { kind: 'wait'; seconds: number }
  | { kind: 'research'; index: number }
  | { kind: 'order'; index: number; count: number }
  | {
      kind: 'send';
      mission: number;
      ships: number;
      target: number;
      base: boolean;
      throttle: number;
    }
  | { kind: 'recall'; index: number }
  | { kind: 'exchange'; sell: number; buy: number; amount: number }
  | { kind: 'offer'; index: number; amount: number }
  | { kind: 'raidConvoy' }
  | { kind: 'tribute' }
  | { kind: 'cancelOrder' }
  | { kind: 'move'; index: number; to: number }
  | { kind: 'route'; ships: number; reserve: number }
  | { kind: 'endRoute' }
  | { kind: 'pause' }
  | { kind: 'unpause' };

const step: fc.Arbitrary<Step> = fc.oneof(
  {
    weight: 5,
    arbitrary: fc.record({
      kind: fc.constant('wait' as const),
      seconds: fc.integer({ min: 0, max: 3 * 86_400 }),
    }),
  },
  { weight: 2, arbitrary: fc.record({ kind: fc.constant('research' as const), index: fc.nat() }) },
  {
    weight: 2,
    arbitrary: fc.record({
      kind: fc.constant('order' as const),
      index: fc.nat(),
      count: fc.integer({ min: 1, max: 6 }),
    }),
  },
  {
    weight: 3,
    arbitrary: fc.record({
      kind: fc.constant('send' as const),
      mission: fc.nat(),
      ships: fc.nat(),
      target: fc.nat(),
      base: fc.boolean(),
      throttle: fc.integer({ min: 50, max: 100 }),
    }),
  },
  { weight: 1, arbitrary: fc.record({ kind: fc.constant('recall' as const), index: fc.nat() }) },
  { weight: 1, arbitrary: fc.constant({ kind: 'cancelOrder' as const }) },
  {
    weight: 2,
    arbitrary: fc.record({ kind: fc.constant('move' as const), index: fc.nat(), to: fc.nat() }),
  },
  {
    weight: 1,
    arbitrary: fc.record({
      kind: fc.constant('route' as const),
      ships: fc.integer({ min: 1, max: 2 }),
      reserve: fc.integer({ min: 0, max: 60_000 }),
    }),
  },
  { weight: 1, arbitrary: fc.constant({ kind: 'endRoute' as const }) },
  {
    weight: 2,
    arbitrary: fc.record({
      kind: fc.constant('exchange' as const),
      sell: fc.nat(),
      buy: fc.nat(),
      amount: fc.integer({ min: 1, max: 80_000 }),
    }),
  },
  {
    weight: 2,
    arbitrary: fc.record({
      kind: fc.constant('offer' as const),
      index: fc.nat(),
      amount: fc.integer({ min: 1, max: 20_000 }),
    }),
  },
  { weight: 1, arbitrary: fc.constant({ kind: 'raidConvoy' as const }) },
  { weight: 1, arbitrary: fc.constant({ kind: 'tribute' as const }) },
  { weight: 1, arbitrary: fc.constant({ kind: 'pause' as const }) },
  { weight: 1, arbitrary: fc.constant({ kind: 'unpause' as const }) },
);

const script = fc.record({
  seed: fc.integer({ min: 0, max: 2 ** 31 }),
  difficulty: fc.constantFrom('calm', 'standard', 'hard', 'brutal'),
  steps: fc.array(step, { maxLength: 40 }),
});

function freePlanets(state: GameState) {
  const out = [];
  for (const system of state.discovered) {
    for (let slot = 1; slot <= content.planets.slotsPerSystem; slot++) {
      const c = { system, slot };
      if (Object.values(state.planets).some((p) => p.system === system && p.slot === slot))
        continue;
      if (mapSlot(state, content, c).kind === 'planet') out.push(c);
    }
  }
  return out;
}

const pick = <T>(items: readonly T[], i: number): T | undefined =>
  items[i % Math.max(1, items.length)];

function toCommand(state: GameState, s: Step): Command | null {
  const p = state.planets.p1;
  if (!p) return null;
  switch (s.kind) {
    case 'research': {
      // Paid from either planet: the shared research queue then decides what each planet pays.
      const r = pick(content.research, s.index);
      const planetId = s.index % 3 === 0 && state.planets.p2 ? 'p2' : 'p1';
      return r ? { type: 'queueResearch', planetId, research: r.id } : null;
    }
    case 'order': {
      const units = [...content.ships, ...content.defences];
      const u = pick(units, s.index);
      const planetId = s.count % 2 === 0 && state.planets.p2 ? 'p2' : 'p1';
      return u ? { type: 'orderUnits', planetId, unit: u.id, count: s.count } : null;
    }
    case 'route':
      return state.planets.p2
        ? {
            type: 'startRoute',
            origin: 'p1',
            destination: 'p2',
            ships: { freighter: s.ships },
            reserve: { metal: s.reserve, crystal: s.reserve, fuel: s.reserve },
            carry: ['metal', 'crystal', 'fuel'],
            throttle: 100,
          }
        : null;
    case 'endRoute': {
      const f = Object.values(state.fleets).find((x) => x.route && !x.route.stopping);
      return f ? { type: 'endRoute', fleetId: f.id } : null;
    }
    case 'move': {
      // Research, or the homeworld's shipyard: both fill up in these scripts.
      const to = pick(['up', 'down', 'top'] as const, s.to) ?? 'top';
      if (s.index % 2 === 0) {
        const r = pick(state.research.queue, s.index);
        return r ? { type: 'moveQueueItem', queue: 'research', itemId: r.id, to } : null;
      }
      const o = pick(p.shipyard, s.index);
      return o
        ? { type: 'moveQueueItem', queue: 'shipyard', planetId: 'p1', itemId: o.id, to }
        : null;
    }
    case 'cancelOrder': {
      const o = p.shipyard.at(-1);
      return o ? { type: 'cancelOrder', planetId: 'p1', orderId: o.id } : null;
    }
    case 'send': {
      const mission = pick(MISSIONS, s.mission) ?? 'probe';
      // Mostly ships that suit the mission, so most sends are valid; sometimes anything.
      const suits: Record<string, (id: string) => boolean> = {
        probe: (id) => id === 'probe',
        raid: (id) => content.shipsById[id]?.armed === true,
        salvage: (id) => id === 'salvager',
        transport: (id) => (content.shipsById[id]?.cargo ?? 0) > 0,
        deliver: (id) => (content.shipsById[id]?.cargo ?? 0) > 0,
        colonise: (id) => id === 'colonyShip',
        occupy: (id) => id === 'garrisonShip' || content.shipsById[id]?.armed === true,
        station: () => true,
      };
      const owned = Object.entries(p.ships).filter(
        ([id, n]) => n > 0 && (s.ships % 4 === 0 || suits[mission]?.(id) === true),
      );
      const choice = pick(owned, s.ships);
      if (!choice) return null;
      const bases = Object.values(state.pirates.bases);
      const base = pick(bases, s.target);
      const target =
        (s.base || mission === 'raid') && base
          ? { system: base.system, slot: base.slot }
          : {
              system: 1 + (s.target % content.planets.systems),
              slot: 1 + (s.target % content.planets.slotsPerSystem),
            };
      const field = Object.keys(state.debris)[0];
      if (mission === 'salvage' && field) {
        const [system = '1', slot = '1'] = field.split(':');
        target.system = Number(system);
        target.slot = Number(slot);
      }
      const cargo = { metal: 0, crystal: 0, fuel: 0 };
      let shipsSent: Record<string, number> = { [choice[0]]: choice[1] };
      if (mission === 'occupy') {
        const held = Object.values(state.planets).find((x) => x.occupation);
        const colony = pick(Object.values(state.houses.colonies), s.target);
        const at = held ?? colony;
        if (at) Object.assign(target, { system: at.system, slot: at.slot });
        shipsSent = Object.fromEntries(
          Object.entries(p.ships).filter(
            ([id, n]) => n > 0 && (id === 'garrisonShip' || content.shipsById[id]?.armed),
          ),
        );
      }
      if (mission === 'colonise') {
        const free = freePlanets(state);
        const site = pick(free, s.target);
        if (site) Object.assign(target, site);
      }
      const contract = pick(state.traders.contracts, s.target);
      if (mission === 'deliver' && contract) {
        Object.assign(target, contract.target);
        cargo[contract.resource] = contract.amount;
      }
      return {
        type: 'sendFleet',
        origin: 'p1',
        mission,
        target,
        ships: shipsSent,
        cargo,
        throttle: s.throttle,
      };
    }
    case 'recall': {
      const f = pick(Object.values(state.fleets), s.index);
      return f ? { type: 'recallFleet', fleetId: f.id } : null;
    }
    case 'exchange': {
      const sell = pick(RESOURCES, s.sell) ?? 'metal';
      const buy = pick(RESOURCES, s.buy) ?? 'crystal';
      return { type: 'postOffer', planetId: 'p1', sell, buy, amount: s.amount };
    }
    case 'offer': {
      const offer = pick(state.traders.convoy?.offers ?? [], s.index);
      return offer ? { type: 'acceptOffer', offerId: offer.id, amount: s.amount } : null;
    }
    case 'tribute': {
      const h = Object.values(state.hostiles).find((x) => x.kind === 'conquest');
      return h ? { type: 'payTribute', hostileId: h.id } : null;
    }
    case 'raidConvoy':
    case 'pause':
    case 'unpause':
      return { type: s.kind };
    case 'wait':
      return null;
  }
}

function checkInvariants(before: GameState, state: GameState): void {
  expect(state.time).toBeGreaterThanOrEqual(before.time);
  for (const [i, e] of state.events.entries()) {
    expect(e.time).toBeGreaterThanOrEqual(state.time);
    const next = state.events[i + 1];
    if (next) expect(next.time > e.time || (next.time === e.time && next.seq > e.seq)).toBe(true);
  }
  // Every flight lasts at least the flight floor. Breakers can travel undetected.
  for (const h of Object.values(state.hostiles)) {
    expect(h.arriveAt - (h.launchedAt ?? h.warnedAt)).toBeGreaterThanOrEqual(
      h.kind === 'conquest' ? CONQUEST_FLOOR : WARNING_FLOOR,
    );
    if (h.kind === 'conquest') expect(state.planets[h.target]?.homeworld).toBe(false);
    expect(
      state.events.some(
        (e) => e.kind === 'hostileArrive' && e.hostileId === h.id && e.time === h.arriveAt,
      ),
    ).toBe(true);
  }
  for (const r of state.inbox.slice(before.inbox.length)) {
    if (r.kind === 'raidWarning') {
      expect(r.time).toBeLessThan(r.arriveAt);
      if (r.sighting) expect(r.arriveAt - r.time).toBeGreaterThanOrEqual(WARNING_FLOOR);
      else {
        const d = content.settings.difficulties.find((x) => x.id === state.settings.difficulty);
        expect(r.arriveAt - r.time).toBeLessThanOrEqual(
          (state.research.levels.sensors ?? 0) * (d?.sensorMinutesPerLevel ?? 0) * 60,
        );
      }
    }
    if (r.kind === 'conquestScouts')
      expect(r.arriveAt - r.time).toBeGreaterThanOrEqual(CONQUEST_FLOOR);
    if (r.kind === 'battle')
      for (const res of RESOURCES) expect(r.loot[res]).toBeGreaterThanOrEqual(0);
  }
  expect(Object.keys(state.fleets).length).toBeLessThanOrEqual(fleetSlots(state, content));
  expect(colonyCount(state)).toBeLessThanOrEqual(coloniesAllowed(state, content));
  const cap = content.traders.rateShiftCapPermille;
  for (const res of RESOURCES) {
    expect(Math.abs(state.traders.shifts[res].permille)).toBeLessThanOrEqual(cap);
  }
  expect(state.traders.contracts.length).toBeLessThanOrEqual(content.traders.contractMaxOpen);
  for (const planet of Object.values(state.planets)) {
    const have = resourcesAt(planet, state.time);
    for (const res of RESOURCES) {
      expect(have[res]).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(have[res])).toBe(true);
    }
    const hired = planet.mercenaries.flatMap((g) => Object.values(g.ships));
    for (const n of hired) expect(Number.isInteger(n) && n >= 0).toBe(true);
    for (const n of [...Object.values(planet.ships), ...Object.values(planet.defences)]) {
      expect(Number.isInteger(n) && n > 0).toBe(true);
    }
    // Every level gained or lost on a continuing planet must have a matching report.
    const old = before.planets[planet.id];
    if (old) {
      const expected = { ...old.buildings };
      for (const r of state.inbox.slice(before.inbox.length)) {
        if (!('planetId' in r) || r.planetId !== planet.id) continue;
        if (r.kind === 'buildComplete') expected[r.building] = r.level;
        if (r.kind === 'battle' && r.collateral) {
          expect(r.outcome).toBe('attacker');
          expect(r.defender.owner).toBe('player');
          expect(difficultyOf(state, content).collateralMaxPercent).toBeGreaterThan(0);
          const { building, level } = r.collateral;
          expect(content.buildingsById[building]?.category).toBe('economy');
          expect(expected[building]).toBe(level + 1);
          expected[building] = level;
        }
      }
      expect(planet.buildings).toEqual(expected);
    }
    const econ = planetEconomy(state, planet, content);
    // A queued field-adding building may go past full: it gives back more than it uses.
    const adders = planet.queue.filter((q) =>
      content.buildingsById[q.building]?.effects.some((e) => e.type === 'fields'),
    ).length;
    expect(econ.fieldsUsed - adders).toBeLessThanOrEqual(econ.fieldsTotal);
    // Whatever the planet pays next has its alarm set, no later than the stock covers it.
    const next = planet.occupation ? undefined : nextToPay(state, planet, content);
    const due = next ? affordableAt(planet, next.cost, state.time) : null;
    if (due !== null) {
      const alarm = state.events.find(
        (e) => e.kind === 'queueAffordable' && e.planetId === planet.id,
      );
      expect(alarm, `payment alarm on ${planet.id}`).toBeDefined();
      expect(alarm?.time ?? Infinity).toBeLessThanOrEqual(due);
    }
  }
  for (const planet of Object.values(state.planets)) {
    if (planet.homeworld) expect(planet.occupation).toBeNull();
    if (planet.occupation) {
      expect(planet.ships).toEqual({});
      expect(planet.defences).toEqual({});
      expect(planet.queue).toEqual([]);
      if (before.planets[planet.id]?.occupation)
        expect(planet.buildings).toEqual(before.planets[planet.id]?.buildings);
    }
  }
  for (const f of Object.values(state.fleets)) {
    for (const n of Object.values(f.ships)) expect(Number.isInteger(n) && n > 0).toBe(true);
  }
  for (const [id, level] of Object.entries(before.research.levels)) {
    expect(state.research.levels[id]).toBeGreaterThanOrEqual(level);
  }
}

function run(input: { seed: number; difficulty: string; steps: Step[] }): GameState {
  let state = midGameCached(input.seed, input.difficulty);
  for (const s of input.steps) {
    const before = state;
    if (s.kind === 'wait') {
      state = advance(state, state.time + s.seconds, content);
    } else {
      const command = toCommand(state, s);
      if (command) {
        const result = applyCommand(state, command, content);
        if (result.ok) state = result.state;
      }
    }
    deepFreeze(state);
    checkInvariants(before, state);
  }
  return state;
}

describe('empire properties', { timeout: 15_000 }, () => {
  it('the same seed and commands give the same state, with every invariant holding', () => {
    fc.assert(
      fc.property(script, (input) => {
        expect(run(input)).toStrictEqual(run(input));
      }),
      { numRuns: 60 },
    );
  });

  it('advance(advance(s, t1), t2) equals advance(s, t2), across battles and raids', () => {
    fc.assert(
      fc.property(script, fc.nat(6 * 86_400), fc.nat(6 * 86_400), (input, a, b) => {
        const s = run(input);
        const t1 = s.time + a;
        const t2 = t1 + b;
        const direct = advance(s, t2, content);
        expect(advance(advance(s, t1, content), t2, content)).toStrictEqual(direct);
        checkInvariants(s, direct);
      }),
      { numRuns: 60 },
    );
  });

  it('the forecast is exactly what happens, and a save round-trips', () => {
    fc.assert(
      fc.property(script, (input) => {
        const s = run(input);
        const later = advance(s, s.time + 4 * 86_400, content);
        expect(forecast(s, 4 * 86_400, content).map((i) => i.report)).toStrictEqual(
          later.inbox.slice(s.inbox.length),
        );
        expect(JSON.parse(JSON.stringify(later))).toStrictEqual(later);
      }),
      { numRuns: 40 },
    );
  });
});
