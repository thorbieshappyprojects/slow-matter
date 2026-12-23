import type { Content } from '@slow-matter/content';
import { accountOf, readAccount, settleNotes } from './account';
import { cloneState } from './clone';
import { fail, type CommandResult } from './errors';
import { schedule } from './events';
import { floorToNumber, product } from './fraction';
import { sendLetter } from './letters';
import { empireDayValue } from './pirates';
import type { Contract, Founding, GameState } from './state';
import { cargoCapacity } from './travel';
import { contractAt, contractSites, contractView, exchangeFor, deliveryUnderway } from './traders';
import { valueOf } from './units';

/**
 * The Assay guarantee and the founder's first charter (GAME_DESIGN.md section 3,
 * docs/story/slow-matter-story.md "A guarantee for the next crew", 3.0).
 *
 * After the Independent Charter and a record of independent deliveries, a crew asks for a regular
 * supply run. The Assay guarantees it: it takes a fee and reserves the covered value from the
 * founder's account. The run is a delivery to the crew's site, flown as a Deliver mission. Made
 * on time, the reserve comes back; missed, the Assay pays the crew from it. A crew that was
 * supplied asks for a charter. The founder advances the drill and the ship, and the Assay
 * guarantees the crew's passage home from a reserve. When the crew accepts, the founder's House is
 * registered, and the crew pays a royalty every week.
 */

const HOUR = 3600;
const DAY = 86_400;

export function foundingOf(state: GameState): Founding | null {
  return state.campaign.founding ?? null;
}

/** After every event: the crew's request, once the founder qualifies. Mutates. */
export function foundingCheck(draft: GameState, content: Content): void {
  if (draft.campaign.ending?.kind !== 'independent' || draft.campaign.houseName) return;
  const f = content.notes.founding;
  const current = draft.campaign.founding;
  const exports = draft.campaign.independentExports;
  if (
    current?.stage === 'guaranteeOffered' &&
    (draft.time >= current.deadline || contractAt(draft, current.site))
  ) {
    current.stage = 'expired';
    current.exportsAt = exports;
  }
  if (
    current &&
    ((current.stage !== 'defaulted' && current.stage !== 'expired') || exports <= current.exportsAt)
  )
    return;
  if (exports < f.qualifyingExports) return;
  const site = contractSites(draft, content)[0];
  if (!site) return;
  const amount = Math.max(
    1,
    floorToNumber(
      product(empireDayValue(draft, content), f.guaranteeDays, {
        num: content.economy.valueWeights.fuel.den,
        den: content.economy.valueWeights.fuel.num,
      }),
    ),
  );
  const covered = valueOf({ metal: 0, crystal: 0, fuel: amount }, content);
  draft.campaign.founding = {
    stage: 'guaranteeOffered',
    site,
    resource: 'fuel',
    amount,
    covered,
    fee: floorToNumber(product(covered, f.guaranteeFeeShare)),
    deadline: draft.time + f.answerDays * DAY,
    exportsAt: exports,
  };
  schedule(draft, { kind: 'guaranteeDeadline', time: draft.campaign.founding.deadline });
  sendLetter(draft, content, 'crew', 'request', { target: site, figure: amount }, false);
}

/** Notes the founder can spend: what is on account. Reserved notes are held apart. */
export function spendableNotes(state: GameState): number {
  return readAccount(state).notes;
}

/** Moves notes into the Assay's reserve, or back out of it. Mutates. */
function reserve(draft: GameState, amount: number): void {
  const account = accountOf(draft);
  account.notes -= amount;
  account.reserved = Math.max(0, (account.reserved ?? 0) + amount);
}

function crewContract(f: Founding, now: number, content: Content, id: string): Contract {
  return {
    id,
    resource: f.resource,
    amount: f.amount,
    reward: { resource: f.resource, amount: 0 },
    target: { ...f.site },
    offeredAt: now,
    deadline: now + content.notes.founding.guaranteeHours * HOUR,
    guarantee: true,
  };
}

/** The same fuel shipment before and after signing. The answer clock and the
 * delivery clock are distinct. An outstanding order is tied to its contract. */
export function guaranteePlan(state: GameState, content: Content) {
  const f = foundingOf(state);
  if (!f || (f.stage !== 'guaranteeOffered' && f.stage !== 'guaranteeActive')) return null;
  const signed = f.stage === 'guaranteeActive';
  const contract = signed
    ? state.traders.contracts.find((k) => k.guarantee)
    : crewContract(f, state.time, content, 'preview');
  if (!contract) return null;
  const flight = deliveryUnderway(state, contract);
  const route = contractView(state, contract, content);
  const world = route.bestPlanet ? state.planets[route.bestPlanet] : undefined;
  const fuelGap = Math.max(0, contract.amount + route.fuel - route.held);
  const spaceGap = Math.max(0, contract.amount - route.cargoSpace);
  const hold = cargoCapacity(state, content, { freighter: 1 });
  const required = signed ? 0 : f.fee + f.covered;
  const gap = Math.max(0, required - spendableNotes(state));
  const latest =
    route.oneWaySeconds === null || spaceGap > 0
      ? null
      : contract.deadline - route.oneWaySeconds - 1;
  const swap =
    world && spaceGap === 0 && fuelGap > 0
      ? (['metal', 'crystal'] as const).flatMap((sell) => {
          const amount = exchangeFor(state, world, sell, 'fuel', fuelGap, content);
          return amount === null ? [] : [{ sell, amount }];
        })[0]
      : undefined;
  return {
    contract,
    signed,
    flight,
    route,
    fuelGap,
    spaceGap,
    freighters: hold > 0 ? Math.ceil(spaceGap / hold) : null,
    required,
    gap,
    latest,
    swap,
  };
}

export interface SignGuarantee {
  type: 'signGuarantee';
}

/** The founder signs: the fee is paid, the covered value reserved, the run goes on the board. */
export function signGuarantee(state: GameState, content: Content): CommandResult {
  const f = foundingOf(state);
  if (f?.stage !== 'guaranteeOffered' || state.time >= f.deadline || contractAt(state, f.site))
    return fail('nothingToSign');
  if (spendableNotes(state) < f.fee + f.covered) return fail('insufficientNotes');
  const draft = cloneState(state);
  const mine = draft.campaign.founding as Founding;
  settleNotes(draft, content, { kind: 'guarantee', notes: -mine.fee, party: 'assay' });
  reserve(draft, mine.covered);
  const contract = crewContract(mine, draft.time, content, 'k' + String(draft.nextId++));
  draft.traders.contracts.push(contract);
  schedule(draft, { kind: 'contractExpire', time: contract.deadline, contractId: contract.id });
  mine.stage = 'guaranteeActive';
  mine.deadline = contract.deadline;
  return { ok: true, state: draft };
}

/** The run arrived on time: the reserve comes back, and the crew asks for a charter. Mutates. */
export function guaranteeHonoured(draft: GameState, content: Content): void {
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

export interface OfferCharter {
  type: 'offerCharter';
  houseName: string;
}

/** What the first charter takes from the account: the advance, the passage reserve and the fee. */
export function charterCost(content: Content): { advance: number; reserve: number; fee: number } {
  const f = content.notes.founding;
  return {
    advance: f.charterAdvance,
    reserve: f.passageReserve,
    fee: floorToNumber(product(f.passageReserve, f.guaranteeFeeShare)),
  };
}

export const HOUSE_NAME_MAX = 24;

/** The founder writes the first charter, under the name of their House, and sends it. */
export function offerCharter(state: GameState, cmd: OfferCharter, content: Content): CommandResult {
  const f = foundingOf(state);
  if (f?.stage !== 'honoured') return fail('nothingToSign');
  const name = cmd.houseName.replace(/\s+/g, ' ').trim();
  if (name.length < 1 || name.length > HOUSE_NAME_MAX) return fail('invalidName');
  const cost = charterCost(content);
  if (spendableNotes(state) < cost.advance + cost.reserve + cost.fee)
    return fail('insufficientNotes');
  const draft = cloneState(state);
  const mine = draft.campaign.founding as Founding;
  settleNotes(draft, content, { kind: 'charter', notes: -cost.advance, party: 'crew' });
  settleNotes(draft, content, { kind: 'guarantee', notes: -cost.fee, party: 'assay' });
  reserve(draft, cost.reserve);
  mine.stage = 'charterSent';
  mine.houseName = name;
  schedule(draft, {
    kind: 'crewAnswer',
    time: draft.time + content.notes.founding.crewAnswerHours * HOUR,
  });
  return { ok: true, state: draft };
}

/** The crew signs: the founder's House is registered. Its royalty comes every week. Mutates. */
export function crewAnswer(draft: GameState, content: Content): void {
  const f = draft.campaign.founding;
  if (f?.stage !== 'charterSent' || !f.houseName) return;
  f.stage = 'founded';
  draft.campaign.houseName = f.houseName;
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'houseFounded',
    house: f.houseName,
  });
  sendLetter(draft, content, 'assay', 'houseRegistered', {}, false);
  sendLetter(draft, content, 'kit', 'firstHouse', {}, false);
  schedule(draft, { kind: 'crewRoyalty', time: draft.time + 7 * DAY });
}

/** The crew's weekly royalty to the founder's House, in notes. Mutates. */
export function crewRoyalty(draft: GameState, content: Content): void {
  if (!draft.campaign.houseName) return;
  settleNotes(
    draft,
    content,
    { kind: 'royalty', notes: content.notes.founding.royaltyPerWeek, party: 'crew' },
    true,
  );
  schedule(draft, { kind: 'crewRoyalty', time: draft.time + 7 * DAY });
}
