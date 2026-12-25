import { RESOURCES, type Content, type ResourceId } from '@slow-matter/content';
import { accountOf, houseSells, readAccount, settleNotes } from './account';
import { cloneState } from './clone';
import { fail, type CommandResult } from './errors';
import { floorToNumber, product } from './fraction';
import type { Coordinates, Fleet, GameState, ResourceAmounts, UnitCounts } from './state';
import { cargoCapacity } from './travel';
import { addCounts, cleanCounts, valueOf } from './units';

/**
 * Markets for notes (GAME_DESIGN.md section 3, 2.1 wave 3). Imports are bought at Registry and
 * ships from the Quench yards at Forge. Both are paid at once and wait where they were bought,
 * until a Collect mission carries them home: the imports in its hold, the ships beside it. A
 * round trip through the market always loses: imports cost more than an export pays.
 */

const zero = (): ResourceAmounts => ({ metal: 0, crystal: 0, fuel: 0 });

export function waitingOf(state: GameState): { imports: ResourceAmounts; ships: UnitCounts } {
  return state.account.waiting ?? { imports: zero(), ships: {} };
}

function waitingDraft(draft: GameState): { imports: ResourceAmounts; ships: UnitCounts } {
  const account = accountOf(draft);
  account.waiting ??= { imports: zero(), ships: {} };
  return account.waiting;
}

/** Where the exit is: imports wait there. */
export function exitAt(content: Content): Coordinates {
  return { system: content.planets.exitSystem, slot: 1 };
}

/** Where Forge is, held by Quench or anyone: Quench ships wait there. */
export function forgeAt(state: GameState): Coordinates | null {
  const colony = Object.values(state.houses.colonies).find(
    (c) => c.nameKey === 'houseColony.forge',
  );
  if (colony) return { system: colony.system, slot: colony.slot };
  const planet = Object.values(state.planets).find((p) => p.nameKey === 'houseColony.forge');
  return planet ? { system: planet.system, slot: planet.slot } : null;
}

/** What an import of `amount` costs, in notes. */
export function importPrice(resource: ResourceId, amount: number, content: Content): number {
  const w = content.economy.valueWeights[resource];
  return Math.ceil(
    (amount * w.num * content.notes.importShare.num) / (w.den * content.notes.importShare.den),
  );
}

export function buyImport(
  state: GameState,
  resource: ResourceId,
  amount: number,
  content: Content,
): CommandResult {
  if (!RESOURCES.includes(resource)) return fail('invalidCount');
  if (!Number.isInteger(amount) || amount < 1) return fail('invalidCount');
  const price = importPrice(resource, amount, content);
  if (readAccount(state).notes < price) return fail('insufficientNotes');
  const draft = cloneState(state);
  waitingDraft(draft).imports[resource] += amount;
  settleNotes(draft, content, { kind: 'import', notes: -price, party: resource });
  // Imports net against the Fortune: buying and selling back never counts as earning.
  const account = accountOf(draft);
  account.earned = Math.max(0, account.earned - price);
  return { ok: true, state: draft };
}

/** Ships Quench sells: any hull whose research the founder has, whatever their own yards. */
export function quenchSells(state: GameState, unit: string, content: Content): boolean {
  const ship = content.shipsById[unit];
  if (!ship || ship.perEmpire !== undefined || ship.houseOnly) return false;
  const needs = ship.requires.research;
  return Object.entries(needs).every(([id, level]) => (state.research.levels[id] ?? 0) >= level);
}

export function shipPrice(unit: string, count: number, content: Content): number {
  const ship = content.shipsById[unit];
  if (!ship) return 0;
  return floorToNumber(product(valueOf(ship.cost, content) * count, content.notes.shipShare));
}

export function buyShips(
  state: GameState,
  unit: string,
  count: number,
  content: Content,
): CommandResult {
  if (!Number.isInteger(count) || count < 1) return fail('invalidCount');
  if (
    !content.shipsById[unit] ||
    content.shipsById[unit].houseOnly ||
    content.shipsById[unit].perEmpire !== undefined
  )
    return fail('unknownUnit');
  if (!houseSells(state, 'quench') || !forgeAt(state)) return fail('houseClosed');
  if (!quenchSells(state, unit, content)) return fail('requirementsNotMet');
  const price = shipPrice(unit, count, content);
  if (readAccount(state).notes < price) return fail('insufficientNotes');
  const draft = cloneState(state);
  addCounts(waitingDraft(draft).ships, { [unit]: count });
  settleNotes(draft, content, { kind: 'ships', notes: -price, party: 'quench' });
  return { ok: true, state: draft };
}

/** A Collect mission at the exit or at Forge: what waits there comes aboard. Mutates. */
export function collectArrives(draft: GameState, fleet: Fleet, content: Content): void {
  const waiting = waitingDraft(draft);
  const exit = exitAt(content);
  const forge = forgeAt(draft);
  const taken = { cargo: zero(), ships: {} as UnitCounts };
  if (fleet.target.system === exit.system && fleet.target.slot === exit.slot) {
    let room =
      cargoCapacity(draft, content, fleet.ships) -
      fleet.cargo.metal -
      fleet.cargo.crystal -
      fleet.cargo.fuel;
    for (const r of RESOURCES) {
      const n = Math.max(0, Math.min(room, waiting.imports[r]));
      waiting.imports[r] -= n;
      fleet.cargo[r] += n;
      taken.cargo[r] = n;
      room -= n;
    }
  }
  if (
    forge &&
    fleet.target.system === forge.system &&
    fleet.target.slot === forge.slot &&
    houseSells(draft, 'quench')
  ) {
    taken.ships = cleanCounts(waiting.ships);
    addCounts(fleet.ships, taken.ships);
    waiting.ships = {};
  }
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'collected',
    target: { ...fleet.target },
    cargo: taken.cargo,
    ships: taken.ships,
  });
}

/** Whether something waits at this place for a Collect mission. */
export function somethingWaits(state: GameState, at: Coordinates, content: Content): boolean {
  const waiting = waitingOf(state);
  const exit = exitAt(content);
  if (at.system === exit.system && at.slot === exit.slot)
    return RESOURCES.some((r) => waiting.imports[r] > 0);
  const forge = forgeAt(state);
  if (forge && at.system === forge.system && at.slot === forge.slot)
    return Object.values(waiting.ships).some((n) => n > 0);
  return false;
}
