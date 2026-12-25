import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { cloneState } from './clone';
import { makePlanet } from './colonies';
import { fuelSold, houseCheck } from './demands';
import { sightingLine } from './houseActivity';
import { recompute } from './economy';
import { houseColonyAt, mapSlot, planetAt } from './map';
import type { Coordinates, GameState, HostileFleet, Planet } from './state';
import { content, withBuildings } from './testing';

const DAY = 86_400;

/** A free planet in or next to `system`. */
function freeNear(s: GameState, system: number): Coordinates {
  for (const sys of [system, system - 1, system + 1])
    for (let slot = 1; slot <= content.planets.slotsPerSystem; slot++) {
      const c = { system: sys, slot };
      if (mapSlot(s, content, c).kind === 'planet' && !planetAt(s, c) && !houseColonyAt(s, c))
        return c;
    }
  throw new Error(`no free planet near ${String(system)}`);
}

/** Day 15, a quiet game, and an outpost p2 near `system`. */
function withOutpost(system: number, buildings: Record<string, number> = {}): GameState {
  const s = cloneState(withBuildings({ solarArray: 20, metalMine: 16 }, 300_000));
  s.time = 15 * DAY;
  s.events = [];
  const c = freeNear(s, system);
  const site = mapSlot(s, content, c);
  const p = makePlanet(
    'p2',
    { ...c, fields: 300, trait: site.kind === 'planet' ? site.trait : null },
    false,
    s.time,
    content,
    {
      metal: 50_000,
      crystal: 50_000,
      fuel: 50_000,
    },
  );
  p.buildings = { ...p.buildings, solarArray: 12, ...buildings };
  s.planets.p2 = p;
  recompute(s, p, content);
  return s;
}

const check = (s: GameState, house: string) => {
  const d = cloneState(s);
  houseCheck(d, { kind: 'houseCheck', time: d.time, seq: 0, house }, content);
  return d;
};
const takeover = (s: GameState): HostileFleet | undefined =>
  Object.values(s.hostiles).find((h) => h.kind === 'conquest');
const outpost = (s: GameState) => s.planets.p2 as Planet;
const forge = () =>
  content.houses.houses.find((h) => h.id === 'quench')?.colonies.at(-1)?.system ?? 40;

describe('House demands', () => {
  it('Quench objects to warships based within reach of its places, and stands down if they leave', () => {
    let s = withOutpost(forge());
    expect(takeover(check(s, 'quench'))).toBeUndefined();
    outpost(s).ships = { cruiser: 5 };
    s = check(s, 'quench');
    const h = takeover(s);
    expect(h?.house).toBe('quench');
    expect(h?.demand).toBe('warships');
    expect(s.inbox.some((r) => r.kind === 'letter' && r.extra === 'demand.warships')).toBe(true);
    // The ships leave before the terms: the House stands down.
    const left = cloneState(s);
    outpost(left).ships = {};
    const later = advance(
      left,
      (h?.warnedAt ?? 0) + ((h?.arriveAt ?? 0) - (h?.warnedAt ?? 0)) / 4,
      content,
    );
    expect(takeover(later)).toBeUndefined();
    const stood = later.inbox.find((r) => r.kind === 'conquestStoodDown');
    expect(stood?.kind === 'conquestStoodDown' && stood.reason).toBe('withdrawn');
  });

  it('comes back only when the activity restarts or grows by half', () => {
    const s = withOutpost(forge());
    outpost(s).ships = { cruiser: 4 };
    const record = s.houses.houses.quench;
    if (!record) throw new Error('no quench');
    record.demands.p2 = { value: 1, stopped: false };
    const basis = Object.values(content.shipsById).find((u) => u.id === 'cruiser');
    record.demands.p2 = { value: (basis?.cost.metal ?? 0) * 100, stopped: false };
    expect(takeover(check(s, 'quench'))).toBeUndefined();
    record.demands.p2 = { value: 1, stopped: true };
    expect(takeover(check(s, 'quench'))?.demand).toBe('warships');
  });

  it('never acts in recognized systems or before the start day', () => {
    const s = withOutpost(content.planets.homeSystem - 1);
    outpost(s).ships = { cruiser: 50 };
    for (const house of ['quench', 'vale', 'orrel', 'lambda'])
      expect(takeover(check(s, house))).toBeUndefined();
    const early = withOutpost(forge());
    early.time = DAY;
    outpost(early).ships = { cruiser: 5 };
    expect(takeover(check(early, 'quench'))).toBeUndefined();
  });

  it('Vale objects to fuel sold from a port with its own refinery in its zone', () => {
    const s = withOutpost(25, { tradePort: 1, fuelRefinery: 2 });
    const d = cloneState(s);
    fuelSold(d, outpost(d), content);
    expect(takeover(d)?.house).toBe('vale');
    expect(takeover(d)?.demand).toBe('fuelSales');
    // Without a Trade Port the tank is for the mine's own use.
    const own = withOutpost(25, { fuelRefinery: 2 });
    const e = cloneState(own);
    fuelSold(e, outpost(e), content);
    expect(takeover(e)).toBeUndefined();
  });
});

describe('Fleet Sighting', () => {
  it('a crowded port in a rival zone draws a dated sighting and a strike, called off if the ships go', () => {
    let s = withOutpost(10);
    const line = sightingLine(s, content);
    const cruiser = content.shipsById.cruiser;
    const each = (cruiser?.cost.metal ?? 0) + Math.floor(((cruiser?.cost.crystal ?? 0) * 3) / 2);
    outpost(s).ships = { cruiser: Math.ceil((line * 2) / Math.max(1, each)) };
    s = check(s, 'orrel');
    const sighting = s.inbox.find((r) => r.kind === 'fleetSighting');
    expect(sighting?.kind === 'fleetSighting' && sighting.house).toBe('orrel');
    const strike = Object.values(s.hostiles).find((h) => h.sighting !== undefined);
    expect(strike?.house).toBe('orrel');
    expect((strike?.arriveAt ?? 0) - s.time).toBeGreaterThanOrEqual(
      content.settings.pirateWarningFloorHours * 3600,
    );
    // The ships disperse: the strike is called off at its review.
    const gone = cloneState(s);
    outpost(gone).ships = {};
    const later = advance(gone, (strike?.arriveAt ?? 0) - 1, content);
    expect(Object.values(later.hostiles)).toHaveLength(0);
    expect(later.inbox.some((r) => r.kind === 'raidCalledOff')).toBe(true);
  });
});
