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
    const before = s.account?.notes ?? 0;
    // Let it through, to look at the delivery.
    s.events = s.events.filter((e) => e.kind !== 'interception');
    s = advance(s, fleet?.arriveAt ?? 0, content);
    const earned = s.account?.receipts.find((r) => r.kind === 'export')?.notes ?? 0;
    expect(s.account?.notes).toBeLessThan(before + earned);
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
  const earned = (arrived.account?.notes ?? 0) - (s.account?.notes ?? 0);
  expect(sold?.settlement).toMatchObject({ quoted: earned, net: earned, passage: 0, vale: 0 });
  expect(sold?.settlement?.quench).toBeGreaterThan(0);
  expect(arrived.campaign.ending?.kind).toBe('independent');
  expect(pactsOf(arrived).quench?.status).toBe('fulfilled');
  expect(
    arrived.account?.receipts.filter((r) => r.party === 'quench' && r.kind === 'service'),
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
