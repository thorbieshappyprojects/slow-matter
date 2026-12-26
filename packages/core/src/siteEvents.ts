import type { Content } from '@slow-matter/content';
import { chartMineFields } from './breakerSalvage';
import { schedule } from './events';
import { markMilestone } from './milestones';
import { baseAt, houseColonyAt, mapSlot, planetAt } from './map';
import type { Coordinates, Decision, GameState } from './state';

const HOUR = 3600;

/** Offers a decision and schedules its deadline. Mutates. */
export function offer(
  draft: GameState,
  content: Content,
  event: string,
  where: { planetId?: string; target?: Coordinates; fleetId?: string; amount?: number },
  hours = content.events.decisionHours,
): void {
  const d: Decision = {
    id: `d${String(draft.nextId++)}`,
    event,
    planetId: where.planetId ?? null,
    target: where.target ? { ...where.target } : null,
    fleetId: where.fleetId ?? null,
    amount: where.amount ?? 0,
    offeredAt: draft.time,
    deadline: draft.time + hours * HOUR,
    chosen: null,
  };
  draft.decisions[d.id] = d;
  schedule(draft, { kind: 'decisionDue', time: d.deadline, decisionId: d.id });
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'decisionOffered',
    decisionId: d.id,
    event,
    planetId: d.planetId,
    target: d.target,
    deadline: d.deadline,
    amount: d.amount,
  });
}

/** A survey turns up a site: a pumping mine at an abandoned mine, a fresh vein at ruins. Once each. */
export function eventsOnSurvey(draft: GameState, system: number, content: Content): void {
  chartMineFields(draft, system, content);
  for (let slot = 1; slot <= content.planets.slotsPerSystem; slot++) {
    const c = { system, slot };
    const site = mapSlot(draft, content, c);
    if (site.kind !== 'planet') continue;
    if (planetAt(draft, c) || houseColonyAt(draft, c) || baseAt(draft, c)) continue;
    const m = draft.campaign.milestones;
    if (site.trait === 'lapsedWorks' && !m.includes('event:pumpingMine')) {
      markMilestone(draft, 'event:pumpingMine');
      offer(draft, content, 'pumpingMine', { target: c });
    } else if (site.trait === 'ruins' && !m.includes('event:exposedVein')) {
      markMilestone(draft, 'event:exposedVein');
      offer(draft, content, 'exposedVein', { target: c });
    }
  }
}

/** The first salvage that finds anything carries a dead courier's mail. Once. */
export function eventsOnSalvage(draft: GameState, target: Coordinates, content: Content): void {
  if (draft.campaign.milestones.includes('event:deadCourier')) return;
  markMilestone(draft, 'event:deadCourier');
  offer(draft, content, 'deadCourier', { target });
}
