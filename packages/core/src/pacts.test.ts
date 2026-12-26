import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand } from './commands';
import { cloneState } from './clone';
import { decodeSave, encodeSave } from './save';
import { breakCharter } from './exports';
import { seatsHeld } from './fleets';
import { forgeByTreaty, pactsOf } from './pacts';
import type { GameState } from './state';
import { content, home, must, withBuildings } from './testing';

const HOUR = 3600;
const DAY = 86_400;
const exit = { system: content.planets.exitSystem, slot: 1 };

/** Day 15, freighters, stock and notes at home, the sponsorship ended, no other events. */
function broken(evidence: string[] = []): GameState {
  const s = cloneState(withBuildings({ solarArray: 20, metalMine: 16 }, 500_000));
  s.time = 15 * DAY;
  s.events = [];
  home(s).ships = { freighter: 10 };
  s.account = {
    notes: 1_000_000,
    earned: 0,
    receipts: [],
    licences: {},
    evidence: evidence.map((house) => ({ house, action: 'demandMet', time: 0 })),
  };
  breakCharter(s, content);
  return advance(s, s.time + content.houses.pacts.courierHours * HOUR, content);
}

const exportCmd = {
  type: 'sendFleet' as const,
  origin: 'p1',
  mission: 'export' as const,
  target: exit,
  ships: { freighter: 4 },
  cargo: { metal: 40_000, crystal: 0, fuel: 0 },
  throttle: 100,
  buyer: 'independent' as const,
};

describe('House pacts after the sponsor break', () => {
  it('the courier brings a pact where the founder has a record, a job elsewhere', () => {
    const s = broken(['quench']);
    const pacts = pactsOf(s);
    expect(pacts.quench).toMatchObject({ kind: 'pact', status: 'offered', evidence: 'demandMet' });
    expect(pacts.vale?.kind).toBe('job');
    expect(pacts.orrel?.kind).toBe('job');
  });

  it("Quench's treaty serves as the yard, lends an escort once and takes its share", () => {
    let s = must(broken(['quench']), { type: 'answerPact', house: 'quench', accept: true });
    expect(forgeByTreaty(s)).toBe(true);
    s = must(s, exportCmd);
    const fleet = Object.values(s.fleets)[0];
    expect(Object.keys(fleet?.export?.escort ?? {}).length).toBeGreaterThan(0);
    expect(pactsOf(s).quench?.spent).toBe(true);
    const before = s.account.notes;
    // Let it through, to look at the delivery.
    s.events = s.events.filter((e) => e.kind !== 'interception');
    s = advance(s, fleet?.arriveAt ?? 0, content);
    const earned = s.account.receipts.find((r) => r.kind === 'export')?.notes ?? 0;
    expect(s.account.notes).toBeLessThan(before + earned);
    expect(pactsOf(s).quench?.loadsLeft).toBe(content.houses.pacts.loads - 1);
  });

  it('counts the treaty for the yard only while it holds: warships at Forge break it', () => {
    let s = must(broken(['quench']), { type: 'answerPact', house: 'quench', accept: true });
    const forge = Object.values(s.houses.colonies).find((c) => c.nameKey === 'houseColony.forge');
    if (!forge) throw new Error('no Forge');
    const p = cloneState(s);
    const outpost = { ...home(p), id: 'p9', homeworld: false, system: forge.system, slot: 2 };
    outpost.ships = { cruiser: 1 };
    p.planets.p9 = outpost;
    // Any order runs the checks: the breach is seen at once.
    s = must(p, { type: 'renamePlanet', planetId: 'p1', name: 'First Light' });
    expect(pactsOf(s).quench?.status).toBe('breached');
    expect(seatsHeld(s)).toBe(false);
  });

  it('lets Vale react only when commercial fuel actually changes hands', () => {
    const state = must(broken(['vale']), { type: 'answerPact', house: 'vale', accept: true });
    const system = content.houses.territory.find((t) => t.house === 'vale')?.from;
    if (!system) throw new Error('no Vale port');
    const p = { ...home(cloneState(state)), id: 'p2', homeworld: false, system };
    state.planets.p2 = p;
    p.buildings.shipyard = 1;
    p.buildings.fuelRefinery = 1;
    p.buildings.tradePort = 1;
    p.stocks.fuel.amount = 6000;
    const posted = must(state, {
      type: 'postOffer',
      planetId: 'p2',
      sell: 'fuel',
      buy: 'notes',
      amount: 2000,
    });
    const match = advance(posted, posted.time + HOUR, content);
    const o = match.traders.pickups[0];
    if (!o?.voyage?.vale) throw new Error('missing warning');
    const accepted = must(match, { type: 'acceptPickup', order: o.id, voyage: o.voyage.id });
    expect(pactsOf(accepted).vale?.status).toBe('active');
    const paid = advance(accepted, o.voyage.eta, content);
    expect(pactsOf(paid).vale?.status).toBe('breached');
    expect(
      paid.inbox.filter((r) => r.kind === 'letter' && r.letter === 'pact.breached'),
    ).toHaveLength(1);
  });

  it("Vale's tanker returns the flight fuel; Orrel's convoy clears Orrel and keeps hold space", () => {
    let s = broken(['vale', 'orrel']);
    s = must(s, { type: 'answerPact', house: 'vale', accept: true });
    s = must(s, { type: 'answerPact', house: 'orrel', accept: true });
    const full = applyCommand(
      s,
      { ...exportCmd, cargo: { metal: 120_000, crystal: 0, fuel: 0 } },
      content,
    );
    expect(full).toEqual({ ok: false, error: 'cargoExceedsCapacity' });
    const fuel = home(s).stocks.fuel.amount;
    s = must(s, exportCmd);
    expect(home(s).stocks.fuel.amount).toBeGreaterThanOrEqual(fuel - 1);
    const fleetId = Object.keys(s.fleets)[0] ?? '';
    expect(
      s.events.some(
        (e) => e.kind === 'interception' && e.fleetId === fleetId && e.house === 'orrel',
      ),
    ).toBe(false);
    expect(s.fleets[fleetId]?.export?.convoy).toBe(true);
    expect(
      s.inbox.flatMap((r) =>
        r.kind === 'letter' && r.letter === 'interceptNotice' ? [r.sender] : [],
      ),
    ).toEqual(['lambda']);
  });

  it('unanswered offers lapse; ceasefire terms end a war for notes', () => {
    const s = broken();
    const lapsed = advance(s, s.time + (content.houses.pacts.answerDays + 1) * DAY, content);
    expect(pactsOf(lapsed).quench?.status).toBe('expired');
    const w = cloneState(withBuildings({ solarArray: 20 }, 100_000));
    w.time = 15 * DAY;
    w.events = [];
    w.account = { notes: 1_000_000, earned: 0, receipts: [], licences: {}, evidence: [] };
    const record = w.houses.houses.vale;
    if (record) record.war = { captured: 1, taken: 0, since: 0, ended: false };
    breakCharter(w, content);
    let t = advance(w, w.time + content.houses.pacts.courierHours * HOUR, content);
    expect(pactsOf(t).vale?.kind).toBe('ceasefire');
    t = must(t, { type: 'answerPact', house: 'vale', accept: true });
    expect(t.houses.houses.vale?.war?.ended).toBe(true);
  });
});

it('honours the last treaty load on a paid Registry run and never sells redundant passage', () => {
  const s = must(broken(['quench']), { type: 'answerPact', house: 'quench', accept: true });
  const pact = pactsOf(s).quench;
  if (!pact) throw new Error('missing treaty');
  pact.loadsLeft = 1;
  home(s).system = exit.system;
  home(s).slot = 6;
  home(s).nameKey = 'houseColony.registry';
  expect(applyCommand(s, { ...exportCmd, payPassage: true }, content)).toMatchObject({
    error: 'noPassage',
  });
  const sent = decodeSave(
    encodeSave({ format: 'slow-matter-save', state: must(s, exportCmd) }),
  ).state;
  const arrived = advance(sent, Object.values(sent.fleets)[0]?.arriveAt ?? 0, content);
  const sold = arrived.inbox.find((r) => r.kind === 'exportSold');
  const earned = arrived.account.notes - s.account.notes;
  expect(sold?.settlement).toMatchObject({ quoted: earned, net: earned, passage: 0, vale: 0 });
  expect(sold?.settlement.quench).toBeGreaterThan(0);
  expect(arrived.campaign.ending?.kind).toBe('independent');
  expect(pactsOf(arrived).quench?.status).toBe('fulfilled');
  expect(
    arrived.account.receipts.filter((r) => r.party === 'quench' && r.kind === 'service'),
  ).toHaveLength(1);
});
it('never charges earlier departures or overbooks the last promised load', () => {
  let s = broken(['quench']);
  home(s).system = exit.system;
  home(s).slot = 6;
  s = must(s, exportCmd);
  s = must(s, { type: 'answerPact', house: 'quench', accept: true });
  s = advance(s, s.time + DAY, content);
  const pact = pactsOf(s).quench;
  if (!pact) throw new Error('missing treaty');
  expect(pact.loadsLeft).toBe(content.houses.pacts.loads);
  pact.loadsLeft = 1;
  s = must(must(s, exportCmd), exportCmd);
  expect(Object.values(s.fleets).filter((f) => f.export?.terms?.quench !== undefined)).toHaveLength(
    1,
  );
});
it('does not double charge passage or leave an expired convoy active', () => {
  const s = must(broken(['orrel']), { type: 'answerPact', house: 'orrel', accept: true });
  expect(applyCommand(s, { ...exportCmd, payPassage: true }, content)).toMatchObject({
    error: 'noPassage',
  });
  const end = advance(s, s.time + content.houses.pacts.orrelWindowHours * HOUR, content);
  expect(pactsOf(end).orrel?.status).toBe('expired');
});

it.each(['treaty', 'occupied'])(
  'takes a Registry sale through independence, default, founding and rescue with Forge %s',
  (path) => {
    let s = broken(['quench']);
    home(s).system = exit.system;
    home(s).slot = 6;
    home(s).nameKey = 'houseColony.registry';
    home(s).ships.flagship = 1;
    s.discovered = [...new Set([...s.discovered, exit.system])];
    if (path === 'treaty') s = must(s, { type: 'answerPact', house: 'quench', accept: true });
    else
      s.planets.p2 = {
        ...home(cloneState(s)),
        id: 'p2',
        homeworld: false,
        nameKey: 'houseColony.forge',
        system: 40,
        ships: {},
      };
    const sell = (state: GameState) => {
      const sent = must(state, exportCmd);
      const flight = Object.values(sent.fleets).find((f) => f.mission === 'export');
      if (!flight) throw new Error('no Registry sailing');
      const sold = advance(sent, flight.arriveAt, content);
      return advance(sold, sold.fleets[flight.id]?.returnAt ?? sold.time, content);
    };
    for (let i = 0; i < content.notes.founding.qualifyingExports; i++) s = sell(s);
    expect(s.campaign.ending?.kind).toBe('independent');
    const receipt = s.inbox.find((r) => r.kind === 'campaignEnded');
    expect(receipt?.shipment).toMatchObject({ metal: 40000, treaty: path === 'treaty' });
    expect(s.campaign.founding?.stage).toBe('guaranteeOffered');
    s = must(s, { type: 'signGuarantee' });
    s = advance(s, s.campaign.founding?.deadline ?? 0, content);
    expect(s.campaign.founding?.stage).toBe('defaulted');
    s = sell(s);
    s = must(s, { type: 'signGuarantee' });
    const f = s.campaign.founding;
    if (!f) throw new Error('no crew');
    s = must(s, {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'deliver',
      ships: { freighter: 4 },
      cargo: { metal: 0, crystal: 0, fuel: f.amount },
      throttle: 100,
      target: f.site,
    });
    s = advance(s, Object.values(s.fleets)[0]?.arriveAt ?? 0, content);
    s = must(s, { type: 'offerCharter', houseName: 'River' });
    const r = content.notes.earth;
    s = advance(
      s,
      s.time + content.notes.founding.crewAnswerHours * HOUR + r.distressDays * DAY,
      content,
    );
    expect(s.campaign.houseName).toBe('River');
    expect(s.campaign.rescue?.status).toBe('distress');
    s = must(s, { type: 'rescueCrew', via: path === 'treaty' ? 'assay' : 'flagship' });
    s = advance(s, s.time + 5 * DAY, content);
    expect(s.campaign.rescue?.status).toBe('safe');
    expect(s.account.reserved).toBe(0);
    expect(s.campaign.ending?.kind).toBe('independent');
  },
);
