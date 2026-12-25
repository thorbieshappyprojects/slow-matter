import { DAY, HOUR } from './time';
import type { GameState, Founding } from './state';
import type { Content } from '@slow-matter/content';
import { contractAt, contractSites, reserve } from './contracts';
import { floorToNumber, product } from './fraction';
import { empireDayValue } from './empireValue';
import { valueOf } from './units';
import { schedule } from './events';
import { sendLetter } from './letters';
import { readAccount, settleNotes } from './account';
import { type CommandResult, fail } from './errors';
import { ownsFlagship } from './earth';
import { cloneState } from './clone';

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
  if (!ownsFlagship(state)) return fail('noDrive');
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
  if (!ownsFlagship(draft)) {
    const cost = charterCost(content);
    reserve(draft, -cost.reserve);
    settleNotes(draft, content, {
      kind: 'released',
      notes: cost.advance + cost.fee,
      party: 'assay',
    });
    f.stage = 'honoured';
    delete f.houseName;
    sendLetter(draft, content, 'assay', 'driveLost', {}, false);
    return;
  }
  f.stage = 'founded';
  draft.campaign.houseName = f.houseName;
  schedule(draft, { kind: 'distress', time: draft.time + content.notes.earth.distressDays * DAY });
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
  if (!draft.campaign.houseName || draft.campaign.rescue) return;
  settleNotes(
    draft,
    content,
    { kind: 'royalty', notes: content.notes.founding.royaltyPerWeek, party: 'crew' },
    true,
  );
  if (draft.campaign.firstRoyalty === undefined) {
    draft.campaign.firstRoyalty = draft.time;
    sendLetter(
      draft,
      content,
      'assay',
      'firstRoyalty',
      { figure: content.notes.founding.royaltyPerWeek, figure2: draft.account.notes },
      false,
    );
  }
  schedule(draft, { kind: 'crewRoyalty', time: draft.time + 7 * DAY });
}
