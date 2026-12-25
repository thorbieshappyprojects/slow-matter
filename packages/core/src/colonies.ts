import { RESOURCES, type Content } from '@slow-matter/content';
import { recompute, dayValue, planetEconomy } from './economy';
import { floorToNumber, product } from './fraction';
import { houseColonyAt, mapSlot, planetAt } from './map';
import { coloniesAllowed } from './modifiers';
import { empireDayValue } from './empireValue';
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
    mercenaries: [],
    foundedAt: time,
    occupation: null,
  };
}

/**
 * Outposts that take a place under the limit: not the two seats (CAMPAIGN.md section 9) and not
 * holdings, the House planets kept as taken.
 */
export function colonyCount(state: GameState): number {
  return Object.values(state.planets).filter(
    (p) => !p.homeworld && seatOf(p.nameKey) === null && !p.holding,
  ).length;
}

/** Colonies plus colony fleets on their way, so two ships cannot claim the last place. */
export function coloniesPlanned(state: GameState): number {
  return (
    colonyCount(state) +
    Object.values(state.fleets).filter((f) => f.phase === 'outbound' && f.mission === 'colonise')
      .length
  );
}

/**
 * The next default outpost name: the first unused name of a pool from content, in an order set by
 * the seed. Icy worlds draw from the ice names first. When both run out, outposts are known by
 * their coordinates (null). Mutates the list of names used.
 */
export function nextColonyNameKey(
  draft: GameState,
  content: Content,
  trait: string | null = null,
): string | null {
  const pick = (names: readonly string[], stream: string) =>
    names
      .map((n, i) => ({ n, key: randomUint32(draft.seed, stream, i) }))
      .sort((a, b) => a.key - b.key || a.n.localeCompare(b.n))
      .find(({ n }) => !draft.colonyNamesUsed.includes(n))?.n;
  // Ice names belong to Icy worlds; when they run out, the general pool takes over.
  const name =
    (trait === 'cryogenic' ? pick(content.planets.icyColonyNames, 'icyColonyNames') : undefined) ??
    pick(content.planets.colonyNames, 'colonyNames');
  if (name === undefined) return null;
  draft.colonyNamesUsed = [...draft.colonyNamesUsed, name];
  return `colonyName.${name}`;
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
  daily = empireDayValue(state, content),
): ResourceAmounts {
  const tr = content.traders;
  const value = floorToNumber(product(daily, days));
  const w = content.economy.valueWeights;
  const out = { metal: 0, crystal: 0, fuel: 0 };
  for (const r of RESOURCES) {
    out[r] = floorToNumber(product(value, tr.ruinsFindSplit[r], { num: w[r].den, den: w[r].num }));
  }
  return out;
}

/** At survey time use today's output as an estimate. At landing use the actual day's output. */
export function settlementBenefits(
  draft: GameState,
  target: Coordinates,
  trait: string | null,
  content: Content,
  daily = empireDayValue(draft, content),
) {
  const base =
    trait === 'ruins'
      ? ruinsFind(draft, content, content.traders.ruinsFindDays, daily)
      : trait === 'lapsedWorks'
        ? ruinsFind(draft, content, content.traders.lapsedFindDays, daily)
        : { metal: 0, crystal: 0, fuel: 0 };
  // What the founder chose at this site when a survey found it (wave 9).
  const chose = (choice: string) =>
    draft.campaign.milestones.includes(
      `site:${String(target.system)}:${String(target.slot)}:${choice}`,
    );
  const e = content.events;
  const scale = chose('keepPowered')
    ? { num: e.pumpFindFactor, den: 1 }
    : chose('divert')
      ? e.floodFindShare
      : { num: 1, den: 1 };
  const find = {
    metal: floorToNumber(product(base.metal, scale)),
    crystal: floorToNumber(product(base.crystal, scale)),
    fuel: floorToNumber(product(base.fuel, scale)),
  };
  const veinFields = chose('reopen') ? e.veinFields : 0;
  return { find, veinFields };
}

/** Daily output of a possible outpost under a proposed building plan, at full power. */
export function outpostDailyValue(
  state: GameState,
  site: PlanetSite,
  levels: Record<string, number>,
  content: Content,
): number {
  const planet = makePlanet('preview', site, false, state.time, content);
  Object.assign(planet.buildings, levels);
  return dayValue(planetEconomy(state, planet, content).potentialPerHour, content);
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
  const { find, veinFields } = settlementBenefits(draft, fleet.target, site.trait, content);
  // The Colony Ship is broken down on landing: part of what it cost becomes the colony's first stock.
  const shipCost = content.shipsById.colonyShip?.cost ?? { metal: 0, crystal: 0, fuel: 0 };
  const landed = { metal: 0, crystal: 0, fuel: 0 };
  for (const r of RESOURCES)
    landed[r] = floorToNumber(product(shipCost[r], content.planets.colonyShipSalvage));
  const stock = { metal: 0, crystal: 0, fuel: 0 };
  for (const r of RESOURCES) stock[r] = fleet.cargo[r] + find[r] + landed[r];
  const planet = makePlanet(
    nextPlanetId(draft),
    { ...fleet.target, fields: site.fields + veinFields, trait: site.trait },
    false,
    draft.time,
    content,
    stock,
    nextColonyNameKey(draft, content, site.trait),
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
  return true;
}
