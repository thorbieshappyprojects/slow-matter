import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { cloneState } from './clone';
import { planetEconomy } from './economy';
import { CHOICES, eventsOnSurvey, openDecisions, seamEvent } from './seamEvents';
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
