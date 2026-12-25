import { RESOURCES, type Content } from '@slow-matter/content';
import { levelCost, levelOf, planetEconomy, resourcesAt, zeroAmounts } from './economy';
import type { CommandErrorCode } from './errors';
import { floorToNumber, product } from './fraction';
import { disassemblyRecoveryPercent } from './modifiers';
import { researchRequires } from './researchCosts';
import type { GameState, Planet, ResourceAmounts } from './state';
import { yardUse } from './broker';
import { unitOf } from './units';

function share(cost: ResourceAmounts, percent: number): ResourceAmounts {
  const amounts = zeroAmounts();
  for (const r of RESOURCES)
    amounts[r] = floorToNumber(product(cost[r], { num: percent, den: 100 }));
  return amounts;
}

/** Quote one completed level. Both the confirmation and the command use the current planet. */
export function disassemblyPlan(
  state: GameState,
  planet: Planet,
  building: string,
  content: Content,
) {
  const level = levelOf(planet, building);
  if (!Object.hasOwn(content.buildingsById, building) || !level) return null;
  const cost = levelCost(content, building, level);
  const feePercent = content.economy.disassemblyFeePercent;
  const recoveryPercent = disassemblyRecoveryPercent(state, content);
  const fee = share(cost, feePercent);
  const recovery = share(cost, recoveryPercent);
  const before = planetEconomy(state, planet, content);
  const after = planetEconomy(
    state,
    {
      ...planet,
      buildings: { ...planet.buildings, [building]: level - 1 },
    },
    content,
  );
  const freeFields = after.fieldsTotal - after.fieldsUsed;

  function blocker(): CommandErrorCode | null {
    if (
      RESOURCES.some((r) => {
        if (building !== 'shipyard' && after.capacity[r] >= before.capacity[r]) return false;
        const y = yardUse(state, planet, r, content);
        return (
          (y.staged > 0 || y.incoming > 0) &&
          y.staged + Math.max(0, y.free + y.incoming - after.capacity[r]) >
            (building === 'shipyard'
              ? (level - 1) * content.economy.cargoArea.perShipyardLevel
              : y.yard)
        );
      })
    )
      return 'yardSpace';
    if (planet.occupation) return 'planetOccupied';
    if (planet.holding) return 'holdingNoBuild';
    if (level <= (content.economy.startBuildings[building] ?? 0)) return 'startingBuilding';
    if (planet.queue.some((q) => q.building === building)) return 'upgradeQueued';
    if (freeFields < 0 && after.fieldsTotal < before.fieldsTotal) return 'fieldsInUse';
    if (after.queueSlots < before.queueSlots && planet.queue.length > after.queueSlots)
      return 'queueSlotsInUse';

    // Preserve prerequisites for existing buildings and all three local queues.
    if (
      content.buildings.some(
        (b) =>
          (b.requires.buildings[building] ?? 0) >= level &&
          (levelOf(planet, b.id) > 0 || planet.queue.some((q) => q.building === b.id)),
      )
    )
      return 'buildingRequired';
    if (
      planet.shipyard.some(
        (order) => (unitOf(content, order.unit).requires.buildings[building] ?? 0) >= level,
      )
    )
      return 'buildingRequired';
    if (
      after.labLevel < before.labLevel &&
      state.research.queue.some(
        (q) =>
          q.planetId === planet.id &&
          researchRequires(content, q.research, q.level).labLevel > after.labLevel,
      )
    )
      return 'buildingRequired';

    // Recovered materials cannot finance the fee.
    const have = resourcesAt(planet, state.time);
    return RESOURCES.some((r) => have[r] < fee[r]) ? 'insufficientResources' : null;
  }

  return {
    level,
    feePercent,
    fee,
    recoveryPercent,
    recovery,
    freeFields,
    chargeLost: before.energyStored - after.energyStored,
    blocker: blocker(),
  };
}
