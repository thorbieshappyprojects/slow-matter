import type { Content } from '@slow-matter/content';
import { reconcileLoan, updateReserve } from './collection';
import { schedule } from './events';
import { planetEconomy, scheduleAffordable } from './economy';
import { syncWork } from './work';
import { foundingCheck } from './founding';
import { pactBreaches, pactDeadline, pactsOf } from './pacts';
import { recordsCheck } from './records';
import type { GameState } from './state';

/** Repair same-schema saves once, on a freshly decoded draft, before time advances. */
export function restoreGame(draft: GameState, content: Content): void {
  // Older saves did not distinguish an in-flight survey from a probe sent to a known slot.
  for (const fleet of Object.values(draft.fleets)) {
    if (fleet.mission === 'probe' && !draft.discovered.includes(fleet.target.system)) {
      fleet.survey = true;
    }
  }
  // A delivery above depot capacity could leave a payable queue without a wake-up event.
  for (const planet of Object.values(draft.planets)) {
    if (!planet.occupation)
      syncWork(draft, planet, planetEconomy(draft, planet, content).workRatePermille, content);
    if (!draft.events.some((e) => e.kind === 'queueAffordable' && e.planetId === planet.id))
      scheduleAffordable(draft, planet);
  }
  reconcileLoan(draft, content);
  if (draft.events.some((e) => e.kind === 'collectionPickup')) updateReserve(draft, content);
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
