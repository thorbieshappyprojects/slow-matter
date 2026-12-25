import { type GameState, type Contract, coordKey, type Fleet } from './state';
import { accountOf, settleNotes } from './account';
import type { Content } from '@slow-matter/content';
import { sendLetter } from './letters';
import { planetAt, houseColonyAt, mapSlot } from './map';
import { unschedule } from './events';

/** Moves notes into the Assay's reserve, or back out of it. Mutates. */
export function reserve(draft: GameState, amount: number): void {
  const account = accountOf(draft);
  account.notes -= amount;
  account.reserved = Math.max(0, (account.reserved ?? 0) + amount);
}

/** The run arrived on time: the reserve comes back, and the crew asks for a charter. Mutates. */
function guaranteeHonoured(draft: GameState, content: Content): void {
  const f = draft.campaign.founding;
  if (f?.stage !== 'guaranteeActive') return;
  reserve(draft, -f.covered);
  f.stage = 'honoured';
  sendLetter(draft, content, 'crew', 'charterAsk', { target: f.site }, false);
}

/** The run missed its date: the Assay pays the crew from the reserve. Mutates. */
export function guaranteeDefaulted(draft: GameState, content: Content): void {
  const f = draft.campaign.founding;
  if (f?.stage !== 'guaranteeActive') return;
  // The reserve goes to the crew: it leaves the reserve, not the account.
  const account = accountOf(draft);
  account.reserved = Math.max(0, (account.reserved ?? 0) - f.covered);
  f.stage = 'defaulted';
  f.exportsAt = draft.campaign.independentExports;
  sendLetter(draft, content, 'assay', 'guaranteePaid', { figure: f.covered }, false);
  sendLetter(draft, content, 'kit', 'missedRun', {}, false);
}

export function report(draft: GameState) {
  return { id: `r${String(draft.nextId++)}`, time: draft.time };
}

/**
 * Whether a consignment can be met, in plain terms (USABILITY_PLAN.md 1.7). It is delivered by one
 * fleet from one planet, whole: the planet holding the most of the resource is the one that counts.
 */
// A late or depleted shipment cannot settle the contract. Keep a replacement possible.
export function deliveryUnderway(state: GameState, contract: Contract) {
  return Object.values(state.fleets).find(
    (v) =>
      v.phase === 'outbound' &&
      v.mission === 'deliver' &&
      v.contractId === contract.id &&
      v.arriveAt < contract.deadline &&
      v.cargo[contract.resource] >= contract.amount,
  );
}

/** Free planets in surveyed systems, where a trader can wait for a delivery. */
export function contractSites(draft: GameState, content: Content) {
  const taken = new Set(draft.traders.contracts.map((c) => coordKey(c.target)));
  const offer = draft.campaign.founding;
  if (offer?.stage === 'guaranteeOffered' && draft.time < offer.deadline)
    taken.add(coordKey(offer.site));
  const sites = [];
  for (const system of draft.discovered) {
    for (let slot = 1; slot <= content.planets.slotsPerSystem; slot++) {
      const c = { system, slot };
      if (taken.has(coordKey(c)) || planetAt(draft, c) || houseColonyAt(draft, c)) continue;
      if (mapSlot(draft, content, c).kind === 'planet') sites.push(c);
    }
  }
  return sites;
}

export function contractAt(state: GameState, target: { system: number; slot: number }) {
  return state.traders.contracts.find((c) => coordKey(c.target) === coordKey(target));
}

/**
 * A Deliver fleet hands over the goods and loads the reward, which rides home beyond cargo space,
 * or is paid to the Assay account for a contract in notes.
 */
export function deliverArrives(draft: GameState, fleet: Fleet, content: Content): void {
  const contract = contractAt(draft, fleet.target);
  if (
    !contract ||
    draft.time >= contract.deadline ||
    (fleet.contractId !== undefined && fleet.contractId !== contract.id) ||
    fleet.cargo[contract.resource] < contract.amount
  ) {
    draft.inbox.push({ ...report(draft), kind: 'contractMissed', target: { ...fleet.target } });
    return;
  }
  fleet.cargo[contract.resource] -= contract.amount;
  if (contract.guarantee) guaranteeHonoured(draft, content);
  else if (contract.reward.inNotes)
    settleNotes(draft, content, { kind: 'contract', notes: contract.reward.amount }, true);
  else fleet.cargo[contract.reward.resource] += contract.reward.amount;
  draft.traders.contracts = draft.traders.contracts.filter((c) => c.id !== contract.id);
  unschedule(draft, (e) => e.kind === 'contractExpire' && e.contractId === contract.id);
  draft.inbox.push({ ...report(draft), kind: 'contractFulfilled', contract });
}
