import { describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from './save';
import { advance } from './advance';
import { applyCommand } from './commands';
import { cloneState } from './clone';
import { campaignCheck } from './campaign';
import { charterCost, foundingOf } from './founding';
import { guaranteePlan } from './guaranteePlan';
import { readRecords } from './records';
import type { GameState } from './state';
import { content, home, must, withBuildings } from './testing';

const HOUR = 3600;
const DAY = 86_400;

/** Independent, with enough exports and notes, and nothing else going on. */
function independent(notes = 1_000_000): GameState {
  const s = cloneState(withBuildings({ solarArray: 20, metalMine: 16, fuelRefinery: 10 }, 500_000));
  home(s).ships = { freighter: 10 };
  s.time = 30 * DAY;
  s.events = [];
  s.discovered = [...new Set([...s.discovered, home(s).system])];
  s.campaign.ending = { kind: 'independent', at: s.time };
  s.campaign.independentExports = content.notes.founding.qualifyingExports;
  s.account = { notes, earned: 0, receipts: [], licences: {}, evidence: [] };
  campaignCheck(s, content);
  return s;
}

function deliver(s: GameState): GameState {
  const f = foundingOf(s);
  if (!f) throw new Error('no founding');
  home(s).ships = { freighter: 10 };
  return must(s, {
    type: 'sendFleet',
    origin: 'p1',
    mission: 'deliver',
    target: f.site,
    ships: { freighter: 4 },
    cargo: { metal: 0, crystal: 0, fuel: f.amount },
    throttle: 100,
  });
}

describe('the Assay guarantee and the first charter', () => {
  it('a crew asks once the founder qualifies; signing reserves the covered value', () => {
    let s = independent();
    const f = foundingOf(s);
    expect(f?.stage).toBe('guaranteeOffered');
    s = must(s, { type: 'signGuarantee' });
    expect(s.account.reserved).toBe(f?.covered);
    expect(s.account.notes).toBe(1_000_000 - (f?.fee ?? 0) - (f?.covered ?? 0));
    expect(s.traders.contracts.some((c) => c.guarantee)).toBe(true);
  });

  it('a run made on time releases the reserve; the charter founds the House', () => {
    let s = must(independent(), { type: 'signGuarantee' });
    s = deliver(s);
    const fleet = Object.values(s.fleets)[0];
    s = advance(s, fleet?.arriveAt ?? 0, content);
    expect(foundingOf(s)?.stage).toBe('honoured');
    expect(s.account.reserved).toBe(0);
    home(s).ships.flagship = 1;
    s = must(s, { type: 'offerCharter', houseName: '  Iron   Hand ' });
    const cost = charterCost(content);
    expect(s.account.reserved).toBe(cost.reserve);
    s = advance(s, s.time + content.notes.founding.crewAnswerHours * HOUR, content);
    expect(s.campaign.houseName).toBe('Iron Hand');
    expect(
      s.inbox.filter((r) => r.kind === 'letter' && r.sender === 'kit' && r.letter === 'firstHouse'),
    ).toHaveLength(1);
    expect(readRecords(s).earned.houseFounded).toBeDefined();
    const notes = s.account.notes;
    s = advance(s, s.time + 7 * DAY, content);
    expect(s.account.notes).toBe(notes + content.notes.founding.royaltyPerWeek);
  });

  function offer() {
    let s = deliver(must(independent(), { type: 'signGuarantee' }));
    s = advance(s, Object.values(s.fleets)[0]?.arriveAt ?? 0, content);
    s.charter.standing = 'broken';
    s.charter.fare = 'forfeited';
    const cmd = { type: 'offerCharter', houseName: 'Beam' } as const;
    expect(applyCommand(s, cmd, content)).toMatchObject({ error: 'noDrive' });
    home(s).ships.flagship = 1;
    return must(s, cmd);
  }
  it('returns the fee, advance and reserve if the drive is lost before signature', () => {
    const s = offer();
    delete home(s).ships.flagship;
    const x = advance(s, s.time + DAY, content);
    const cost = charterCost(content);
    expect(x.account.notes).toBe(s.account.notes + cost.fee + cost.advance + cost.reserve);
    expect(x.account.reserved).toBe(0);
    expect(foundingOf(x)?.stage).toBe('honoured');
  });
  it.each(['flagship', 'assay', 'automatic'] as const)(
    'honours passage once by %s after the first royalty',
    (via) => {
      const s = offer();
      const r = content.notes.earth;
      const call = advance(
        s,
        s.time + content.notes.founding.crewAnswerHours * HOUR + r.distressDays * DAY,
        content,
      );
      expect(call.campaign.rescue?.status).toBe('distress');
      expect(call.campaign.firstRoyalty).toBeDefined();
      home(call).stocks.fuel.amount = 100000;
      const sent = via === 'automatic' ? call : must(call, { type: 'rescueCrew', via });
      if (via !== 'automatic')
        expect(applyCommand(sent, { type: 'rescueCrew', via }, content).ok).toBe(false);
      const x = decodeSave(encodeSave({ format: 'slow-matter-save', state: sent })).state;
      const done = advance(x, call.time + 10 * DAY, content);
      expect(done.campaign.rescue?.status).toBe('safe');
      expect(done.account.reserved).toBe(0);
      expect(done.account.notes).toBe(
        call.account.notes + (via === 'flagship' ? content.notes.founding.passageReserve : 0),
      );
      expect(home(done).ships.flagship).toBe(1);
      expect(done.events.some((e) => e.kind === 'crewRoyalty')).toBe(false);
    },
  );

  it('keeps funded passage available while the drive is trading', () => {
    const s = offer();
    const before = advance(
      s,
      s.time +
        content.notes.founding.crewAnswerHours * HOUR +
        content.notes.earth.distressDays * DAY -
        HOUR,
      content,
    );
    home(before).stocks.fuel.amount = 100000;
    const out = must(before, {
      type: 'launchEarth',
      planetId: 'p1',
      kind: 'trade',
      confirmed: true,
      bulk: false,
      metal: 1000,
      crystal: 0,
    });
    const call = advance(out, out.time + HOUR, content);
    expect(applyCommand(call, { type: 'rescueCrew', via: 'flagship' }, content).ok).toBe(false);
    const sent = must(call, { type: 'rescueCrew', via: 'assay' });
    const back = advance(sent, out.campaign.earth?.back ?? 0, content);
    expect(back.campaign.rescue?.status).toBe('safe');
    expect(home(back).ships.flagship).toBe(1);
    expect(back.account.receipts.filter((r) => r.kind === 'rescue')).toHaveLength(1);
  });
  it('waits for sufficient hold space before quoting travel fuel or a latest departure', () => {
    const s = independent();
    home(s).ships = {};
    home(s).stocks.fuel.amount = 0;
    const plan = guaranteePlan(s, content);
    expect(plan?.spaceGap).toBeGreaterThan(0);
    expect(plan?.latest).toBeNull();
    expect(applyCommand(s, { type: 'signGuarantee' }, content)).toMatchObject({
      error: 'crewNotReady',
    });
  });

  it('allows a replacement when a crew shipment is delayed or short', () => {
    const s = deliver(must(independent(), { type: 'signGuarantee' }));
    const plan = guaranteePlan(s, content);
    if (!plan?.flight) throw new Error('expected a loaded crew shipment');
    const { flight } = plan;
    const arrival = flight.arriveAt;
    flight.arriveAt = plan.contract.deadline;
    expect(guaranteePlan(s, content)?.flight).toBeUndefined();
    flight.arriveAt = arrival;
    flight.cargo.fuel--;
    expect(guaranteePlan(s, content)?.flight).toBeUndefined();
  });

  it('a missed run pays the crew from the reserve', () => {
    let s = must(independent(), { type: 'signGuarantee' });
    s = advance(s, s.time + (content.notes.founding.guaranteeHours + 1) * HOUR, content);
    expect(foundingOf(s)?.stage).toBe('defaulted');
    expect(
      s.inbox.some((r) => r.kind === 'letter' && r.sender === 'kit' && r.letter === 'missedRun'),
    ).toBe(true);
    expect(s.account.reserved).toBe(0);
    expect(applyCommand(s, { type: 'offerCharter', houseName: 'X' }, content)).toEqual({
      ok: false,
      error: 'nothingToSign',
    });
  });
});

it('expires an unsigned offer and requires a fresh delivery after expiry or default', () => {
  let s = independent();
  s.campaign.independentExports++;
  s = advance(s, foundingOf(s)?.deadline ?? 0, content);
  expect(foundingOf(s)?.stage).toBe('expired');
  expect(applyCommand(s, { type: 'signGuarantee' }, content)).toMatchObject({
    error: 'nothingToSign',
  });
  s.campaign.independentExports++;
  campaignCheck(s, content);
  expect(foundingOf(s)?.stage).toBe('guaranteeOffered');
  s = must(s, { type: 'signGuarantee' });
  s.campaign.independentExports++;
  s = advance(s, foundingOf(s)?.deadline ?? 0, content);
  expect(foundingOf(s)?.stage).toBe('defaulted');
});
