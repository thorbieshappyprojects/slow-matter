import type { Planet, GameState, HostileFleet } from './state';
import type { Content } from '@slow-matter/content';
import { countsValue, defendingShips } from './units';
import { floorToNumber, product } from './fraction';
import { empireDayValue } from './empireValue';

/** Armed ships based at a world, as value: what a scout counts. */
export function gatheredValue(planet: Planet, content: Content): number {
  return countsValue(defendingShips(planet), content, true);
}

/** The ships gathered at one port that make a House strike it, as value. */
export function sightingLine(state: GameState, content: Content): number {
  const s = content.houses.sighting;
  return Math.max(s.lineMin, floorToNumber(product(empireDayValue(state, content), s.lineDays)));
}

/** After a Vale demand is settled, the next sale starts it again. Mutates. */
export function demandSettled(draft: GameState, hostile: HostileFleet): void {
  if (!hostile.house || hostile.demand !== 'fuelSales') return;
  const record = draft.houses.houses[hostile.house];
  const basis = record?.demands[hostile.target];
  if (record && basis) record.demands[hostile.target] = { ...basis, stopped: true };
}

/** Whether the activity behind a demand has stopped, so the House can stand down. */
export function activityStopped(
  state: GameState,
  hostile: HostileFleet,
  content: Content,
): boolean {
  const planet = state.planets[hostile.target];
  if (!planet || hostile.demand !== 'warships') return false;
  return gatheredValue(planet, content) === 0;
}

/** A strike that answered a sighting is called off once the ships it counted have dispersed. */
export function sightingDispersed(
  state: GameState,
  hostile: HostileFleet,
  content: Content,
): boolean {
  if (hostile.sighting === undefined) return false;
  const planet = state.planets[hostile.target];
  return !planet || gatheredValue(planet, content) <= sightingLine(state, content);
}
