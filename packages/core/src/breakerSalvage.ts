import type { Content } from '@slow-matter/content';
import { schedule } from './events';
import { addDebris } from './battle';
import { baseAt, houseColonyAt, mapSlot, planetAt, regionOf } from './map';
import type { Coordinates } from './state';
import type { BreakerSalvage, Debris, GameState, PirateBase, Planet } from './state';
import { coordKey } from './state';
import { distance, travelSeconds } from './travel';

/**
 * Breakers strip wrecks (GAME_DESIGN.md section 9, 2026-12-15). Every yard keeps Salvagers. After a
 * raid on one of the founder's planets leaves a wreck field, the nearest live yard of the raid's
 * region sends them, at a Salvager's speed. Like the founder's own Salvagers, they are not stopped
 * by defences or ships in orbit: whoever reaches the field first takes it. A Sensor Array on the
 * planet sees them leave. They take what their holds carry and fly home.
 */

const DAY = 86_400;

function report(draft: GameState) {
  return { id: `r${String(draft.nextId++)}`, time: draft.time };
}

function tierSalvagers(content: Content, base: PirateBase): number {
  const tiers = content.pirates.baseTiers;
  return tiers[Math.min(base.tier, tiers.length) - 1]?.salvagers ?? 0;
}

/** The yard's Salvagers at home, with those the founder destroyed replaced a day later. Mutates. */
function salvagersAt(draft: GameState, base: PirateBase, content: Content): number {
  const full = tierSalvagers(content, base);
  const away = Object.values(draft.pirates.salvage)
    .filter((r) => r.baseId === base.id && r.generation === base.generation)
    .reduce((sum, r) => sum + r.salvagers, 0);
  const lost = base.salvagersLostAt;
  if (lost !== undefined && draft.time >= lost + DAY) {
    base.ships.salvager = Math.max(0, full - away);
    Reflect.deleteProperty(base, 'salvagersLostAt');
  }
  return base.ships.salvager ?? 0;
}

// A survey exposes the old crew's orbital equipment. The pump protects a separate ground find.
export function chartMineFields(draft: GameState, system: number, content: Content): void {
  for (let slot = 1; slot <= content.planets.slotsPerSystem; slot++) {
    const target = { system, slot };
    const site = mapSlot(draft, content, target);
    if (
      site.kind !== 'planet' ||
      site.trait !== 'lapsedWorks' ||
      planetAt(draft, target) ||
      baseAt(draft, target) ||
      houseColonyAt(draft, target)
    )
      continue;
    const key = 'mineField:' + coordKey(target);
    if (draft.campaign.milestones.includes(key)) continue;
    draft.campaign.milestones = [...draft.campaign.milestones, key];
    const field = content.planets.mineField;
    addDebris(draft, target, { metal: field.metal, crystal: field.crystal });
    schedule(draft, { kind: 'mineSalvage', time: draft.time + field.intervalHours * 3600, target });
  }
}

export function workMineField(draft: GameState, target: Coordinates, content: Content): void {
  if (!draft.debris[coordKey(target)] || planetAt(draft, target)) return;
  sendBreakerSalvage(draft, regionOf(target.system, content), target, content);
  schedule(draft, {
    kind: 'mineSalvage',
    time: draft.time + content.planets.mineField.intervalHours * 3600,
    target,
  });
}

/** After a raid on a planet: the yard sends its Salvagers if a wreck field is left. Mutates. */
export function sendBreakerSalvage(
  draft: GameState,
  region: number,
  planet: Planet | Coordinates,
  content: Content,
): void {
  const target = { system: planet.system, slot: planet.slot };
  const field = draft.debris[coordKey(target)];
  if (!field || field.metal + field.crystal === 0) return;
  // One run per field: a second raid on the same wrecks waits for the first.
  if (Object.values(draft.pirates.salvage).some((r) => coordKey(r.target) === coordKey(target)))
    return;
  const ship = content.shipsById.salvager;
  if (!ship) return;
  const yards = Object.values(draft.pirates.bases)
    .filter((b) => b.region === region && b.destroyedAt === null)
    .map((b) => ({ b, dist: distance(b, target, content) }))
    .sort((a, b) => a.dist - b.dist || a.b.id.localeCompare(b.b.id));
  for (const { b, dist } of yards) {
    const count = salvagersAt(draft, b, content);
    if (count === 0) continue;
    b.ships.salvager = 0;
    const run: BreakerSalvage = {
      id: `bs${String(draft.nextId++)}`,
      baseId: b.id,
      generation: b.generation,
      planetId: 'id' in planet ? planet.id : null,
      target,
      salvagers: count,
      arriveAt: draft.time + travelSeconds(draft, content, dist, ship.speed, 100),
    };
    draft.pirates.salvage[run.id] = run;
    schedule(draft, { kind: 'breakerSalvageArrive', time: run.arriveAt, runId: run.id });
    if ('buildings' in planet && (planet.buildings.sensorArray ?? 0) >= 1)
      draft.inbox.push({
        ...report(draft),
        kind: 'salvageSighted',
        planetId: planet.id,
        salvagers: count,
        arriveAt: run.arriveAt,
      });
    return;
  }
}

/** The Salvagers reach the field: they load what their holds carry and turn for home. Mutates. */
export function breakerSalvageArrives(draft: GameState, runId: string, content: Content): void {
  const run = draft.pirates.salvage[runId];
  if (!run) return;
  const key = coordKey(run.target);
  const field = draft.debris[key];
  const room = (content.shipsById.salvager?.cargo ?? 0) * run.salvagers;
  const taken: Debris = { metal: 0, crystal: 0 };
  if (field) {
    const total = field.metal + field.crystal;
    const take = Math.min(room, total);
    taken.metal = total === 0 ? 0 : Math.floor((field.metal * take) / total);
    taken.crystal = Math.min(field.crystal, take - taken.metal);
    const left = { metal: field.metal - taken.metal, crystal: field.crystal - taken.crystal };
    if (left.metal + left.crystal === 0) Reflect.deleteProperty(draft.debris, key);
    else draft.debris[key] = left;
  }
  if (run.planetId)
    draft.inbox.push({
      ...report(draft),
      kind: 'wreckStripped',
      planetId: run.planetId,
      target: { ...run.target },
      taken,
    });
  const base = draft.pirates.bases[run.baseId];
  const back = base
    ? travelSeconds(
        draft,
        content,
        distance(base, run.target, content),
        content.shipsById.salvager?.speed ?? 100,
        100,
      )
    : 0;
  run.returnAt = draft.time + back;
  schedule(draft, { kind: 'breakerSalvageHome', time: run.returnAt, runId: run.id });
}

/** Home again: the Salvagers rejoin their yard, unless it was destroyed meanwhile. Mutates. */
export function breakerSalvageHome(draft: GameState, runId: string, content: Content): void {
  const run = draft.pirates.salvage[runId];
  if (!run) return;
  Reflect.deleteProperty(draft.pirates.salvage, runId);
  const base = draft.pirates.bases[run.baseId];
  if (!base || base.destroyedAt !== null || base.generation !== run.generation) return;
  base.ships.salvager = Math.min(
    tierSalvagers(content, base),
    (base.ships.salvager ?? 0) + run.salvagers,
  );
}
