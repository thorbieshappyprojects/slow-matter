import { describe, it, expect } from 'vitest';
import { resourcesAt } from './economy';
import { advance } from './advance';
import { applyCommand } from './commands';
import { content as c, home, must, peaceful, withBuildings } from './testing';
import { reviewPickups, brokerQuote, yardUse } from './broker';
import { physicalLoss } from './pickupStock';
import { decodeSave, encodeSave } from './save';
import { completeResearch } from './research';
import { empireCount, orderBlocker } from './shipyard';
import { rescueQuote, earthQuote } from './earth';
import type { GameState } from './state';
const h = 3600;
const reload = (state: GameState) =>
  decodeSave(encodeSave({ format: 'slow-matter-save', state })).state;
const sale = {
  type: 'postOffer',
  planetId: 'p1',
  sell: 'metal',
  amount: 6000,
  buy: 'notes',
} as const;
const start = () => peaceful(withBuildings({ shipyard: 1 }, 14000));
function accept(s: GameState) {
  const o = s.traders.pickups[0];
  if (!o?.voyage) throw new Error('missing captain');
  return must(s, { type: 'acceptPickup', order: o.id, voyage: o.voyage.id });
}
describe('Assay handover', () => {
  it('returns a missed commitment to the owner, but never refunds a captured apron', () => {
    const agreed = accept(advance(must(start(), sale), h, c));
    agreed.traders.convoysStoppedUntil = 10 * h;
    reviewPickups(agreed, c);
    expect(agreed.traders.pickups[0]).toMatchObject({ reason: 'closed', status: 'posted' });
    const o = agreed.traders.pickups[0];
    const cancelled = must(agreed, { type: 'cancelOffer', order: o?.id ?? '' });
    expect(home(cancelled).stocks.metal.amount).toBe(resourcesAt(home(agreed), h).metal + 6000);
    home(agreed).occupation = { house: 'lambda', since: h, original: {}, lost: {} };
    reviewPickups(agreed, c);
    expect(agreed.traders.pickups[0]).toMatchObject({
      status: 'failed',
      reason: 'occupied',
      amount: 0,
    });
    home(agreed).occupation = null;
    const after = advance(reload(agreed), 50 * h, c);
    expect(after.account.notes).toBe(agreed.account.notes);
    expect(resourcesAt(home(after), after.time).metal).toBeLessThanOrEqual(10000);
  });
  it('keeps an existing overflow deadline during staging and charges the apron once', () => {
    const s = peaceful(withBuildings({ shipyard: 1 }, 30000));
    const deadline = s.events.find((e) => e.kind === 'cargoLoss' && e.resource === 'metal')?.time;
    if (!deadline) throw new Error('no grace period');
    const offered = must(s, sale);
    const after = advance(offered, deadline, c);
    expect(after.traders.pickups[0]).toMatchObject({ amount: 5750, reason: 'stock' });
    expect(home(after).stocks.metal.amount).toBe(24000);
  });
  it('replaces a sponsored quote on a break and requires new approval', () => {
    const s = accept(advance(must(start(), sale), h, c));
    s.charter.standing = 'broken';
    s.charter.fare = 'forfeited';
    reviewPickups(s, c);
    const x = advance(reload(s), 2 * h, c);
    expect(x.traders.pickups[0]).toMatchObject({ status: 'matched', voyage: { approved: false } });
  });

  it('shares space with inbound stock and returns only the cancelled load once', () => {
    const s = start();
    s.fleets.f1 = {
      id: 'f1',
      mission: 'transport',
      target: { system: 1, slot: 1 },
      throttle: 100,
      departAt: 0,
      arriveAt: 0,
      returnAt: h,
      origin: 'p1',
      phase: 'returning',
      ships: { freighter: 1 },
      cargo: { metal: 4000, crystal: 0, fuel: 0 },
    };
    const a = must(s, sale);
    expect(yardUse(a, home(a), 'metal', c)).toMatchObject({
      free: 8000,
      staged: 6000,
      incoming: 4000,
      used: 8000,
      yard: 10000,
    });
    const b = must(a, { ...sale, amount: 4000 });
    expect(applyCommand(b, { ...sale, amount: 1 }, c)).toMatchObject({ error: 'yardSpace' });
    const cancel = { type: 'cancelOffer', order: b.traders.pickups[0]?.id ?? '' } as const;
    const d = must(reload(b), cancel);
    expect(home(d).stocks.metal.amount).toBe(10000);
    expect(applyCommand(d, cancel, c).ok).toBe(false);
    expect(applyCommand(peaceful(withBuildings({}, 14000)), sale, c).ok).toBe(false);
  });
  it('settles only on the accepted visit, once, including offline', () => {
    const s = start(),
      before = s.account.notes;
    const q = brokerQuote(s, home(s), 'metal', 'notes', sale.amount, c);
    const post = must(s, sale);
    const agreed = accept(advance(reload(post), h, c));
    expect(advance(agreed, q.eta - 1, c).account.notes).toBe(before);
    expect(
      applyCommand(agreed, { type: 'cancelOffer', order: agreed.traders.pickups[0]?.id ?? '' }, c)
        .ok,
    ).toBe(false);
    const paid = advance(reload(agreed), q.expires, c);
    expect(paid.account.notes).toBe(before + q.receive);
    expect(paid.account.receipts.filter((r) => r.kind === 'broker')).toHaveLength(1);
    expect(paid.campaign.independentExports).toBe(0);
    expect(reload(paid).traders.pickups[0]?.status).toBe('settled');
    const expired = advance(post, q.expires, c);
    expect(expired.traders.pickups[0]?.status).toBe('expired');
    expect(home(expired).stocks.metal.amount).toBe(home(post).stocks.metal.capacity + sale.amount);
  });
  it('voids a damaged commitment, requotes the survivors and blocks a stale acceptance', () => {
    const s = accept(advance(must(start(), sale), h, c));
    const old = s.traders.pickups[0]?.voyage;
    physicalLoss(s, home(s), 'metal', 1000, c);
    const x = advance(reload(s), 2 * h, c);
    const o = x.traders.pickups[0];
    expect(o).toMatchObject({ amount: 5000, status: 'matched', reason: 'stock' });
    expect(
      applyCommand(x, { type: 'acceptPickup', order: o?.id ?? '', voyage: old?.id ?? '' }, c).ok,
    ).toBe(false);
    const cancelled = must(x, { type: 'cancelOffer', order: o?.id ?? '' });
    expect(home(cancelled).stocks.metal.amount).toBe(resourcesAt(home(x), x.time).metal + 5000);
  });
  it.each([false, true])('physically delivers fuel with a visiting convoy %s', (visiting) => {
    const s = start();
    home(s).stocks.fuel.amount = 0;
    if (visiting)
      s.traders.convoy = {
        id: 'c1',
        planetId: 'p1',
        arrivedAt: 0,
        leaveAt: 5 * h,
        nameKey: 'convoy.secondScale',
        escort: {},
        escortResearch: 0,
        offers: [],
        goods: { metal: 0, crystal: 0, fuel: 5000 },
      };
    const posted = must(s, { ...sale, buy: 'fuel' });
    const x = accept(advance(posted, h, c));
    const v = x.traders.pickups[0]?.voyage;
    if (!v) throw new Error('no match');
    expect(!!v.convoy).toBe(visiting);
    expect(home(x).stocks.fuel.amount).toBe(0);
    const paid = advance(reload(x), v.eta, c);
    expect(home(paid).stocks.fuel.amount).toBe(resourcesAt(home(x), v.eta).fuel + v.receive);
    if (visiting) expect(paid.traders.convoy?.goods.fuel).toBe(5000 - v.receive);
  });
});
const voyage = {
  type: 'launchEarth',
  planetId: 'p1',
  kind: 'trade',
  bulk: false,
  metal: 1000,
  crystal: 0,
  confirmed: true,
} as const;
function port() {
  const s = peaceful(withBuildings({ shipyard: 12 }, 100000));
  s.charter.standing = 'broken';
  s.charter.fare = 'forfeited';
  home(s).ships = { flagship: 1 };
  return s;
}
describe('crossing the gap', () => {
  it('keeps the invasion ship out of every player yard and gates the civilian hull on registration', () => {
    const s = port();
    const p = home(s);
    p.buildings.nanoforge = 1;
    s.research.levels.keelCutting = 9;
    expect(orderBlocker(s, p, 'bulkCarrier', 1, c)).toBe('requirementsNotMet');
    s.campaign.houseName = 'River';
    expect(orderBlocker(s, p, 'earthCarrier', 1, c)).toBe('unknownUnit');
    expect(orderBlocker(s, p, 'bulkCarrier', 1, c)).toBeNull();
    const away = must(s, voyage);
    expect(orderBlocker(away, home(away), 'flagship', 1, c)).toBe('limitReached');
  });
  it('requires an actual inspection of the paying lab and suppresses stale scout warnings', () => {
    const s = peaceful(withBuildings({ researchLab: 10 }, 10000));
    s.research.queue.push({
      id: 'i1',
      planetId: 'p1',
      research: 'keelCutting',
      level: 9,
      paid: true,
      startedAt: 0,
      endsAt: 0,
      cost: { metal: 0, crystal: 0, fuel: 0 },
    });
    completeResearch(s, { kind: 'researchComplete', time: 0, itemId: 'i1', seq: 0 }, c);
    const test = s.campaign.testSite;
    if (!test?.source) throw new Error('no observer');
    const alert = advance(reload(s), test.inspection, c);
    expect(alert.campaign.testSite?.observed).toBe(test.inspection);
    expect(
      alert.inbox.filter((r) => r.kind === 'letter' && r.letter === 'driveWitness'),
    ).toHaveLength(1);
    expect(alert.charter.standing).toBe(s.charter.standing);
    const broken = reload(s);
    broken.charter.standing = 'broken';
    expect(advance(broken, test.inspection, c).campaign.testSite?.observed).toBeUndefined();
    Reflect.deleteProperty(s.houses.colonies, test.source);
    expect(advance(s, test.inspection, c).campaign.testSite?.observed).toBeUndefined();
  });
  it('diverts to another free port when the launch site is lost', () => {
    const s = must(port(), voyage);
    const other = { ...home(s), id: 'p2', homeworld: false, ships: {} };
    s.planets.p2 = other;
    Reflect.deleteProperty(s.planets, 'p1');
    const back = advance(s, s.campaign.earth?.back ?? 0, c);
    expect(back.planets.p2?.ships.flagship).toBe(1);
  });

  it.each([true, false])('keeps the drive committed for both legs, bulk %s', (bulk) => {
    const s = port();
    expect(applyCommand(s, { ...voyage, bulk: true }, c).ok).toBe(false);
    if (bulk) {
      s.campaign.houseName = 'River';
      home(s).ships.bulkCarrier = 1;
    }
    const q = earthQuote(s, home(s), bulk, 1000, 0, c);
    const away = must(s, { ...voyage, bulk });
    expect(home(away).ships.flagship).toBeUndefined();
    expect(empireCount(away, 'flagship')).toBe(1);
    expect(home(away).stocks.fuel.amount).toBe(100000 - q.fuel);
    expect(applyCommand(away, voyage, c).ok).toBe(false);
    expect(rescueQuote(away, c).flagship).toBe(false);
    const paid = advance(reload(away), q.arrival, c);
    expect(paid.account.notes).toBe(s.account.notes + q.notes);
    expect(paid.campaign.independentExports).toBe(0);
    const back = advance(reload(paid), q.back, c);
    expect(back.campaign.earth).toBeUndefined();
    expect(home(back).ships).toEqual(home(s).ships);
    expect(back.account.notes).toBe(paid.account.notes);
  });
  it('requires a separate confirmed departure and ends at arrival without redeeming a fare', () => {
    const s = port();
    const cmd = { ...voyage, kind: 'return', metal: 0 } as const;
    expect(applyCommand(s, { ...cmd, confirmed: false }, c).ok).toBe(false);
    const out = must(s, cmd);
    const end = reload(advance(out, 100 * h, c));
    expect(end.time).toBe(out.campaign.earth?.arrival);
    expect(end.campaign.ending?.kind).toBe('returned');
    expect(end.charter.fare).toBe('forfeited');
    expect(end.settings.paused).toBe(true);
  });
});
