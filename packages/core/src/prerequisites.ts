import type { Content } from '@slow-matter/content';
import { researchRequires } from './researchCosts';
import type { GameState, Planet, QueueItem, ResearchItem } from './state';

type Job = Pick<QueueItem, 'building' | 'level'> | Pick<ResearchItem, 'research' | 'level'>;

export interface Prerequisite {
  kind: 'building' | 'research';
  id: string;
  level: number;
  order?: string;
}

/** Completed research is shared. Only promises from this planet can support another order. */
export function prerequisites(
  state: GameState,
  planet: Planet,
  job: Job,
  content: Content,
): Prerequisite[] {
  const needs: Prerequisite[] = [];
  const req =
    'building' in job
      ? content.buildingsById[job.building]?.requires
      : researchRequires(content, job.research, job.level);
  if (!req) return needs;
  const buildings = 'labLevel' in req ? { researchLab: req.labLevel } : req.buildings;
  for (const [id, level] of Object.entries(buildings)) {
    if ((planet.buildings[id] ?? 0) >= level) continue;
    const queued = planet.queue.find((q) => q.building === id && q.level === level);
    needs.push({ kind: 'building', id, level, ...(queued && { order: queued.id }) });
  }
  for (const [id, level] of Object.entries(req.research)) {
    if ((state.research.levels[id] ?? 0) >= level) continue;
    const queued = state.research.queue.find(
      (q) => q.planetId === planet.id && q.research === id && q.level === level,
    );
    needs.push({ kind: 'research', id, level, ...(queued && { order: queued.id }) });
  }
  return needs;
}

export function requiredBy(state: GameState, planet: Planet, order: string, content: Content) {
  return [...planet.queue, ...state.research.queue.filter((q) => q.planetId === planet.id)].find(
    (q) => prerequisites(state, planet, q, content).some((n) => n.order === order),
  );
}

/** Try both queues in their proposed order, crossing off jobs as their prerequisites
 * are reached. A stalled pair of heads is a dependency cycle or an inverted order. */
export function validOrder(
  state: GameState,
  planet: Planet,
  content: Content,
  builds = planet.queue,
  lab = state.research.queue.filter((q) => q.planetId === planet.id),
): boolean {
  const done = new Set<string>();
  const ready = (job: QueueItem | ResearchItem) =>
    prerequisites(state, planet, job, content).every((n) => {
      // Raids can damage economy buildings and flares can remove Solar Arrays.
      // A missing level or a repair ordered AFTER the dependent may leave that
      // job blocked across saves. Original IDs keep their age through Pay first.
      // buildIndex still requires completed levels before payment or startup.
      if (
        n.kind === 'building' &&
        content.buildingsById[n.id]?.category === 'economy' &&
        (!n.order || Number(n.order.slice(1)) > Number(job.id.slice(1)))
      )
        return true;
      // Occupation can clear a promised Lab upgrade.
      if (!n.order) return n.kind === 'building' && n.id === 'researchLab' && !job.paid;
      return !job.paid && done.has(n.order);
    });
  let b = 0,
    r = 0;
  while (b < builds.length || r < lab.length) {
    const building = builds[b],
      research = lab[r];
    if (building && ready(building)) {
      done.add(building.id);
      b++;
    } else if (research && ready(research)) {
      done.add(research.id);
      r++;
    } else return false;
  }
  return true;
}
