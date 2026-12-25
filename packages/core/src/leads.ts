import { accountOf, licenceLevel } from './account';
import type { Content } from '@slow-matter/content';
import { markMilestone } from './milestones';
import { discover } from './map';
import type { Coordinates, GameState, PlanetId } from './state';

/**
 * The investigation (GAME_DESIGN.md section 11.2e, docs/story wave 8): the former charters' records,
 * found in any order. Each step is a milestone `lead:<lead>:<step>` and one entry in the inbox from
 * whoever could know it: the instruments, Kit, the Assay, or Mara herself. Nothing here gates play;
 * the one action it offers is carrying Mara's lot eighteen on an export.
 */

export function maraLedger(content: Content) {
  const { crew, fare, cash } = content.leads.mara;
  const total = crew * fare;
  return { cash, total, due: total - cash };
}

export type LeadStep = { lead: string; step: string; sender: string };

const has = (state: GameState, lead: string, step: string) =>
  state.campaign.milestones.includes(`lead:${lead}:${step}`);

/** Delivers a step once: the milestone and its entry. Mutates. */
export function findLead(
  draft: GameState,
  lead: string,
  step: string,
  sender: string,
  where: { planetId?: PlanetId; target?: Coordinates; figure?: number } = {},
): void {
  if (has(draft, lead, step)) return;
  markMilestone(draft, `lead:${lead}:${step}`);
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'letter',
    sender,
    letter: `${lead}.${step}`,
    planetId: where.planetId ?? null,
    target: where.target ? { ...where.target } : null,
    period: null,
    figure: where.figure ?? null,
    extra: null,
  });
}

/** Mara's lot eighteen can be carried: Mara has been met, and the lot is not yet delivered. */
export function lotReady(state: GameState): boolean {
  return (
    has(state, 'mara', 'meeting') &&
    !has(state, 'mara', 'lot') &&
    !Object.values(state.fleets).some((f) => f.phase === 'outbound' && f.export?.lot)
  );
}

/** A building finished on the charter world: the scales, then the pipe. Mutates. */
export function leadsOnBuild(draft: GameState, planetId: PlanetId, building: string): void {
  const planet = draft.planets[planetId];
  if (!planet?.homeworld) return;
  if (building === 'metalMine') findLead(draft, 'mara', 'scales', 'log', { planetId });
  else if (has(draft, 'mara', 'scales')) findLead(draft, 'mara', 'pipe', 'kit', { planetId });
}

/** The first collection brings the Assay's copy of Mara's ticket. Mutates. */
export function leadsOnPickup(draft: GameState): void {
  const home = Object.values(draft.planets).find((p) => p.homeworld);
  findLead(draft, 'mara', 'ticket', 'assay', home ? { planetId: home.id } : {});
}

/**
 * A probe reads a place: a Breaker yard gives the tug's registration and its log, South Cut's
 * system its launch panel, Tank Farm and Junction their old owners. Mutates.
 */
export function leadsOnProbe(draft: GameState, target: Coordinates): void {
  const yard = Object.values(draft.pirates.bases).some(
    (b) => b.system === target.system && b.slot === target.slot,
  );
  if (yard) findLead(draft, 'mara', 'tug', 'assay', { target });
  const colony = Object.values(draft.houses.colonies).find(
    (c) => c.system === target.system && c.slot === target.slot,
  );
  if (colony?.nameKey === 'houseColony.tankFarm')
    findLead(draft, 'neri', 'receipt', 'kit', { target });
  if (colony?.nameKey === 'houseColony.junction')
    findLead(draft, 'anik', 'orders', 'kit', { target });
  if (colony?.house === 'lambda') leadsAtLambdaPlace(draft, colony.nameKey, target);
}

/** Lambda's four empty places and what each record holds (sealed review, 2026-12-14). */
const LAMBDA_RECORDS: Record<string, string> = {
  'houseColony.tally': 'tally',
  'houseColony.proof': 'proof',
  'houseColony.seal': 'seal',
  'houseColony.standard': 'standard',
};

/**
 * A probe or a raid reads one of Lambda's places: its record, once, from the Assay's copy. Tally's
 * register charts Lambda's other places; Proof's own assay serves as a licence for the next Seam
 * Studies level. Seal's standing orders halve tribute to Lambda and Standard's buyer list shows
 * Lambda's margin (both read where they apply). Mutates.
 */
export function leadsAtLambdaPlace(draft: GameState, nameKey: string, target: Coordinates): void {
  const step = LAMBDA_RECORDS[nameKey];
  if (!step || has(draft, 'lambda', step)) return;
  findLead(draft, 'lambda', step, 'assay', { target });
  if (step === 'tally')
    for (const c of Object.values(draft.houses.colonies).sort((a, b) => a.system - b.system))
      if (c.house === 'lambda') discover(draft, c.system);
  if (step === 'proof') {
    const account = accountOf(draft);
    if (!account.licences.extraction)
      account.licences.extraction = {
        house: 'lambda',
        level: licenceLevel(draft, 'extraction'),
        arrivesAt: null,
      };
  }
}

/** Whether a lead step is known: for the records that pay where they apply. */
export function leadKnown(state: GameState, lead: string, step: string): boolean {
  return has(state, lead, step);
}

/** A system surveyed: South Cut's launch panel lies in its system. Mutates. */
export function leadsOnSurvey(draft: GameState, system: number, content: Content): void {
  if (system === content.leads.southCutSystem)
    findLead(draft, 'southCut', 'panel', 'kit', { target: { system, slot: 1 } });
}

/** After the tug's log, the next convoy brings Mara's own letter. Mutates. */
export function leadsOnConvoy(draft: GameState): void {
  if (has(draft, 'mara', 'tug')) findLead(draft, 'mara', 'meeting', 'mara');
}

/** Lot eighteen delivered with an export: Kit closes the ticket. Mutates. */
export function leadsOnLot(draft: GameState, fee: number): void {
  findLead(draft, 'mara', 'lot', 'kit', { figure: fee });
}

/** Seam Studies: one finding per level up to eight, read by Kit against the old records. Mutates. */
export function leadsOnResearch(draft: GameState, research: string, level: number): void {
  if (research !== 'extraction' || level < 1 || level > 8) return;
  findLead(draft, 'finding', String(level), 'kit');
}

/** The leads in a fixed order with the steps found, for the Leads list. */
export function leadsView(state: GameState, content: Content): { lead: string; steps: string[] }[] {
  return content.leads.order
    .map((l) => ({ lead: l.id, steps: l.steps.filter((s) => has(state, l.id, s)) }))
    .filter((l) => l.steps.length > 0);
}
