import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand } from './commands';
import { cloneState } from './clone';
import { ruinsFind } from './colonies';
import { planetEconomy, resourcesAt } from './economy';
import { houseColonyAt, mapSlot } from './map';
import { newGame } from './newGame';
import { defenceValue } from './pirates';
import { empireDayValue } from './empireValue';
import { content, home, must, peaceful, withBuildings } from './testing';
import { contractAmount, contractView, exchangeFor } from './traders';
import { exchangeQuote, feePercent } from './exchange';
import { applyShipLosses } from './units';
import { colonyLimit, colonySites, convoyRaidForecast, planetList } from './views';
import type { Convoy, Coordinates, GameState, Planet, Report } from './state';

const HOUR = 3600;
const DAY = 86_400;
const none = { metal: 0, crystal: 0, fuel: 0 };

const structuredCopy = (p: Planet): Planet => JSON.parse(JSON.stringify(p)) as Planet;

const reports = (s: GameState, kind: Report['kind']) => s.inbox.filter((r) => r.kind === kind);

/** Free planets in a system, by the seed's map. */
function freePlanets(s: GameState, system: number): Coordinates[] {
  const out: Coordinates[] = [];
  for (let slot = 1; slot <= content.planets.slotsPerSystem; slot++) {
    const c = { system, slot };
    if (mapSlot(s, content, c).kind !== 'planet') continue;
    if (Object.values(s.planets).some((p) => p.system === system && p.slot === slot)) continue;
    if (houseColonyAt(s, c)) continue;
    out.push(c);
  }
  return out;
}

/** A homeworld ready to colonise: Anchor Network, a Colony Ship, fuel. Traders and pirates quiet. */
function colonyReady(anchorTheory = 1): GameState {
  const s = cloneState(
    peaceful(
      withBuildings({ shipyard: 4 }, 200_000, {
        research: { anchorTheory, keelCutting: 4, logistics: 3 },
      }),
    ),
  );
  home(s).ships = { colonyShip: 2, freighter: 2 };
  // Survey every system so targets do not depend on the seed's home system.
  s.discovered = Array.from({ length: content.planets.systems }, (_, i) => i + 1);
  return s;
}

function firstFree(s: GameState, pred: (c: Coordinates) => boolean = () => true): Coordinates {
  for (const system of s.discovered) {
    const found = freePlanets(s, system).find(pred);
    if (found) return found;
  }
  throw new Error('no free planet');
}

function traitAt(s: GameState, c: Coordinates): string | null {
  const site = mapSlot(s, content, c);
  return site.kind === 'planet' ? site.trait : null;
}

function colonise(
  s: GameState,
  target: Coordinates,
  cargo = none,
  ships: Record<string, number> = { colonyShip: 1 },
) {
  return applyCommand(
    s,
    { type: 'sendFleet', origin: 'p1', mission: 'colonise', target, ships, cargo, throttle: 100 },
    content,
  );
}

function arrive(s: GameState): GameState {
  const fleet = Object.values(s.fleets)[0];
  if (!fleet) throw new Error('no fleet');
  return advance(s, fleet.arriveAt, content);
}

describe('colonisation', () => {
  it('founds a colony with the cargo, consumes the ship, and keeps escorts there', () => {
    const s0 = colonyReady();
    const target = firstFree(s0, (c) => traitAt(s0, c) !== 'ruins');
    const sent = colonise(
      s0,
      target,
      { metal: 3000, crystal: 2000, fuel: 0 },
      {
        colonyShip: 1,
        freighter: 1,
      },
    );
    if (!sent.ok) throw new Error(sent.error);
    const s = arrive(sent.state);
    const colony = s.planets.p2 as Planet;
    const site = mapSlot(s, content, target);
    if (site.kind !== 'planet') throw new Error('target is not a planet');
    expect(colony.homeworld).toBe(false);
    expect({ system: colony.system, slot: colony.slot }).toEqual(target);
    expect(colony.fields).toBe(site.fields);
    expect(colony.trait).toBe(site.trait);
    expect(colony.buildings).toEqual(content.economy.startBuildings);
    // Cargo plus a quarter of the Colony Ship's 8,000 / 12,000 / 3,000, recovered on landing.
    expect(resourcesAt(colony, s.time)).toEqual({ metal: 5000, crystal: 5000, fuel: 750 });
    expect(reports(s, 'colonyFounded')[0]).toMatchObject({
      landed: { metal: 2000, crystal: 3000, fuel: 750 },
    });
    expect(colony.ships).toEqual({ freighter: 1 });
    expect(home(s).ships).toEqual({ colonyShip: 1, freighter: 1 });
    expect(s.fleets).toEqual({});
    expect(reports(s, 'colonyFounded')).toHaveLength(1);
    // Base income starts at once.
    expect(planetEconomy(s, colony, content).ratePerHour.metal).toBeGreaterThan(0);
    expect(planetList(s).map((p) => p.id)).toEqual(['p1', 'p2']);
    // Colonies are commanded like the homeworld.
    must(s, { type: 'queueBuilding', planetId: 'p2', building: 'metalMine' });
  });

  it('pays fuel one way only', () => {
    const s0 = colonyReady();
    const target = firstFree(s0);
    const sent = colonise(s0, target);
    if (!sent.ok) throw new Error(sent.error);
    const fleet = Object.values(sent.state.fleets)[0];
    if (!fleet) throw new Error('no fleet');
    expect(fleet.returnAt).toBeNull();
  });

  it('respects the colony limit, counting colony fleets already on their way', () => {
    const blocked = colonise(colonyReady(0), firstFree(colonyReady(0)));
    expect(blocked).toEqual({ ok: false, error: 'colonyLimitReached' });

    const s0 = colonyReady(1);
    const [a, b] = [firstFree(s0), firstFree(s0, (c) => c.system !== firstFree(s0).system)];
    const first = colonise(s0, a);
    if (!first.ok) throw new Error(first.error);
    expect(colonyLimit(first.state, content)).toEqual({ colonies: 0, underway: 1, allowed: 1 });
    expect(colonise(first.state, b)).toEqual({ ok: false, error: 'colonyLimitReached' });
  });

  it('only targets free planets in surveyed systems', () => {
    const s0 = colonyReady();
    const target = firstFree(s0);
    const unsurveyed = cloneState(s0);
    unsurveyed.discovered = [home(s0).system];
    if (target.system !== home(s0).system)
      expect(colonise(unsurveyed, target)).toEqual({ ok: false, error: 'systemNotSurveyed' });
    const home1 = home(s0);
    expect(colonise(s0, { system: home1.system, slot: home1.slot })).toEqual({
      ok: false,
      error: 'targetIsOrigin',
    });
    let empty: Coordinates | null = null;
    for (let slot = 1; slot <= 9 && !empty; slot++) {
      const c = { system: target.system, slot };
      if (mapSlot(s0, content, c).kind === 'empty') empty = c;
    }
    if (empty) expect(colonise(s0, empty)).toEqual({ ok: false, error: 'notAPlanet' });
    expect(colonise(s0, target, none, { freighter: 1 })).toEqual({
      ok: false,
      error: 'missionNeedsColonyShip',
    });
  });

  it('turns back if the planet was taken on the way, and the ship is kept', () => {
    const s0 = colonyReady(2);
    const target = firstFree(s0);
    const sent = colonise(s0, target, { metal: 500, crystal: 0, fuel: 0 });
    if (!sent.ok) throw new Error(sent.error);
    const taken = cloneState(sent.state);
    const p = structuredCopy(home(taken));
    taken.planets.p9 = {
      ...p,
      id: 'p9',
      homeworld: false,
      system: target.system,
      slot: target.slot,
    };
    const s = arrive(taken);
    expect(reports(s, 'coloniseFailed')).toHaveLength(1);
    const fleet = Object.values(s.fleets)[0];
    expect(fleet?.phase).toBe('returning');
    const back = advance(s, fleet?.returnAt ?? 0, content);
    expect(home(back).ships.colonyShip).toBe(2);
  });

  it('spends excess stock from a ruins landing and from a later freight delivery', () => {
    for (const ruins of [true, false]) {
      const s = colonyReady();
      Object.assign(home(s).buildings, { metalMine: 26, solarArray: 27 });
      const target = firstFree(s, (c) => traitAt(s, c) === (ruins ? 'ruins' : null));
      const sent = colonise(s, target);
      if (!sent.ok) throw new Error(sent.error);
      let founded = arrive(sent.state);
      founded = must(founded, { type: 'queueBuilding', planetId: 'p2', building: 'anchorStation' });
      if (!ruins) {
        expect(founded.planets.p2?.queue[0]?.paid).toBe(false);
        founded = arrive(
          must(founded, {
            type: 'sendFleet',
            origin: 'p1',
            mission: 'transport',
            target,
            ships: { freighter: 2 },
            cargo: { metal: 10000, crystal: 20000, fuel: 5000 },
            throttle: 100,
          }),
        );
      }
      expect(founded.planets.p2?.stocks.crystal.capacity).toBe(10000);
      expect(founded.planets.p2?.queue[0]).toMatchObject({ paid: true, startedAt: founded.time });
    }
  });

  it('pays a one-time find on a Ruins planet', () => {
    // Search seeds for a ruins planet in a surveyed system.
    let s0: GameState | null = null;
    let target: Coordinates | null = null;
    for (let seed = 1; seed < 50 && !target; seed++) {
      const s = colonyReady();
      s.seed = seed;
      for (const system of s.discovered) {
        const found = freePlanets(s, system).find((c) => traitAt(s, c) === 'ruins');
        if (found) {
          s0 = s;
          target = found;
          break;
        }
      }
    }
    if (!s0 || !target) throw new Error('no ruins planet');
    const find = ruinsFind(s0, content);
    expect(find.metal).toBeGreaterThan(0);
    const sent = colonise(s0, target);
    if (!sent.ok) throw new Error(sent.error);
    const s = arrive(sent.state);
    expect(resourcesAt(s.planets.p2 as Planet, s.time)).toEqual({
      metal: find.metal + 2000,
      crystal: find.crystal + 3000,
      fuel: find.fuel + 750,
    });
  });
});

/** A productive homeworld with traders and pirates quiet, so trades are the only change. */
function trader(levels: Record<string, number> = {}): GameState {
  return peaceful(
    withBuildings({ solarArray: 12, metalMine: 10, crystalMine: 8, fuelRefinery: 6, ...levels }),
  );
}

describe('Assay quotes', () => {
  it('trades at 3 metal = 2 crystal = 1 fuel less the fee', () => {
    const s = trader();
    expect(feePercent(s, home(s), content)).toBe(15);
    const q = exchangeQuote(s, home(s), 'metal', 'crystal', 3000, content);
    // 3,000 metal is worth 2,000 crystal; 15% fee.
    expect(q.receive).toBe(1700);
    home(s).buildings.shipyard = 1;
    home(s).stocks.crystal.amount = 0;
    const after = must(s, {
      type: 'postOffer',
      planetId: 'p1',
      sell: 'metal',
      buy: 'crystal',
      amount: 3000,
    });
    const before = resourcesAt(home(s), s.time);
    const now = resourcesAt(home(after), after.time);
    expect(now.metal).toBe(before.metal - 3000);
    expect(now.crystal).toBe(before.crystal);
  });

  it('moves rates against repeated trades, capped, and they recover over hours', () => {
    const s = trader();
    const big = 200_000;
    const quote = exchangeQuote(s, home(s), 'metal', 'fuel', big, content);
    for (const r of ['metal', 'fuel'] as const)
      s.traders.shifts[r] = { permille: quote.shiftsAfter[r], since: s.time };
    expect(s.traders.shifts.metal.permille).toBe(-300);
    expect(s.traders.shifts.fuel.permille).toBe(300);
    const worse = exchangeQuote(s, home(s), 'metal', 'fuel', 3000, content).receive;
    // Metal 30% cheaper, fuel 30% dearer: 1,000 x 0.7 / 1.3 x 0.85.
    expect(worse).toBe(457);
    // Selling the dear resource back pays well: 100 x 3 x 1.3 / 0.7 x 0.85.
    expect(exchangeQuote(s, home(s), 'fuel', 'metal', 100, content).receive).toBe(473);
    // Decay is 5 points per hour, so 6 hours restore base rates.
    const later = advance(s, s.time + 6 * HOUR, content);
    expect(exchangeQuote(later, home(later), 'metal', 'fuel', 3000, content).receive).toBe(850);
  });

  it('shifts by value traded over two days of empire production', () => {
    const s = trader();
    const day = empireDayValue(s, content);
    const amount = Math.floor(day / 10);
    const q = exchangeQuote(s, home(s), 'metal', 'crystal', amount, content);
    // A tenth of a day's value is a twentieth of two days: 50 per mille.
    expect(q.shiftsAfter.metal).toBe(-Math.floor((amount * 1000) / (2 * day)));
    expect(q.shiftsAfter.crystal).toBe(Math.floor((amount * 1000) / (2 * day)));
  });

  it('Trade Port lowers the fee one point per level, to the floor', () => {
    expect(feePercent(trader({ tradePort: 4 }), home(trader({ tradePort: 4 })), content)).toBe(11);
    const s = trader({ tradePort: 10 });
    expect(feePercent(s, home(s), content)).toBe(5);
  });

  it('rejects bad trades', () => {
    const s = trader();
    home(s).buildings.shipyard = 1;
    const ex = (sell: 'metal' | 'fuel', buy: 'metal' | 'crystal', amount: number) =>
      applyCommand(s, { type: 'postOffer', planetId: 'p1', sell, buy, amount }, content);
    expect(ex('metal', 'metal', 100)).toEqual({ ok: false, error: 'sameResource' });
    expect(ex('metal', 'crystal', 0)).toEqual({ ok: false, error: 'invalidCount' });
    expect(ex('metal', 'crystal', 1)).toEqual({ ok: false, error: 'tradeTooSmall' });
    expect(ex('fuel', 'crystal', 10_000_000)).toEqual({
      ok: false,
      error: 'insufficientResources',
    });
  });
});

/** Traders on, pirates quiet. */
function withTraders(): GameState {
  const s = cloneState(
    withBuildings(
      { solarArray: 12, metalMine: 10, crystalMine: 8, fuelRefinery: 6, shipyard: 3 },
      200_000,
      { research: { keelCutting: 3 } },
    ),
  );
  s.events = s.events.filter((e) => e.kind !== 'pirateCheck');
  return s;
}

function untilConvoy(start: GameState): GameState {
  let s = start;
  while (!s.traders.convoy) {
    if (s.time > 5 * DAY) throw new Error('no convoy within 5 days');
    s = advance(s, s.time + HOUR, content);
  }
  return s;
}

function withConvoy(s0: GameState, offers: Convoy['offers'], escort = { interceptor: 2 }) {
  const s = cloneState(s0);
  s.traders.convoy = {
    id: 'c999',
    nameKey: 'convoy.fairWeight',
    planetId: 'p1',
    arrivedAt: s.time,
    leaveAt: s.time + 6 * HOUR,
    offers,
    escort,
    escortResearch: 0,
    goods: { metal: 10_000, crystal: 6_000, fuel: 2_000 },
  };
  return s;
}

describe('convoys', () => {
  it('visit about every 18 hours for 6 hours with 3 offers', () => {
    const s = untilConvoy(withTraders());
    const convoy = s.traders.convoy as Convoy;
    expect(convoy.arrivedAt).toBe(content.traders.convoyFirstHours * HOUR);
    expect(convoy.leaveAt - convoy.arrivedAt).toBe(6 * HOUR);
    expect(convoy.offers).toHaveLength(3);
    expect(reports(s, 'convoyArrived')).toHaveLength(1);
    const gone = advance(s, convoy.leaveAt, content);
    expect(gone.traders.convoy).toBeNull();
    const next = gone.events.find((e) => e.kind === 'convoyArrive');
    expect((next?.time ?? 0) - convoy.arrivedAt).toBeGreaterThanOrEqual(15 * HOUR);
    expect((next?.time ?? 0) - convoy.arrivedAt).toBeLessThanOrEqual(21 * HOUR);
  });

  it('bring more offers to a planet with a Trade Port', () => {
    const s0 = withTraders();
    home(s0).buildings.tradePort = 6;
    expect(untilConvoy(s0).traders.convoy?.offers).toHaveLength(5);
  });

  it('swap without a fee, sell ship batches, and hire out mercenaries', () => {
    const s0 = withConvoy(withTraders(), [
      { id: 'o1', kind: 'swap', sell: 'metal', buy: 'crystal', max: 9000 },
      {
        id: 'o2',
        kind: 'batch',
        unit: 'interceptor',
        count: 5,
        cost: { metal: 9600, crystal: 3200, fuel: 0 },
      },
      {
        id: 'o3',
        kind: 'mercenaries',
        ships: { striker: 4 },
        cost: { metal: 7800, crystal: 4200, fuel: 0 },
      },
    ]);
    const have = resourcesAt(home(s0), s0.time);
    let s = must(s0, { type: 'acceptOffer', offerId: 'o1', amount: 3000 });
    expect(resourcesAt(home(s), s.time).crystal).toBe(have.crystal + 2000);
    expect(applyCommand(s, { type: 'acceptOffer', offerId: 'o1', amount: 1 }, content)).toEqual({
      ok: false,
      error: 'unknownOffer',
    });
    s = must(s, { type: 'acceptOffer', offerId: 'o2', amount: 0 });
    expect(home(s).ships.interceptor).toBe(5);
    const defence = defenceValue(home(s), content);
    s = must(s, { type: 'acceptOffer', offerId: 'o3', amount: 0 });
    expect(home(s).mercenaries).toHaveLength(1);
    expect(home(s).ships.striker).toBeUndefined();
    expect(defenceValue(home(s), content)).toBeGreaterThan(defence);
    // Mercenaries cannot be sent anywhere.
    expect(
      applyCommand(
        s,
        {
          type: 'sendFleet',
          origin: 'p1',
          mission: 'station',
          target: { system: home(s).system, slot: home(s).slot === 1 ? 2 : 1 },
          ships: { striker: 1 },
          cargo: none,
          throttle: 100,
        },
        content,
      ),
    ).toEqual({ ok: false, error: 'notEnoughShips' });
    const later = advance(s, s.time + 48 * HOUR, content);
    expect(home(later).mercenaries).toEqual([]);
    expect(reports(later, 'mercenariesLeft')).toHaveLength(1);
  });

  it('can be raided: loot on a win, then a higher fee and no convoys for a while', () => {
    const s0 = withConvoy(withTraders(), [], { interceptor: 2 });
    home(s0).ships = { cruiser: 10 };
    expect(convoyRaidForecast(s0, content)?.outcome).toBe('attacker');
    const fee = feePercent(s0, home(s0), content);
    const have = resourcesAt(home(s0), s0.time);
    const s = must(s0, { type: 'raidConvoy' });
    const battle = reports(s, 'battle').at(-1);
    if (battle?.kind !== 'battle') throw new Error('expected a battle');
    expect(battle.outcome).toBe('attacker');
    expect(battle.defender.owner).toBe('traders');
    expect(battle.loot).toEqual({ metal: 5000, crystal: 3000, fuel: 1000 });
    expect(resourcesAt(home(s), s.time).metal).toBe(have.metal + 5000);
    expect(s.traders.convoy).toBeNull();
    expect(feePercent(s, home(s), content)).toBe(fee * 2);
    const quiet = advance(s, s.time + 3 * DAY - 1, content);
    expect(reports(quiet, 'convoyArrived')).toHaveLength(0);
    expect(feePercent(advance(s, s.time + 5 * DAY, content), home(s), content)).toBe(fee);
  });

  it('cannot be raided without armed ships at the planet', () => {
    const s = withConvoy(withTraders(), []);
    home(s).ships = { freighter: 3 };
    expect(applyCommand(s, { type: 'raidConvoy' }, content)).toEqual({
      ok: false,
      error: 'missionNeedsArmedShips',
    });
  });
});

describe('contracts', () => {
  it('asks hours of the resource, capped by the freight the player can send', () => {
    const s = cloneState(peaceful(newGame(1, content)));
    const rate = planetEconomy(s, home(s), content).ratePerHour.metal;
    const hours = content.traders.contractResourceHours;
    const courier = content.shipsById.courier?.cargo ?? 0;
    // No freight ships: one Courier's load.
    home(s).ships = {};
    expect(contractAmount(s, 'metal', content)).toBe(Math.min(rate * hours, courier));
    // Plenty of freight: the production is the limit.
    home(s).ships = { freighter: 100 };
    expect(contractAmount(s, 'metal', content)).toBe(rate * hours);
    // Production far beyond the fleet: the fleet is the limit.
    home(s).buildings.metalMine = 30;
    home(s).buildings.solarArray = 40;
    home(s).ships = { freighter: 1, courier: 2, interceptor: 50 };
    const carried = (content.shipsById.freighter?.cargo ?? 0) + 2 * courier;
    expect(contractAmount(s, 'metal', content)).toBe(
      Math.floor((carried * content.traders.contractCargoPercent) / 100),
    );
  });

  function withContract(): GameState {
    let s = withTraders();
    s.events = s.events.filter((e) => e.kind !== 'convoyArrive');
    s = advance(s, content.traders.contractFirstHours * HOUR, content);
    if (s.traders.contracts.length === 0) throw new Error('no contract offered');
    const ships = cloneState(s);
    home(ships).ships = { freighter: 10 };
    return ships;
  }

  function deliver(s: GameState, amount?: number) {
    const contract = s.traders.contracts[0];
    if (!contract) throw new Error('no contract');
    const cargo = { ...none, [contract.resource]: amount ?? contract.amount };
    return applyCommand(
      s,
      {
        type: 'sendFleet',
        origin: 'p1',
        mission: 'deliver',
        target: contract.target,
        ships: { freighter: 10 },
        cargo,
        throttle: 100,
      },
      content,
    );
  }

  it('offer a delivery within 24 hours for 130% to 160% of its value', () => {
    const s = withContract();
    const c = s.traders.contracts[0];
    if (!c) throw new Error('no contract');
    expect(c.deadline - c.offeredAt).toBe(24 * HOUR);
    expect(c.reward.resource).not.toBe(c.resource);
    const w = { metal: 2, crystal: 3, fuel: 6 };
    const ratio = (c.reward.amount * w[c.reward.resource]) / (c.amount * w[c.resource]);
    expect(ratio).toBeGreaterThanOrEqual(1.29);
    expect(ratio).toBeLessThanOrEqual(1.6);
    expect(mapSlot(s, content, c.target).kind).toBe('planet');
  });

  it('pay the reward when delivered in time; it rides home', () => {
    const s0 = withContract();
    const c = s0.traders.contracts[0];
    if (!c) throw new Error('no contract');
    expect(deliver(s0, c.amount - 1)).toEqual({ ok: false, error: 'contractCargoShort' });
    const sent = deliver(s0);
    if (!sent.ok) throw new Error(sent.error);
    let s = arrive(sent.state);
    expect(reports(s, 'contractFulfilled')).toHaveLength(1);
    expect(s.traders.contracts.find((k) => k.id === c.id)).toBeUndefined();
    const fleet = Object.values(s.fleets)[0];
    expect(fleet?.cargo[c.reward.resource]).toBe(c.reward.amount);
    const have = resourcesAt(home(s), fleet?.returnAt ?? 0);
    s = advance(s, fleet?.returnAt ?? 0, content);
    expect(resourcesAt(home(s), s.time)[c.reward.resource]).toBe(
      have[c.reward.resource] + c.reward.amount,
    );
  });

  it('are missed if the trader has gone, and the goods come back', () => {
    const s0 = withContract();
    const sent = deliver(s0);
    if (!sent.ok) throw new Error(sent.error);
    const late = cloneState(sent.state);
    late.traders.contracts = [];
    const s = arrive(late);
    expect(reports(s, 'contractMissed')).toHaveLength(1);
    const fleet = Object.values(s.fleets)[0];
    const c = s0.traders.contracts[0];
    if (!c) throw new Error('no contract');
    expect(fleet?.cargo[c.resource]).toBe(c.amount);
  });

  it('expire after their deadline, and at most two are open', () => {
    let s = withTraders();
    s.events = s.events.filter((e) => e.kind !== 'convoyArrive');
    for (let h = 0; h < 72; h += 6) {
      s = advance(s, s.time + 6 * HOUR, content);
      expect(s.traders.contracts.length).toBeLessThanOrEqual(2);
      for (const c of s.traders.contracts) expect(c.deadline).toBeGreaterThan(s.time);
    }
  });
});

describe('mercenaries in battle', () => {
  it('take losses before the player’s own ships', () => {
    const p = structuredCopy(home(withTraders()));
    p.ships = { striker: 5 };
    p.mercenaries = [{ id: 'm1', ships: { striker: 3 }, leaveAt: 1 }];
    applyShipLosses(p, { striker: 4 });
    expect(p.mercenaries[0]?.ships).toEqual({});
    expect(p.ships).toEqual({ striker: 4 });
  });
});

describe('trade clarity', () => {
  it('finds the least sale that buys an amount, and says whether a consignment can be met', () => {
    const s = cloneState(peaceful(withBuildings({}, 200_000)));
    const p = home(s);
    const need = exchangeFor(s, p, 'metal', 'crystal', 10_000, content);
    expect(need).not.toBeNull();
    if (need !== null) {
      expect(exchangeQuote(s, p, 'metal', 'crystal', need, content).receive).toBeGreaterThanOrEqual(
        10_000,
      );
      expect(exchangeQuote(s, p, 'metal', 'crystal', need - 1, content).receive).toBeLessThan(
        10_000,
      );
    }
    expect(exchangeFor(s, p, 'metal', 'crystal', 10_000_000, content)).toBeNull();

    const contract = {
      id: 'k1',
      resource: 'metal' as const,
      amount: 50_000,
      reward: { resource: 'crystal' as const, amount: 60_000 },
      target: { system: p.system, slot: p.slot === 1 ? 2 : 1 },
      offeredAt: s.time,
      deadline: s.time + 24 * 3600,
    };
    // No cargo ships yet: the stock is there, the ships are not.
    expect(contractView(s, contract, content)).toMatchObject({ state: 'needsMore', held: 200_000 });
    p.ships = { freighter: 2 };
    const ready = contractView(s, contract, content);
    expect(ready.state).toBe('ready');
    expect(ready.paysPercentOfExchange).toBeGreaterThan(100);
  });
});

describe('colony sites', () => {
  it('lists every free planet in surveyed systems with its travel time', () => {
    const s = cloneState(peaceful(withBuildings({}, 100_000)));
    const sites = colonySites(s, home(s), content);
    expect(sites.length).toBeGreaterThan(0);
    for (const site of sites) {
      expect(s.discovered).toContain(site.target.system);
      expect(mapSlot(s, content, site.target).kind).toBe('planet');
      expect(site.seconds).toBeGreaterThan(0);
    }
    // The homeworld's own slot is not a site.
    expect(
      sites.some((x) => x.target.slot === home(s).slot && x.target.system === home(s).system),
    ).toBe(false);
  });
});

it('checks full voyage fuel, legal origin and strict deadline for a fuel consignment', () => {
  const s = cloneState(peaceful(withBuildings({}, 10000)));
  const p = home(s);
  p.ships = { freighter: 1 };
  const contract = {
    id: 'k1',
    resource: 'fuel' as const,
    amount: 10000,
    reward: { resource: 'metal' as const, amount: 1000 },
    target: { system: p.system - 1, slot: 1 },
    offeredAt: s.time,
    deadline: s.time + 86400,
  };
  s.traders.contracts = [contract];
  const plan = contractView(s, contract, content);
  expect(plan).toMatchObject({ state: 'needsMore', blocker: 'insufficientFuel' });
  p.stocks.fuel.amount += plan.fuel;
  expect(contractView(s, contract, content).state).toBe('ready');
  contract.deadline = s.time + (plan.oneWaySeconds ?? 0);
  expect(contractView(s, contract, content).state).toBe('tooLate');
});
