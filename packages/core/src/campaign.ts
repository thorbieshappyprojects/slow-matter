import type { Content } from '@slow-matter/content';
import { schedule, unschedule } from './events';
import type { GameState } from './state';

/**
 * The campaign (GAME_DESIGN.md section 11.2d, docs/story wave 7): one aim at a time, and two ways
 * the charter's story ends. Independent Charter: an independent export dispatched while the
 * founder holds Forge and Registry, delivered while both are still held. Forced sale: once a
 * Shipyard has stood, a House holds the last working yard and every other world is held or under
 * a takeover; after a relief window the sale goes through and the founder's orders stop.
 */

const HOUR = 3600;

/** The aims in order; completed ones are skipped (A11, O6). */
export const AIMS = [
  'mineOnline',
  'firstCollection',
  'secondOutpost',
  'ownFreighter',
  'tender',
  'seats',
  'shipment',
] as const;
export type Aim = (typeof AIMS)[number];

function reached(state: GameState, aim: Aim): boolean {
  const home = Object.values(state.planets).find((p) => p.homeworld);
  const m = state.campaign.milestones;
  switch (aim) {
    case 'mineOnline':
      return (home?.buildings.metalMine ?? 0) >= 2;
    case 'firstCollection':
      return state.charter.period >= 1 || state.charter.standing === 'broken';
    case 'secondOutpost':
      return Object.keys(state.planets).length >= 2;
    case 'ownFreighter':
      return m.includes('ownFreighter');
    case 'tender':
      return state.campaign.independentExports > 0 || state.charter.standing === 'broken';
    case 'seats':
      return seatsHeldNow(state);
    case 'shipment':
      return state.campaign.ending?.kind === 'independent';
  }
}

function seatsHeldNow(state: GameState): boolean {
  const names = new Set(
    Object.values(state.planets)
      .filter((p) => !p.occupation)
      .map((p) => p.nameKey),
  );
  return names.has('houseColony.forge') && names.has('houseColony.registry');
}

/** The aim to show now, or null once the story has ended. */
export function currentAim(state: GameState): Aim | null {
  if (state.campaign.ending) return null;
  return AIMS.find((a) => !reached(state, a)) ?? null;
}

/** Marks a milestone once. Mutates. */
export function markMilestone(draft: GameState, id: string): void {
  if (!draft.campaign.milestones.includes(id))
    draft.campaign.milestones = [...draft.campaign.milestones, id];
}

/** The forced sale's two conditions hold: no working yard, and no world free of a House. */
function saleConditions(state: GameState): { holds: boolean; house: string | null } {
  const worlds = Object.values(state.planets);
  const yards = worlds.filter((p) => (p.buildings.shipyard ?? 0) > 0);
  const working = yards.filter((p) => !p.occupation);
  if (!state.campaign.hadShipyard || working.length > 0 || yards.length === 0)
    return { holds: false, house: null };
  const takeovers = new Set(
    Object.values(state.hostiles)
      .filter((h) => h.kind === 'conquest')
      .map((h) => h.target),
  );
  const free = worlds.filter((p) => !p.occupation && !takeovers.has(p.id));
  if (free.length > 0) return { holds: false, house: null };
  const holder = yards.find((p) => p.occupation)?.occupation?.house ?? null;
  return { holds: true, house: holder };
}

/** After every event and command: milestones, the yard flag, and the forced sale. Mutates. */
export function campaignCheck(draft: GameState, content: Content): void {
  const c = draft.campaign;
  if (campaignOver(draft)) return;
  // The claim is registered at the charter world: a rival House holding it ends the story at
  // once. Lambda holding it goes through the forced sale instead, with its relief window.
  const charterWorld = Object.values(draft.planets).find((p) => p.homeworld);
  if (charterWorld?.occupation && charterWorld.occupation.house !== content.houses.charterHouse) {
    const house = charterWorld.occupation.house;
    c.ending = { kind: 'charterWorldLost', at: draft.time, house };
    if (c.saleDueAt !== null) {
      c.saleDueAt = null;
      unschedule(draft, (e) => e.kind === 'forcedSale');
    }
    draft.inbox.push({
      id: `r${String(draft.nextId++)}`,
      time: draft.time,
      kind: 'campaignEnded',
      ending: 'charterWorldLost',
      house,
    });
    return;
  }
  if (
    !c.hadShipyard &&
    Object.values(draft.planets).some((p) => (p.buildings.shipyard ?? 0) > 0 && !p.occupation)
  )
    c.hadShipyard = true;
  const sale = saleConditions(draft);
  if (sale.holds && c.saleDueAt === null) {
    c.saleDueAt = draft.time + content.charter.reliefHours * HOUR;
    schedule(draft, { kind: 'forcedSale', time: c.saleDueAt });
    draft.inbox.push({
      id: `r${String(draft.nextId++)}`,
      time: draft.time,
      kind: 'saleWarning',
      house: sale.house ?? 'lambda',
      at: c.saleDueAt,
    });
  } else if (!sale.holds && c.saleDueAt !== null) {
    c.saleDueAt = null;
    unschedule(draft, (e) => e.kind === 'forcedSale');
    draft.inbox.push({ id: `r${String(draft.nextId++)}`, time: draft.time, kind: 'saleCancelled' });
  }
}

/** The relief window ends: if both conditions still hold, the charter is sold. Mutates. */
export function forcedSale(draft: GameState): void {
  const sale = saleConditions(draft);
  draft.campaign.saleDueAt = null;
  if (!sale.holds) return;
  draft.campaign.ending = { kind: 'forcedSale', at: draft.time, house: sale.house ?? 'lambda' };
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'campaignEnded',
    ending: 'forcedSale',
    house: sale.house ?? 'lambda',
  });
}

/** An independent shipment delivered while both seats are held: the Independent Charter. Mutates. */
export function independenceCheck(draft: GameState, whileHeld: boolean): void {
  if (draft.campaign.ending || !whileHeld || !seatsHeldNow(draft)) return;
  draft.campaign.ending = { kind: 'independent', at: draft.time };
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'campaignEnded',
    ending: 'independent',
    house: null,
  });
}

/** After a forced sale, or the charter world lost, the founder's orders reach no one. */
export function campaignOver(state: GameState): boolean {
  const kind = state.campaign.ending?.kind;
  return kind === 'forcedSale' || kind === 'charterWorldLost';
}
