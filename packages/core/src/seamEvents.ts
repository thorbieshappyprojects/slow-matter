import { offer } from './siteEvents';
import { trimExport } from './exports';
import { recordEvidence } from './account';
import { addDebris } from './battle';
import { RESOURCES, type Content } from '@slow-matter/content';
import { cloneState } from './clone';
import { markMilestone } from './milestones';
import { levelOf, recompute, resourcesAt, settle } from './economy';
import { fail, type CommandErrorCode, type CommandResult } from './errors';
import { fleetBlocker, type SendFleet } from './fleets';
import { coordKey, type Debris } from './state';
import { schedule, unschedule } from './events';
import { floorToNumber, product } from './fraction';
import { empireDayValue } from './empireValue';
import { drawInt, randomUint32, worldEventCounter } from './rng';
import type {
  Coordinates,
  Decision,
  DecisionEffect,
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

// --- Scheduling ---------------------------------------------------------------------------------

export function scheduleSeamEvents(draft: GameState, content: Content): void {
  const e = content.events;
  schedule(draft, {
    kind: 'seamEvent',
    time: Math.max(draft.time + e.everyHours * HOUR, e.fromDay * DAY),
  });
}

/** Find a real launch order, including a lower throttle if fuel is tight. A pending
 * field is visible only to this preview until the founder actually marks the wreck. */
export function salvagePlan(
  state: GameState,
  target: Coordinates,
  content: Content,
  preferred?: string,
  pending?: Debris,
): { command: SendFleet; error: null } | { command: null; error: CommandErrorCode } {
  const preview = pending
    ? { ...state, debris: { ...state.debris, [coordKey(target)]: pending } }
    : state;
  const origins = sorted(state).filter((p) => (p.ships.salvager ?? 0) > 0);
  origins.sort((a, b) => Number(b.id === preferred) - Number(a.id === preferred));
  for (const p of origins) {
    for (const throttle of [100, content.travel.minThrottlePercent]) {
      const command: SendFleet = {
        type: 'sendFleet',
        origin: p.id,
        target,
        mission: 'salvage',
        ships: { salvager: 1 },
        cargo: { metal: 0, crystal: 0, fuel: 0 },
        throttle,
      };
      const error = fleetBlocker(preview, content, command);
      if (!error) return { command, error: null };
      if (error !== 'insufficientFuel') return { command: null, error };
    }
  }
  return { command: null, error: origins.length ? 'insufficientFuel' : 'missionNeedsSalvager' };
}

/** A recurring event comes due. Draw only from places where the offer can be used. */
export function seamEvent(draft: GameState, _event: EventOf<'seamEvent'>, content: Content): void {
  scheduleSeamEvents(draft, content);
  const planets = sorted(draft);
  const e = content.events;
  const found = daysOfValue(draft, e.findDays, content);
  const canSalvage = (target: Coordinates) =>
    found.metal + found.crystal > 0 && !salvagePlan(draft, target, content, undefined, found).error;
  const yards = Object.values(draft.pirates.bases)
    .filter((b) => b.destroyedAt === null && draft.discovered.includes(b.system) && canSalvage(b))
    .sort((a, b) => a.id.localeCompare(b.id));
  const orbits = planets.filter(canSalvage);
  const buyers = planets.filter(
    (p) => crystalForMetal(Math.min(e.discountMax, resourcesAt(p, draft.time).metal), content) > 0,
  );
  const fuel = evacuationFuel(draft, content);
  const suppliers = planets.filter((p) => fuel > 0 && resourcesAt(p, draft.time).fuel >= fuel);
  const out: string[] = [];
  const ok: Record<string, boolean> = {
    debrisCrossing: Object.values(draft.fleets).some((f) => f.phase === 'outbound' && !f.route),
    distressCall: yards.length > 0,
    warClosesRoute: planets.length > 0 && draft.traders.convoysStoppedUntil <= draft.time,
    derelictShip: orbits.length > 0,
    discountedCargo: buyers.length > 0,
    coolantLeak: planets.some(
      (p) => levelOf(p, 'fuelRefinery') > 0 && (p.leakUntil ?? 0) <= draft.time,
    ),
    evacuationConvoy: suppliers.length > 0,
    cargoAudit: draft.charter.standing === 'good' && draft.charter.period >= 1,
  };
  for (const [id, weight] of Object.entries(content.events.weights))
    if (ok[id]) for (let i = 0; i < weight; i++) out.push(id);
  const which = pick(draft, out, 1);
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
      const base = pick(draft, yards, 3);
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
      const planet = pick(draft, orbits, 5);
      if (!planet) return;
      addDebris(draft, planet, found);
      offer(draft, content, 'derelictShip', {
        planetId: planet.id,
        target: { system: planet.system, slot: planet.slot },
        amount: found.metal + found.crystal,
      });
      return;
    }
    case 'discountedCargo': {
      const planet = pick(draft, buyers, 6);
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
      const planet = pick(draft, suppliers, 8);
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

// --- Resolution ---------------------------------------------------------------------------------

function crystalForMetal(metal: number, content: Content): number {
  const w = content.economy.valueWeights;
  return floorToNumber(product(metal, w.metal, { num: w.crystal.den, den: w.crystal.num }));
}

function evacuationFuel(state: GameState, content: Content): number {
  const fuel = daysOfValue(state, content.events.evacuationFuelDays, content);
  return fuel.metal + fuel.crystal + fuel.fuel;
}

/** Quote the full requirement even while the player is still saving for it. */
export function decisionEffect(
  state: GameState,
  d: Decision,
  choice: string,
  content: Content,
): DecisionEffect {
  const e = content.events;
  const p = d.planetId ? state.planets[d.planetId] : undefined;
  const stock = p ? resourcesAt(p, state.time) : null;
  if (d.event === 'debrisCrossing' && d.fleetId) {
    const f = state.fleets[d.fleetId];
    if (!f || f.phase !== 'outbound') return {};
    if (choice === 'risk') {
      const lost: Record<string, number> = {};
      for (const [id, n] of Object.entries(f.ships))
        lost[id] = floorToNumber(product(n, e.debrisLossShare));
      return { lost };
    }
    const delay =
      choice === 'wait'
        ? e.debrisWaitHours * HOUR
        : floorToNumber(product(f.arriveAt - f.departAt, e.debrisDelayShare));
    return { delay, arrival: f.arriveAt + delay };
  }
  if (choice === 'ignore' && d.event === 'cargoAudit')
    return { charge: floorToNumber(product(empireDayValue(state, content), e.auditDays)) };
  if (choice === 'investigate') {
    const found = daysOfValue(state, e.findDays, content);
    return { debris: { metal: found.metal * 2, crystal: found.crystal * 2 } };
  }
  if (['passOn', 'viaAssay', 'sellSurvey', 'followSurvivor'].includes(choice)) {
    const sites = sorted(state);
    const home = sites.find((p) => p.homeworld) ?? sites[0];
    const days =
      choice === 'sellSurvey' ? e.surveyDays : choice === 'followSurvivor' ? e.findDays : e.feeDays;
    return home
      ? { transfer: { planetId: home.id, amounts: daysOfValue(state, days, content) } }
      : {};
  }
  if (!p || !stock) return {};
  const w = content.economy.valueWeights;
  const amounts = { metal: 0, crystal: 0, fuel: 0 };
  switch (choice) {
    case 'localBuyer':
      amounts.metal = 0 - floorToNumber(product(stock.metal, e.localBuyerShare));
      amounts.fuel = floorToNumber(
        product(-amounts.metal, e.localBuyerPrice, { num: w.fuel.den, den: w.fuel.num }),
      );
      break;
    case 'buy':
      amounts.metal = 0 - Math.min(d.amount, stock.metal);
      amounts.crystal = crystalForMetal(-amounts.metal, content);
      break;
    case 'repair': {
      const cost = daysOfValue(state, e.leakRepairDays, content);
      amounts.metal = 0 - (cost.metal + cost.crystal);
      break;
    }
    case 'carry': {
      amounts.fuel = 0 - evacuationFuel(state, content);
      break;
    }
    default:
      return {};
  }
  return { transfer: { planetId: p.id, amounts } };
}

/** Readiness can change while a notice is open. Defaults never require a ship or payment. */
export function decisionBlocker(
  state: GameState,
  d: Decision,
  choice: string,
  content: Content,
): CommandErrorCode | null {
  if (state.settings.paused) return 'paused';
  if (!(CHOICES[d.event] ?? []).includes(choice)) return 'unknownChoice';
  if (choice === 'investigate') {
    const field = decisionEffect(state, d, choice, content).debris;
    if (!d.target || !field || !(field.metal + field.crystal)) return 'noDebris';
    return salvagePlan(state, d.target, content, undefined, field).error;
  }
  if (!['carry', 'repair', 'buy', 'localBuyer', 'workThrough'].includes(choice)) return null;
  const p = d.planetId ? state.planets[d.planetId] : undefined;
  if (!p) return 'unknownPlanet';
  if (p.occupation) return 'planetOccupied';
  if (choice === 'workThrough') return levelOf(p, 'solarArray') > 0 ? null : 'requirementsNotMet';
  const amounts = decisionEffect(state, d, choice, content).transfer?.amounts;
  const stock = resourcesAt(p, state.time);
  if (
    !amounts ||
    !RESOURCES.some((r) => amounts[r] < 0) ||
    RESOURCES.some((r) => stock[r] + amounts[r] < 0) ||
    (choice === 'buy' && !amounts.crystal) ||
    (choice === 'localBuyer' && !amounts.fuel)
  )
    return 'insufficientResources';
  return null;
}

/** Applies a choice. Mutates. */
function resolve(draft: GameState, d: Decision, choice: string, content: Content): void {
  const e = content.events;
  const planet = d.planetId ? draft.planets[d.planetId] : undefined;
  const effect = decisionEffect(draft, d, choice, content);
  if (effect.transfer) {
    const site = draft.planets[effect.transfer.planetId];
    if (site) addStock(draft, site, effect.transfer.amounts, content);
  }
  switch (d.event) {
    case 'flare': {
      if (!planet) break;
      settle(planet, draft.time);
      planet.flareUntil = draft.time + content.settings.solarFlare.hours * HOUR;
      planet.flareShelter = choice === 'shelter';
      const previousLevel = levelOf(planet, 'solarArray');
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
        sheltered: planet.flareShelter,
        arrayLevel: levelOf(planet, 'solarArray'),
        levelLost: previousLevel > levelOf(planet, 'solarArray'),
        solarPercent:
          planet.flareShelter || !levelOf(planet, 'solarArray')
            ? 0
            : content.settings.solarFlare.solarPercent,
      });
      break;
    }
    case 'debrisCrossing': {
      const fleet = d.fleetId ? draft.fleets[d.fleetId] : undefined;
      if (fleet?.phase !== 'outbound') break;
      if (choice === 'risk') {
        // Grit through the radiators: a share of every stack is lost.
        for (const [id, n] of Object.entries(fleet.ships))
          fleet.ships[id] = n - (effect.lost?.[id] ?? 0);
        trimExport(draft, fleet, content);
        break;
      }
      const delay = effect.delay ?? 0;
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
      if (effect.debris) addDebris(draft, d.target, effect.debris);
      break;
    }
    case 'warClosesRoute': {
      draft.traders.convoysStoppedUntil = Math.max(
        draft.traders.convoysStoppedUntil,
        draft.time + e.convoysStopHours * HOUR,
      );
      break;
    }
    case 'pumpingMine':
    case 'exposedVein':
    case 'deadCourier': {
      // Kept powered or reopened, the site pays more when settled; sold, it pays now.
      if (d.target)
        markMilestone(draft, `site:${String(d.target.system)}:${String(d.target.slot)}:${choice}`);
      break;
    }
    case 'discountedCargo':
      break;
    case 'coolantLeak': {
      if (!planet || choice === 'repair') break;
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
      settle(planet, draft.time);
      planet.boostUntil = draft.time + e.boostDays * DAY;
      recompute(draft, planet, content);
      schedule(draft, { kind: 'solarFlareEnd', time: planet.boostUntil, planetId: planet.id });
      break;
    }
    case 'cargoAudit': {
      // Unanswered, the clerk adds the disputed line to what is carried to the next collection.
      if (choice === 'ignore') {
        draft.charter.carried.royalty.metal += effect.charge ?? 0;
      }
      break;
    }
  }
  draft.inbox.push({
    id: `r${String(draft.nextId++)}`,
    time: draft.time,
    kind: 'decisionMade',
    effect,
    decisionId: d.id,
    target: d.target,
    fleetId: d.fleetId,
    amount: d.amount,
    deadline: d.deadline,
    automatic: d.chosen === null && draft.time >= d.deadline,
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
  const blocker = decisionBlocker(state, d, cmd.choice, content);
  if (blocker) return fail(blocker);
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
