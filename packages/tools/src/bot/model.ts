/**
 * The balance bot's model player (ARCHITECTURE.md section 16, GAME_DESIGN.md section 2).
 *
 * Four sessions a day, a full build queue, sensible priorities, resources shared between planets.
 * It plays through applyCommand and advance only and reads the same view functions as the app. It
 * acts only on what it knows: surveyed systems and its own probe reports.
 */
import { collectionShortage, manageCollections } from './collections';
import { RESOURCES, type Content, type ResourceId } from '@slow-matter/content';
import {
  advance,
  applyCommand,
  fleetSpeed,
  readRecords,
  pactsOf,
  offerLimit,
  brokerQuote,
  campaignOver,
  canPayFirst,
  collectionReserve,
  charterView,
  contractView,
  guaranteePlan,
  planFleet,
  seatOf,
  battleForecast,
  buildOptions,
  colonyLimit,
  colonySites,
  ruinsFind,
  outpostDailyValue,
  countsValue,
  fleetSlots,
  fitsStorage,
  licenceOffer,
  newGame,
  planetEconomy,
  planetList,
  planetThreat,
  planetResearch,
  readAccount,
  researchOptions,
  researchRequires,
  researchStreams,
  resourcesAt,
  systemView,
  unitOptions,
  unitValue,
  valueOf,
  type ColonySite,
  type Command,
  type Coordinates,
  type GameState,
  type Mission,
  type Planet,
  type Report,
  type ResourceAmounts,
  type UnitCounts,
} from '@slow-matter/core';

const HOUR = 3600;
const DAY = 24 * HOUR;
/** Session times as offsets into the day, with the game started at 07:00. */
export const SESSIONS = [0, 5 * HOUR, 10.5 * HOUR, 15 * HOUR];
const INTEL_STALE = 12 * HOUR;

/** Research in the order the model player wants it; after the list, the cheapest next level. */
const RESEARCH_PLAN: readonly [string, number][] = [
  ['energySystems', 1],
  ['keelCutting', 2],
  ['sensors', 2],
  ['keelCutting', 3],
  ['keelCutting', 4],
  ['anchorTheory', 1],
  ['logistics', 1],
  ['anchorTheory', 2],
  ['energySystems', 3],
  ['anchorTheory', 3],
  ['hullCapacity', 2],
  ['heatProjection', 2],
  ['salvageTechniques', 1],
  ['depth', 2],
  ['sensors', 3],
  ['anchorTheory', 4],
  ['keelCutting', 6],
  ['researchNetwork', 1],
  ['logistics', 2],
  ['extraction', 2],
  ['hullCapacity', 4],
  ['energySystems', 6],
  ['trim', 2],
  ['energySystems', 5],
  ['coolingSystems', 5],
  ['keelCutting', 7],
  ['anchorTheory', 4],
  ['researchNetwork', 2],
  ['heatProjection', 4],
  ['fortification', 2],
  ['extraction', 4],
  ['anchorTheory', 5],
  ['depth', 6],
  ['hullCapacity', 6],
  ['heatProjection', 6],
  ['anchorTheory', 6],
  ['keelCutting', 8],
  // Outposts pay off sooner than late mine levels (output curve, GAME_DESIGN.md section 5).
  ['anchorTheory', 8],
  ['anchorTheory', 10],
  ['anchorTheory', 12],
  ['keelCutting', 9],
  // The flagship path: Automated Works needs Energy Systems 8.
  ['energySystems', 8],
  ['anchorTheory', 14],
];

const WARSHIPS = ['dreadnought', 'battleship', 'cruiser', 'striker', 'interceptor'];
const DEFENCES = [
  'railBattery',
  'heavyLance',
  'thermalSink',
  'coldScreen',
  'lanceTurret',
  'flakBattery',
];
const FREIGHT = ['freighter', 'courier'];

/**
 * turtle: every planet above both the breakers' line and the houses' threshold, the fleet from
 * what is left. raider: colonies only above the houses' threshold, the homeworld above both, and
 * at least half of the homeworld's spare stock into the strike fleet every session. model: as
 * raider, with one main fleet sized by GAME_DESIGN.md section 2 (military spending about a third
 * of a day's production at day 14, 0.7 at day 28), and ships put in flight when a strike comes.
 * freight (2.1 balance pass): as model, and it also exports surplus ore from the homeworld to
 * Lambda's buyers, pays collections in notes and buys research licences with the notes left.
 * expansion: Freight with the first outpost prioritised over optional research and waiting orders.
 * fleet: Expansion followed by a mobile force built before discretionary spending.
 */
export const POLICIES = [
  'turtle',
  'raider',
  'model',
  'freight',
  'expansion',
  'fleet',
  'exportsOnly',
  'licencesOnly',
  'treaty',
  'conquest',
] as const;
export type Policy = (typeof POLICIES)[number];

export interface DayRow {
  day: number;
  planets: number;
  homeMetalMine: number;
  metalPerHour: number;
  crystalPerHour: number;
  fuelPerHour: number;
  /** Empire production per day, as value. */
  productionPerDay: number;
  stockValue: number;
  /** Armed ships and defences, as value. */
  militaryValue: number;
  /** Commandable mobile and fixed forces. All three are zero after defeat. */
  fleetValue: number;
  defenceValue: number;
  playable: boolean;
  collectionDefaults: number;
  collectionPaid: number;
  collectionArrears: number;
  raidsSuffered: number;
  raidsLost: number;
  /** Stock and units lost to hostile attacks, as value. */
  lostValue: number;
  yardsBroken: number;
  holdingsWon: number;
  /** Highest house holding level beaten so far. */
  topHolding: number;
  /** Colonies occupied by houses, and retaken. */
  coloniesLost: number;
  coloniesRetaken: number;
  /** All research levels added up, and the Research Network level. */
  researchLevels: number;
  researchNetwork: number;
  contractsOffered: number;
  contractsFulfilled: number;
  contractsMissed: number;
  /** 2.1: notes on account, lifetime earnings, exports delivered, licences bought. */
  notes: number;
  fortune: number;
  exports: number;
  licences: number;
  /** The largest open consignment, what the empire holds of that resource, and freight capacity. */
  consignment: { resource: ResourceId; amount: number; held: number; cargo: number } | null;
}

export interface RunResult {
  seed: number;
  policy: Policy;
  activeCollections: boolean;
  outcome:
    'unfinished' | 'independent' | 'charterWorldLost' | 'forcedSale' | 'returned' | 'founded';
  threats: Record<string, number>;
  difficulty: string;
  days: DayRow[];
  firstColonyDay: number | null;
  /** Commands the game refused, by error code: a high count means the policy is confused. */
  rejected: Record<string, number>;
  commands: number;
  /**
   * Day of firsts and readings for the balance targets (STORY_PLAN.md 7.4): the first probe in
   * flight, the day a hull can first be ordered at the homeworld (`unlock:<id>`), the first conquest
   * aimed at a holding, speeds of heavy hulls on days 21 and 28, home fuel stock on days 7 to 14.
   */
  milestones: Record<string, number>;
}

interface Tally {
  raidsSuffered: number;
  raidsLost: number;
  lostValue: number;
  yardsBroken: number;
  holdingsWon: number;
  topHolding: number;
  coloniesLost: number;
  coloniesRetaken: number;
  contractsOffered: number;
  contractsFulfilled: number;
  contractsMissed: number;
  firstColonyAt: number | null;
  licences: number;
  exportsSent: number;
}

export class Bot {
  state: GameState;
  rejected: Record<string, number> = {};
  commands = 0;
  private seen = new Set<string>();
  private collectionDefaults = 0;
  private collectionPaid = 0;
  readonly threats: Record<string, number> = {};
  readonly campaignTimes: Record<string, number> = {};
  tally: Tally = {
    raidsSuffered: 0,
    raidsLost: 0,
    lostValue: 0,
    yardsBroken: 0,
    holdingsWon: 0,
    topHolding: 0,
    coloniesLost: 0,
    coloniesRetaken: 0,
    contractsOffered: 0,
    contractsFulfilled: 0,
    contractsMissed: 0,
    firstColonyAt: null,
    licences: 0,
    exportsSent: 0,
  };

  constructor(
    seed: number,
    difficulty: string,
    readonly content: Content,
    readonly policy: Policy = 'turtle',
    /** Keep the ships home when a strike is warned, to measure the battles (point 70). */
    readonly stand = false,
    readonly activeCollections = policy === 'expansion' ||
      policy === 'freight' ||
      policy === 'fleet',
  ) {
    this.state = newGame(seed, content, { difficulty });
  }

  private apply(command: Command): boolean {
    const r = applyCommand(this.state, command, this.content);
    if (r.ok) {
      this.state = r.state;
      this.commands++;
      return true;
    }
    this.rejected[r.error] = (this.rejected[r.error] ?? 0) + 1;
    return false;
  }

  /** Model and freight play alike except for exports and licences. */
  private get modelLike(): boolean {
    return this.policy !== 'turtle' && this.policy !== 'raider';
  }

  private get aimingForSeats(): boolean {
    return this.policy === 'treaty' || this.policy === 'conquest';
  }

  private get day(): number {
    return this.state.time / DAY;
  }

  private planets(): Planet[] {
    return planetList(this.state).filter((p) => !p.occupation);
  }

  private home(): Planet {
    const home = Object.values(this.state.planets).find((p) => p.homeworld);
    if (!home) throw new Error('no homeworld');
    return home;
  }

  private stock(p: Planet): ResourceAmounts {
    return resourcesAt(p, this.state.time);
  }

  /** Ships of a type anywhere: stationed, on order, or in flight. */
  private owned(unit: string): number {
    let n = 0;
    for (const p of Object.values(this.state.planets)) {
      n += p.ships[unit] ?? 0;
      for (const o of p.shipyard) if (o.unit === unit) n += o.total - o.built;
    }
    for (const f of Object.values(this.state.fleets)) n += f.ships[unit] ?? 0;
    return n;
  }

  // ---- one session ------------------------------------------------------------------------

  // Check only survey choices on probe arrival, even in the overnight gap between sessions.
  advanceTo(time: number): void {
    const stops = new Set(
      Object.values(this.state.fleets)
        .filter((f) => f.mission === 'probe' && f.phase === 'outbound' && f.arriveAt <= time)
        .map((f) => f.arriveAt),
    );
    stops.add(time);
    for (const stop of [...stops].sort((a, b) => a - b)) {
      this.state = advance(this.state, stop, this.content);
      this.answerSurveys();
    }
  }

  private answerSurveys(): void {
    const c = this.content;
    for (const d of Object.values(this.state.decisions)) {
      if (!d.target || d.chosen !== null) continue;
      if (d.event === 'pumpingMine') {
        // Keeping the pump powered preserves the machinery at no cost.
        this.apply({ type: 'decide', decisionId: d.id, choice: 'keepPowered' });
      } else if (d.event === 'exposedVein') {
        const target = d.target;
        const site = colonySites(this.state, this.home(), c).find(
          (s) => s.target.system === target.system && s.target.slot === target.slot,
        );
        const sale = valueOf(ruinsFind(this.state, c, c.events.surveyDays), c);
        const gain =
          site && !site.yards.length && site.seconds < 2 * DAY
            ? siteValue(this.state, c, { ...site, fields: site.fields + c.events.veinFields }) -
              siteValue(this.state, c, site)
            : 0;
        this.apply({
          type: 'decide',
          decisionId: d.id,
          choice: gain > sale ? 'reopen' : 'sellSurvey',
        });
      }
    }
  }

  private collectionAtRisk = false;

  private coverCollection() {
    manageCollections(
      () => this.state,
      this.content,
      (command) => this.apply(command),
    );
    const gap = collectionShortage(this.state, this.content);
    this.collectionAtRisk = !!gap;
    if (!gap) return;
    const target = { system: gap.port.system, slot: gap.port.slot };
    for (const origin of this.planets()) {
      if (this.freeSlots() <= 0 || gap.metal + gap.crystal === 0) break;
      if (origin.id === gap.port.id) continue;
      const ships = Object.fromEntries(
        Object.entries(this.freightAt(origin)).filter(([, n]) => n > 0),
      );
      const space = this.cargoOf(ships);
      if (!space) continue;
      const stock = this.stock(origin);
      const ore = Math.min(stock.metal, gap.metal),
        crystal = Math.min(stock.crystal, gap.crystal);
      if (!ore && !crystal) continue;
      const scale = Math.min(1, space / (ore + crystal));
      const cargo = {
        metal: Math.floor(ore * scale),
        crystal: Math.floor(crystal * scale),
        fuel: 0,
      };
      const route = planFleet(this.state, this.content, origin, {
        mission: 'transport',
        ships,
        target,
        cargo,
        throttle: 100,
      });
      if (
        route.seconds <= 0 ||
        this.state.time + route.seconds >= gap.deadline ||
        route.fuel > stock.fuel
      )
        continue;
      if (this.send(origin, 'transport', target, ships, cargo)) {
        gap.metal -= cargo.metal;
        gap.crystal -= cargo.crystal;
      }
    }
    this.collectionAtRisk = gap.metal + gap.crystal > 0;
  }

  /** Buy a batch from free stock before new builds, buying half the affordable
   * hulls (at least one) to leave room for the economy. Count ships on order toward the goal. */
  private buildFleet() {
    if (this.policy !== 'fleet' || this.tally.firstColonyAt === null || this.collectionAtRisk)
      return;
    let budget = Math.floor(this.productionPerDay() / 2) - this.fleetValue();
    for (const p of this.planets())
      for (const o of p.shipyard)
        if (WARSHIPS.includes(o.unit))
          budget -= (o.total - o.built) * unitValue(this.content, o.unit);
    for (const p of this.planets()) {
      if (budget <= 0) break;
      if (!p.buildings.shipyard || p.shipyard.some((o) => o.kind === 'ship')) continue;
      const options = unitOptions(this.state, p, this.content, 'ship');
      for (const unit of WARSHIPS) {
        const o = options.find((opt) => opt.unit === unit);
        if (!o || o.blocker || o.max < 1) continue;
        const each = unitValue(this.content, unit);
        const count = Math.min(Math.max(1, Math.floor(o.max / 2)), Math.floor(budget / each));
        if (!count || !this.apply({ type: 'orderUnits', unit, planetId: p.id, count })) continue;
        const job = this.state.planets[p.id]?.shipyard.find((item) => item.unit === unit);
        if (job && !job.paid && canPayFirst(this.state, 'shipyard', p.id, job.id, this.content))
          this.apply({ type: 'payFirst', queue: 'shipyard', planetId: p.id, itemId: job.id });
        budget -= each * count;
        break;
      }
    }
  }

  session(): void {
    if (campaignOver(this.state)) return;
    for (const o of this.state.traders.pickups)
      if (o.status === 'matched' && o.voyage)
        this.apply({ type: 'acceptPickup', order: o.id, voyage: o.voyage.id });
    this.answerSurveys();
    this.scanInbox();
    if (this.activeCollections) this.coverCollection();
    this.answerHostiles();
    this.buildFleet();
    if (this.policy === 'treaty' || this.policy === 'conquest') this.campaign(this.policy);
    const short: { planet: Planet; need: ResourceAmounts }[] = [];
    for (const p of this.planets()) {
      this.rebalance(p);
      if (p.holding && this.aimingForSeats) continue;
      const need = this.buildings(p);
      if (need) short.push({ planet: p, need });
    }
    this.research();
    // Defence comes before buildings when the homeworld shares its stock.
    short.unshift(...this.units());
    this.fleets(short);
    const trading =
      this.policy === 'freight' || this.policy === 'expansion' || this.policy === 'fleet';
    if (trading || this.policy === 'exportsOnly') this.exportSurplus();
    if (trading || this.policy === 'licencesOnly') this.buyLicences();
  }

  /** Probe from the published seats outwards, then use only discovered targets and ordinary orders. */
  private campaign(policy: 'treaty' | 'conquest'): void {
    const c = this.content;
    const home = this.home();
    if (home.occupation || this.freeSlots() <= 0) return;
    const held = (name: string) => this.planets().find((p) => seatOf(p.nameKey) === name);
    const registry = held('registry');
    if (!registry || (policy === 'conquest' && !held('forge'))) {
      const name = !registry ? 'registry' : 'forge';
      const listed = c.houses.houses.flatMap((h) => h.colonies).find((x) => x.name === name);
      if (!listed) return;
      const systems = Array.from({ length: c.planets.systems }, (_, i) => i + 1).sort(
        (a, b) => Math.abs(a - listed.system) - Math.abs(b - listed.system),
      );
      let target: Coordinates | undefined;
      for (const system of systems) {
        if (!this.state.discovered.includes(system)) continue;
        const place = systemView(this.state, system, c).slots.find(
          (slot) => seatOf(slot.houseColony?.nameKey ?? null) === name,
        );
        if (place) {
          target = { system, slot: place.slot };
          break;
        }
      }
      if (!target) {
        const system = systems.find((s) => !this.state.discovered.includes(s));
        if (system && home.ships.probe && !this.targeted({ system, slot: 1 }))
          this.send(home, 'probe', { system, slot: 1 }, { probe: 1 });
        return;
      }
      this.campaignTimes[name + 'Contact'] ??= this.day;
      if (this.targeted(target)) return;
      const intel = this.state.intel[String(target.system) + ':' + String(target.slot)];
      if (!intel?.ships || this.state.time - intel.time > DAY) {
        if (home.ships.probe)
          this.send(home, 'probe', target, { probe: Math.min(3, home.ships.probe) });
        return;
      }
      if (!home.ships.garrisonShip) {
        if (!home.shipyard.some((q) => q.unit === 'garrisonShip'))
          this.order(home, 'garrisonShip', 1, 'ship');
        return;
      }
      const ships = {
        ...this.armedAt(home),
        garrisonShip: 1,
        freighter: Math.min(3, home.ships.freighter ?? 0),
      };
      const forecast = battleForecast(this.state, ships, target, c);
      if (forecast?.outcome !== 'attacker' || forecast.attackerLost.garrisonShip) {
        if (this.owned('flagship') && !home.shipyard.some((q) => q.unit === 'siegeShip'))
          this.order(home, 'siegeShip', 5, 'ship');
        return;
      }
      const cargo = { metal: 0, crystal: 0, fuel: 0 };
      const route = planFleet(this.state, c, home, {
        mission: 'occupy',
        ships,
        target,
        throttle: 100,
        cargo,
      });
      for (const sell of ['metal', 'crystal'] as const) {
        const p = this.home();
        const need = route.fuel - this.stock(p).fuel;
        if (need <= 0) break;
        if (this.state.time < this.state.traders.convoysStoppedUntil) break;
        let amount = offerLimit(this.state, p, sell, 'fuel', c);
        let low = 1;
        while (low < amount) {
          const mid = Math.floor((amount + low) / 2);
          if (brokerQuote(this.state, p, sell, 'fuel', mid, c).receive >= need) amount = mid;
          else low = mid + 1;
        }
        if (amount && !this.state.traders.pickups.some((o) => o.planetId === p.id && !o.completed))
          this.apply({ type: 'postOffer', planetId: p.id, sell, buy: 'fuel', amount });
      }
      if (this.stock(this.home()).fuel < route.fuel) return;
      this.apply({
        type: 'sendFleet',
        mission: 'occupy',
        origin: home.id,
        ships,
        target,
        throttle: 100,
        cargo: { metal: 0, crystal: 0, fuel: 0 },
        breakCharter: true,
      });
      return;
    }
    const quench = pactsOf(this.state).quench;
    if (policy === 'treaty' && quench?.status === 'offered')
      this.apply({ type: 'answerPact', house: 'quench', accept: true });
    const f = this.state.campaign.founding;
    if (f?.stage === 'honoured') {
      this.apply({ type: 'offerCharter', houseName: 'Seam Works' });
      return;
    }
    if (f?.stage === 'founded' || f?.stage === 'charterSent') return;
    const supply = guaranteePlan(this.state, c);
    if (supply && !supply.signed && supply.gap === 0) {
      // Stage the full load and its flight fuel at one port.
      if (supply.spaceGap > 0) {
        const queued = home.shipyard
          .filter((order) => order.unit === 'freighter')
          .reduce((n, order) => n + order.total - order.built, 0);
        const more = (supply.freighters ?? 0) - queued;
        if (more > 0) this.order(home, 'freighter', more, 'ship');
      }
      const refreshed = guaranteePlan(this.state, c);
      if (refreshed?.route.state === 'ready' && !this.targeted(refreshed.contract.target))
        this.apply({ type: 'signGuarantee' });
    }
    const run = this.state.traders.contracts.find((k) => k.guarantee);
    if (run) {
      const route = contractView(this.state, run, c);
      const origin = route.bestPlanet ? this.state.planets[route.bestPlanet] : null;
      if (origin && route.state === 'ready' && !this.targeted(run.target))
        this.send(origin, 'deliver', run.target, route.ships, {
          metal: 0,
          crystal: 0,
          fuel: run.amount,
        });
      return;
    }
    const target = {
      system: c.planets.exitSystem,
      slot: registry.system === c.planets.exitSystem && registry.slot === 1 ? 2 : 1,
    };
    const ships = this.freightAt(registry);
    const room = planFleet(this.state, c, registry, {
      mission: 'export',
      ships,
      target,
      throttle: 100,
      cargo: { metal: 0, crystal: 0, fuel: 0 },
    }).cargoCapacity;
    const stock = this.stock(registry);
    const metal = Math.min(stock.metal, room);
    const crystal = Math.min(stock.crystal, room - metal);
    if (metal + crystal > 1)
      this.apply({
        type: 'sendFleet',
        origin: registry.id,
        mission: 'export',
        target,
        ships,
        cargo: { metal, crystal, fuel: 0 },
        throttle: 100,
        buyer: 'independent',
        breakCharter: true,
      });
    else if (home.ships.freighter && !this.targeted(registry)) {
      const haul = { freighter: Math.min(10, home.ships.freighter) };
      this.send(home, 'station', { system: registry.system, slot: registry.slot }, haul, {
        metal: Math.min(this.cargoOf(haul), this.stock(home).metal),
        crystal: 0,
        fuel: 0,
      });
    }
  }

  // ---- notes (2.1) --------------------------------------------------------------------------

  /** Idle freighters at any world carry the ore above what its queues need to Lambda's buyers. */
  private exportSurplus(): void {
    if (this.state.charter.standing === 'broken') return;
    for (const p of this.planets()) {
      if (this.freeSlots() <= 1) return;
      const ships = this.freightAt(p);
      const room = this.cargoOf(ships);
      if (room < 10_000) continue;
      const cap = planetEconomy(this.state, p, this.content).capacity;
      const have = this.stock(p);
      const unpaid = [
        ...p.queue.filter((q) => !q.paid).map((q) => q.cost),
        ...this.state.research.queue
          .filter((q) => !q.paid && q.planetId === p.id)
          .map((q) => q.cost),
      ];
      const keep = (r: 'metal' | 'crystal') =>
        Math.max(Math.floor(cap[r] * 0.8), ...unpaid.map((c) => c[r]));
      const metal = Math.max(0, Math.min(room, have.metal - keep('metal')));
      const crystal = Math.max(0, Math.min(room - metal, have.crystal - keep('crystal')));
      if (metal + crystal < 10_000) continue;
      if (
        this.apply({
          type: 'sendFleet',
          origin: p.id,
          mission: 'export',
          target: { system: this.content.planets.exitSystem, slot: 1 },
          ships,
          cargo: { metal, crystal, fuel: 0 },
          throttle: 100,
          buyer: 'lambda',
        })
      )
        this.tally.exportsSent += 1;
    }
  }

  /** Notes beyond the next collection's likely bill buy licences for research waiting to start. */
  private buyLicences(): void {
    for (const q of this.state.research.queue) {
      if (q.startedAt !== null) continue;
      const offer = licenceOffer(this.state, q.research, this.content);
      if (!offer || offer.blocker !== null) continue;
      const notes = readAccount(this.state).notes;
      if (offer.price * 2 > notes) continue;
      if (
        this.activeCollections &&
        this.state.charter.standing !== 'broken' &&
        (this.collectionAtRisk ||
          (!this.state.charter.manifest &&
            notes - offer.price < collectionReserve(this.state, this.content).bill))
      )
        continue;
      if (this.apply({ type: 'buyLicence', research: q.research })) this.tally.licences += 1;
    }
  }

  // ---- buildings ----------------------------------------------------------------------------

  /**
   * Fills the planet's queue with the best wanted item the stock covers now. An item that must
   * wait is queued only into an empty queue: a waiting head holds back everything behind it.
   * Returns what the top wanted item lacks, for the homeworld to send.
   */
  private buildings(p0: Planet): ResourceAmounts | null {
    let lacking: ResourceAmounts | null = null;
    for (let guard = 0; guard < 8; guard++) {
      const p = this.state.planets[p0.id];
      if (!p) return lacking;
      const econ = planetEconomy(this.state, p, this.content);
      if (p.queue.length >= econ.queueSlots) return lacking;
      // An item the storage cannot hold waits forever and holds back the queue: drop it.
      const stuck = p.queue.find((q) => !q.paid && !fitsStorage(p, q.cost, this.state.time));
      if (stuck) {
        if (!this.apply({ type: 'cancelBuilding', planetId: p.id, itemId: stuck.id }))
          return lacking;
        continue;
      }
      if (p.queue.some((q) => !q.paid)) return lacking;
      const wanted = this.wantBuildings(p);
      const options = new Map(
        buildOptions(this.state, p, this.content).map((o) => [o.building, o]),
      );
      const top = wanted[0] ? options.get(wanted[0]) : undefined;
      if (!top) return lacking;
      if (!top.affordable) {
        const have = this.stock(p);
        lacking = amountsMap((r) => Math.max(0, top.cost[r] - have[r]));
      }
      const pick =
        wanted.map((id) => options.get(id)).find((o) => o?.affordable && !o.behindUnpaid) ??
        (p.queue.length === 0 ? top : undefined);
      if (!pick) return lacking;
      if (!this.apply({ type: 'queueBuilding', planetId: p.id, building: pick.building }))
        return lacking;
    }
    return lacking;
  }

  /** Hours a mine's next level takes to pay back its cost in value, before planet factors. */
  private paybackHours(id: string, level: number, cost: ResourceAmounts | undefined): number {
    const c = this.content;
    const def = c.buildings.find((b) => b.id === id);
    const effect = def?.effects.find((e) => e.type === 'produces');
    if (!cost || effect?.type !== 'produces') return 0;
    const weight = (r: ResourceId) => c.economy.valueWeights[r].num / c.economy.valueWeights[r].den;
    // coefficient x L x (bend + L) / bend: one more level adds coefficient x (2L + 1 + bend) / bend.
    const gain = (effect.coefficient * (2 * level + 1 + effect.bend)) / effect.bend;
    const price = RESOURCES.reduce((sum, r) => sum + cost[r] * weight(r), 0);
    return price / (gain * weight(effect.resource));
  }

  /** Buildings the planet wants next, most wanted first. */
  private wantBuildings(p: Planet): string[] {
    const c = this.content;
    const econ = planetEconomy(this.state, p, c);
    const options = new Map(buildOptions(this.state, p, c).map((o) => [o.building, o]));
    const level = (id: string) => (options.get(id)?.nextLevel ?? 1) - 1;
    const can = (id: string) => options.get(id)?.blocker === null;

    // Energy, counting what is already queued.
    let net = econ.energySupply - econ.energyDemand;
    for (const q of p.queue) {
      const o = options.get(q.building);
      if (o) net += o.energySupplied - o.energyDrawn;
    }
    const fieldsLeft = econ.fieldsTotal - econ.fieldsUsed - p.queue.length;
    if (fieldsLeft <= 1) return can('terraformer') ? ['terraformer'] : [];

    const metal = level('metalMine');
    let mines = ['metalMine'];
    if (level('crystalMine') < metal - 2) mines.unshift('crystalMine');
    else mines.push('crystalMine');
    if (level('fuelRefinery') < metal - (metal < 12 ? 3 : 6)) mines.unshift('fuelRefinery');
    else mines.push('fuelRefinery');
    // A player stops raising a mine once a level takes longer than three days to pay for itself
    // and spends on outposts instead (output curve, GAME_DESIGN.md section 5).
    mines = mines.filter((id) => this.paybackHours(id, level(id), options.get(id)?.cost) <= 72);
    // At most two mine levels waiting in the queue: cheap levels would otherwise fill every slot
    // and the lab, works and yard never get a turn.
    const MINES = ['metalMine', 'crystalMine', 'fuelRefinery'];
    if (metal >= 8 && p.queue.filter((q) => MINES.includes(q.building)).length >= 2) mines = [];
    const out: string[] = [];
    const drawn = mines[0] ? (options.get(mines[0])?.energyDrawn ?? 0) : 0;
    if (net < drawn && can('solarArray')) out.push('solarArray');

    // Storage: room for ten hours of production, for what is wanted, and never nearly full.
    const have = this.stock(p);
    const depot: Record<ResourceId, string> = {
      metal: 'metalDepot',
      crystal: 'crystalDepot',
      fuel: 'fuelTank',
    };
    const wanted: string[] = [];
    if (p.homeworld) {
      const day = this.day;
      // Late on, the flagship path: Assembly Works 10, then one level of Automated Works.
      const flagshipPath = (this.state.research.levels.keelCutting ?? 0) >= 8;
      if (level('assemblyWorks') < Math.max(flagshipPath ? 10 : 2, Math.floor(metal / 2.5)))
        wanted.push('assemblyWorks');
      if (flagshipPath && level('nanoforge') < 1) wanted.push('nanoforge');
      if (
        level('shipyard') < (flagshipPath ? 12 : Math.min(12, Math.max(2, Math.floor(metal / 2))))
      )
        wanted.push('shipyard');
      if (level('researchLab') < Math.floor(metal / 2)) wanted.push('researchLab');
      if (metal >= 12 && level('anchorStation') < Math.min(5, Math.floor((metal - 8) / 3)))
        wanted.push('anchorStation');
      if (day > 7 && level('sensorArray') < 2) wanted.push('sensorArray');
      if (day > 5 && level('salvageYard') < 2) wanted.push('salvageYard');
    } else {
      if (level('assemblyWorks') < Math.max(2, Math.min(4, Math.floor(metal / 3))))
        wanted.push('assemblyWorks');
      if (level('shipyard') < (this.day > 10 ? 4 : 2)) wanted.push('shipyard');
      // A lab of its own once research can run on more than one world at a time.
      if (
        researchStreams(this.state, c) > 1 &&
        level('researchLab') < Math.min(6, Math.floor(metal / 2))
      )
        wanted.push('researchLab');
    }
    // Mines first while they are cheap; infrastructure first once a level is worth waiting for.
    const first = mines.slice(0, 1);
    const list = metal < 8 ? [...mines, ...wanted] : [...first, ...wanted, ...mines.slice(1)];
    for (const r of RESOURCES) {
      const cap = econ.capacity[r];
      const studies = p.homeworld ? researchOptions(this.state, p, c) : [];
      const research = studies.filter((o) => o.blocker === null).map((o) => o.cost[r]);
      // Room for the research the plan wants next, too, so a costly level is never stuck.
      const planned = RESEARCH_PLAN.map(([id, target]) =>
        studies.find((o) => o.research === id && o.nextLevel <= target),
      ).find((o) => o !== undefined);
      if (planned) research.unshift(planned.cost[r]);
      const cost = Math.max(
        ...[...out, ...list].map((id) => options.get(id)?.cost[r] ?? 0),
        ...research.slice(0, 4),
      );
      const tooSmall =
        cost > (cap * 9) / 10 || cap < econ.ratePerHour[r] * 10 || have[r] > (cap * 8) / 10;
      if (tooSmall && !p.queue.some((q) => q.building === depot[r])) out.push(depot[r]);
    }
    out.push(...list);
    return out.filter((id, i) => can(id) && out.indexOf(id) === i);
  }

  // ---- research -----------------------------------------------------------------------------

  private research(): void {
    // Every world with a lab keeps its own research queue; the homeworld picks first.
    const labs = this.planets().filter(
      (p) => planetEconomy(this.state, p, this.content).labLevel > 0,
    );
    for (const p of labs) this.researchAt(p);
  }

  private get expanding(): boolean {
    return (
      (this.policy === 'expansion' || this.policy === 'fleet') && this.tally.firstColonyAt === null
    );
  }

  private researchAt(p: Planet): void {
    // Don't fill the gap before the next lab with an unrelated unpaid tech.
    if (this.expanding && p.homeworld) {
      const levels = this.state.research.levels;
      const drive = levels.keelCutting ?? 1;
      const needed = researchRequires(this.content, 'anchorTheory', 1);
      const target = needed.research.keelCutting ?? 0;
      if (drive >= target - 1 && (levels.sensors ?? 0) >= (needed.research.sensors ?? 0)) {
        const lab =
          drive < target
            ? researchRequires(this.content, 'keelCutting', target).labLevel
            : needed.labLevel;
        if ((p.buildings.researchLab ?? 0) < lab) return;
      }
    }
    const own = () => planetResearch(this.state, p.id);
    const stuck = own().find((q) => !q.paid && !fitsStorage(p, q.cost, this.state.time));
    if (stuck) this.apply({ type: 'cancelResearch', itemId: stuck.id });
    for (let guard = 0; guard < 3; guard++) {
      const options = researchOptions(this.state, p, this.content);
      const byId = new Map(options.map((o) => [o.research, o]));
      let pick: string | undefined;
      for (const [id, target] of RESEARCH_PLAN) {
        const o = byId.get(id);
        if (o && o.nextLevel <= target && o.blocker === null) {
          pick = id;
          break;
        }
      }
      if (!pick) {
        const cheapest = options
          .filter((o) => o.blocker === null)
          .sort((a, b) => valueOf(a.cost, this.content) - valueOf(b.cost, this.content))[0];
        pick = cheapest?.research;
      }
      const o = pick ? byId.get(pick) : undefined;
      if (!pick || !o) return;
      if (!o.affordable && own().length > 0) return;
      if (!this.apply({ type: 'queueResearch', planetId: p.id, research: pick })) return;
    }
  }

  // ---- shipyard -----------------------------------------------------------------------------

  /** Orders what the stock covers, or with `wait` the whole count, paid when the stock allows. */
  private order(
    p: Planet,
    unit: string,
    count: number,
    kind: 'ship' | 'defence',
    wait = false,
  ): boolean {
    const o = unitOptions(this.state, p, this.content, kind).find((u) => u.unit === unit);
    // The first ship can join the payment line and use Pay first below.
    const prioritise = this.expanding && unit === 'colonyShip' && wait;
    if (!o || o.blocker !== null || (o.behindUnpaid && !prioritise)) return false;
    const n = Math.min(count, wait ? count : o.max, o.allowed ?? count);
    if (n <= 0) return false;
    return this.apply({
      type: 'orderUnits',
      planetId: p.id,
      unit,
      count: n,
      breakCharter: unit === 'flagship',
    });
  }

  /** Orders ships and defences. Returns what colonies lack for the defence they need. */
  private units(): { planet: Planet; need: ResourceAmounts }[] {
    const c = this.content;
    const lacking: { planet: Planet; need: ResourceAmounts }[] = [];
    const home = this.home();
    const limit = colonyLimit(this.state, c);
    const probes = this.modelLike ? 6 : 3;
    if (this.owned('probe') < probes)
      this.order(home, 'probe', probes - this.owned('probe'), 'ship');
    // A Colony Ship is ordered as soon as one is allowed, paid when the stock covers it; no
    // warships from surplus meanwhile.
    if (
      !this.collectionAtRisk &&
      limit.colonies + limit.underway < limit.allowed &&
      this.owned('colonyShip') === 0
    )
      this.order(home, 'colonyShip', 1, 'ship', true);
    // An Outpost Ship waiting for payment goes first in the line: a new world beats any
    // building the stock is saving for.
    const waiting = home.shipyard.find((o) => o.unit === 'colonyShip' && !o.paid);
    if (waiting && canPayFirst(this.state, 'shipyard', home.id, waiting.id, this.content))
      this.apply({ type: 'payFirst', queue: 'shipyard', planetId: home.id, itemId: waiting.id });
    const saving = home.shipyard.some((o) => !o.paid);
    const freighters = this.owned('freighter');
    const wantFreighters = 1 + 2 * this.planets().length;
    if (freighters < wantFreighters) {
      if (
        !this.order(home, 'freighter', wantFreighters - freighters, 'ship') &&
        this.owned('courier') < 2
      )
        this.order(home, 'courier', 1, 'ship');
    }
    if (this.day > 5 && this.owned('salvager') === 0) this.order(home, 'salvager', 1, 'ship');
    if (this.knownHoldings().length > 0 && this.owned('garrisonShip') === 0)
      this.order(home, 'garrisonShip', 1, 'ship');
    // One flagship, ordered as soon as the yard can build it and paid when the stock covers it.
    if (this.owned('flagship') === 0) this.order(home, 'flagship', 1, 'ship', true);

    // Defences up to the deterrence line, with a margin; stock above the raid line goes into
    // warships at home and more defence on colonies. Stock kept low is stock no one raids.
    for (const p of this.planets()) {
      const threat = planetThreat(this.state, p, c);
      // The breakers' line, with a margin.
      const line = threat.deterrenceLine;
      const gap = Math.floor((line * 11) / 10) - threat.defenceValue;
      const excess = threat.unprotectedValue - Math.floor((threat.stockLine * 7) / 10);
      this.holdRoute(p, gap > 0);
      if (gap > 0) {
        const ordered = this.orderDefence(p, gap);
        // What the colony's stock did not cover, asked of the homeworld in the best defence's cost.
        const best = DEFENCES.find(
          (d) =>
            unitOptions(this.state, p, c, 'defence').find((u) => u.unit === d)?.blocker === null,
        );
        const left = gap - ordered;
        if (!p.homeworld && best && left > 0) {
          const cost = defenceCost(c, best);
          const n = Math.ceil(left / unitValue(c, best));
          lacking.push({ planet: p, need: amountsMap((r) => cost[r] * n) });
        }
      } else if (excess > 0 && !p.homeworld) {
        const room = Math.floor((line * 3) / 2) - threat.defenceValue;
        const spend = Math.min(Math.floor(excess / 2), room);
        if (spend > 0) this.orderDefence(p, spend);
      }
    }
    const threat = planetThreat(this.state, home, c);
    const excess = threat.unprotectedValue - Math.floor((threat.stockLine * 7) / 10);
    // Lost colonies are retaken: the strike fleet doubles its share while one is held.
    const held = Object.values(this.state.planets).some((p) => p.occupation);
    const share = this.modelLike
      ? this.day < 14
        ? 33
        : Math.min(72, 33 + Math.floor(((this.day - 14) * 39) / 14))
      : this.day < 14
        ? 40
        : 70;
    const target = (this.productionPerDay() * share * (held ? 2 : 1)) / 100;
    const budget = Math.max(
      excess,
      this.fleetValue() < target || this.policy === 'raider'
        ? (valueOf(this.stock(home), c) * (this.modelLike ? 8 : 6)) / 10
        : 0,
    );
    if (budget > 0 && !saving)
      for (const s of WARSHIPS) {
        const n = Math.floor(budget / unitValue(c, s));
        if (n > 0 && this.order(home, s, n, 'ship')) break;
      }
    return lacking;
  }

  /** Orders the defence that buys the most value from the stock, up to `value`. Returns the value ordered. */
  private orderDefence(p: Planet, value: number): number {
    const c = this.content;
    let best: { unit: string; n: number; worth: number } | null = null;
    for (const o of unitOptions(this.state, p, c, 'defence')) {
      if (!DEFENCES.includes(o.unit) || o.blocker !== null || o.behindUnpaid) continue;
      const each = unitValue(c, o.unit);
      const n = Math.min(o.max, o.allowed ?? o.max, Math.ceil(value / each));
      if (n > 0 && (!best || n * each > best.worth)) best = { unit: o.unit, n, worth: n * each };
    }
    if (!best) return 0;
    return this.order(p, best.unit, best.n, 'defence') ? best.worth : 0;
  }

  /** A colony short of defence keeps its stock: its trade route carries nothing until it is safe. */
  private holdRoute(p: Planet, hold: boolean): void {
    const route = Object.values(this.state.fleets).find((f) => f.route && f.origin === p.id);
    if (!route?.route) return;
    const cap = planetEconomy(this.state, p, this.content).capacity;
    const reserve = amountsMap((r) => (hold ? cap[r] : Math.floor(cap[r] / 5)));
    if (RESOURCES.every((r) => route.route?.reserve[r] === reserve[r])) return;
    this.apply({ type: 'updateRoute', fleetId: route.id, reserve, carry: [...RESOURCES] });
  }

  // ---- trade --------------------------------------------------------------------------------

  /** Sells a resource piling up beyond its share of the stock's value for the scarcest one. */
  private rebalance(p: Planet): void {
    if (this.state.time < this.state.traders.convoysStoppedUntil || !p.buildings.shipyard) return;
    const c = this.content;
    const share: Record<ResourceId, number> = { metal: 50, crystal: 30, fuel: 20 };
    const have = this.stock(p);
    const value = amountsMap((r) =>
      valueOf(
        amountsMap((x) => (x === r ? have[r] : 0)),
        c,
      ),
    );
    const total = value.metal + value.crystal + value.fuel;
    if (total < 50_000) return;
    const ratio = (r: ResourceId) => (value[r] * 100) / total / share[r];
    const [low, , high] = [...RESOURCES].sort((a, b) => ratio(a) - ratio(b));
    if (!low || !high || ratio(high) < 1.3) return;
    const surplus = value[high] - (total * share[high]) / 100;
    // Never sell what an unpaid item here is saving for: a player keeps it for the costly level.
    const unpaid = [
      ...p.queue.filter((q) => !q.paid).map((q) => q.cost),
      ...this.state.research.queue.filter((q) => q.planetId === p.id && !q.paid).map((q) => q.cost),
    ];
    const keep = Math.max(0, ...unpaid.map((cost) => cost[high]));
    const amount = Math.min(
      offerLimit(this.state, p, high, low, c),
      Math.floor((have[high] * surplus) / value[high]),
      Math.max(0, have[high] - keep),
    );
    if (amount > 0 && !this.state.traders.pickups.some((o) => o.planetId === p.id && !o.completed))
      this.apply({ type: 'postOffer', planetId: p.id, sell: high, buy: low, amount });
  }

  // ---- fleets -------------------------------------------------------------------------------

  private freeSlots(): number {
    return fleetSlots(this.state, this.content) - Object.keys(this.state.fleets).length;
  }

  private send(
    origin: Planet,
    mission: Mission,
    target: Coordinates,
    ships: UnitCounts,
    cargo: ResourceAmounts = { metal: 0, crystal: 0, fuel: 0 },
  ): boolean {
    if (this.freeSlots() <= 0) return false;
    const clean = Object.fromEntries(Object.entries(ships).filter(([, n]) => n > 0));
    if (Object.keys(clean).length === 0) return false;
    return this.apply({
      type: 'sendFleet',
      origin: origin.id,
      mission,
      target,
      ships: clean,
      cargo,
      throttle: 100,
    });
  }

  private targeted(c: Coordinates): boolean {
    return Object.values(this.state.fleets).some(
      (f) => f.target.system === c.system && f.target.slot === c.slot,
    );
  }

  private cargoOf(ships: UnitCounts): number {
    let n = 0;
    for (const [id, count] of Object.entries(ships))
      n += (this.content.shipsById[id]?.cargo ?? 0) * count;
    return n;
  }

  private freightAt(p: Planet): UnitCounts {
    return Object.fromEntries(FREIGHT.map((id) => [id, p.ships[id] ?? 0]));
  }

  private armedAt(p: Planet): UnitCounts {
    return Object.fromEntries(
      Object.entries(p.ships).filter(
        ([id, n]) => n > 0 && this.content.shipsById[id]?.armed && id !== 'garrisonShip',
      ),
    );
  }

  // Leave half of each class at the charter world for the next arrival.
  private deployable(p: Planet): UnitCounts {
    const ships = this.armedAt(p);
    if (this.policy === 'fleet' && p.homeworld) {
      for (const [unit, n] of Object.entries(ships)) {
        const away = Object.values(this.state.fleets)
          .filter((f) => f.origin === p.id)
          .reduce((sum, f) => sum + (f.ships[unit] ?? 0), 0);
        ships[unit] = Math.max(0, Math.floor((n - away) / 2));
      }
    }
    return ships;
  }

  /** Breaker yards and house holdings in surveyed systems. */
  private knownTargets(): { target: Coordinates; holding: boolean }[] {
    const out: { target: Coordinates; holding: boolean; level: number }[] = [];
    // Every system the map shows anything in: surveyed ones, and holdings a record has revealed.
    for (let system = 1; system <= this.content.planets.systems; system++) {
      for (const slot of systemView(this.state, system, this.content).slots) {
        const target = { system, slot: slot.slot };
        if (slot.base && !slot.base.destroyed && this.state.discovered.includes(system))
          out.push({ target, holding: false, level: 0 });
        if (slot.houseColony) out.push({ target, holding: true, level: slot.houseColony.level });
      }
    }
    const home = this.home();
    const distance = (t: { target: Coordinates }) => Math.abs(t.target.system - home.system);
    // The model player follows the record ladder: the lowest holding first, then the yards.
    out.sort((a, b) =>
      this.modelLike && a.holding !== b.holding
        ? a.holding
          ? -1
          : 1
        : this.modelLike && a.holding
          ? a.level - b.level || distance(a) - distance(b)
          : distance(a) - distance(b),
    );
    // Own colonies held by a house come first.
    for (const p of Object.values(this.state.planets))
      if (p.occupation)
        out.unshift({ target: { system: p.system, slot: p.slot }, holding: true, level: 0 });
    return out;
  }

  private knownHoldings() {
    return this.knownTargets().filter((t) => t.holding);
  }

  private fleets(short: { planet: Planet; need: ResourceAmounts }[]): void {
    const c = this.content;
    const home = () => this.home();
    this.defendColonies();

    // Colonise the best surveyed site.
    if ((home().ships.colonyShip ?? 0) > 0) {
      const site = colonySites(this.state, home(), c)
        .filter((s) => s.yards.length === 0 && s.seconds < 2 * DAY && !this.targeted(s.target))
        .map((s) => ({ s, value: siteValue(this.state, c, s) }))
        .sort((a, b) => b.value - a.value || a.s.seconds - b.s.seconds)[0]?.s;
      if (site) this.send(home(), 'colonise', site.target, { colonyShip: 1 });
    }

    // Consignments, oldest first, from the homeworld's stock.
    for (const contract of [...this.state.traders.contracts]) {
      if (contract.guarantee || this.targeted(contract.target)) continue;
      const have = this.stock(home())[contract.resource];
      const freight = this.freightAt(home());
      if (have < contract.amount || this.cargoOf(freight) < contract.amount) continue;
      const cargo = { metal: 0, crystal: 0, fuel: 0 };
      cargo[contract.resource] = contract.amount;
      this.send(home(), 'deliver', contract.target, freight, cargo);
    }

    // Shared resources: what a colony's next build lacks, from the homeworld.
    for (const { planet, need } of short) {
      if (planet.homeworld || this.targeted({ system: planet.system, slot: planet.slot })) continue;
      const freight = this.freightAt(home());
      const space = this.cargoOf(freight);
      if (space === 0) break;
      const have = this.stock(home());
      const cargo = amountsMap((r) => Math.min(need[r], Math.floor(have[r] / 2)));
      const total = RESOURCES.reduce((a, r) => a + cargo[r], 0);
      if (total < 2000) continue;
      const scale = Math.min(1, space / total);
      this.send(
        home(),
        'transport',
        { system: planet.system, slot: planet.slot },
        freight,
        amountsMap((r) => Math.floor(cargo[r] * scale)),
      );
    }

    // A trade route from each colony home, once it makes more than it spends.
    for (const p of this.planets()) {
      if (p.homeworld || this.day - p.foundedAt / DAY < 2) continue;
      if (Object.values(this.state.fleets).some((f) => f.route && f.origin === p.id)) continue;
      const freight = this.freightAt(home());
      const n = Math.min(2, freight.freighter ?? 0);
      if (n === 0 || this.freeSlots() <= 1) break;
      // Ships fly from the route's origin: send the freighters out first, the route starts once they are there.
      const local = p.ships.freighter ?? 0;
      if (local === 0) {
        if (!this.targeted({ system: p.system, slot: p.slot }))
          this.send(home(), 'station', { system: p.system, slot: p.slot }, { freighter: n });
        continue;
      }
      const cap = planetEconomy(this.state, p, c).capacity;
      this.apply({
        type: 'startRoute',
        origin: p.id,
        destination: home().id,
        ships: { freighter: local },
        reserve: amountsMap((r) => Math.floor(cap[r] / 5)),
        carry: [...RESOURCES],
        throttle: 100,
      });
    }

    // Survey nearby systems: colony sites, yards, and holdings.
    const probes = () => home().ships.probe ?? 0;
    if (probes() > 0) {
      const regionSize = c.planets.systemsPerRegion;
      for (let d = 1; d <= regionSize * 2; d++) {
        const sys = [home().system + d, home().system - d].find(
          (s) =>
            s >= 1 &&
            s <= c.planets.systems &&
            !this.state.discovered.includes(s) &&
            !this.targeted({ system: s, slot: 1 }),
        );
        if (sys !== undefined) {
          this.send(home(), 'probe', { system: sys, slot: 1 }, { probe: 1 });
          break;
        }
      }
    }

    // Probe, then raid or occupy what the fleet would beat cheaply. One strike per session.
    let struck = false;
    for (const { target, holding } of this.knownTargets()) {
      // Preserve the main fleet for the campaign once heavy siege hulls can be built.
      if (this.aimingForSeats && holding && this.owned('flagship') && !this.state.campaign.ending)
        continue;
      if (this.targeted(target)) continue;
      const intel = this.state.intel[`${String(target.system)}:${String(target.slot)}`];
      if (!intel || intel.time < this.state.time - INTEL_STALE) {
        if (probes() > 0) this.send(home(), 'probe', target, { probe: Math.min(2, probes()) });
        continue;
      }
      if (struck) continue;
      const armed = this.deployable(home());
      const value = countsValue(armed, c);
      if (value === 0) break;
      const forecast = battleForecast(this.state, armed, target, c);
      if (forecast?.outcome !== 'attacker') continue;
      if (countsValue(forecast.attackerLost, c) > (value * 3) / 10) continue;
      const limit = colonyLimit(this.state, c);
      const garrison = home().ships.garrisonShip ?? 0;
      const ships = { ...armed, ...this.freightAt(home()) };
      const ours = Object.values(this.state.planets).some(
        (p) => p.occupation && p.system === target.system && p.slot === target.slot,
      );
      if (ours) {
        if (garrison > 0)
          struck = this.send(home(), 'occupy', target, { ...armed, garrisonShip: 1 });
      } else if (holding && garrison > 0 && limit.colonies + limit.underway < limit.allowed) {
        struck = this.send(home(), 'occupy', target, { ...ships, garrisonShip: 1 });
      } else {
        struck = this.send(home(), 'raid', target, ships);
      }
    }

    // Salvage the nearest debris.
    if ((home().ships.salvager ?? 0) > 0) {
      const key = Object.keys(this.state.debris).find((k) => {
        const [system, slot] = k.split(':').map(Number);
        if (system === undefined || slot === undefined) return false;
        const own = Object.values(this.state.planets).some(
          (p) => p.system === system && p.slot === slot,
        );
        return !own && !this.targeted({ system, slot });
      });
      if (key) {
        const [system = 0, slot = 0] = key.split(':').map(Number);
        this.send(home(), 'salvage', { system, slot }, { salvager: home().ships.salvager ?? 0 });
      }
    }
  }

  /**
   * A house fleet on its way to a colony: the strike fleet moves there if it gets there in time
   * and outweighs the attackers. Ships left at a colony with nothing coming go home.
   */
  private defendColonies(): void {
    const c = this.content;
    const threatened = new Set<string>();
    for (const h of Object.values(this.state.hostiles)) {
      if (h.undetected) continue;
      const p = this.state.planets[h.target];
      if (!p || p.homeworld || p.occupation) continue;
      threatened.add(p.id);
      if (h.kind !== 'conquest' || h.stage !== 'launched') continue;
      const armed = this.deployable(this.home());
      const ours =
        countsValue(armed, c) + countsValue(p.ships, c, true) + countsValue(p.defences, c, true);
      if (ours < countsValue(h.ships, c, true)) continue;
      const target = { system: p.system, slot: p.slot };
      if (!this.targeted(target)) this.send(this.home(), 'station', target, armed);
    }
    for (const p of this.planets()) {
      if (p.homeworld || threatened.has(p.id)) continue;
      const armed = this.armedAt(p);
      if (countsValue(armed, c) > 0)
        this.send(p, 'station', { system: this.home().system, slot: this.home().slot }, armed);
    }
  }

  // ---- hostiles -----------------------------------------------------------------------------

  /** Pays a house's tribute when the target can; breakers are met by the defences. */
  private answerHostiles(): void {
    for (const h of Object.values(this.state.hostiles)) {
      if (h.undetected) continue;
      if (h.kind === 'conquest' && h.tribute) this.apply({ type: 'payTribute', hostileId: h.id });
    }
  }

  // ---- metrics ------------------------------------------------------------------------------

  scanInbox(): void {
    const c = this.content;
    for (const r of this.state.inbox) {
      if (this.seen.has(r.id)) continue;
      this.seen.add(r.id);
      this.count(r, c);
    }
  }

  private count(r: Report, c: Content): void {
    switch (r.kind) {
      case 'letter':
        if (r.letter === 'collectionDefault') this.collectionDefaults++;
        break;
      case 'collectionReceipt':
        this.collectionPaid += r.royaltyValue + r.loanValue;
        break;
      case 'houseFounded':
        this.campaignTimes.houseFounded = r.time / DAY;
        break;
      case 'campaignEnded':
        this.campaignTimes[r.ending] ??= r.time / DAY;
        break;
      case 'exportSold':
        this.campaignTimes[r.buyer + 'Sale'] ??= r.time / DAY;
        break;
      case 'battle':
        if (r.defender.owner === 'player' && r.attacker.owner !== 'player') {
          const kind =
            r.planetId === null
              ? 'interception'
              : r.attacker.owner === 'house'
                ? 'takeover'
                : r.bondedBy
                  ? 'houseRaid'
                  : 'breaker';
          this.threats[kind] = (this.threats[kind] ?? 0) + 1;
          this.tally.raidsSuffered++;
          if (r.outcome === 'attacker') this.tally.raidsLost++;
          this.tally.lostValue += countsValue(r.defender.lost, c) + valueOf(r.loot, c);
        } else if (r.attacker.owner === 'player' && r.outcome === 'attacker') {
          if (r.baseDestroyed) this.tally.yardsBroken++;
          if (r.defender.owner === 'house') {
            this.tally.holdingsWon++;
            const at = Object.values(this.state.houses.colonies).find(
              (h) => h.system === r.location.system && h.slot === r.location.slot,
            );
            const intel =
              this.state.intel[`${String(r.location.system)}:${String(r.location.slot)}`];
            this.tally.topHolding = Math.max(this.tally.topHolding, at?.level ?? intel?.level ?? 0);
          }
        }
        break;
      case 'planetOccupied':
        this.tally.coloniesLost++;
        break;
      case 'planetRetaken':
        this.tally.coloniesRetaken++;
        break;
      case 'contractOffered':
        this.tally.contractsOffered++;
        break;
      case 'contractFulfilled':
        this.tally.contractsFulfilled++;
        break;
      case 'contractMissed':
        this.tally.contractsMissed++;
        break;
      case 'colonyFounded':
        if (this.tally.firstColonyAt !== null && this.campaignTimes.secondColony === undefined)
          this.campaignTimes.secondColony = r.time / DAY;
        this.tally.firstColonyAt ??= r.time;
        break;
      default:
    }
  }

  productionPerDay(): number {
    let total = 0;
    for (const p of this.planets()) {
      const rate = planetEconomy(this.state, p, this.content).ratePerHour;
      total +=
        valueOf(
          amountsMap((r) => Math.max(0, rate[r])),
          this.content,
        ) * 24;
    }
    return total;
  }

  /** Armed ships only, wherever they are. */
  fleetValue(): number {
    let total = 0;
    for (const p of this.planets()) total += countsValue(p.ships, this.content, true);
    for (const f of Object.values(this.state.fleets))
      total += countsValue(f.ships, this.content, true);
    return total;
  }

  militaryValue(): number {
    let total = 0;
    for (const p of this.planets())
      total +=
        countsValue(p.ships, this.content, true) + countsValue(p.defences, this.content, true);
    for (const f of Object.values(this.state.fleets))
      total += countsValue(f.ships, this.content, true);
    return total;
  }

  row(day: number): DayRow {
    const c = this.content;
    const playable = !campaignOver(this.state);
    const planets = playable ? this.planets() : [];
    const rate = { metal: 0, crystal: 0, fuel: 0 };
    let stockValue = 0;
    const held = { metal: 0, crystal: 0, fuel: 0 };
    for (const p of planets) {
      const econ = planetEconomy(this.state, p, c);
      const s = this.stock(p);
      for (const r of RESOURCES) {
        rate[r] += econ.ratePerHour[r];
        held[r] += s[r];
      }
      stockValue += valueOf(s, c);
    }
    let cargo = 0;
    for (const id of FREIGHT) cargo += this.owned(id) * (c.shipsById[id]?.cargo ?? 0);
    const militaryValue = playable ? this.militaryValue() : 0;
    const fleetValue = playable ? this.fleetValue() : 0;
    const open = [...this.state.traders.contracts].sort((a, b) => b.amount - a.amount)[0];
    return {
      day,
      planets: planets.length,
      homeMetalMine: this.home().buildings.metalMine ?? 0,
      metalPerHour: rate.metal,
      crystalPerHour: rate.crystal,
      fuelPerHour: rate.fuel,
      productionPerDay: playable ? this.productionPerDay() : 0,
      stockValue,
      militaryValue,
      fleetValue,
      defenceValue: militaryValue - fleetValue,
      playable,
      collectionDefaults: this.collectionDefaults,
      collectionPaid: this.collectionPaid,
      collectionArrears: charterView(this.state, c).arrears,
      raidsSuffered: this.tally.raidsSuffered,
      raidsLost: this.tally.raidsLost,
      lostValue: this.tally.lostValue,
      yardsBroken: this.tally.yardsBroken,
      holdingsWon: this.tally.holdingsWon,
      topHolding: this.tally.topHolding,
      coloniesLost: this.tally.coloniesLost,
      coloniesRetaken: this.tally.coloniesRetaken,
      researchLevels: Object.values(this.state.research.levels).reduce((a, b) => a + b, 0),
      researchNetwork: this.state.research.levels.researchNetwork ?? 0,
      contractsOffered: this.tally.contractsOffered,
      contractsFulfilled: this.tally.contractsFulfilled,
      contractsMissed: this.tally.contractsMissed,
      notes: readAccount(this.state).notes,
      fortune: readAccount(this.state).earned,
      exports: this.state.campaign.exports,
      licences: this.tally.licences,
      consignment: open
        ? { resource: open.resource, amount: open.amount, held: held[open.resource], cargo }
        : null,
    };
  }
}

/**
 * Compare the find with two weeks of production at a common developed outpost.
 * Allow for building room up to 140 fields and a small saving on sunny worlds.
 */
export function siteValue(state: GameState, c: Content, site: ColonySite): number {
  const daily = outpostDailyValue(
    state,
    { ...site.target, fields: site.fields, trait: site.trait },
    { metalMine: 16, crystalMine: 14, fuelRefinery: 13 },
    c,
  );
  const sun = 1 + (site.effects?.solar ?? 0) / 1000;
  const room = Math.min(1, site.fields / 140);
  return valueOf(site.find, c) + 14 * daily * sun * room;
}

function defenceCost(c: Content, defence: string): ResourceAmounts {
  const d = c.defencesById[defence];
  if (!d) throw new Error(`unknown defence ${defence}`);
  return d.cost;
}

function amountsMap(f: (r: ResourceId) => number): ResourceAmounts {
  return { metal: f('metal'), crystal: f('crystal'), fuel: f('fuel') };
}

/** Plays `days` days and returns one row per day, taken at the start of each day. */
export function runBot(
  content: Content,
  options: {
    seed: number;
    difficulty: string;
    days: number;
    policy?: Policy;
    stand?: boolean;
    activeCollections?: boolean;
  },
): RunResult {
  const bot = new Bot(
    options.seed,
    options.difficulty,
    content,
    options.policy,
    options.stand,
    options.activeCollections,
  );
  const rows: DayRow[] = [];
  const milestones: Record<string, number> = {};
  for (let day = 0; day < options.days; day++) {
    if (campaignOver(bot.state)) {
      rows.push(bot.row(day + 1));
      continue;
    }
    for (const offset of SESSIONS) {
      const t = day * DAY + offset;
      bot.advanceTo(t);
      bot.session();
      readMilestones(bot.state, content, milestones);
    }
    bot.advanceTo((day + 1) * DAY);
    bot.scanInbox();
    const records = readRecords(bot.state);
    if (records.flagshipAt !== null) milestones.flagship = records.flagshipAt / DAY;
    if (bot.state.campaign.brokeAt !== null) milestones.break = bot.state.campaign.brokeAt / DAY;
    for (const receipt of readAccount(bot.state).receipts) {
      if (receipt.kind === 'royalty')
        milestones.firstRoyalty = Math.min(milestones.firstRoyalty ?? Infinity, receipt.time / DAY);
    }
    rows.push(bot.row(day + 1));
  }
  const first = bot.tally.firstColonyAt;
  return {
    seed: options.seed,
    policy: bot.policy,
    activeCollections: bot.activeCollections,
    threats: bot.threats,
    outcome: bot.state.campaign.houseName
      ? 'founded'
      : (bot.state.campaign.ending?.kind ?? 'unfinished'),
    difficulty: options.difficulty,
    days: rows,
    firstColonyDay: first === null ? null : Math.round((first / DAY) * 100) / 100,
    rejected: bot.rejected,
    commands: bot.commands,
    milestones: { ...milestones, ...bot.campaignTimes },
  };
}

/** Milestones taken after each session (see RunResult.milestones). Mutates `into`. */
function readMilestones(state: GameState, content: Content, into: Record<string, number>): void {
  const day = Math.round((state.time / DAY) * 10) / 10;
  const home = Object.values(state.planets).find((p) => p.homeworld);
  if (!home) return;
  if (into.outpostOrdered === undefined && home.shipyard.some((o) => o.unit === 'colonyShip'))
    into.outpostOrdered = day;
  if (
    into.outpostLaunched === undefined &&
    Object.values(state.fleets).some((f) => f.mission === 'colonise')
  )
    into.outpostLaunched = day;
  // The day each Outpost Logistics level is reached: what paces the number of outposts.
  const outposts = state.research.levels.anchorTheory ?? 0;
  if (outposts > 0 && into[`anchorTheory:${String(outposts)}`] === undefined)
    into[`anchorTheory:${String(outposts)}`] = day;
  const drives = state.research.levels.keelCutting ?? 0;
  if (drives > 0 && into[`keelCutting:${String(drives)}`] === undefined)
    into[`keelCutting:${String(drives)}`] = day;
  if (into['built:nanoforge'] === undefined && (home.buildings.nanoforge ?? 0) > 0)
    into['built:nanoforge'] = day;
  if (
    into['built:flagship'] === undefined &&
    Object.values(state.planets).some((p) => (p.ships.flagship ?? 0) > 0)
  )
    into['built:flagship'] = day;
  if (
    into.firstProbe === undefined &&
    Object.values(state.fleets).some((f) => f.mission === 'probe')
  )
    into.firstProbe = day;
  for (const o of unitOptions(state, home, content, 'ship'))
    if (o.blocker !== 'requirementsNotMet' && into[`unlock:${o.unit}`] === undefined)
      into[`unlock:${o.unit}`] = day;
  if (
    into.firstConquest === undefined &&
    Object.values(state.hostiles).some((h) => h.kind === 'conquest')
  )
    into.firstConquest = day;
  for (const [b, level] of Object.entries(home.buildings))
    if (b === 'researchLab' && into[`lab:${String(level)}`] === undefined)
      into[`lab:${String(level)}`] = day;
  for (const [id, level] of Object.entries(state.research.levels))
    if (into[`research:${id}:${String(level)}`] === undefined && day < 8)
      into[`research:${id}:${String(level)}`] = day;
  const d = Math.floor(state.time / DAY);
  if ((d === 21 || d === 28) && into[`speed:battleship@${String(d)}`] === undefined)
    for (const unit of ['battleship', 'dreadnought', 'lancer', 'freighter'])
      into[`speed:${unit}@${String(d)}`] = fleetSpeed(state, content, { [unit]: 1 });
  if (d >= 7 && d <= 14) into[`fuel@${String(d)}`] = Math.floor(resourcesAt(home, state.time).fuel);
}
