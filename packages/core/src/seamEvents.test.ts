import { describe, expect, it } from 'vitest';
import { campaignCheck } from './campaign';
import { advance } from './advance';
import { cloneState } from './clone';
import { planetEconomy } from './economy';
import { spendableRate, reachesStock, amountAt } from './stock';
import { CHOICES, decisionEffect, eventsOnSurvey, openDecisions, seamEvent } from './seamEvents';
import type { Decision, GameState } from './state';
import { content, home, must, withBuildings } from './testing';

const DAY = 86_400;

function quiet(): GameState {
  const s = cloneState(withBuildings({ solarArray: 20, metalMine: 12, fuelRefinery: 8 }, 100_000));
  s.time = 5 * DAY;
  s.events = [];
  return s;
}

function offered(s: GameState, event: string): Decision {
  const d = openDecisions(s).find((x) => x.event === event);
  if (!d) throw new Error(`no ${event} offered`);
  return d;
}

describe('events in the Seam', () => {
  it('offer a decision with a deadline, and apply the default when nobody answers', () => {
    let s = quiet();
    for (let i = 0; i < 20 && openDecisions(s).length === 0; i++) {
      s = cloneState(s);
      seamEvent(s, { kind: 'seamEvent', time: s.time, seq: 0 }, content);
    }
    const d = openDecisions(s)[0];
    expect(d).toBeDefined();
    expect(d?.deadline).toBe(s.time + content.events.decisionHours * 3600);
    const later = advance(s, d?.deadline ?? 0, content);
    const made = later.inbox.find((r) => r.kind === 'decisionMade');
    expect(made?.kind === 'decisionMade' && made.choice).toBe(CHOICES[d?.event ?? '']?.[0]);
  });

  it('a coolant leak left alone halves the refinery for its hours; repaired, it costs metal', () => {
    const s = quiet();
    s.decisions.d1 = {
      id: 'd1',
      event: 'coolantLeak',
      planetId: 'p1',
      target: null,
      fleetId: null,
      amount: 0,
      offeredAt: s.time,
      deadline: s.time + 3600,
      chosen: null,
    };
    const fuel = planetEconomy(s, home(s), content).ratePerHour.fuel;
    const leaking = advance(
      { ...s, events: [{ kind: 'decisionDue', time: s.time + 3600, seq: 0, decisionId: 'd1' }] },
      s.time + 3600,
      content,
    );
    expect(planetEconomy(leaking, home(leaking), content).ratePerHour.fuel).toBeLessThan(fuel);
    const repaired = must(s, { type: 'decide', decisionId: 'd1', choice: 'repair' });
    expect(planetEconomy(repaired, home(repaired), content).ratePerHour.fuel).toBe(fuel);
  });

  it('a pumping mine and an exposed vein come once per game, from a survey', () => {
    const s = quiet();
    for (let system = 1; system <= content.planets.systems; system++)
      eventsOnSurvey(s, system, content);
    const events = openDecisions(s)
      .map((d) => d.event)
      .sort();
    expect(events).toEqual(['exposedVein', 'pumpingMine']);
    expect(offered(s, 'pumpingMine').target).not.toBeNull();
  });

  it('accounts for the reserve until the target is filled, then stops at capacity', () => {
    const s = {
      amount: 0,
      capacity: 130,
      since: 0,
      ratePerHour: 100,
      reserve: { saved: 0, fraction: 0, percent: 50, target: 30 },
    };
    expect(spendableRate(s, 0)).toBe(50);
    expect(spendableRate(s, 3600)).toBe(100);
    const full = reachesStock(s, s.capacity);
    expect(amountAt(s, full - 1)).toBe(129);
    expect(spendableRate(s, full)).toBe(0);
  });

  it.each(
    Object.entries(CHOICES).flatMap(([event, choices]) =>
      choices.map((choice) => [event, choice] as const),
    ),
  )('records %s / %s with its site, timing and quoted effect', (event, choice) => {
    const s = quiet();
    const d: Decision = {
      id: 'd1',
      event,
      planetId: 'p1',
      target: { system: 14, slot: 3 },
      fleetId: null,
      amount: 400,
      offeredAt: s.time,
      deadline: s.time + 3600,
      chosen: null,
    };
    if (event === 'debrisCrossing') {
      d.fleetId = 'f1';
      s.fleets.f1 = {
        id: 'f1',
        origin: 'p1',
        mission: 'transport',
        target: { system: 14, slot: 3 },
        ships: { courier: 12 },
        cargo: { metal: 0, crystal: 0, fuel: 0 },
        phase: 'outbound',
        departAt: s.time,
        arriveAt: s.time + 7200,
        throttle: 100,
        returnAt: null,
      };
    }
    s.decisions.d1 = d;
    s.events.push({ kind: 'decisionDue', time: d.deadline, seq: 0, decisionId: d.id });
    const effect = decisionEffect(s, d, choice, content);
    let result = must(s, { type: 'decide', decisionId: d.id, choice });
    if (event === 'flare') result = advance(result, d.deadline, content);
    const receipt = result.inbox.find((r) => r.kind === 'decisionMade');
    expect(receipt).toMatchObject({
      event,
      choice,
      automatic: false,
      planetId: 'p1',
      target: d.target,
      deadline: d.deadline,
      effect,
    });
    expect(result.decisions.d1).toBeUndefined();
  });

  it('removes expired fleet, settled site and lost port orders along with their defaults', () => {
    const s = quiet();
    const p = home(s);
    for (const event of [
      'debrisCrossing',
      'pumpingMine',
      'exposedVein',
      'coolantLeak',
      'discountedCargo',
      'evacuationConvoy',
    ]) {
      const deadline = s.time + 60;
      s.decisions[event] = {
        event,
        id: event,
        fleetId: 'gone',
        planetId: 'gone',
        target: { system: p.system, slot: p.slot },
        amount: 400,
        offeredAt: s.time,
        deadline,
        chosen: null,
      };
      s.events.push({
        kind: 'decisionDue',
        decisionId: event,
        time: deadline,
        seq: s.nextEventSeq++,
      });
    }
    campaignCheck(s, content);
    expect(openDecisions(s)).toEqual([]);
    expect(s.events.some((e) => e.kind === 'decisionDue')).toBe(false);
  });

  it.each([
    ['discountedCargo', 'buy'],
    ['evacuationConvoy', 'carry'],
    ['coolantLeak', 'repair'],
    ['warClosesRoute', 'localBuyer'],
  ] as const)('records zero stock at %s without inventing a transfer', (event, choice) => {
    const s = quiet();
    const p = home(s);
    for (const stock of Object.values(p.stocks)) {
      stock.amount = 0;
      stock.since = s.time;
    }
    const d: Decision = {
      event,
      id: 'd',
      fleetId: null,
      planetId: p.id,
      target: null,
      amount: 400,
      offeredAt: s.time,
      deadline: s.time + 60,
      chosen: null,
    };
    s.decisions.d = d;
    const effect = decisionEffect(s, d, choice, content);
    expect(effect.transfer?.amounts).toEqual({ metal: 0, crystal: 0, fuel: 0 });
    const result = must(s, { type: 'decide', decisionId: d.id, choice });
    expect(result.inbox.find((r) => r.kind === 'decisionMade')).toMatchObject({ effect });
  });

  it('refuses a choice the event does not have', () => {
    const s = quiet();
    eventsOnSurvey(s, 21, content);
    for (let system = 1; system <= 40; system++) eventsOnSurvey(s, system, content);
    const d = openDecisions(s)[0];
    if (!d) throw new Error('none');
    expect(() => must(s, { type: 'decide', decisionId: d.id, choice: 'nonsense' })).toThrow(
      'unknownChoice',
    );
  });
});
