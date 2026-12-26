import type { GameState } from './state';
import { forgeByTreaty, pactBreaches } from './pacts';
import type { Content } from '@slow-matter/content';
import { sendOnce, sendLetter } from './letters';
import { markMilestone } from './milestones';
import { reviewPickups } from './broker';
import { reviewExpeditions } from './houses';
import { unschedule, schedule } from './events';
import { recordsCheck } from './records';
import { foundingCheck } from './founding';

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

export function seatsHeldNow(state: GameState): boolean {
  const names = new Set(
    Object.values(state.planets)
      .filter((p) => !p.occupation)
      .map((p) => p.nameKey),
  );
  return (
    (names.has('houseColony.forge') || forgeByTreaty(state)) && names.has('houseColony.registry')
  );
}

/** The aim to show now, or null once the story has ended. */
export function currentAim(state: GameState): Aim | null {
  if (state.campaign.ending) return null;
  return AIMS.find((a) => !reached(state, a)) ?? null;
}

/**
 * The letter each aim opens with, once, when it first becomes the aim: who explains the export,
 * the tender and the seats (2026-12-13). Sender and letter key: letter.<sender>.<letter>.
 */
const AIM_LETTERS: Partial<Record<Aim, { sender: string; letter: string }>> = {
  secondOutpost: { sender: 'lambda', letter: 'buyers' },
  ownFreighter: { sender: 'kit', letter: 'homeMarket' },
  tender: { sender: 'assay', letter: 'tender' },
  seats: { sender: 'kit', letter: 'seats' },
  shipment: { sender: 'assay', letter: 'shipment' },
};

/**
 * Sends the letter of the aim now shown and of every earlier aim passed without being shown (a
 * second world founded before the first collection skips one), once each, in order.
 */
function aimLetters(draft: GameState, content: Content): void {
  if (draft.campaign.ending) return;
  const aim = currentAim(draft);
  if (!aim) return;
  if (aim === 'firstCollection' && !draft.charter.manifest)
    sendOnce(draft, content, 'guidance:firstCollection', 'kit', 'firstCollection');
  const marked = (a: Aim) => draft.campaign.milestones.includes(`aim:${a}`);
  const now = AIMS.indexOf(aim);
  const firstMarked = AIMS.findIndex(marked);
  const from = firstMarked >= 0 ? Math.min(firstMarked, now) : now;
  for (let i = from; i <= now; i++) {
    const a = AIMS[i];
    if (!a || marked(a)) continue;
    markMilestone(draft, `aim:${a}`);
    const letter = aimLetterNow(draft, a);
    if (letter) sendLetter(draft, content, letter.sender, letter.letter);
  }
}

/**
 * The aim's letter as it fits this game now (audit result, 2026-12-14): Lambda's note on its buyers
 * only while it sponsors and after a pickup it can refer to; the Assay's tender, after the break,
 * acknowledges the founder's independent standing instead of offering Lambda's terms.
 */
function aimLetterNow(draft: GameState, aim: Aim): { sender: string; letter: string } | null {
  const letter = AIM_LETTERS[aim];
  if (!letter) return null;
  const broken = draft.charter.standing === 'broken';
  if (aim === 'secondOutpost' && (broken || draft.charter.period < 1)) return null;
  if (aim === 'tender' && broken) return { sender: 'assay', letter: 'tenderIndependent' };
  return letter;
}

// Mail packets carried on the regular run. Each edition covers two charter days.
// A late save resumes with its current edition, without replaying weeks of old mail.
const MAIL_RUN: ReadonlyArray<readonly [number, string, string]> = [
  [1, 'lambda', 'packingSlip'],
  [3, 'orrel', 'mailbag'],
  [5, 'vale', 'reserveGauge'],
  [7, 'assay', 'twoSignatures'],
  [9, 'quench', 'firstRing'],
  [11, 'lambda', 'ownersCopy'],
  [13, 'orrel', 'junctionRecord'],
  [15, 'vale', 'tankFarm'],
  [17, 'assay', 'openMarket'],
  [19, 'quench', 'yardGate'],
  [21, 'lambda', 'captainsCopy'],
  [23, 'orrel', 'passageBook'],
  [25, 'vale', 'whoseFuel'],
  [27, 'assay', 'registryWindow'],
];

function sectorMail(draft: GameState, content: Content): void {
  if (draft.campaign.ending) return;
  const day = Math.floor(draft.time / (24 * HOUR));
  const packet = MAIL_RUN.find(([start]) => day >= start && day < start + 2);
  if (!packet) return;
  const [, sender, edition] = packet;
  const editionId = `mail:${edition}`;
  if (draft.correspondence.occasions.includes(editionId)) return;
  const war = draft.houses.houses[sender]?.war;
  if (war?.finalOutcome === 'exiled') return;
  let letter = mailNow(draft, edition);
  if (war && !war.ended) letter = 'conflictPosition';
  const positionId = `mail:${sender}:${letter}`;
  if (draft.correspondence.occasions.includes(positionId)) return;
  // The chart gives a preferred system. Point the probe at the actual port in this run.
  const place =
    letter === 'junctionClue'
      ? 'houseColony.junction'
      : letter === 'tankFarmClue'
        ? 'houseColony.tankFarm'
        : null;
  const port = place && Object.values(draft.houses.colonies).find((c) => c.nameKey === place);
  if (place && !port) return;
  const detail = port ? { target: { system: port.system, slot: port.slot } } : {};
  if (sendLetter(draft, content, sender, letter, detail)) {
    draft.correspondence.occasions.push(editionId, positionId);
  }
}

const leadFound = (state: GameState, lead: string, step: string) =>
  state.campaign.milestones.includes(`lead:${lead}:${step}`);

/**
 * An edition as it fits this game now (audit result, 2026-12-14). After the break Lambda's editions
 * become the captain's orders, without shared receipts if no pickup ever came; the Assay's open
 * market note acknowledges independent standing. Orrel and Vale send a clue the player can follow
 * before the matching survey, and their own testimony only after it.
 */
function mailNow(state: GameState, edition: string): string {
  const broken = state.charter.standing === 'broken';
  if (broken && MAIL_RUN.some(([, s, e]) => s === 'lambda' && e === edition))
    return state.charter.period > 0 ? 'collectorOrders' : 'collectorOrdersEarly';
  if (edition === 'openMarket' && broken) return 'openMarketIndependent';
  if (edition === 'junctionRecord' && !leadFound(state, 'anik', 'orders')) return 'junctionClue';
  if (edition === 'tankFarm' && !leadFound(state, 'neri', 'receipt')) return 'tankFarmClue';
  return edition;
}

/**
 * After the Independent Charter the mail keeps coming (sealed review, M7): one letter from each
 * party, every two days from the delivery, showing what changed. Each is sent once; a letter the
 * sender interval holds back is tried again at the next check.
 */
const AFTER_RUN: ReadonlyArray<readonly [number, string, string]> = [
  [1, 'assay', 'ownRegistration'],
  [3, 'orrel', 'carrierDesk'],
  [5, 'vale', 'newCustomer'],
  [7, 'quench', 'yardBook'],
  [9, 'lambda', 'captainLast'],
];

function afterMail(draft: GameState, content: Content): void {
  const ending = draft.campaign.ending;
  if (ending?.kind !== 'independent') return;
  const day = (draft.time - ending.at) / (24 * HOUR);
  for (const [from, sender, letter] of AFTER_RUN) {
    if (draft.houses.houses[sender]?.war?.finalOutcome === 'exiled') continue;
    const id = `after:${letter}`;
    if (day < from || draft.correspondence.occasions.includes(id)) continue;
    if (sendLetter(draft, content, sender, afterLetterNow(draft, letter)))
      draft.correspondence.occasions.push(id);
    return;
  }
}

/**
 * The epilogue letter as the run went (audit result): Quench writes to the founder who holds its
 * yard; the captain's farewell follows the pickup and repayment record.
 */
function afterLetterNow(state: GameState, letter: string): string {
  if (letter === 'yardBook') return forgeHeld(state) ? 'yardTaken' : 'yardBook';
  if (letter === 'captainLast') {
    if (state.charter.period === 0) return 'captainLastNoPickup';
    return state.charter.principal <= 0 ? 'captainLast' : 'captainLastOwed';
  }
  return letter;
}

const forgeHeld = (state: GameState) =>
  Object.values(state.planets).some((p) => !p.occupation && p.nameKey === 'houseColony.forge');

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
export function campaignCheck(draft: GameState, content: Content): void {
  if (draft.traders.pickups.length) reviewPickups(draft, content);
  reviewExpeditions(draft, content);
  const c = draft.campaign;
  if (campaignOver(draft)) return;
  for (const d of Object.values(draft.decisions)) {
    const fleetGone =
      d.event === 'debrisCrossing' && d.fleetId && draft.fleets[d.fleetId]?.phase !== 'outbound';
    const settled =
      (d.event === 'pumpingMine' || d.event === 'exposedVein') &&
      d.target &&
      Object.values(draft.planets).some(
        (p) => p.system === d.target?.system && p.slot === d.target.slot,
      );
    const localOrder = ['discountedCargo', 'coolantLeak', 'evacuationConvoy'].includes(d.event);
    const siteGone =
      localOrder &&
      d.planetId &&
      (!draft.planets[d.planetId] || draft.planets[d.planetId]?.occupation);
    if (
      fleetGone ||
      settled ||
      siteGone ||
      (d.event === 'cargoAudit' && draft.charter.standing === 'broken')
    ) {
      Reflect.deleteProperty(draft.decisions, d.id);
      unschedule(draft, (e) => e.kind === 'decisionDue' && e.decisionId === d.id);
    }
  }
  recordsCheck(draft, content);
  pactBreaches(draft, content);
  aimLetters(draft, content);
  sectorMail(draft, content);
  afterMail(draft, content);
  foundingCheck(draft, content);
  // After the Independent Charter the story is told: the game runs on as a sandbox, with no forced
  // sale and no ending for the charter world.
  if (c.ending?.kind === 'independent') return;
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
export function independenceCheck(
  draft: GameState,
  whileHeld: boolean,
  cargo?: { metal: number; crystal: number; notes: number },
): void {
  if (draft.campaign.ending || !whileHeld || !seatsHeldNow(draft)) return;
  draft.campaign.ending = { kind: 'independent', at: draft.time };
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'campaignEnded',
    ending: 'independent',
    house: null,
    ...(cargo ? { shipment: { ...cargo, treaty: !forgeHeld(draft) } } : {}),
  });
}

/** After a forced sale, or the charter world lost, the founder's orders reach no one. */
export function campaignOver(state: GameState): boolean {
  const kind = state.campaign.ending?.kind;
  return kind === 'forcedSale' || kind === 'charterWorldLost' || kind === 'returned';
}
