import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { RESOURCES } from '@slow-matter/content';
import { advance } from './advance';
import { applyCommand, type Command } from './commands';
import { newGame } from './newGame';
import { planetEconomy, resourcesAt } from './economy';
import { randomUint32 } from './rng';
import { content, deepFreeze } from './testing';
import type { GameState } from './state';

/**
 * Property tests for ARCHITECTURE.md section 8 (determinism) and the economy invariants:
 * resources never go negative, events are never in the past, and a save survives a round trip.
 */

const BUILDINGS = [
  'solarArray',
  'metalMine',
  'crystalMine',
  'fuelRefinery',
  'assemblyWorks',
  'metalDepot',
  'researchLab',
];

type Step =
  | { kind: 'wait'; seconds: number }
  | { kind: 'queue'; building: string }
  | { kind: 'cancel'; index: number }
  | { kind: 'pause' }
  | { kind: 'unpause' };

const step: fc.Arbitrary<Step> = fc.oneof(
  {
    weight: 4,
    arbitrary: fc.record({
      kind: fc.constant('wait' as const),
      seconds: fc.integer({ min: 0, max: 8 * 3600 }),
    }),
  },
  {
    weight: 4,
    arbitrary: fc.record({
      kind: fc.constant('queue' as const),
      building: fc.constantFrom(...BUILDINGS),
    }),
  },
  { weight: 1, arbitrary: fc.record({ kind: fc.constant('cancel' as const), index: fc.nat(6) }) },
  { weight: 1, arbitrary: fc.constant({ kind: 'pause' as const }) },
  { weight: 1, arbitrary: fc.constant({ kind: 'unpause' as const }) },
);

const script = fc.record({
  seed: fc.integer({ min: 0, max: 2 ** 31 }),
  difficulty: fc.constantFrom('calm', 'standard', 'hard', 'brutal'),
  gameSpeed: fc.constantFrom('x0.5', 'x1', 'x2', 'x4'),
  steps: fc.array(step, { maxLength: 40 }),
});

function toCommand(state: GameState, s: Step): Command | null {
  switch (s.kind) {
    case 'queue':
      return { type: 'queueBuilding', planetId: 'p1', building: s.building };
    case 'cancel': {
      const q = state.planets.p1?.queue ?? [];
      const item = q[s.index % Math.max(1, q.length)];
      return item ? { type: 'cancelBuilding', planetId: 'p1', itemId: item.id } : null;
    }
    case 'pause':
    case 'unpause':
      return { type: s.kind };
    case 'wait':
      return null;
  }
}

/** Runs a script, checking invariants after every step. Inputs are frozen, so any mutation throws. */
function run(input: {
  seed: number;
  difficulty: string;
  gameSpeed: string;
  steps: Step[];
}): GameState {
  let state = deepFreeze(newGame(input.seed, content, input));
  for (const s of input.steps) {
    const before = state;
    if (s.kind === 'wait') {
      // While paused the app does not move game time; advance is a no-op either way.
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

function checkInvariants(before: GameState, state: GameState): void {
  expect(state.time).toBeGreaterThanOrEqual(before.time);
  for (const [i, e] of state.events.entries()) {
    expect(e.time).toBeGreaterThanOrEqual(state.time);
    const next = state.events[i + 1];
    if (next) expect(next.time > e.time || (next.time === e.time && next.seq > e.seq)).toBe(true);
  }
  for (const planet of Object.values(state.planets)) {
    const amounts = resourcesAt(planet, state.time);
    for (const r of RESOURCES) {
      expect(amounts[r]).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(amounts[r])).toBe(true);
    }
    const econ = planetEconomy(state, planet, content);
    expect(econ.fieldsUsed).toBeLessThanOrEqual(econ.fieldsTotal);
    expect(planet.queue.length).toBeLessThanOrEqual(econ.queueSlots);

    // The head of a non-empty queue is under construction with one matching event, or it is
    // unpaid and waits because the stock does not cover it yet.
    const [head, ...rest] = planet.queue;
    const own = state.events.filter((e) => e.kind === 'buildComplete' && e.planetId === planet.id);
    if (head && head.startedAt !== null) {
      expect(head.paid).toBe(true);
      expect(own).toEqual([expect.objectContaining({ itemId: head.id, time: head.endsAt })]);
    } else {
      expect(own).toEqual([]);
      if (head) {
        expect(head.paid).toBe(false);
        const have = resourcesAt(planet, state.time);
        expect(RESOURCES.some((r) => have[r] < head.cost[r])).toBe(true);
      }
    }
    for (const item of rest) expect(item.startedAt).toBeNull();

    const old = before.planets[planet.id];
    for (const [b, level] of Object.entries(old?.buildings ?? {})) {
      expect(planet.buildings[b]).toBeGreaterThanOrEqual(level);
    }
  }
}

describe('determinism', () => {
  it('the same seed and commands give the same state', () => {
    fc.assert(
      fc.property(script, (input) => {
        expect(run(input)).toStrictEqual(run(input));
      }),
    );
  });

  it('advance(advance(s, t1), t2) equals advance(s, t2)', () => {
    fc.assert(
      fc.property(script, fc.nat(3 * 24 * 3600), fc.nat(3 * 24 * 3600), (input, a, b) => {
        const s = run(input);
        const t1 = s.time + a;
        const t2 = t1 + b;
        expect(advance(advance(s, t1, content), t2, content)).toStrictEqual(
          advance(s, t2, content),
        );
      }),
    );
  });

  it('a save survives a JSON round trip unchanged', () => {
    fc.assert(
      fc.property(script, (input) => {
        const s = run(input);
        expect(JSON.parse(JSON.stringify(s))).toStrictEqual(s);
      }),
    );
  });

  it('random streams are independent and stable', () => {
    expect(randomUint32(1, 'map', 0)).toBe(randomUint32(1, 'map', 0));
    const values = new Set([
      randomUint32(1, 'map', 0),
      randomUint32(1, 'map', 1),
      randomUint32(1, 'combat', 0),
      randomUint32(2, 'map', 0),
    ]);
    expect(values.size).toBe(4);
  });
});
