import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { schedule } from './events';
import { newGame } from './newGame';
import { alertsAhead } from './forecast';
import { cloneState } from './clone';
import { regionOf } from './map';
import { eventsOnSurvey } from './seamEvents';
import { raidWarningSeconds } from './raidSignals';
import { collateralChance, createHostileArrival, pirateCheck, pirateStrength } from './pirates';
import {
  colonySites,
  attentionList,
  hostileViews,
  planetMark,
  planetThreat,
  raidAssessment,
} from './views';
import { content, home, must, peaceful, withBuildings } from './testing';
import { encodeSave, decodeSave } from './save';
import type { GameState } from './state';

const hour = 3600;
const day = 24 * hour;

function raid(s: GameState, house: string | null = null, sighting?: number) {
  return createHostileArrival(
    s,
    content,
    {
      kind: 'pirateRaid',
      house,
      target: 'p1',
      region: regionOf(home(s).system, content),
      ships: { interceptor: 6, freighter: 3 },
      value: 100000,
      combatResearch: 0,
      launchStockValue: 20000,
      ...(sighting === undefined ? {} : { sighting }),
    },
    12 * hour,
  );
}

describe('Breaker detection', () => {
  it('keeps a blind approach out of every warning surface through impact', () => {
    const s = peaceful(withBuildings({ sensorArray: 4 }));
    const h = raid(s);
    expect(hostileViews(s, content)).toEqual([]);
    expect(planetMark(s, home(s), content)).not.toBe('hostile');
    expect(attentionList(s, content).some((a) => a.kind === 'hostile')).toBe(false);
    expect(
      alertsAhead(s, h.arriveAt - 1, content).some((a) => a.kind === 'report' && a.hostile),
    ).toBe(false);
    const end = advance(s, h.arriveAt, content);
    expect(end.inbox.some((r) => r.kind === 'battle')).toBe(true);
    expect(end.inbox.some((r) => r.kind === 'raidWarning')).toBe(false);
  });

  it('never announces an unseen fleet that turns back', () => {
    const s = peaceful(withBuildings({}, 0));
    const h = raid(s);
    h.launchStockValue = 10000000;
    const end = advance(s, h.arriveAt, content);
    expect(
      end.inbox.some(
        (r) => r.kind === 'raidWarning' || r.kind === 'raidCalledOff' || r.kind === 'battle',
      ),
    ).toBe(false);
  });

  it('gives progressively shorter windows on harder difficulties and longer windows with each level', () => {
    for (let level = 1; level <= 11; level++) {
      const windows = content.settings.difficulties.map((d) => {
        const state = newGame(1, content, { difficulty: d.id });
        const window = raidWarningSeconds(state, content, level);
        expect(window).toBeGreaterThan(raidWarningSeconds(state, content, level - 1));
        expect(window).toBeLessThan(d.pirateWarningHours * hour);
        return window;
      });
      expect(windows).toEqual([...new Set(windows)].sort((a, b) => b - a));
    }
  });

  it('restores a hidden fleet, then reports only what the local instruments can see at detection', () => {
    for (let level = 0; level <= 4; level++) {
      const s = peaceful(
        withBuildings({ sensorArray: level }, 100000, { research: { sensors: 3 } }),
      );
      const h = raid(s);
      const when = h.arriveAt - 3 * hour;
      const before = advance(s, when - 1, content);
      expect(hostileViews(before, content)).toEqual([]);
      const restored = decodeSave(encodeSave({ format: 'slow-matter-save', state: before })).state;
      const seen = advance(restored, when, content);
      const details = {
        band: level >= 1 ? 'medium' : null,
        size: level >= 2 ? 9 : null,
        types: level >= 3 ? ['freighter', 'interceptor'] : null,
        ships: level >= 4 ? h.ships : null,
      };
      expect(hostileViews(seen, content)[0]).toMatchObject({
        ...details,
        warnedAt: when,
        arriveAt: h.arriveAt,
      });
      expect(seen.inbox.find((r) => r.kind === 'raidWarning')).toMatchObject({
        ...details,
        time: when,
      });
      expect(planetMark(seen, home(seen), content)).toBe('hostile');
      expect(
        advance(seen, h.arriveAt, content).inbox.filter((r) => r.kind === 'raidWarning'),
      ).toHaveLength(1);
    }
  });

  it('picks up a flight already under way when Sensors finishes without moving impact', () => {
    const s = peaceful(withBuildings({ researchLab: 5 }));
    const h = raid(s);
    const queued = must(advance(s, h.arriveAt - 1800, content), {
      type: 'queueResearch',
      planetId: 'p1',
      research: 'sensors',
    });
    const ends = queued.research.queue[0]?.endsAt;
    if (!ends) throw new Error('Expected Sensors in progress');
    const seen = advance(queued, ends, content);
    expect(hostileViews(seen, content)[0]).toMatchObject({ warnedAt: ends, arriveAt: h.arriveAt });
  });

  it('detects bonded Breakers with Sensors and announces explicit House sightings immediately', () => {
    const s = peaceful(withBuildings({}));
    raid(s, 'quench');
    expect(hostileViews(s, content)).toHaveLength(0);
    raid(s, 'quench', 100000);
    expect(hostileViews(s, content)).toHaveLength(1);
    expect(s.inbox.at(-1)).toMatchObject({ kind: 'raidWarning', house: 'quench', time: 0 });
  });
});

describe('opening Breaker recovery', () => {
  function opening(difficulty = 'brutal') {
    const s = peaceful(
      withBuildings({ solarArray: 26, metalMine: 20, crystalMine: 18 }, 400000, {
        difficulty,
        research: { anchorTheory: 2 },
      }),
    );
    home(s).ships = {};
    return advance(s, 20 * day, content);
  }

  function lose(s: GameState, house: string | null = null) {
    const h = raid(s, house);
    const end = advance(s, h.arriveAt, content);
    expect(
      end.inbox.some(
        (r) => r.kind === 'battle' && r.hostileId === h.id && r.outcome === 'attacker',
      ),
    ).toBe(true);
    return end;
  }

  function launches(s: GameState, afterHours: number) {
    const t = advance(s, s.time + afterHours * hour, content);
    const region = regionOf(home(t).system, content);
    pirateCheck(t, { kind: 'pirateCheck', seq: 0, time: t.time, region }, content);
    return Object.values(t.hostiles).some((h) => h.kind === 'pirateRaid');
  }

  it.each([
    ['calm', 36],
    ['standard', 20],
    ['hard', 12],
    ['brutal', 16],
  ] as const)('waits %s’s configured interval after the second loss', (difficulty, hours) => {
    const s = lose(lose(opening(difficulty)));
    expect(launches(s, hours - 1)).toBe(false);
    expect(launches(s, hours)).toBe(true);
  });

  it('uses the base pause after one loss, then refreshes without stacking across a save', () => {
    const first = lose(opening());
    expect(launches(first, 8)).toBe(true);
    const second = lose(decodeSave(encodeSave({ format: 'slow-matter-save', state: first })).state);
    expect(launches(second, 8)).toBe(false);
    const third = lose(advance(second, second.time + 16 * hour, content));
    expect(launches(third, 15)).toBe(false);
    expect(launches(third, 16)).toBe(true);
  });

  it('applies the same launch deadline during uninterrupted offline catch-up', () => {
    const first = lose(opening());
    const second = raid(first);
    const start = second.arriveAt + 8 * hour;
    schedule(first, { kind: 'pirateCheck', time: start, region: second.region });
    const deadline = second.arriveAt + 16 * hour;
    const before = advance(first, deadline - 1, content);
    expect(Object.keys(before.hostiles)).toHaveLength(0);
    const offline = advance(first, deadline, content);
    expect(Object.values(offline.hostiles)).toMatchObject([{ launchedAt: deadline }]);
    expect(advance(before, deadline, content)).toEqual(offline);
  });

  it.each(['defender', 'draw'] as const)('resets the streak on a %s result', (outcome) => {
    const s = lose(lose(opening()));
    const battle = s.inbox.findLast((r) => r.kind === 'battle');
    if (!battle) throw new Error('Missing battle');
    battle.outcome = outcome;
    expect(launches(lose(s), 8)).toBe(true);
  });

  it('ignores a House reprisal and a recalled raid between ordinary losses', () => {
    const s = lose(lose(opening()), 'quench');
    expect(launches(s, 8)).toBe(true);
    const recalled = raid(s);
    recalled.launchStockValue = 1_000_000_000;
    const end = advance(s, recalled.arriveAt, content);
    expect(launches(end, 8)).toBe(true);
    expect(launches(lose(end), 8)).toBe(false);
  });

  it('ends recovery at the first successful landing, preserving the ordinary pause', () => {
    const s = lose(lose(opening()));
    home(s).ships.colonyShip = 1;
    const site = colonySites(s, home(s), content).sort((a, b) => a.seconds - b.seconds)[0];
    if (!site) throw new Error('Missing outpost site');
    const sent = must(s, {
      type: 'sendFleet',
      mission: 'colonise',
      origin: 'p1',
      target: site.target,
      ships: { colonyShip: 1 },
      cargo: { metal: 0, crystal: 0, fuel: 0 },
      throttle: 100,
    });
    expect(site.seconds).toBeLessThan(7 * hour);
    expect(launches(sent, 7)).toBe(false);
    expect(launches(sent, 8)).toBe(true);
    const founded = advance(sent, sent.time + site.seconds, content);
    expect(founded.inbox.some((r) => r.kind === 'colonyFounded')).toBe(true);
    expect(launches(lose(lose(founded)), 8)).toBe(true);
  });
});

describe('Fortification and civilian damage', () => {
  it('counts extra durability only on batteries and agrees with both raid decisions', () => {
    const s = peaceful(withBuildings({ solarArray: 26, metalMine: 20, crystalMine: 18 }, 400000));
    s.time = 20 * day;
    const p = home(s);
    const region = regionOf(p.system, content);
    p.defences = {
      flakBattery: Math.floor(pirateStrength(s, region, content, s.time) / 1.5 / 1500),
    };
    const bare = planetThreat(s, p, content);
    expect(bare.state).toBe('exposed');
    const upgraded = cloneState(s);
    upgraded.research.levels.fortification = 5;
    const fortified = planetThreat(upgraded, home(upgraded), content);
    expect(fortified.defenceValue).toBe(1.25 * bare.defenceValue);
    expect(fortified.state).toBe('deterred');
    const check = { kind: 'pirateCheck', seq: 0, time: s.time, region } as const;
    pirateCheck(s, check, content);
    pirateCheck(upgraded, check, content);
    expect(Object.keys(s.hostiles)).toHaveLength(1);
    expect(Object.keys(upgraded.hostiles)).toHaveLength(0);
    for (const state of [s, upgraded]) {
      home(state).defences = {};
      home(state).ships = { interceptor: 2 };
    }
    expect(planetThreat(s, p, content).defenceValue).toBe(
      planetThreat(upgraded, home(upgraded), content).defenceValue,
    );
  });

  it('gates risk estimates and warnings without equating a threshold percentage to odds', () => {
    const s = peaceful(withBuildings({ metalMine: 10, solarArray: 14 }, 100000));
    s.time = 20 * day;
    const p = home(s);
    expect(raidAssessment(s, p, content)).toBeNull();
    expect(planetMark(s, p, content)).not.toBe('exposed');
    s.research.levels.fortification = 1;
    expect(raidAssessment(s, p, content)).toMatchObject({ stock: 'high', defence: null });
    expect(planetMark(s, p, content)).toBe('stockRisk');
    s.research.levels.fortification = 2;
    expect(raidAssessment(s, p, content)).toMatchObject({ stock: 'high', defence: 'low' });
    expect(planetMark(s, p, content)).toBe('exposed');
    s.research.levels.fortification = 3;
    expect(raidAssessment(s, p, content)).toMatchObject({ stock: 100, defence: 0, exact: null });
    s.research.levels.fortification = 6;
    expect(raidAssessment(s, p, content)?.exact).toEqual(planetThreat(s, p, content));
  });

  it('matches separate raid checks as stores fill and Breaker strength grows', () => {
    for (const testStock of [true, false]) {
      const s = peaceful(
        withBuildings({ solarArray: 14, metalMine: 10, crystalMine: 8 }, testStock ? 0 : 100000, {
          research: { fortification: 5 },
        }),
      );
      s.time = (testStock ? 20 : 5) * day;
      s.events = [];
      const p = home(s);
      for (const stock of Object.values(p.stocks)) stock.since = s.time;
      if (!testStock) p.defences = { flakBattery: 2 };
      const region = regionOf(p.system, content);
      const forecast = raidAssessment(s, p, content);
      let launches = 0;
      const samples = 20;
      for (let i = 0; i < samples; i++) {
        const trial = advance(s, s.time + ((i + 0.5) * day) / samples, content);
        pirateCheck(trial, { kind: 'pirateCheck', seq: 0, time: trial.time, region }, content);
        if (Object.keys(trial.hostiles).length) launches++;
      }
      expect(launches).toBeGreaterThan(0);
      expect(launches).toBeLessThan(samples);
      expect(forecast).toMatchObject(
        testStock
          ? { stock: (launches * 100) / samples, defence: 0 }
          : { stock: 100, defence: 100 - (launches * 100) / samples },
      );
    }
  });

  it('scales damage with armed attackers on Hard and Brutal only, and reports each loss', () => {
    for (const difficulty of ['calm', 'standard', 'hard', 'brutal']) {
      const s = peaceful(withBuildings({ metalMine: 1 }, 100000, { difficulty }));
      const chance = collateralChance(s, { interceptor: 100 }, content);
      if (difficulty === 'standard' || difficulty === 'calm') {
        expect(chance).toBe(0);
        continue;
      }
      expect(chance).toBeGreaterThan(collateralChance(s, { interceptor: 5 }, content));
      expect(chance).toBe(collateralChance(s, { interceptor: 100, freighter: 200 }, content));
      for (const house of [null, 'quench']) {
        const start = cloneState(s);
        const h = raid(start, house);
        h.ships = { interceptor: 100 };
        let damage = false;
        for (let seed = 1; seed <= 60 && !damage; seed++) {
          const end = advance({ ...start, seed }, h.arriveAt, content);
          const battle = end.inbox.find((r) => r.kind === 'battle');
          if (battle?.kind === 'battle' && battle.collateral) {
            expect(battle.collateral).toEqual({ building: 'metalMine', level: 0 });
            expect(home(end).buildings.metalMine).toBe(0);
            expect(home(end).buildings.anchorStation).toBe(1);
            damage = true;
          }
        }
        expect(damage).toBe(true);
      }
    }
  });
});

it('keeps the first working pump decision for a site the player can actually settle', () => {
  const s = newGame(1, content);
  eventsOnSurvey(s, 13, content);
  expect(s.campaign.milestones).not.toContain('event:pumpingMine');
  eventsOnSurvey(s, 14, content);
  expect(s.campaign.milestones).toContain('event:pumpingMine');
});
