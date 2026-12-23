import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand } from './commands';
import { cloneState } from './clone';
import { restoreGame } from './restoreGame';
import { campaignCheck } from './campaign';
import { charterCost, foundingOf, guaranteePlan } from './founding';
import { readRecords } from './records';
import type { GameState } from './state';
import { content, home, must, withBuildings } from './testing';

const HOUR = 3600;
const DAY = 86_400;

/** Independent, with enough exports and notes, and nothing else going on. */
function independent(notes = 1_000_000): GameState {
  const s = cloneState(withBuildings({ solarArray: 20, metalMine: 16, fuelRefinery: 10 }, 500_000));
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
    expect(s.account?.reserved).toBe(f?.covered);
    expect(s.account?.notes).toBe(1_000_000 - (f?.fee ?? 0) - (f?.covered ?? 0));
    expect(s.traders.contracts.some((c) => c.guarantee)).toBe(true);
  });

  it('a run made on time releases the reserve; the charter founds the House', () => {
    let s = must(independent(), { type: 'signGuarantee' });
    s = deliver(s);
    const fleet = Object.values(s.fleets)[0];
    s = advance(s, fleet?.arriveAt ?? 0, content);
    expect(foundingOf(s)?.stage).toBe('honoured');
    expect(s.account?.reserved).toBe(0);
    s = must(s, { type: 'offerCharter', houseName: '  Iron   Hand ' });
    const cost = charterCost(content);
    expect(s.account?.reserved).toBe(cost.reserve);
    s = advance(s, s.time + content.notes.founding.crewAnswerHours * HOUR, content);
    expect(s.campaign.houseName).toBe('Iron Hand');
    expect(
      s.inbox.filter((r) => r.kind === 'letter' && r.sender === 'kit' && r.letter === 'firstHouse'),
    ).toHaveLength(1);
    expect(readRecords(s).earned.houseFounded).toBeDefined();
    const notes = s.account?.notes ?? 0;
    s = advance(s, s.time + 7 * DAY, content);
    expect(s.account?.notes).toBe(notes + content.notes.founding.royaltyPerWeek);
  });

  it('waits for sufficient hold space before quoting travel fuel or a latest departure', () => {
    const s = independent();
    home(s).ships = {};
    home(s).stocks.fuel.amount = 0;
    const plan = guaranteePlan(s, content);
    expect(plan?.spaceGap).toBeGreaterThan(0);
    expect(plan?.latest).toBeNull();
    expect(plan?.swap).toBeUndefined();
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
    expect(s.account?.reserved).toBe(0);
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

it('restores a missing deadline once and expires an old unanswered request', () => {
  const s = independent();
  s.events = [];
  restoreGame(s, content);
  restoreGame(s, content);
  expect(s.events.filter((e) => e.kind === 'guaranteeDeadline')).toHaveLength(1);
  s.events = [];
  s.time = foundingOf(s)?.deadline ?? 0;
  restoreGame(s, content);
  expect(foundingOf(s)?.stage).toBe('expired');
});
