import type { Content } from '@slow-matter/content';
import { cloneState } from './clone';
import { fail, type CommandResult } from './errors';
import { sendLetter } from './letters';
import type { GameState } from './state';

/** Credit a payment only at handover. Packing a pad or reserving notes earns nothing. */
export function creditLoan(draft: GameState, amount: number, content: Content): void {
  const ch = draft.charter;
  ch.delivered.loan += amount;
  const previous = ch.principal;
  ch.principal = Math.max(0, previous - amount);
  if (previous > 0 && ch.principal === 0 && ch.standing !== 'broken' && !draft.campaign.ending) {
    ch.fare = 'earned';
    sendLetter(draft, content, 'clerk', 'fareEarned', {}, false);
  }
}

/** Personal retirement is a confirmed ending. There is no scheduled flight in a live game. */
export function returnToEarth(state: GameState, confirmed: boolean): CommandResult {
  if (state.campaign.earth?.kind === 'return' || state.campaign.rescue?.status === 'distress')
    return fail('committed');
  if (state.charter.fare !== 'earned') return fail('fareUnavailable');
  if (!confirmed) return fail('confirmDeparture');
  const draft = cloneState(state);
  finishReturn(draft, false);
  return { ok: true, state: draft };
}
export function finishReturn(draft: GameState, byShip: boolean) {
  const c = draft.campaign;
  const independentAt = c.ending?.kind === 'independent' ? c.ending.at : undefined;
  if (byShip) c.returnedByShip = true;
  else draft.charter.fare = 'redeemed';
  c.ending = {
    kind: 'returned',
    at: draft.time,
    ...(independentAt !== undefined ? { independentAt } : {}),
  };
  draft.settings.paused = true;
  draft.inbox.push({
    kind: 'campaignEnded',
    ending: 'returned',
    house: null,
    time: draft.time,
    id: 'r' + String(draft.nextId++),
  });
}
