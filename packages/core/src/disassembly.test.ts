import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand, nextLevel } from './commands';
import { disassemblyPlan } from './disassembly';
import { planetEconomy, resourcesAt } from './economy';
import { decodeSave, encodeSave } from './save';
import { content, deepFreeze, home, must, peaceful, queue, withBuildings } from './testing';
import { researchOutcome } from './views';

const remove = (building: string, level = 1) =>
  ({ type: 'disassembleBuilding', planetId: 'p1', building, level }) as const;

describe('building disassembly', () => {
  it.each([0, 1, 2, 3, 4, 5, 6])(
    'charges first and recovers at Salvage Engineering %i',
    (level) => {
      const s = peaceful(
        withBuildings({ fuelTank: 1 }, 1000, { research: { salvageTechniques: level } }),
      );
      const rate = Math.min(25, level * 5);
      const plan = disassemblyPlan(s, home(s), 'fuelTank', content);
      expect(plan).toMatchObject({
        fee: { metal: 35, crystal: 25, fuel: 7 },
        recoveryPercent: rate,
        recovery: { metal: rate * 7, crystal: rate * 5, fuel: Math.floor(rate * 1.5) },
        blocker: null,
      });
      expect(researchOutcome(s, 'salvageTechniques', content)).toContainEqual(
        expect.objectContaining({
          type: 'disassemblyRecovery',
          now: rate,
          next: Math.min(25, rate + 5),
        }),
      );
      const result = must(deepFreeze(s), remove('fuelTank'));
      expect(resourcesAt(home(result), result.time)).toEqual({
        metal: 965 + 7 * rate,
        crystal: 975 + 5 * rate,
        fuel: 993 + Math.floor(1.5 * rate),
      });
      expect(home(result).buildings.fuelTank).toBe(0);
      expect(home(result).stocks.fuel.capacity).toBe(10000);
      expect(nextLevel(home(result), 'fuelTank')).toBe(1);
      expect(applyCommand(result, remove('fuelTank'), content)).toMatchObject({
        error: 'buildingLevelChanged',
      });
    },
  );

  it('only charges for the top level, settles prior production, frees a field and survives reload', () => {
    const s = advance(
      peaceful(withBuildings({ metalMine: 2, solarArray: 4 }, 1000)),
      3600,
      content,
    );
    const p = home(s);
    const before = planetEconomy(s, p, content);
    const stock = resourcesAt(p, s.time);
    expect(applyCommand(s, remove('metalMine'), content)).toMatchObject({
      error: 'buildingLevelChanged',
    });
    const result = must(s, remove('metalMine', 2));
    const after = planetEconomy(result, home(result), content);
    expect(after.fieldsUsed).toBe(before.fieldsUsed - 1);
    expect(after.ratePerHour.metal).toBeLessThan(before.ratePerHour.metal);
    expect(resourcesAt(home(result), result.time)).toEqual({
      ...stock,
      metal: stock.metal - 13,
      crystal: stock.crystal - 4,
    });
    const save = encodeSave({ format: 'slow-matter-save', state: result });
    expect(home(decodeSave(save).state).buildings.metalMine).toBe(1);
  });

  it('requires the full upfront fee even when salvage would cover it', () => {
    const s = withBuildings({ fuelTank: 1 }, 34, { research: { salvageTechniques: 5 } });
    expect(applyCommand(s, remove('fuelTank'), content)).toMatchObject({
      error: 'insufficientResources',
    });
    expect(home(s).buildings.fuelTank).toBe(1);
  });

  it('respects upgrades, dependent buildings and queued construction', () => {
    const s = withBuildings({ assemblyWorks: 2 });
    const cmd = remove('assemblyWorks', 2);
    expect(applyCommand(queue(s, 'assemblyWorks'), cmd, content)).toMatchObject({
      error: 'upgradeQueued',
    });
    expect(applyCommand(queue(s, 'shipyard'), cmd, content)).toMatchObject({
      error: 'buildingRequired',
    });
    expect(
      applyCommand(withBuildings({ assemblyWorks: 2, shipyard: 1 }), cmd, content),
    ).toMatchObject({ error: 'buildingRequired' });
  });

  it('protects requirements of local research and ship orders', () => {
    let s = withBuildings({ researchLab: 1, shipyard: 1 }, 10000, { research: { keelCutting: 1 } });
    s = must(s, { type: 'queueResearch', planetId: 'p1', research: 'energySystems' });
    s = must(s, { type: 'orderUnits', planetId: 'p1', unit: 'interceptor', count: 1 });
    for (const id of ['researchLab', 'shipyard'])
      expect(applyCommand(s, remove(id), content)).toMatchObject({ error: 'buildingRequired' });
  });

  it('preserves starter infrastructure, reserved fields and occupied queue slots', () => {
    let s = withBuildings({ terraformer: 1, anchorStation: 2 });
    home(s).fields = 2;
    expect(applyCommand(s, remove('terraformer'), content).ok).toBe(true);
    s = queue(s, 'metalMine');
    expect(applyCommand(s, remove('terraformer'), content)).toMatchObject({ error: 'fieldsInUse' });
    expect(applyCommand(withBuildings({}), remove('anchorStation'), content)).toMatchObject({
      error: 'startingBuilding',
    });
    home(s).fields = 100;
    while (home(s).queue.length < 11) s = queue(s, 'metalMine');
    expect(applyCommand(s, remove('anchorStation', 2), content)).toMatchObject({
      error: 'queueSlotsInUse',
    });
  });

  it('uses recovered materials for the next waiting order exactly once', () => {
    const s = queue(
      peaceful(withBuildings({ metalDepot: 1 }, 100, { research: { salvageTechniques: 5 } })),
      'metalMine',
    );
    expect(home(s).queue[0]?.paid).toBe(false);
    const result = must(s, remove('metalDepot'));
    expect(home(result).queue[0]?.paid).toBe(true);
    expect(home(result).stocks.metal.amount).toBe(55);
    expect(result.events.filter((e) => e.kind === 'buildComplete')).toHaveLength(1);
  });

  it('warns about the stored charge lost when removing an Accumulator', () => {
    const s = advance(
      peaceful(withBuildings({ solarArray: 10, accumulator: 1 })),
      48 * 3600,
      content,
    );
    expect(disassemblyPlan(s, home(s), 'accumulator', content)?.chargeLost).toBe(1300);
    expect(home(must(s, remove('accumulator'))).energyStore).toBeUndefined();
  });
});
