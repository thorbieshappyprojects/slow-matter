import type { Content } from '@slow-matter/content';
import { reconcileLoan } from './collection';
import { schedule } from './events';
import { foundingCheck } from './founding';
import { pactBreaches, pactDeadline, pactsOf } from './pacts';
import { recordsCheck } from './records';
import type { GameState } from './state';

/** Repair same-schema saves once, on a freshly decoded draft, before time advances. */
export function restoreGame(draft: GameState, content: Content): void {
  reconcileLoan(draft, content);
  pactBreaches(draft, content);
  for (const [house, p] of Object.entries(pactsOf(draft))) {
    pactDeadline(draft, house);
    const time =
      p.status === 'offered' ? p.deadline : p.status === 'active' ? p.windowEnds : undefined;
    if (
      time !== undefined &&
      !draft.events.some((e) => e.kind === 'pactDeadline' && e.house === house && e.time === time)
    )
      schedule(draft, { kind: 'pactDeadline', house, time });
  }
  if (draft.campaign.founding?.stage === 'guaranteeOffered') {
    foundingCheck(draft, content);
    const f = draft.campaign.founding;
    if (
      f.stage === 'guaranteeOffered' &&
      !draft.events.some((e) => e.kind === 'guaranteeDeadline' && e.time === f.deadline)
    )
      schedule(draft, { kind: 'guaranteeDeadline', time: f.deadline });
  }
  if (
    draft.campaign.ending?.kind === 'independent' &&
    draft.campaign.records?.bestFortune === undefined
  )
    recordsCheck(draft, content);
}
