import { guaranteeDefaulted, guaranteeHonoured } from './founding';
import { readAccount, settleNotes } from './account';
import { RESOURCES, type Content, type Ratio, type ResourceId } from '@slow-matter/content';
import { addDebris, fight, takeLoot } from './battle';
import { cloneState } from './clone';
import { levelOf, planetEconomy, recompute, resourcesAt, settle } from './economy';
import { fail, type CommandResult, type CommandErrorCode } from './errors';
import { schedule, unschedule } from './events';
import { floorToNumber, product } from './fraction';
import { compose, houseColonyAt, mapSlot, planetAt } from './map';
import {
  averageCombatLevel,
  playerCombatResearch,
  researchLevel,
  uniformCombatResearch,
} from './modifiers';
import { difficultyOf } from './economy';
import { fuelSold } from './demands';
import { leadsOnConvoy } from './leads';
import { empireDayValue, pirateCombatLevel, playerPlanets, raidComposition } from './pirates';
import { drawInt } from './rng';
import {
  coordKey,
  type Contract,
  type Convoy,
  type ConvoyOffer,
  type EventOf,
  type Fleet,
  type GameState,
  type GameTime,
  type Planet,
  type PlanetId,
  type RateShift,
  type ResourceAmounts,
  type TraderState,
  type UnitCounts,
} from './state';
import { cargoCapacity } from './travel';
import { fleetBlocker, planFleet, surveySystem, type SendFleet } from './fleets';
import { addCounts, cleanCounts, subtractCounts, unitOf, unitValue, valueOf } from './units';

/** Traders, GAME_DESIGN.md section 11.3. */

const HOUR = 3600;
const DAY = 86_400;

function report(draft: GameState) {
  return { id: `r${String(draft.nextId++)}`, time: draft.time };
}

export function initialTraders(): TraderState {
  const still = (): RateShift => ({ permille: 0, since: 0 });
  return {
    shifts: { metal: still(), crystal: still(), fuel: still() },
    convoy: null,
    contracts: [],
    feeRaisedUntil: 0,
    convoysStoppedUntil: 0,
  };
}

/** First convoy and first contract. Also used to migrate schema 2 saves. */
export function scheduleTraders(draft: GameState, content: Content): void {
  const tr = content.traders;
  schedule(draft, { kind: 'convoyArrive', time: draft.time + tr.convoyFirstHours * HOUR });
  schedule(draft, { kind: 'contractOffer', time: draft.time + tr.contractFirstHours * HOUR });
}

/** share x amount, rounded down. */
const part = (amount: number, share: Ratio) => floorToNumber(product(amount, share));

/** How much of `resource` a value buys at base rates (3 metal = 2 crystal = 1 fuel). */
function amountForValue(value: number, resource: ResourceId, content: Content): number {
  const w = content.economy.valueWeights[resource];
  return floorToNumber(product(value, { num: w.den, den: w.num }));
}

function splitValue(
  value: number,
  split: Record<ResourceId, Ratio>,
  content: Content,
): ResourceAmounts {
  const out = { metal: 0, crystal: 0, fuel: 0 };
  for (const r of RESOURCES) out[r] = amountForValue(part(value, split[r]), r, content);
  return out;
}

// --- Exchange -----------------------------------------------------------------------------------

/** The rate shift now, in per mille. It decays towards 0 by a fixed amount per hour. */
export function shiftAt(shift: RateShift, t: GameTime, content: Content): number {
  const decay = Math.floor(
    (content.traders.rateDecayPermillePerHour * Math.max(0, t - shift.since)) / HOUR,
  );
  const size = Math.max(0, Math.abs(shift.permille) - decay);
  return shift.permille < 0 ? -size : size;
}

/** Trader fee in percent at this planet: difficulty fee less Trade Port, floored, raised after a convoy raid. */
export function feePercent(state: GameState, planet: Planet, content: Content): number {
  const tr = content.traders;
  const base = difficultyOf(state, content).traderFeePercent;
  const port = planetEconomy(state, planet, content).tradePortLevel;
  const fee = Math.max(tr.minFeePercent, base - port * tr.tradePortFeeCutPercentPerLevel);
  return state.time < state.traders.feeRaisedUntil ? fee * tr.convoyRaidFeeMultiplier : fee;
}

export interface ExchangeQuote {
  receive: number;
  feePercent: number;
  /** Per mille shift of each resource's price after this trade. */
  shiftsAfter: Record<ResourceId, number>;
}

/**
 * What selling `amount` of one resource for another yields at this planet. A resource's price is
 * its value weight times (1 + shift). Selling makes a resource cheaper and buying makes it dearer,
 * by value traded / (2 days of empire production), capped.
 */
export function exchangeQuote(
  state: GameState,
  planet: Planet,
  sell: ResourceId,
  buy: ResourceId,
  amount: number,
  content: Content,
): ExchangeQuote {
  const tr = content.traders;
  const w = content.economy.valueWeights;
  const now: Record<ResourceId, number> = { metal: 0, crystal: 0, fuel: 0 };
  for (const r of RESOURCES) now[r] = shiftAt(state.traders.shifts[r], state.time, content);
  const fee = feePercent(state, planet, content);
  const receive = floorToNumber(
    product(
      amount,
      w[sell],
      { num: 1000 + now[sell], den: 1000 },
      { num: w[buy].den, den: w[buy].num },
      { num: 1000, den: 1000 + now[buy] },
      { num: Math.max(0, 100 - fee), den: 100 },
    ),
  );
  const traded = floorToNumber(product(amount, w[sell]));
  const scale = tr.rateShiftDays * empireDayValue(state, content);
  const delta =
    scale <= 0
      ? tr.rateShiftCapPermille
      : Math.min(tr.rateShiftCapPermille, Math.floor((traded * 1000) / scale));
  const cap = (n: number) =>
    Math.max(-tr.rateShiftCapPermille, Math.min(tr.rateShiftCapPermille, n));
  const after = { ...now };
  after[sell] = cap(now[sell] - delta);
  after[buy] = cap(now[buy] + delta);
  return { receive, feePercent: fee, shiftsAfter: after };
}

/** The least `sell` that buys at least `want` of `buy` here, or null if the stock cannot. */
export function exchangeFor(
  state: GameState,
  planet: Planet,
  sell: ResourceId,
  buy: ResourceId,
  want: number,
  content: Content,
): number | null {
  const have = resourcesAt(planet, state.time)[sell];
  const yields = (n: number) => exchangeQuote(state, planet, sell, buy, n, content).receive;
  if (want <= 0) return 0;
  if (have < 1 || yields(have) < want) return null;
  let lo = 1;
  let hi = have;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (yields(mid) >= want) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

/**
 * Whether a consignment can be met, in plain terms (USABILITY_PLAN.md 1.7). It is delivered by one
 * fleet from one planet, whole: the planet holding the most of the resource is the one that counts.
 */
// A late or depleted shipment cannot settle the contract. Keep a replacement possible.
export function deliveryUnderway(state: GameState, contract: Contract) {
  return Object.values(state.fleets).find(
    (v) =>
      v.phase === 'outbound' &&
      v.mission === 'deliver' &&
      v.contractId === contract.id &&
      v.arriveAt < contract.deadline &&
      v.cargo[contract.resource] >= contract.amount,
  );
}

export interface ContractView {
  /** Suggested dispatch, evaluated by the same checks as Send. */
  ships: UnitCounts;
  fuel: number;
  blocker: CommandErrorCode | null;
  /** A ready origin first, then the best staging world. */
  bestPlanet: PlanetId | null;
  held: number;
  heldEmpire: number;
  /** Cargo space of the ships at that planet, and one way from it with them. */
  cargoSpace: number;
  oneWaySeconds: number | null;
  timeLeft: number;
  /** "ready": that planet can send it now and arrive in time. */
  state: 'ready' | 'needsMore' | 'tooLate';
  /** The payment against what the exchange gives for the same goods, in percent. */
  paysPercentOfExchange: number | null;
}

export function contractView(state: GameState, contract: Contract, content: Content): ContractView {
  const timeLeft = Math.max(0, contract.deadline - state.time);
  const planets = playerPlanets(state);
  const held = (p: Planet) => resourcesAt(p, state.time)[contract.resource];
  const heldEmpire = planets.reduce((n, p) => n + held(p), 0);
  // A guarantee can be inspected before the contract exists. Plan against that exact offer.
  const planning =
    contractAt(state, contract.target)?.id === contract.id
      ? state
      : {
          ...state,
          traders: { ...state.traders, contracts: [contract, ...state.traders.contracts] },
        };
  const routes = planets.flatMap((p) => {
    const candidates = Object.entries(p.ships)
      .filter(([id, n]) => n > 0 && (content.shipsById[id]?.cargo ?? 0) > 0)
      .sort(
        ([x], [y]) =>
          Number(!!content.shipsById[y]?.freight) - Number(!!content.shipsById[x]?.freight) ||
          (content.shipsById[y]?.cargo ?? 0) - (content.shipsById[x]?.cargo ?? 0) ||
          x.localeCompare(y),
      );
    // Try a mixed load and each single class so a slow escort cannot hide a viable trip.
    return [candidates, ...candidates.map((entry) => [entry])].map((group) => {
      const ships: UnitCounts = {};
      for (const [id, count] of group) {
        let lo = 1,
          hi = count;
        while (lo < hi) {
          const mid = Math.floor((lo + hi) / 2);
          if (cargoCapacity(state, content, { ...ships, [id]: mid }) >= contract.amount) hi = mid;
          else lo = mid + 1;
        }
        ships[id] = lo;
        if (cargoCapacity(state, content, ships) >= contract.amount) break;
      }
      const cmd: SendFleet = {
        type: 'sendFleet',
        origin: p.id,
        mission: 'deliver',
        ships,
        target: contract.target,
        throttle: 100,
        cargo: { metal: 0, crystal: 0, fuel: 0, [contract.resource]: contract.amount },
      };
      const plan = planFleet(planning, content, p, cmd);
      const blocker = fleetBlocker(planning, content, cmd);
      const late = plan.seconds >= timeLeft && plan.speed > 0;
      const ready = !blocker && !late;
      return {
        p,
        ships,
        plan,
        blocker,
        late,
        ready,
        staged: Math.min(held(p), contract.amount, plan.cargoCapacity),
      };
    });
  });
  const route = routes.sort(
    (a, b) =>
      Number(b.ready) - Number(a.ready) ||
      Number(a.late) - Number(b.late) ||
      b.staged - a.staged ||
      b.plan.cargoCapacity - a.plan.cargoCapacity ||
      held(b.p) - held(a.p) ||
      a.plan.fuel - b.plan.fuel,
  )[0];
  if (!route)
    return {
      bestPlanet: null,
      ships: {},
      fuel: 0,
      blocker: 'unknownPlanet',
      held: 0,
      heldEmpire,
      cargoSpace: 0,
      oneWaySeconds: null,
      timeLeft,
      state: 'needsMore',
      paysPercentOfExchange: null,
    };
  const { p: best, ships, plan, blocker } = route;
  const quote = exchangeQuote(
    state,
    best,
    contract.resource,
    contract.reward.resource,
    contract.amount,
    content,
  ).receive;
  return {
    bestPlanet: best.id,
    held: held(best),
    heldEmpire,
    ships,
    fuel: plan.fuel,
    blocker,
    cargoSpace: plan.cargoCapacity,
    oneWaySeconds: plan.speed > 0 ? plan.seconds : null,
    timeLeft,
    state: route.ready ? 'ready' : route.late ? 'tooLate' : 'needsMore',
    paysPercentOfExchange:
      quote > 0 && !contract.guarantee && !contract.reward.inNotes
        ? Math.round((contract.reward.amount * 100) / quote)
        : null,
  };
}

export function exchange(
  state: GameState,
  planetId: string,
  sell: ResourceId,
  buy: ResourceId,
  amount: number,
  content: Content,
): CommandResult {
  const planet = state.planets[planetId];
  if (!planet) return fail('unknownPlanet');
  if (!RESOURCES.includes(sell) || !RESOURCES.includes(buy)) return fail('unknownResource');
  if (sell === buy) return fail('sameResource');
  if (!Number.isInteger(amount) || amount < 1) return fail('invalidCount');
  if (resourcesAt(planet, state.time)[sell] < amount) return fail('insufficientResources');
  const quote = exchangeQuote(state, planet, sell, buy, amount, content);
  if (quote.receive < 1) return fail('tradeTooSmall');
  const draft = cloneState(state);
  const p = draft.planets[planetId] as Planet;
  settle(p, draft.time);
  p.stocks[sell].amount -= amount;
  p.stocks[buy].amount += quote.receive;
  recompute(draft, p, content);
  // Fuel sold from a Vale-disputed outpost with its own refinery and port draws Vale (wave 5).
  if (sell === 'fuel') fuelSold(draft, p, content);
  for (const r of RESOURCES)
    draft.traders.shifts[r] = { permille: quote.shiftsAfter[r], since: draft.time };
  return { ok: true, state: draft };
}

// --- Convoys ------------------------------------------------------------------------------------

function pick<T>(draft: GameState, items: readonly T[]): T | undefined {
  if (items.length === 0) return undefined;
  return items[drawInt(draft, 'traders', 0, items.length - 1)];
}

function otherResource(draft: GameState, not: ResourceId): ResourceId {
  return pick(
    draft,
    RESOURCES.filter((r) => r !== not),
  ) as ResourceId;
}

function scaledCost(units: UnitCounts, share: Ratio, content: Content): ResourceAmounts {
  const total = { metal: 0, crystal: 0, fuel: 0 };
  for (const [id, n] of Object.entries(units)) {
    const cost = unitOf(content, id).cost;
    for (const r of RESOURCES) total[r] += cost[r] * n;
  }
  for (const r of RESOURCES) total[r] = part(total[r], share);
  return total;
}

function fleetFor(draft: GameState, value: number, content: Content): UnitCounts {
  const composition = raidComposition(content, draft.time);
  const ships = compose(composition, value, content);
  if (Object.keys(ships).length === 0) {
    const first = Object.keys(composition)[0];
    if (first) ships[first] = 1;
  }
  return ships;
}

/** Ships the planet could build now, apart from one-per-empire hulls. */
function buildableShips(state: GameState, planet: Planet, content: Content): string[] {
  return content.ships
    .filter(
      (s) =>
        s.perEmpire === undefined &&
        Object.entries(s.requires.buildings).every(([b, min]) => levelOf(planet, b) >= min) &&
        Object.entries(s.requires.research).every(([r, min]) => researchLevel(state, r) >= min),
    )
    .map((s) => s.id);
}

function drawOffer(
  draft: GameState,
  planet: Planet,
  dayValue: number,
  content: Content,
): ConvoyOffer {
  const tr = content.traders;
  const id = `o${String(draft.nextId++)}`;
  const kind = drawInt(draft, 'traders', 0, 2);
  if (kind === 1) {
    const unit = pick(draft, buildableShips(draft, planet, content));
    if (unit) {
      const count = Math.max(
        1,
        Math.floor(part(dayValue, tr.batchDays) / unitValue(content, unit)),
      );
      return {
        id,
        kind: 'batch',
        unit,
        count,
        cost: scaledCost({ [unit]: count }, tr.batchPrice, content),
      };
    }
  }
  if (kind === 2) {
    const ships = fleetFor(draft, part(dayValue, tr.mercenaryDays), content);
    return { id, kind: 'mercenaries', ships, cost: scaledCost(ships, tr.mercenaryPrice, content) };
  }
  const sell = pick(draft, RESOURCES) as ResourceId;
  const buy = otherResource(draft, sell);
  return {
    id,
    kind: 'swap',
    sell,
    buy,
    max: Math.max(1, amountForValue(part(dayValue, tr.swapDays), sell, content)),
  };
}

export function offerCount(planet: Planet, state: GameState, content: Content): number {
  const port = planetEconomy(state, planet, content).tradePortLevel;
  const tr = content.traders;
  return tr.convoyOffers + tr.extraOfferTradePortLevels.filter((l) => port >= l).length;
}

/** About every 18 hours a convoy visits one of the player's planets for a few hours. */
export function convoyArrives(
  draft: GameState,
  _event: EventOf<'convoyArrive'>,
  content: Content,
): void {
  const tr = content.traders;
  const gap = drawInt(draft, 'traders', tr.convoyIntervalHoursMin, tr.convoyIntervalHoursMax);
  const next = Math.max(draft.time + gap * HOUR, draft.traders.convoysStoppedUntil);
  schedule(draft, { kind: 'convoyArrive', time: next });
  if (draft.time < draft.traders.convoysStoppedUntil || draft.traders.convoy) return;
  const planet = pick(draft, playerPlanets(draft));
  if (!planet) return;
  const dayValue = empireDayValue(draft, content);
  const offers: ConvoyOffer[] = [];
  for (let i = 0; i < offerCount(planet, draft, content); i++)
    offers.push(drawOffer(draft, planet, dayValue, content));
  // Keep the usual offers. Returning crews bring one chart until somebody surveys the site.
  const wreck = draft.traders.unchartedWrecks?.[0];
  if (wreck && !Object.values(draft.decisions).some((d) => d.event === 'warClosesRoute')) {
    const value = valueOf({ ...wreck.debris, fuel: 0 }, content);
    offers.unshift({
      id: `o${String(draft.nextId++)}`,
      kind: 'wreckChart',
      wreck,
      notes: Math.max(1, part(value, tr.wreckChartPrice)),
    });
  }
  const convoy: Convoy = {
    id: `c${String(draft.nextId++)}`,
    nameKey: `convoy.${pick(draft, tr.convoyNames) ?? ''}`,
    planetId: planet.id,
    arrivedAt: draft.time,
    leaveAt: draft.time + tr.convoyStayHours * HOUR,
    offers,
    escort: fleetFor(draft, part(dayValue, tr.convoyEscortDays), content),
    escortResearch: pirateCombatLevel(draft, content),
    goods: splitValue(part(dayValue, tr.convoyGoodsDays), tr.convoyGoodsSplit, content),
  };
  leadsOnConvoy(draft);
  draft.traders.convoy = convoy;
  schedule(draft, { kind: 'convoyLeave', time: convoy.leaveAt, convoyId: convoy.id });
  draft.inbox.push({
    ...report(draft),
    kind: 'convoyArrived',
    planetId: planet.id,
    leaveAt: convoy.leaveAt,
    offers: offers.length,
    ...(offers.some((o) => o.kind === 'wreckChart') ? { wreckChart: true } : {}),
    convoy: convoy.nameKey,
  });
}

export function convoyLeaves(draft: GameState, event: EventOf<'convoyLeave'>): void {
  if (draft.traders.convoy?.id === event.convoyId) draft.traders.convoy = null;
}

/** Takes one convoy offer. `amount` is the quantity sold for a swap and ignored otherwise. */
export function acceptOffer(
  state: GameState,
  offerId: string,
  amount: number,
  content: Content,
  inNotes = false,
): CommandResult {
  const convoy = state.traders.convoy;
  if (!convoy) return fail('noConvoy');
  const offer = convoy.offers.find((o) => o.id === offerId);
  if (!offer) return fail('unknownOffer');
  const planet = state.planets[convoy.planetId];
  if (!planet) return fail('unknownPlanet');
  if (offer.kind === 'wreckChart') {
    const { system } = offer.wreck.target;
    if (
      state.discovered.includes(system) ||
      !state.traders.unchartedWrecks?.some((w) => w.target.system === system)
    )
      return fail('unknownOffer');
    if (!inNotes || readAccount(state).notes < offer.notes) return fail('insufficientNotes');
    const draft = cloneState(state);
    settleNotes(draft, content, { kind: 'service', notes: -offer.notes, party: 'convoy' });
    surveySystem(draft, system, content);
    return { ok: true, state: draft };
  }
  const have = resourcesAt(planet, state.time);
  const w = content.economy.valueWeights;

  const draft = cloneState(state);
  const p = draft.planets[planet.id] as Planet;
  const c = draft.traders.convoy as Convoy;
  settle(p, draft.time);
  if (offer.kind === 'swap') {
    if (!Number.isInteger(amount) || amount < 1 || amount > offer.max) return fail('invalidCount');
    if (have[offer.sell] < amount) return fail('insufficientResources');
    const receive = floorToNumber(
      product(amount, w[offer.sell], { num: w[offer.buy].den, den: w[offer.buy].num }),
    );
    if (receive < 1) return fail('tradeTooSmall');
    p.stocks[offer.sell].amount -= amount;
    p.stocks[offer.buy].amount += receive;
  } else {
    // Mercenaries and ship batches can be paid from the Assay account at the cost's value (2.1).
    const notes = valueOf(offer.cost, content);
    if (inNotes) {
      if (readAccount(state).notes < notes) return fail('insufficientNotes');
      settleNotes(draft, content, { kind: 'service', notes: -notes, party: 'convoy' });
    } else {
      if (RESOURCES.some((r) => have[r] < offer.cost[r])) return fail('insufficientResources');
      for (const r of RESOURCES) p.stocks[r].amount -= offer.cost[r];
    }
    if (offer.kind === 'batch') {
      addCounts(p.ships, { [offer.unit]: offer.count });
    } else {
      const group = {
        id: `m${String(draft.nextId++)}`,
        ships: { ...offer.ships },
        leaveAt: draft.time + content.traders.mercenaryHours * HOUR,
      };
      p.mercenaries.push(group);
      schedule(draft, {
        kind: 'mercenariesLeave',
        time: group.leaveAt,
        planetId: p.id,
        groupId: group.id,
      });
    }
  }
  recompute(draft, p, content);
  c.offers = c.offers.filter((o) => o.id !== offerId);
  return { ok: true, state: draft };
}

export function mercenariesLeave(draft: GameState, event: EventOf<'mercenariesLeave'>): void {
  const planet = draft.planets[event.planetId];
  const group = planet?.mercenaries.find((g) => g.id === event.groupId);
  if (!planet || !group) return;
  planet.mercenaries = planet.mercenaries.filter((g) => g.id !== group.id);
  draft.inbox.push({
    ...report(draft),
    kind: 'mercenariesLeft',
    planetId: planet.id,
    ships: cleanCounts(group.ships),
  });
}

/**
 * The planet's own armed ships attack the convoy in orbit. Whatever happens, the convoy leaves,
 * the fee is raised for a while, and convoys stay away for a few days.
 */
export function raidConvoy(state: GameState, content: Content): CommandResult {
  const convoy = state.traders.convoy;
  if (!convoy) return fail('noConvoy');
  const planet = state.planets[convoy.planetId];
  if (!planet) return fail('unknownPlanet');
  const attackers = cleanCounts(
    Object.fromEntries(Object.entries(planet.ships).filter(([id]) => unitOf(content, id).armed)),
  );
  if (Object.keys(attackers).length === 0) return fail('missionNeedsArmedShips');

  const draft = cloneState(state);
  const p = draft.planets[planet.id] as Planet;
  const location = { system: p.system, slot: p.slot };
  const outcome = fight(
    draft,
    {
      location,
      attacker: {
        owner: 'player',
        ships: attackers,
        research: playerCombatResearch(draft, content),
      },
      defender: {
        owner: 'traders',
        ships: convoy.escort,
        defences: {},
        research: uniformCombatResearch(convoy.escortResearch, content),
        rebuildPoints: 0,
        recoveryPercent: 0,
      },
    },
    content,
  );
  subtractCounts(p.ships, outcome.attackerLost);
  addDebris(draft, location, outcome.debris);
  let loot = { metal: 0, crystal: 0, fuel: 0 };
  if (outcome.outcome === 'attacker') {
    loot = takeLoot(convoy.goods, content.combat.playerRaidLootShare, Number.MAX_SAFE_INTEGER);
    settle(p, draft.time);
    for (const r of RESOURCES) p.stocks[r].amount += loot[r];
    recompute(draft, p, content);
  }
  const tr = content.traders;
  draft.traders.convoy = null;
  draft.traders.feeRaisedUntil = draft.time + tr.convoyRaidFeeDays * DAY;
  draft.traders.convoysStoppedUntil = draft.time + tr.convoyRaidStopDays * DAY;
  unschedule(draft, (e) => e.kind === 'convoyLeave' && e.convoyId === convoy.id);
  draft.inbox.push({
    ...report(draft),
    kind: 'battle',
    location,
    planetId: p.id,
    attacker: {
      owner: 'player',
      start: attackers,
      lost: outcome.attackerLost,
      research: averageCombatLevel(draft, content),
    },
    defender: {
      owner: 'traders',
      start: { ...convoy.escort },
      lost: outcome.defenderShipsLost,
      research: convoy.escortResearch,
    },
    outcome: outcome.outcome,
    rounds: outcome.rounds,
    loot,
    debris: outcome.debris,
    rebuilt: {},
    baseDestroyed: false,
  });
  return { ok: true, state: draft };
}

// --- Contracts ----------------------------------------------------------------------------------

/**
 * A consignment's size: some hours of the empire's production of the resource asked, but no more
 * than a share of what the player's freight ships carry in one trip, and never less than the
 * smallest freight ship holds.
 */
export function contractAmount(state: GameState, resource: ResourceId, content: Content): number {
  const tr = content.traders;
  let rate = 0;
  for (const p of playerPlanets(state))
    rate += Math.max(0, planetEconomy(state, p, content).ratePerHour[resource]);
  const freight = (id: string) => content.shipsById[id]?.freight === true;
  let carried = 0;
  for (const p of playerPlanets(state)) carried += cargoCapacity(state, content, p.ships, freight);
  for (const f of Object.values(state.fleets))
    carried += cargoCapacity(state, content, f.ships, freight);
  const smallest = Math.min(
    ...content.ships
      .filter((s) => s.freight)
      .map((s) => cargoCapacity(state, content, { [s.id]: 1 })),
  );
  const cap = Math.max(smallest, Math.floor((carried * tr.contractCargoPercent) / 100));
  return Math.max(1, Math.min(rate * tr.contractResourceHours, cap));
}

/** Free planets in surveyed systems, where a trader can wait for a delivery. */
export function contractSites(draft: GameState, content: Content) {
  const taken = new Set(draft.traders.contracts.map((c) => coordKey(c.target)));
  const offer = draft.campaign.founding;
  if (offer?.stage === 'guaranteeOffered' && draft.time < offer.deadline)
    taken.add(coordKey(offer.site));
  const sites = [];
  for (const system of draft.discovered) {
    for (let slot = 1; slot <= content.planets.slotsPerSystem; slot++) {
      const c = { system, slot };
      if (taken.has(coordKey(c)) || planetAt(draft, c) || houseColonyAt(draft, c)) continue;
      if (mapSlot(draft, content, c).kind === 'planet') sites.push(c);
    }
  }
  return sites;
}

export function contractOffer(
  draft: GameState,
  _event: EventOf<'contractOffer'>,
  content: Content,
): void {
  const tr = content.traders;
  schedule(draft, { kind: 'contractOffer', time: draft.time + tr.contractIntervalHours * HOUR });
  if (draft.traders.contracts.length >= tr.contractMaxOpen) return;
  const target = pick(draft, contractSites(draft, content));
  if (!target) return;
  const resource = pick(draft, RESOURCES) as ResourceId;
  const rewardResource = otherResource(draft, resource);
  const percent = drawInt(
    draft,
    'traders',
    tr.contractRewardMinPercent,
    tr.contractRewardMaxPercent,
  );
  const amount = contractAmount(draft, resource, content);
  const w = content.economy.valueWeights;
  const id = draft.nextId++;
  // Every second contract pays notes (2.1): the goods' value at the Assay quote less its fee,
  // times the same premium, paid to the account when the goods are handed over.
  draft.traders.contractCount = (draft.traders.contractCount ?? 0) + 1;
  const inNotes = draft.traders.contractCount % 2 === 0;
  const fee = { num: 100 - difficultyOf(draft, content).traderFeePercent, den: 100 };
  const contract: Contract = {
    id: `k${String(id)}`,
    resource,
    amount,
    reward: inNotes
      ? {
          resource: rewardResource,
          amount: floorToNumber(product(amount, w[resource], fee, { num: percent, den: 100 })),
          inNotes: true,
        }
      : {
          resource: rewardResource,
          amount: floorToNumber(
            product(
              amount,
              w[resource],
              { num: w[rewardResource].den, den: w[rewardResource].num },
              { num: percent, den: 100 },
            ),
          ),
        },
    target,
    offeredAt: draft.time,
    deadline: draft.time + tr.contractHours * HOUR,
  };
  draft.traders.contracts.push(contract);
  schedule(draft, { kind: 'contractExpire', time: contract.deadline, contractId: contract.id });
  draft.inbox.push({ ...report(draft), kind: 'contractOffered', contract });
}

export function contractExpires(
  draft: GameState,
  event: EventOf<'contractExpire'>,
  content: Content,
): void {
  const contract = draft.traders.contracts.find((c) => c.id === event.contractId);
  draft.traders.contracts = draft.traders.contracts.filter((c) => c.id !== event.contractId);
  // A guaranteed run missed: the Assay pays the crew from the founder's reserve.
  if (contract?.guarantee) guaranteeDefaulted(draft, content);
}

export function contractAt(state: GameState, target: { system: number; slot: number }) {
  return state.traders.contracts.find((c) => coordKey(c.target) === coordKey(target));
}

/**
 * A Deliver fleet hands over the goods and loads the reward, which rides home beyond cargo space,
 * or is paid to the Assay account for a contract in notes.
 */
export function deliverArrives(draft: GameState, fleet: Fleet, content: Content): void {
  const contract = contractAt(draft, fleet.target);
  if (
    !contract ||
    draft.time >= contract.deadline ||
    (fleet.contractId !== undefined && fleet.contractId !== contract.id) ||
    fleet.cargo[contract.resource] < contract.amount
  ) {
    draft.inbox.push({ ...report(draft), kind: 'contractMissed', target: { ...fleet.target } });
    return;
  }
  fleet.cargo[contract.resource] -= contract.amount;
  if (contract.guarantee) guaranteeHonoured(draft, content);
  else if (contract.reward.inNotes)
    settleNotes(draft, content, { kind: 'contract', notes: contract.reward.amount }, true);
  else fleet.cargo[contract.reward.resource] += contract.reward.amount;
  draft.traders.contracts = draft.traders.contracts.filter((c) => c.id !== contract.id);
  unschedule(draft, (e) => e.kind === 'contractExpire' && e.contractId === contract.id);
  draft.inbox.push({ ...report(draft), kind: 'contractFulfilled', contract });
}
