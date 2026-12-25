import { HOUR } from './time';
import type { Founding, Contract, GameState } from './state';
import type { Content } from '@slow-matter/content';
import { foundingOf, spendableNotes } from './founding';
import { deliveryUnderway, contractAt, reserve } from './contracts';
import { contractView } from './traders';
import { cargoCapacity } from './travel';
import { type CommandResult, fail } from './errors';
import { cloneState } from './clone';
import { settleNotes } from './account';
import { schedule } from './events';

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
  const fuelGap = Math.max(0, contract.amount + route.fuel - route.held);
  const spaceGap = Math.max(0, contract.amount - route.cargoSpace);
  const hold = cargoCapacity(state, content, { freighter: 1 });
  const required = signed ? 0 : f.fee + f.covered;
  const gap = Math.max(0, required - spendableNotes(state));
  const latest =
    route.oneWaySeconds === null || spaceGap > 0
      ? null
      : contract.deadline - route.oneWaySeconds - 1;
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
  if (guaranteePlan(state, content)?.route.state !== 'ready') return fail('crewNotReady');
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
