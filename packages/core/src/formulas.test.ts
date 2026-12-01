import { describe, expect, it } from 'vitest';
import { buildSeconds, levelCost, planetEconomy } from './economy';
import { advance } from './advance';
import { newGame } from './newGame';
import { content, home, withBuildings } from './testing';

/** Reference values from docs/GAME_DESIGN.md section 5, "Reference curve: mines", and section 3. */
describe('formulas match GAME_DESIGN.md', () => {
  it.each([
    ['metalMine', 1, 80, 20],
    ['metalMine', 5, 265, 66],
    ['metalMine', 10, 1191, 297],
    ['metalMine', 15, 5342, 1335],
    ['crystalMine', 1, 60, 35],
    ['crystalMine', 5, 230, 134],
    ['crystalMine', 10, 1239, 723],
    ['crystalMine', 15, 6667, 3889],
    ['fuelRefinery', 5, 830, 298],
    ['fuelRefinery', 10, 3723, 1340],
  ])('%s level %i costs %i / %i', (building, level, metal, crystal) => {
    expect(levelCost(content, building, level)).toMatchObject({ metal, crystal });
  });

  const base = { metal: 40, crystal: 20, fuel: 10 };
  it.each([
    [1, 66, 41, 24, 30],
    [5, 483, 305, 177, 225],
    [10, 1556, 985, 570, 726],
    [15, 3759, 2381, 1378, 1754],
    [20, 8072, 5112, 2960, 3767],
    [25, 16252, 10292, 5959, 7584],
    [30, 31408, 19892, 11516, 14657],
  ])(
    'level %i produces %i metal, %i crystal, %i fuel, %i energy',
    (level, metal, crystal, fuel, energy) => {
      const mines = { metalMine: level, crystalMine: level, fuelRefinery: level };
      // A large array so production is not limited by energy.
      const state = withBuildings({ ...mines, solarArray: 60 });
      const econ = planetEconomy(state, home(state), content);
      expect(econ.ratePerHour.metal - base.metal).toBe(metal);
      expect(econ.ratePerHour.crystal - base.crystal).toBe(crystal);
      expect(econ.ratePerHour.fuel - base.fuel).toBe(fuel);
      const solarOnly = withBuildings({ solarArray: level });
      expect(planetEconomy(solarOnly, home(solarOnly), content).energySupply).toBe(energy);
    },
  );

  it.each([
    [0, 10_000, 0],
    [2, 32_400, 10_240],
    [4, 104_976, 26_214],
    [6, 340_122, 67_108],
  ])('depot and vault level %i: capacity %i, vault protects %i', (level, capacity, vault) => {
    const state = withBuildings({ metalDepot: level, coldVault: level });
    const econ = planetEconomy(state, home(state), content);
    expect(econ.capacity.metal).toBe(capacity);
    // Standard protects 10% of depot capacity on top of the vault.
    expect(econ.protected.metal).toBe(vault + Math.floor(capacity / 10));
  });

  it.each([
    [1, 0, 72],
    [5, 0, 238],
    [10, 3, 267],
    [15, 5, 801],
  ])('metal mine level %i with Assembly Works %i takes %i s', (level, assembly, seconds) => {
    const state = withBuildings({ assemblyWorks: assembly });
    expect(buildSeconds(state, home(state), levelCost(content, 'metalMine', level), content)).toBe(
      seconds,
    );
  });

  it('build time has a 5 second floor', () => {
    const state = withBuildings({ assemblyWorks: 20 });
    expect(buildSeconds(state, home(state), levelCost(content, 'metalMine', 1), content)).toBe(5);
  });

  it('Nanoforge halves build time per level', () => {
    const cost = { metal: 100_000, crystal: 0, fuel: 0 };
    const a = withBuildings({ nanoforge: 0 });
    const b = withBuildings({ nanoforge: 2 });
    expect(buildSeconds(a, home(a), cost, content)).toBe(72_000);
    expect(buildSeconds(b, home(b), cost, content)).toBe(18_000);
  });

  it('energy shortage scales mines and refinery by supply / demand, never base income', () => {
    // Demand 13 + 13 + 26 = 52, supply 30.
    const state = withBuildings({ solarArray: 1, metalMine: 1, crystalMine: 1, fuelRefinery: 1 });
    const econ = planetEconomy(state, home(state), content);
    expect([econ.energySupply, econ.energyDemand]).toEqual([30, 52]);
    expect(econ.ratePerHour).toEqual({
      metal: 40 + Math.floor((66 * 30) / 52),
      crystal: 20 + Math.floor((41 * 30) / 52),
      fuel: 10 + Math.floor((24 * 30) / 52),
    });
  });

  it('difficulty scales mines but not base income; game speed scales both and divides build time', () => {
    const calm = withBuildings({ solarArray: 10, metalMine: 10 }, 0, { difficulty: 'calm' });
    expect(planetEconomy(calm, home(calm), content).ratePerHour.metal).toBe(40 + 1945);
    const fast = withBuildings({ solarArray: 10, metalMine: 10 }, 0, { gameSpeed: 'x2' });
    expect(planetEconomy(fast, home(fast), content).ratePerHour.metal).toBe(80 + 3112);
    expect(buildSeconds(fast, home(fast), levelCost(content, 'metalMine', 1), content)).toBe(36);
    const brutal = withBuildings({}, 0, { difficulty: 'brutal' });
    expect(buildSeconds(brutal, home(brutal), levelCost(content, 'metalMine', 1), content)).toBe(
      82,
    );
  });
});

describe('energy shortage and history', () => {
  it('reports the potential output and the share energy allows', () => {
    const s = withBuildings({ metalMine: 10, crystalMine: 10, solarArray: 5 });
    const econ = planetEconomy(s, home(s), content);
    expect(econ.energyDemand).toBeGreaterThan(econ.energySupply);
    expect(econ.energyFactorPermille).toBe(
      Math.floor((econ.energySupply * 1000) / econ.energyDemand),
    );
    expect(econ.potentialPerHour.metal).toBeGreaterThan(econ.ratePerHour.metal);
    const full = withBuildings({ metalMine: 1, solarArray: 5 });
    const fe = planetEconomy(full, home(full), content);
    expect(fe.energyFactorPermille).toBe(1000);
    expect(fe.potentialPerHour).toEqual(fe.ratePerHour);
  });

  it('samples every hour and keeps the most recent week', () => {
    const s = advance(newGame(1, content), 10 * 86_400, content);
    expect(s.history).toHaveLength(content.economy.historySamples);
    expect(s.history.at(-1)?.time).toBe(10 * 86_400);
    const times = s.history.map((h) => h.time);
    expect(times.every((t, i) => i === 0 || t - (times[i - 1] ?? 0) === 3600)).toBe(true);
    expect(s.history.at(-1)?.planets.p1?.stock).toHaveLength(3);
  });
});
