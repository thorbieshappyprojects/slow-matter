import { DAY, HOUR } from './time';
import type {
  TraderState,
  RateShift,
  GameState,
  ResourceAmounts,
  Planet,
  UnitCounts,
  PlanetId,
  Contract,
  ConvoyOffer,
  EventOf,
  Convoy,
} from './state';
import { type Content, type Ratio, type ResourceId, RESOURCES } from '@slow-matter/content';
import { schedule, unschedule } from './events';
import { exchangeQuote } from './exchange';
import { floorToNumber, product } from './fraction';
import { resourcesAt, levelOf, planetEconomy, settle, recompute, difficultyOf } from './economy';
import { type CommandErrorCode, type CommandResult, fail } from './errors';
import { playerPlanets, empireDayValue } from './empireValue';
import { contractAt, report, contractSites, guaranteeDefaulted } from './contracts';
import { cargoCapacity } from './travel';
import { type SendFleet, planFleet, fleetBlocker, surveySystem } from './fleets';
import { drawInt } from './rng';
import { unitOf, unitValue, valueOf, addCounts, cleanCounts, subtractCounts } from './units';
import { raidComposition, pirateCombatLevel } from './pirates';
import { compose } from './map';
import {
  researchLevel,
  playerCombatResearch,
  uniformCombatResearch,
  averageCombatLevel,
} from './modifiers';
import { leadsOnConvoy } from './leads';
import { readAccount, settleNotes } from './account';
import { cloneState } from './clone';
import { fuelSold } from './demands';
import { fight, addDebris, takeLoot } from './battle';

export function initialTraders(): TraderState {
  const still = (): RateShift => ({ permille: 0, since: 0 });
  return {
    pickups: [],
    shifts: { metal: still(), crystal: still(), fuel: still() },
    convoy: null,
    contracts: [],
    feeRaisedUntil: 0,
    convoysStoppedUntil: 0,
  };
}

/** First convoy and first contract. */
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
  // A swap offer is backed by cargo the convoy actually brought to this port.
  for (const offer of offers)
    if (offer.kind === 'swap') {
      convoy.goods[offer.buy] = Math.max(
        convoy.goods[offer.buy],
        convoySwapAmount(offer, offer.max, content),
      );
    }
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

/** Fee-free exchange with the visiting ship. Preview and handover use the same rounding. */
export function convoySwapAmount(
  offer: Extract<ConvoyOffer, { kind: 'swap' }>,
  amount: number,
  content: Content,
): number {
  const w = content.economy.valueWeights;
  return floorToNumber(
    product(amount, w[offer.sell], { num: w[offer.buy].den, den: w[offer.buy].num }),
  );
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

  const draft = cloneState(state);
  const p = draft.planets[planet.id] as Planet;
  const c = draft.traders.convoy as Convoy;
  settle(p, draft.time);
  if (offer.kind === 'swap') {
    if (!Number.isInteger(amount) || amount < 1 || amount > offer.max) return fail('invalidCount');
    if (have[offer.sell] < amount) return fail('insufficientResources');
    const receive = convoySwapAmount(offer, amount, content);
    if (receive < 1) return fail('tradeTooSmall');
    const committed = state.traders.pickups.find(
      (o) => o.status === 'accepted' && o.voyage?.convoy === c.id && o.buy === offer.buy,
    );
    if (c.goods[offer.buy] - (committed?.voyage?.inventory ?? 0) < receive)
      return fail('offerChanged');
    c.goods[offer.buy] -= receive;
    c.goods[offer.sell] += amount;
    if (offer.sell === 'fuel') fuelSold(draft, p, content);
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
