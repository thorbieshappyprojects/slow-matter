import { pactDeductions, pactSupport, pactsOnBreak, pactsOnDelivery, splitAllied } from './pacts';
import { freightFee, passageNotes, readAccount, recordEvidence, settleNotes } from './account';
import type { Content } from '@slow-matter/content';
import { cargoCapacity } from './travel';
import { fight, takeLoot } from './battle';
import { cloneState } from './clone';
import { difficultyOf, settle, recompute } from './economy';
import { fail, type CommandResult } from './errors';
import { schedule, unschedule } from './events';
import { floorToNumber, product } from './fraction';
import { releaseReserves } from './collection';
import { houseStrength } from './houses';
import { sendLetter } from './letters';
import { independenceCheck, seatsHeldNow } from './campaign';
import { markMilestone } from './milestones';
import { leadsOnLot, leadsOnPickup } from './leads';
import { recordsOf } from './records';
import { compose } from './map';
import { averageCombatLevel, playerCombatResearch, uniformCombatResearch } from './modifiers';
import { pirateCombatLevel } from './pirates';
import type { EventOf, ExportOrder, Fleet, GameState, Planet, ResourceAmounts } from './state';
import { addCounts, cleanCounts, countsValue, subtractCounts, valueOf } from './units';

/**
 * Exports (GAME_DESIGN.md section 11.2c, docs/story wave 6): ore flown to the homeward exit and
 * sold to a home-market buyer. A Lambda buyer pays the Assay quote; an independent tender pays a
 * premium, and dispatching to one breaks the charter with Lambda. Independent cargo can be
 * intercepted: by Orrel where it enters Orrel's systems, unless passage is paid, and after the
 * break by Lambda on the approach to the exit. A won interception takes the cargo; the survivors
 * turn home.
 */

const HOUR = 3600;

export type Buyer = 'lambda' | 'independent';

/** The ore value of a cargo at the signing prices: metal and crystal only. */
export function cargoValue(cargo: ResourceAmounts, content: Content): number {
  return valueOf({ metal: cargo.metal, crystal: cargo.crystal, fuel: 0 }, content);
}

/** What a buyer pays for a cargo, in notes: the Assay quote less its fee (2.1). */
export function exportProceeds(
  state: GameState,
  cargo: ResourceAmounts,
  buyer: Buyer,
  content: Content,
): number {
  const e = content.exports;
  const fee = { num: 100 - difficultyOf(state, content).traderFeePercent, den: 100 };
  const premium = buyer === 'independent' ? e.independentPremium : { num: 1, den: 1 };
  return floorToNumber(product(cargoValue(cargo, content), fee, premium));
}

export function exportHold(
  state: GameState,
  buyer: Buyer,
  capacity: number,
  lot: boolean,
  content: Content,
) {
  const share = buyer === 'independent' ? pactSupport(state, content).holdShare : 0;
  return Math.floor(capacity * (1 - share)) - (lot ? content.leads.lotMetal : 0);
}

export function exportQuote(
  state: GameState,
  origin: Planet,
  cargo: ResourceAmounts,
  buyer: Buyer,
  options: { passage: boolean; lot: boolean; capacity: number; fuel: number },
  content: Content,
) {
  const independent = buyer === 'independent';
  const support = pactSupport(state, content);
  const gross = independent
    ? floorToNumber(product(cargoValue(cargo, content), content.exports.independentPremium))
    : cargoValue(cargo, content);
  const proceeds = exportProceeds(state, cargo, buyer, content);
  const { quench, vale } = independent
    ? pactDeductions(state, proceeds, content)
    : { quench: 0, vale: 0 };
  const canPay =
    independent &&
    !state.houses.houses.orrel?.war?.ended &&
    crossesOrrel(origin, content) &&
    !support.convoy;
  const passage = canPay && options.passage ? passageNotes(cargo, content, state) : 0;
  const lot = options.lot ? freightFee(content) : 0;
  const capacity = exportHold(state, buyer, options.capacity, options.lot, content);
  const reserved = options.capacity - capacity;
  return {
    gross,
    fee: gross - proceeds,
    quench,
    vale,
    passage,
    lot,
    canPay,
    net: proceeds + lot - passage - quench - vale,
    reserved,
    room: Math.max(0, options.capacity - reserved),
    fuel: independent && support.fuelBack ? 0 : options.fuel,
    orrel: canPay && !options.passage,
    lambda: independent && origin.system > content.planets.exitSystem,
    qualifies: independent && !state.campaign.ending && seatsHeldNow(state) && proceeds > 0,
  };
}

/** Breaks the charter with Lambda, once: collections stop, pads are unpacked, the clerk closes the account. */
export function breakCharter(
  draft: GameState,
  content: Content,
  flagship?: { planetId: string },
): void {
  const ch = draft.charter;
  if (ch.standing === 'broken') return;
  ch.fare = ch.fare === 'earned' ? 'earned' : 'forfeited';
  ch.standing = 'broken';
  releaseReserves(draft, content);
  // Notes set aside for the next collection go back to the account.
  const setAside = (ch.manifest?.notes?.royalty ?? 0) + (ch.manifest?.notes?.loan ?? 0);
  if (setAside > 0) settleNotes(draft, content, { kind: 'released', notes: setAside });
  ch.manifest = null;
  for (const p of Object.values(draft.planets)) {
    if (!p.pad) continue;
    settle(p, draft.time);
    p.stocks.metal.amount += p.pad.metal;
    p.stocks.crystal.amount += p.pad.crystal;
    p.pad = { metal: 0, crystal: 0 };
    recompute(draft, p, content);
  }
  unschedule(draft, (e) => e.kind === 'collectionManifest' || e.kind === 'collectionPickup');
  if (ch.period === 0) leadsOnPickup(draft);
  draft.campaign.brokeAt = draft.time;
  if (flagship)
    sendLetter(draft, content, 'clerk', 'flagshipStarted', { planetId: flagship.planetId }, false);
  sendLetter(draft, content, 'clerk', 'closingStatement', {
    figure: ch.principal,
    extra: ch.fare === 'earned' ? 'fareKept' : 'fareLost',
  });
  // The other Houses put their offers on the next courier (3.0 pacts).
  pactsOnBreak(draft, content);
  // Mara signed the works over; she writes once more, if the founder has met her (sealed review).
  if (draft.campaign.milestones.includes('lead:mara:meeting'))
    sendLetter(draft, content, 'mara', 'atBreak', {}, false);
}

export function crossesOrrel(origin: Planet | undefined, content: Content): boolean {
  return (
    !!origin &&
    content.houses.territory.some(
      (run) =>
        !run.recognized &&
        run.house === 'orrel' &&
        run.from < origin.system &&
        run.to >= content.planets.exitSystem,
    )
  );
}

/** Where along its flight a fleet from `from` to the exit enters `system`, as a share of the trip. */
function entryShare(from: number, exit: number, system: number): number {
  if (from <= system) return 0;
  return (from - system) / Math.max(1, from - exit);
}

/**
 * Schedules the interceptions an independent export meets on its way: Orrel where it enters
 * Orrel's systems (unless passage was paid), Lambda on the approach to the exit once broken. Each
 * House writes when the cargo will meet it. Mutates.
 */
export function scheduleInterceptions(
  draft: GameState,
  fleet: Fleet,
  origin: Planet,
  content: Content,
): void {
  const order = fleet.export;
  if (!order || order.buyer !== 'independent') return;
  const exit = content.planets.exitSystem;
  const trip = fleet.arriveAt - fleet.departAt;
  // The risk is shown at the export desk before dispatch: that is the warning (wave 6).
  const stops: { house: string; system: number }[] = [];
  for (const run of content.houses.territory) {
    // Each run the cargo crosses between origin and exit, met where the cargo enters it.
    if (run.from >= origin.system || run.to < exit) continue;
    // Lambda impounds on the approach to the exit only, and only once the charter is broken.
    const approach = run.from <= exit && exit <= run.to;
    const house = run.recognized
      ? approach && draft.charter.standing === 'broken'
        ? 'lambda'
        : null
      : run.house;
    if (
      house === 'orrel' &&
      (order.passagePaid ||
        order.convoy ||
        draft.houses.houses.orrel?.war?.finalOutcome === 'exiled')
    )
      continue;
    if (house && draft.houses.houses[house]?.war?.ended) continue;
    if (house === 'orrel' || house === 'lambda')
      stops.push({ house, system: Math.min(run.to, origin.system) });
  }
  for (const stop of stops) {
    const share = Math.round(entryShare(origin.system, exit, stop.system) * 1000);
    const at =
      fleet.departAt + Math.max(1, floorToNumber(product(trip, { num: share, den: 1000 })));
    if (at >= fleet.arriveAt) continue;
    schedule(draft, { kind: 'interception', time: at, fleetId: fleet.id, house: stop.house });
    sendLetter(draft, content, stop.house, 'interceptNotice', {
      target: { system: stop.system, slot: 1 },
      figure: Math.round((at - draft.time) / HOUR),
    });
  }
}

/** Orrel's passage: a share of the cargo's value, paid in notes, and Orrel lets it through. */
export interface PayPassage {
  type: 'payPassage';
  fleetId: string;
}

export function payPassage(state: GameState, cmd: PayPassage, content: Content): CommandResult {
  const fleet = state.fleets[cmd.fleetId];
  if (fleet?.export?.buyer !== 'independent' || fleet.phase !== 'outbound')
    return fail('unknownFleet');
  if (fleet.export.passagePaid) return fail('alreadyPaid');
  if (
    !state.events.some(
      (e) => e.kind === 'interception' && e.house === 'orrel' && e.fleetId === fleet.id,
    )
  )
    return fail('noPassage');
  const price = passageNotes(fleet.cargo, content, state);
  if (readAccount(state).notes < price) return fail('insufficientNotes');
  const draft = cloneState(state);
  const f = draft.fleets[cmd.fleetId] as Fleet;
  const order = f.export as ExportOrder;
  paidPassage(draft, price, content);
  order.passagePaid = true;
  order.passageCost = price;
  unschedule(draft, (e) => e.kind === 'interception' && e.fleetId === f.id && e.house === 'orrel');
  return { ok: true, state: draft };
}

/** Pays Orrel's passage from the account and records it for Orrel's later letters. Mutates. */
export function paidPassage(draft: GameState, price: number, content: Content): void {
  settleNotes(draft, content, { kind: 'passage', notes: -price, party: 'orrel' });
  recordEvidence(draft, { house: 'orrel', action: 'passagePaid' });
}

/**
 * A House fleet meets an export in flight. Its force answers the escort and the cargo's worth; if
 * it wins, the cargo is taken and the survivors turn home. Mutates.
 */
export function interception(
  draft: GameState,
  event: EventOf<'interception'>,
  content: Content,
): void {
  const fleet = draft.fleets[event.fleetId];
  if (fleet?.phase !== 'outbound' || !fleet.export) return;
  const e = content.exports;
  const escort = countsValue(fleet.ships, content, true);
  const value = Math.min(
    Math.max(houseStrength(draft, content), 1),
    Math.max(
      floorToNumber(product(cargoValue(fleet.cargo, content), e.interceptCargoShare)),
      floorToNumber(product(escort, e.interceptEscortFactor)),
    ),
  );
  const ships = compose(content.houses.composition, value, content);
  if (Object.keys(ships).length === 0) {
    const first = Object.keys(content.houses.composition)[0];
    if (first) ships[first] = 1;
  }
  const level = pirateCombatLevel(draft, content);
  // Allied ships under a pact stand with the cargo at Lambda's interception (3.0).
  const allied = event.house === 'lambda' ? fleet.export.escort : undefined;
  const side = allied ? cleanCounts({ ...fleet.ships }) : fleet.ships;
  if (allied) addCounts(side, allied);
  const start = { ...side };
  const outcome = fight(
    draft,
    {
      location: { system: claimLine(event.house, content), slot: 1 },
      attacker: { owner: 'house', ships, research: uniformCombatResearch(level, content) },
      defender: {
        owner: 'player',
        ships: side,
        defences: {},
        research: playerCombatResearch(draft, content),
        rebuildPoints: 0,
        recoveryPercent: 0,
      },
    },
    content,
  );
  // Allies take the losses first; whatever is left of them sails home to their House.
  subtractCounts(
    fleet.ships,
    allied ? splitAllied(allied, outcome.defenderShipsLost) : outcome.defenderShipsLost,
  );
  fleet.ships = cleanCounts(fleet.ships);
  if (allied) Reflect.deleteProperty(fleet.export, 'escort');
  const lost = outcome.outcome === 'attacker' || Object.keys(fleet.ships).length === 0;
  const taken = lost ? { ...fleet.cargo } : { metal: 0, crystal: 0, fuel: 0 };
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'battle',
    interception: {
      house: event.house,
      fleetId: fleet.id,
      taken: lost,
      returning: lost && Object.keys(fleet.ships).length > 0,
    },
    location: { system: claimLine(event.house, content), slot: 1 },
    planetId: null,
    attacker: { owner: 'house', start: ships, lost: outcome.attackerLost, research: level },
    defender: {
      owner: 'player',
      start,
      lost: outcome.defenderShipsLost,
      research: averageCombatLevel(draft, content),
    },
    outcome: outcome.outcome,
    rounds: outcome.rounds,
    loot: taken,
    debris: outcome.debris,
    rebuilt: {},
    baseDestroyed: false,
  });
  // The captain writes after meeting the founder's cargo, whichever way it went.
  if (event.house === 'lambda')
    sendLetter(draft, content, 'lambda', lost ? 'interceptTaken' : 'interceptHeld', {}, false);
  if (!lost) {
    trimExport(draft, fleet, content);
    return;
  }
  fleet.cargo = { metal: 0, crystal: 0, fuel: 0 };
  unschedule(draft, (x) => x.kind === 'interception' && x.fleetId === fleet.id);
  unschedule(draft, (x) => x.kind === 'fleetArrive' && x.fleetId === fleet.id);
  if (Object.keys(fleet.ships).length === 0) {
    Reflect.deleteProperty(draft.fleets, fleet.id);
    return;
  }
  fleet.phase = 'returning';
  fleet.returnAt = draft.time + (draft.time - fleet.departAt);
  schedule(draft, { kind: 'fleetReturn', time: fleet.returnAt, fleetId: fleet.id });
}

// Lost hulls cannot carry ore. Drop an indivisible consignment before reducing the founder's load.
export function trimExport(draft: GameState, fleet: Fleet, content: Content): void {
  const order = fleet.export;
  if (!order) return;
  const capacity = cargoCapacity(draft, content, fleet.ships);
  const hold = content.houses.pacts.orrelHoldShare;
  const space = order.convoy ? Math.floor(capacity * (1 - hold.num / hold.den)) : capacity;
  if (order.lot && space < content.leads.lotMetal) Reflect.deleteProperty(order, 'lot');
  fleet.cargo = takeLoot(
    fleet.cargo,
    { num: 1, den: 1 },
    space - (order.lot ? content.leads.lotMetal : 0),
  );
}

/** The system where a House meets cargo: the edge of its run nearest the charter world. */
function claimLine(house: string, content: Content): number {
  const exit = content.planets.exitSystem;
  const runs = content.houses.territory.filter((r) =>
    house === 'lambda' ? r.recognized && r.from <= exit : !r.recognized && r.house === house,
  );
  return Math.max(...runs.map((r) => r.to), exit);
}

/**
 * At the exit: the buyer signs and the Assay pays the founder's account at once (2.1). The ship
 * comes home empty. Mara's lot is paid to her crew; the founder earns the freight fee. Mutates.
 */
export function exportArrives(draft: GameState, fleet: Fleet, content: Content): void {
  const order = fleet.export;
  if (!order) return;
  const proceeds = exportProceeds(draft, fleet.cargo, order.buyer, content);
  if (
    proceeds <= 0 ||
    !Object.entries(fleet.ships).some(([id, n]) => n > 0 && content.shipsById[id]?.freight)
  )
    return;
  const sold = { ...fleet.cargo };
  fleet.cargo = { metal: 0, crystal: 0, fuel: 0 };
  settleNotes(
    draft,
    content,
    {
      kind: 'export',
      notes: proceeds,
      party: order.buyer,
      sold: { metal: sold.metal, crystal: sold.crystal },
    },
    true,
  );
  const lot = !!order.lot && !draft.campaign.milestones.includes('lead:mara:lot');
  const fee = lot ? freightFee(content) : 0;
  if (fee > 0) settleNotes(draft, content, { kind: 'freight', notes: fee, party: 'mara' }, true);
  draft.campaign.exports += 1;
  const records = recordsOf(draft);
  records.largestExport = Math.max(records.largestExport, sold.metal + sold.crystal);
  if (order.buyer === 'independent' && order.passagePaid) records.passageDelivered = true;
  let charges = { quench: 0, vale: 0 };
  if (order.buyer === 'independent') {
    draft.campaign.independentExports += 1;
    // The last promised load still sails under the treaty.
    independenceCheck(draft, order.whileHeld, {
      metal: sold.metal,
      crystal: sold.crystal,
      notes: proceeds,
    });
    charges = pactsOnDelivery(draft, proceeds, content, order.terms ?? {});
  }
  if (lot) leadsOnLot(draft, fee);
  // The founder's own freighter completes its first paying run: a note home (audit result).
  if ((fleet.ships.freighter ?? 0) > 0 && !draft.campaign.milestones.includes('note:firstRun')) {
    markMilestone(draft, 'ownFreighter');
    markMilestone(draft, 'note:firstRun');
    sendLetter(draft, content, 'founder', 'firstRun');
  }
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'exportSold',
    buyer: order.buyer,
    sold,
    proceeds,
    lot,
    ...(fee > 0 ? { freightFee: fee } : {}),
    settlement: {
      ...charges,
      passage: order.passageCost,
      net: proceeds + fee - charges.quench - charges.vale - order.passageCost,
      quoted: order.quotedNet,
    },
  });
}
