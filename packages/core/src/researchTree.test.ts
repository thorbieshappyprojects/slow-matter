import { describe, expect, it } from 'vitest';
import { decodeSave } from './save';
import { newGame } from './newGame';
import { orderBlocker } from './shipyard';
import { cloneState } from './clone';
import type { GameState } from './state';
import { content, home } from './testing';

/** Ship research requirements before wave 3 (STORY_PLAN.md 7.2, "Equals today"). */
const OLD: Record<string, Record<string, number>> = {
  interceptor: { shallowDrive: 1 },
  probe: { shallowDrive: 2, sensors: 2 },
  courier: { shallowDrive: 2 },
  freighter: { shallowDrive: 3 },
  colonyShip: { deepDrive: 2, anchorTheory: 1 },
  salvager: { shallowDrive: 4, salvageTechniques: 1 },
  striker: { deepDrive: 2, hullCapacity: 2 },
  cruiser: { deepDrive: 4, heatProjection: 2 },
  garrisonShip: { deepDrive: 4, hullCapacity: 4 },
  battleship: { abyssalDrive: 2 },
  siegeShip: { deepDrive: 6, heatProjection: 5 },
  lancer: { abyssalDrive: 4, heatProjection: 6 },
  dreadnought: { abyssalDrive: 5, hullCapacity: 6 },
  flagship: { abyssalDrive: 7 },
};

/** A schema 18 save with these research levels, the homeworld fully built, loaded through the migration. */
function migrated(levels: Record<string, number>): GameState {
  const state = cloneState(newGame(7, content));
  state.research.levels = { ...levels };
  const p = home(state);
  p.buildings = { ...p.buildings, shipyard: 12, nanoforge: 1, researchLab: 10 };
  const raw = JSON.parse(JSON.stringify(state)) as Record<string, unknown>;
  raw.schemaVersion = 18;
  return decodeSave(JSON.stringify({ format: 'slow-matter-save', state: raw }), content).state;
}

describe('the research tree migration (schema 18 to 19)', () => {
  const combos: Record<string, number>[] = [
    {},
    { shallowDrive: 1 },
    { shallowDrive: 2, sensors: 2 },
    { shallowDrive: 3 },
    { shallowDrive: 4, salvageTechniques: 1, deepDrive: 2, anchorTheory: 1, hullCapacity: 2 },
    { deepDrive: 4, heatProjection: 2, hullCapacity: 4 },
    { deepDrive: 6, heatProjection: 5, abyssalDrive: 2 },
    { abyssalDrive: 4, heatProjection: 6, hullCapacity: 6 },
    { abyssalDrive: 5, hullCapacity: 6 },
    { abyssalDrive: 7, cargoEngineering: 3, cryogenics: 5 },
  ];

  it('keeps every hull a save could order, and drops the old fields', () => {
    for (const levels of combos) {
      const s = migrated(levels);
      for (const [unit, req] of Object.entries(OLD)) {
        const could = Object.entries(req).every(([r, l]) => (levels[r] ?? 0) >= l);
        if (could)
          expect(
            orderBlocker(s, home(s), unit, 1, content),
            `${unit} ${JSON.stringify(levels)}`,
          ).not.toBe('requirementsNotMet');
      }
      for (const old of [
        'shallowDrive',
        'deepDrive',
        'abyssalDrive',
        'cargoEngineering',
        'cryogenics',
      ])
        expect(s.research.levels[old]).toBeUndefined();
      expect(s.research.levels.keelCutting).toBeGreaterThanOrEqual(1);
    }
  });

  it('sets Depth so that no ship flies slower, and Trim to the higher of the two fields', () => {
    const s = migrated({ abyssalDrive: 5, shallowDrive: 4, cargoEngineering: 2, cryogenics: 4 });
    // Abyssal 5 was +150%; Depth at +25% per level needs 6.
    expect(s.research.levels.depth).toBe(6);
    expect(s.research.levels.trim).toBe(4);
  });

  it('refunds queued research in a removed field in full', () => {
    const state = cloneState(newGame(7, content));
    const p = home(state);
    const before = p.stocks.metal.amount;
    state.research.queue.push({
      id: 's900',
      research: 'deepDrive',
      level: 1,
      cost: { metal: 2000, crystal: 4000, fuel: 500 },
      planetId: p.id,
      paid: true,
      startedAt: null,
      endsAt: null,
    });
    const raw = JSON.parse(JSON.stringify(state)) as Record<string, unknown>;
    raw.schemaVersion = 18;
    const s = decodeSave(JSON.stringify({ format: 'slow-matter-save', state: raw }), content).state;
    expect(s.research.queue).toHaveLength(0);
    expect(home(s).stocks.metal.amount).toBeGreaterThanOrEqual(before + 2000);
  });

  it('gives a new game the kit licence: the first Cradle Hall level builds an Interceptor', () => {
    const s = cloneState(newGame(7, content));
    expect(s.research.levels.keelCutting).toBe(1);
    home(s).buildings.shipyard = 1;
    expect(orderBlocker(s, home(s), 'interceptor', 1, content)).not.toBe('requirementsNotMet');
  });
});
