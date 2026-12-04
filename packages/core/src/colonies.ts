import { RESOURCES, type Content } from '@slow-matter/content';
import { recompute } from './economy';
import { floorToNumber, product } from './fraction';
import { houseColonyAt, mapSlot, planetAt } from './map';
import { coloniesAllowed } from './modifiers';
import { charterHouse, logOnce, sendOnce } from './letters';
import { storyBeat } from './story';
import { empireDayValue } from './pirates';
import { randomUint32 } from './rng';
import type {
  Coordinates,
  EventOf,
  Fleet,
  GameState,
  GameTime,
  Planet,
  ResourceAmounts,
  Stock,
} from './state';
import { seatOf } from './state';
import { addCounts, subtractCounts } from './units';

/** Colonisation, GAME_DESIGN.md sections 4 and 10. */

export interface PlanetSite extends Coordinates {
  fields: number;
  trait: string | null;
}

/** A planet with the start buildings and an empty stock. The caller recomputes it. */
export function makePlanet(
  id: string,
  site: PlanetSite,
  homeworld: boolean,
  time: GameTime,
  content: Content,
  stock: ResourceAmounts = { metal: 0, crystal: 0, fuel: 0 },
  nameKey: string | null = null,
): Planet {
  const s = (amount: number): Stock => ({ amount, since: time, ratePerHour: 0, capacity: 0 });
  return {
    id,
    homeworld,
    name: null,
    nameKey,
    system: site.system,
    slot: site.slot,
    fields: site.fields,
    trait: site.trait,
    buildings: { ...content.economy.startBuildings },
    stocks: { metal: s(stock.metal), crystal: s(stock.crystal), fuel: s(stock.fuel) },
    queue: [],
    ships: {},
    defences: {},
    shipyard: [],
    fusionThrottle: null,
    wellFuel: { perHour: 0, since: time, total: 0 },
    mercenaries: [],
    foundedAt: time,
    exposedSince: null,
    occupation: null,
  };
}

/** Colonies, without the two seats: those never count toward the limit (CAMPAIGN.md section 9). */
export function colonyCount(state: GameState): number {
  return Object.values(state.planets).filter((p) => !p.homeworld && seatOf(p.nameKey) === null)
    .length;
}

/** An Occupy at a house holding that would count as a colony: every holding but the seats. */
function takesColonyPlace(state: GameState, target: { system: number; slot: number }): boolean {
  const colony = houseColonyAt(state, target);
  return colony !== undefined && seatOf(colony.nameKey) === null;
}

/** Colonies plus colony fleets on their way, so two ships cannot claim the last place. */
export function coloniesPlanned(state: GameState): number {
  return (
    colonyCount(state) +
    Object.values(state.fleets).filter(
      (f) =>
        f.phase === 'outbound' &&
        (f.mission === 'colonise' || (f.mission === 'occupy' && takesColonyPlace(state, f.target))),
    ).length
  );
}

/**
 * The next default colony name: the list from content in an order set by the seed. When the list
 * runs out, colonies are known by their coordinates (null). Mutates the counter.
 */
export function nextColonyNameKey(draft: GameState, content: Content): string | null {
  const names = content.planets.colonyNames;
  const order = names
    .map((n, i) => ({ n, key: randomUint32(draft.seed, 'colonyNames', i) }))
    .sort((a, b) => a.key - b.key || a.n.localeCompare(b.n));
  const pickedName = order[draft.nextColonyName]?.n;
  draft.nextColonyName += 1;
  return pickedName === undefined ? null : `colonyName.${pickedName}`;
}

/** Planet ids are p1, p2, ... in founding order. */
export function nextPlanetId(state: GameState): string {
  const used = Object.keys(state.planets).map((id) => Number(id.slice(1)));
  return `p${String(Math.max(0, ...used) + 1)}`;
}

/** The Ruins trait: a one-time find worth part of a day of empire production, split by value. */
export function ruinsFind(
  state: GameState,
  content: Content,
  days = content.traders.ruinsFindDays,
): ResourceAmounts {
  const tr = content.traders;
  const value = floorToNumber(product(empireDayValue(state, content), days));
  const w = content.economy.valueWeights;
  const out = { metal: 0, crystal: 0, fuel: 0 };
  for (const r of RESOURCES) {
    out[r] = floorToNumber(product(value, tr.ruinsFindSplit[r], { num: w[r].den, den: w[r].num }));
  }
  return out;
}

/**
 * A colony fleet arrives. If the planet is free and the colony limit allows, one Colony Ship is
 * consumed, the colony is founded with the fleet's cargo, and the rest of the fleet stays there.
 * Returns false if the fleet must turn back.
 */
export function coloniseArrives(
  draft: GameState,
  fleet: Fleet,
  _event: EventOf<'fleetArrive'>,
  content: Content,
): boolean {
  const site = mapSlot(draft, content, fleet.target);
  const report = { id: `r${String(draft.nextId++)}`, time: draft.time };
  if (
    site.kind !== 'planet' ||
    planetAt(draft, fleet.target) ||
    houseColonyAt(draft, fleet.target)
  ) {
    draft.inbox.push({
      ...report,
      kind: 'coloniseFailed',
      target: { ...fleet.target },
      reason: 'occupied',
    });
    return false;
  }
  // This fleet already counts among the planned colonies.
  if (coloniesPlanned(draft) > coloniesAllowed(draft, content)) {
    draft.inbox.push({
      ...report,
      kind: 'coloniseFailed',
      target: { ...fleet.target },
      reason: 'colonyLimit',
    });
    return false;
  }
  const find =
    site.trait === 'ruins'
      ? ruinsFind(draft, content)
      : site.trait === 'lapsedWorks'
        ? ruinsFind(draft, content, content.traders.lapsedFindDays)
        : { metal: 0, crystal: 0, fuel: 0 };
  // The Colony Ship is broken down on landing: part of what it cost becomes the colony's first stock.
  const shipCost = content.shipsById.colonyShip?.cost ?? { metal: 0, crystal: 0, fuel: 0 };
  const landed = { metal: 0, crystal: 0, fuel: 0 };
  for (const r of RESOURCES)
    landed[r] = floorToNumber(product(shipCost[r], content.planets.colonyShipSalvage));
  const stock = { metal: 0, crystal: 0, fuel: 0 };
  for (const r of RESOURCES) stock[r] = fleet.cargo[r] + find[r] + landed[r];
  const planet = makePlanet(
    nextPlanetId(draft),
    { ...fleet.target, fields: site.fields, trait: site.trait },
    false,
    draft.time,
    content,
    stock,
    nextColonyNameKey(draft, content),
  );
  subtractCounts(fleet.ships, { colonyShip: 1 });
  addCounts(planet.ships, fleet.ships);
  draft.planets[planet.id] = planet;
  recompute(draft, planet, content);
  draft.inbox.push({
    ...report,
    kind: 'colonyFounded',
    planetId: planet.id,
    find,
    landed,
    cargo: { ...fleet.cargo },
  });
  sendOnce(draft, content, 'firstColony', charterHouse(content), 'firstColony', {
    planetId: planet.id,
  });
  logOnce(draft, content, 'firstColony', { planetId: planet.id });
  if (site.trait === 'lapsedWorks') logOnce(draft, content, 'lapsedWorks', { planetId: planet.id });
  if (site.trait === 'ruins') {
    logOnce(draft, content, 'ruins', { planetId: planet.id });
    // The Factor guesses, and is wrong once, in public (S11).
    storyBeat(draft, content, 'factorOldWorks', { planetId: planet.id });
  }
  return true;
}
