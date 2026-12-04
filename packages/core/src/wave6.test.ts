import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { cloneState } from './clone';
import { makePlanet } from './colonies';
import { planetEconomy, recompute } from './economy';
import { solarFlare } from './flares';
import { MAP_VERSION, mapSlot } from './map';
import { newGame } from './newGame';
import { quenchAnswer } from './pirates';
import type { GameState } from './state';
import { content, home } from './testing';

const DAY = 86_400;
const HOUR = 3600;

/** A game on day 10 with one holding beside the charter world, full of stock and undefended. */
function withHolding(): GameState {
  const s = cloneState(advance(newGame(11, content), 10 * DAY, content));
  const p = makePlanet(
    'p2',
    { system: 6, slot: 8, fields: 160, trait: null },
    false,
    s.time,
    content,
  );
  p.buildings.metalDepot = 8;
  p.buildings.crystalDepot = 8;
  p.buildings.fuelTank = 8;
  s.planets.p2 = p;
  recompute(s, p, content);
  for (const st of Object.values(p.stocks)) st.amount = 200_000;
  recompute(s, p, content);
  return s;
}

describe('story wave 6: the Chairs answer an attack', () => {
  it('Quench answers with a stock raid under its bond, never at the charter world', () => {
    const s = withHolding();
    // The attack came from the charter world: Quench picks the holding instead.
    quenchAnswer(s, { kind: 'quenchAnswer', time: s.time, seq: 0, planetId: home(s).id }, content);
    const raid = Object.values(s.hostiles).find((h) => h.house === 'quench');
    expect(raid?.kind).toBe('pirateRaid');
    expect(raid?.target).toBe('p2');
    // The warning gives at least the breakers' floor.
    expect((raid?.arriveAt ?? 0) - s.time).toBeGreaterThanOrEqual(
      content.settings.pirateWarningFloorHours * HOUR,
    );
  });
});

describe('story wave 6: the Solar flare', () => {
  it("runs one planet's arrays at the set share for the set hours, then lets them come back", () => {
    const s = cloneState(newGame(11, content));
    const p = home(s);
    p.buildings.solarArray = 10;
    recompute(s, p, content);
    const before = planetEconomy(s, p, content).energySupply;
    solarFlare(s, { kind: 'solarFlare', time: s.time, seq: 0 }, content);
    expect(p.flareUntil).toBe(s.time + content.settings.solarFlare.hours * HOUR);
    const during = planetEconomy(s, p, content).energySupply;
    expect(during).toBeLessThan(before);
    expect(s.inbox.some((r) => r.kind === 'solarFlare')).toBe(true);
    const after = advance(s, s.time + content.settings.solarFlare.hours * HOUR, content);
    expect(planetEconomy(after, home(after), content).energySupply).toBe(before);
  });
});

describe('story wave 6: maps', () => {
  it('gives new games the current map with its share of old sites', () => {
    const fresh = newGame(11, content);
    expect(fresh.mapVersion).toBe(MAP_VERSION);
    let lapsedNew = 0;
    let ruins = 0;
    let planets = 0;
    for (let system = 1; system <= content.planets.systems; system++)
      for (let slot = 1; slot <= content.planets.slotsPerSystem; slot++) {
        const b = mapSlot(fresh, content, { system, slot });
        if (b.kind === 'planet') {
          planets++;
          if (b.trait === 'lapsedWorks') lapsedNew++;
          if (b.trait === 'ruins') ruins++;
        }
      }
    // About one planet in eight is lapsed works, about one in twelve old works.
    expect(lapsedNew / planets).toBeGreaterThan(0.08);
    expect(lapsedNew / planets).toBeLessThan(0.18);
    expect(ruins / planets).toBeGreaterThan(0.04);
    expect(ruins / planets).toBeLessThan(0.13);
  });
});
