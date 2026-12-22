import { trimExport } from './exports';
import { recordEvidence } from './account';
import { addDebris } from './battle';
import { RESOURCES, type Content } from '@slow-matter/content';
import { cloneState } from './clone';
import { markMilestone } from './campaign';
import { levelOf, recompute, resourcesAt, settle } from './economy';
import { fail, type CommandResult } from './errors';
import { schedule, unschedule } from './events';
import { floorToNumber, product } from './fraction';
import { houseColonyAt, mapSlot, planetAt } from './map';
import { empireDayValue } from './pirates';
import { drawInt, randomUint32, worldEventCounter } from './rng';
import type {
  Coordinates,
  Decision,
  EventOf,
  GameState,
  Planet,
  ResourceAmounts,
  WarWreck,
} from './state';

/**
 * Events in the Seam (GAME_DESIGN.md section 11.4, docs/story wave 9). One framework: an event is
 * offered as a decision with a deadline, its choices and their stated consequences, and a default
 * that applies if the founder does nothing. Recurring events come at a steady pace from the
 * `events` stream; finds at a site come once per game; the flare keeps its own schedule.
 */

const HOUR = 3600;
const DAY = 86_400;

/** Each event's choices; the first is the default. */
export const CHOICES: Record<string, readonly string[]> = {
  flare: ['shelter', 'workThrough'],
  debrisCrossing: ['longerApproach', 'wait', 'risk'],
  distressCall: ['passOn', 'investigate'],
  warClosesRoute: ['ownShips', 'localBuyer'],
  pumpingMine: ['divert', 'keepPowered'],
  deadCourier: ['viaAssay', 'followSurvivor'],
  exposedVein: ['sellSurvey', 'reopen'],
  derelictShip: ['noted'],
  discountedCargo: ['decline', 'buy'],
  coolantLeak: ['divert', 'repair'],
  evacuationConvoy: ['decline', 'carry'],
  cargoAudit: ['ignore', 'presentReceipt'],
};

function sorted(state: GameState): Planet[] {
  return Object.values(state.planets)
    .filter((p) => !p.occupation)
    .sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
}

function pick<T>(draft: GameState, items: readonly T[], k: number): T | undefined {
  if (items.length === 0) return undefined;
  return items[randomUint32(draft.seed, 'events', worldEventCounter(draft) * 7 + k) % items.length];
}

/** A value in days of empire production, as resources split like a ruins find. */
function daysOfValue(
  state: GameState,
  days: { num: number; den: number },
  content: Content,
): ResourceAmounts {
  const value = floorToNumber(product(empireDayValue(state, content), days));
  const w = content.economy.valueWeights;
  const out = { metal: 0, crystal: 0, fuel: 0 };
  for (const r of RESOURCES)
    out[r] = floorToNumber(
      product(value, content.traders.ruinsFindSplit[r], { num: w[r].den, den: w[r].num }),
    );
  return out;
}

/** The harbour can place the near wrecks immediately. */
function routeWreck(draft: GameState, planet: Planet, content: Content): WarWreck {
  const target = {
    system: planet.system,
    slot: drawInt(draft, 'warWrecks', 1, content.planets.slotsPerSystem),
  };
  const { metal, crystal } = daysOfValue(draft, content.events.routeWreckDays, content);
  const debris = { metal, crystal };
  addDebris(draft, target, debris);
  remoteWreck(draft, content);
  return { target, debris };
}

/** Only a field that fills a Salvager is worth charting further along the route. */
function remoteWreck(draft: GameState, content: Content): void {
  const { systems, slotsPerSystem } = content.planets;
  const { metal, crystal } = daysOfValue(draft, content.events.remoteWreckDays, content);
  const salvager = content.shipsById.salvager;
  if (!salvager || metal + crystal < salvager.cargo) return;
  const pending = draft.traders.unchartedWrecks ?? [];
  const unknown = Array.from({ length: systems }, (_, i) => i + 1).filter(
    (n) => !draft.discovered.includes(n) && !pending.some((w) => w.target.system === n),
  );
  if (unknown.length === 0) return;
  const system = unknown[drawInt(draft, 'warWrecks', 0, unknown.length - 1)];
  if (system === undefined) return;
  pending.push({
    target: { system, slot: drawInt(draft, 'warWrecks', 1, slotsPerSystem) },
    debris: { metal, crystal },
  });
  draft.traders.unchartedWrecks = pending;
}

function addStock(
  draft: GameState,
  planet: Planet,
  amounts: ResourceAmounts,
  content: Content,
): void {
  settle(planet, draft.time);
  for (const r of RESOURCES)
    planet.stocks[r].amount = Math.max(0, planet.stocks[r].amount + amounts[r]);
  recompute(draft, planet, content);
}

/** Offers a decision and schedules its deadline. Mutates. */
function offer(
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

// --- Scheduling ---------------------------------------------------------------------------------

export function scheduleSeamEvents(draft: GameState, content: Content): void {
  const e = content.events;
  schedule(draft, {
    kind: 'seamEvent',
    time: Math.max(draft.time + e.everyHours * HOUR, e.fromDay * DAY),
  });
}

/** Which recurring events can happen now, by weight. */
function eligible(draft: GameState, content: Content): string[] {
  const out: string[] = [];
  const planets = sorted(draft);
  const ok: Record<string, boolean> = {
    debrisCrossing: Object.values(draft.fleets).some((f) => f.phase === 'outbound' && !f.route),
    distressCall: Object.values(draft.pirates.bases).some(
      (b) => b.destroyedAt === null && draft.discovered.includes(b.system),
    ),
    warClosesRoute: draft.traders.convoysStoppedUntil <= draft.time,
    derelictShip: planets.length > 0,
    discountedCargo: planets.length > 0,
    coolantLeak: planets.some(
      (p) => levelOf(p, 'fuelRefinery') > 0 && (p.leakUntil ?? 0) <= draft.time,
    ),
    evacuationConvoy: planets.some((p) => resourcesAt(p, draft.time).fuel > 0),
    cargoAudit: draft.charter.standing === 'good' && draft.charter.period >= 1,
  };
  for (const [id, weight] of Object.entries(content.events.weights))
    if (ok[id]) for (let i = 0; i < weight; i++) out.push(id);
  return out;
}

/** A recurring event comes due: one of the eligible ones is offered. Mutates. */
export function seamEvent(draft: GameState, _event: EventOf<'seamEvent'>, content: Content): void {
  scheduleSeamEvents(draft, content);
  const which = pick(draft, eligible(draft, content), 1);
  const planets = sorted(draft);
  const e = content.events;
  switch (which) {
    case 'debrisCrossing': {
      const fleet = pick(
        draft,
        Object.values(draft.fleets)
          .filter((f) => f.phase === 'outbound' && !f.route)
          .sort((a, b) => a.id.localeCompare(b.id)),
        2,
      );
      if (!fleet) return;
      const hours = Math.max(
        1,
        Math.min(e.decisionHours, Math.floor((fleet.arriveAt - draft.time) / HOUR)),
      );
      offer(draft, content, 'debrisCrossing', { fleetId: fleet.id, target: fleet.target }, hours);
      return;
    }
    case 'distressCall': {
      const base = pick(
        draft,
        Object.values(draft.pirates.bases)
          .filter((b) => b.destroyedAt === null && draft.discovered.includes(b.system))
          .sort((a, b) => a.id.localeCompare(b.id)),
        3,
      );
      if (base)
        offer(draft, content, 'distressCall', { target: { system: base.system, slot: base.slot } });
      return;
    }
    case 'warClosesRoute': {
      const planet = pick(draft, planets, 4);
      if (!planet) return;
      const { target, debris } = routeWreck(draft, planet, content);
      offer(draft, content, 'warClosesRoute', {
        planetId: planet.id,
        target,
        amount: debris.metal + debris.crystal,
      });
      return;
    }
    case 'derelictShip': {
      const planet = pick(draft, planets, 5);
      if (!planet) return;
      const found = daysOfValue(draft, e.findDays, content);
      addDebris(draft, planet, found);
      offer(draft, content, 'derelictShip', {
        planetId: planet.id,
        target: { system: planet.system, slot: planet.slot },
        amount: found.metal + found.crystal,
      });
      return;
    }
    case 'discountedCargo': {
      const planet = pick(draft, planets, 6);
      if (planet)
        offer(draft, content, 'discountedCargo', { planetId: planet.id, amount: e.discountMax });
      return;
    }
    case 'coolantLeak': {
      const planet = pick(
        draft,
        planets.filter((p) => levelOf(p, 'fuelRefinery') > 0 && (p.leakUntil ?? 0) <= draft.time),
        7,
      );
      if (planet) offer(draft, content, 'coolantLeak', { planetId: planet.id });
      return;
    }
    case 'evacuationConvoy': {
      const planet = pick(
        draft,
        planets.filter((p) => resourcesAt(p, draft.time).fuel > 0),
        8,
      );
      if (planet) offer(draft, content, 'evacuationConvoy', { planetId: planet.id });
      return;
    }
    case 'cargoAudit': {
      const home = planets.find((p) => p.homeworld);
      if (home) offer(draft, content, 'cargoAudit', { planetId: home.id });
      return;
    }
  }
}

/** The flare: the light arrives first, and the founder has a little time before the particles. */
export function offerFlare(draft: GameState, planet: Planet, content: Content): void {
  offer(draft, content, 'flare', { planetId: planet.id }, content.events.flareWarningHours);
}

/** A survey turns up a site: a pumping mine at an abandoned mine, a fresh vein at ruins. Once each. */
export function eventsOnSurvey(draft: GameState, system: number, content: Content): void {
  for (let slot = 1; slot <= content.planets.slotsPerSystem; slot++) {
    const c = { system, slot };
    const site = mapSlot(draft, content, c);
    if (site.kind !== 'planet') continue;
    if (planetAt(draft, c) || houseColonyAt(draft, c)) continue;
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

// --- Resolution ---------------------------------------------------------------------------------

/** Applies a choice. Mutates. */
function resolve(draft: GameState, d: Decision, choice: string, content: Content): void {
  const e = content.events;
  const planet = d.planetId ? draft.planets[d.planetId] : undefined;
  const home = sorted(draft).find((p) => p.homeworld) ?? sorted(draft)[0];
  switch (d.event) {
    case 'flare': {
      if (!planet) break;
      settle(planet, draft.time);
      planet.flareUntil = draft.time + content.settings.solarFlare.hours * HOUR;
      planet.flareShelter = choice === 'shelter';
      // Working through the storm keeps half the arrays' output and burns out one level of them.
      if (choice === 'workThrough' && levelOf(planet, 'solarArray') > 0)
        planet.buildings.solarArray = levelOf(planet, 'solarArray') - 1;
      recompute(draft, planet, content);
      schedule(draft, { kind: 'solarFlareEnd', time: planet.flareUntil, planetId: planet.id });
      draft.inbox.push({
        id: `r${String(draft.nextId++)}`,
        time: draft.time,
        kind: 'solarFlare',
        planetId: planet.id,
        until: planet.flareUntil,
      });
      break;
    }
    case 'debrisCrossing': {
      const fleet = d.fleetId ? draft.fleets[d.fleetId] : undefined;
      if (fleet?.phase !== 'outbound') break;
      if (choice === 'risk') {
        // Grit through the radiators: a share of every stack is lost.
        for (const [id, n] of Object.entries(fleet.ships))
          fleet.ships[id] = n - floorToNumber(product(n, e.debrisLossShare));
        trimExport(draft, fleet, content);
        break;
      }
      const delay =
        choice === 'wait'
          ? e.debrisWaitHours * HOUR
          : floorToNumber(product(fleet.arriveAt - fleet.departAt, e.debrisDelayShare));
      unschedule(draft, (x) => x.kind === 'fleetArrive' && x.fleetId === fleet.id);
      // Shift only outstanding stops. Already passed or paid stops stay cleared.
      for (const stop of draft.events)
        if (stop.kind === 'interception' && stop.fleetId === fleet.id) stop.time += delay;
      draft.events.sort((a, b) => a.time - b.time || a.seq - b.seq);
      fleet.arriveAt += delay;
      schedule(draft, { kind: 'fleetArrive', time: fleet.arriveAt, fleetId: fleet.id });
      break;
    }
    case 'distressCall': {
      if (!d.target) break;
      if (choice === 'investigate') {
        // The wreck is real, and so is what keeps station beyond it: a field to salvage, guarded.
        const found = daysOfValue(draft, e.findDays, content);
        addDebris(draft, d.target, { metal: found.metal * 2, crystal: found.crystal * 2 });
      } else if (home) addStock(draft, home, daysOfValue(draft, e.feeDays, content), content);
      break;
    }
    case 'warClosesRoute': {
      // Older saves can have an unanswered notice without a site.
      if (!d.target && planet) {
        const wreck = routeWreck(draft, planet, content);
        draft.inbox.push({
          id: `r${String(draft.nextId++)}`,
          time: draft.time,
          kind: 'warWreck',
          ...wreck,
        });
      }
      draft.traders.convoysStoppedUntil = Math.max(
        draft.traders.convoysStoppedUntil,
        draft.time + e.convoysStopHours * HOUR,
      );
      if (choice === 'localBuyer' && planet) {
        // A local buyer takes a share of the metal at a poor price, paid in fuel.
        const metal = floorToNumber(
          product(resourcesAt(planet, draft.time).metal, e.localBuyerShare),
        );
        const w = content.economy.valueWeights;
        const fuel = floorToNumber(
          product(metal, e.localBuyerPrice, { num: w.fuel.den, den: w.fuel.num }),
        );
        addStock(draft, planet, { metal: -metal, crystal: 0, fuel }, content);
      }
      break;
    }
    case 'pumpingMine':
    case 'exposedVein':
    case 'deadCourier': {
      // Kept powered or reopened, the site pays more when settled; sold, it pays now.
      if (d.target)
        markMilestone(draft, `site:${String(d.target.system)}:${String(d.target.slot)}:${choice}`);
      if (home && (choice === 'sellSurvey' || choice === 'viaAssay'))
        addStock(
          draft,
          home,
          daysOfValue(draft, choice === 'sellSurvey' ? e.surveyDays : e.feeDays, content),
          content,
        );
      if (home && choice === 'followSurvivor')
        addStock(draft, home, daysOfValue(draft, e.findDays, content), content);
      break;
    }
    case 'discountedCargo': {
      if (choice !== 'buy' || !planet) break;
      // Metal for crystal at the plain value weights, no fee, up to the cap.
      const metal = Math.min(d.amount, resourcesAt(planet, draft.time).metal);
      const w = content.economy.valueWeights;
      const crystal = floorToNumber(
        product(metal, w.metal, { num: w.crystal.den, den: w.crystal.num }),
      );
      addStock(draft, planet, { metal: -metal, crystal, fuel: 0 }, content);
      break;
    }
    case 'coolantLeak': {
      if (!planet) break;
      if (choice === 'repair') {
        const cost = daysOfValue(draft, e.leakRepairDays, content);
        addStock(
          draft,
          planet,
          { metal: -cost.metal - cost.crystal, crystal: 0, fuel: 0 },
          content,
        );
        break;
      }
      settle(planet, draft.time);
      planet.leakUntil = draft.time + e.leakHours * HOUR;
      recompute(draft, planet, content);
      schedule(draft, { kind: 'solarFlareEnd', time: planet.leakUntil, planetId: planet.id });
      break;
    }
    case 'evacuationConvoy': {
      if (choice !== 'carry' || !planet) break;
      // Pact evidence: Orrel's harbourmaster remembers who fuelled the evacuation.
      recordEvidence(draft, { house: 'orrel', action: 'evacuationAided' });
      const fuel = daysOfValue(draft, e.evacuationFuelDays, content);
      addStock(
        draft,
        planet,
        { metal: 0, crystal: 0, fuel: -(fuel.metal + fuel.crystal + fuel.fuel) },
        content,
      );
      settle(planet, draft.time);
      planet.boostUntil = draft.time + e.boostDays * DAY;
      recompute(draft, planet, content);
      schedule(draft, { kind: 'solarFlareEnd', time: planet.boostUntil, planetId: planet.id });
      break;
    }
    case 'cargoAudit': {
      // Unanswered, the clerk adds the disputed line to what is carried to the next collection.
      if (choice === 'ignore') {
        const value = floorToNumber(product(empireDayValue(draft, content), e.auditDays));
        draft.charter.carried.royalty.metal += value;
      }
      break;
    }
  }
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'decisionMade',
    event: d.event,
    choice,
    planetId: d.planetId,
  });
}

export interface Decide {
  type: 'decide';
  decisionId: string;
  choice: string;
}

/** The founder answers. Timed events (the flare) keep the answer until their moment. */
export function decide(state: GameState, cmd: Decide, content: Content): CommandResult {
  const d = state.decisions[cmd.decisionId];
  if (!d || d.chosen !== null) return fail('unknownDecision');
  if (!(CHOICES[d.event] ?? []).includes(cmd.choice)) return fail('unknownChoice');
  const draft = cloneState(state);
  const mine = draft.decisions[cmd.decisionId] as Decision;
  if (mine.event === 'flare') {
    mine.chosen = cmd.choice;
    return { ok: true, state: draft };
  }
  Reflect.deleteProperty(draft.decisions, mine.id);
  unschedule(draft, (e) => e.kind === 'decisionDue' && e.decisionId === mine.id);
  resolve(draft, mine, cmd.choice, content);
  return { ok: true, state: draft };
}

/** The deadline: the chosen answer, or the default. Mutates. */
export function decisionDue(
  draft: GameState,
  event: EventOf<'decisionDue'>,
  content: Content,
): void {
  const d = draft.decisions[event.decisionId];
  if (!d) return;
  Reflect.deleteProperty(draft.decisions, d.id);
  resolve(draft, d, d.chosen ?? CHOICES[d.event]?.[0] ?? '', content);
}

/** Open decisions, soonest first, for Home. */
export function openDecisions(state: GameState): Decision[] {
  return Object.values(state.decisions).sort(
    (a, b) => a.deadline - b.deadline || a.id.localeCompare(b.id),
  );
}
