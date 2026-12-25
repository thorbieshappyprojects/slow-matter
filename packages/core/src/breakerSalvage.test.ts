import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { chartMineFields, sendBreakerSalvage } from './breakerSalvage';
import { cloneState } from './clone';
import { regionOf } from './map';
import { coordKey, type GameState } from './state';
import { content, home, peaceful, withBuildings } from './testing';

function setup(sensorArray = 0): { s: GameState; region: number; key: string } {
  const s = cloneState(peaceful(withBuildings(sensorArray ? { sensorArray } : {}, 0)));
  const p = home(s);
  const region = regionOf(p.system, content);
  const key = coordKey(p);
  s.debris[key] = { metal: 30_000, crystal: 20_000 };
  return { s, region, key };
}

const yardsOf = (s: GameState, region: number) =>
  Object.values(s.pirates.bases).filter((b) => b.region === region && b.destroyedAt === null);

it('charts finite equipment once and lets actual yard crews strip it over time', () => {
  const s = peaceful(withBuildings({}, 0));
  for (let system = 1; system <= content.planets.systems; system++)
    chartMineFields(s, system, content);
  const first = s.events.find((e) => e.kind === 'mineSalvage');
  if (!first) throw new Error('no mine');
  const { target } = first;
  const key = coordKey(target);
  const field = content.planets.mineField;
  chartMineFields(s, target.system, content);
  expect(s.debris[key]).toEqual({ metal: field.metal, crystal: field.crystal });
  const sent = advance(s, first.time, content);
  const run = Object.values(sent.pirates.salvage).find((r) => coordKey(r.target) === key);
  if (!run) throw new Error('no salvagers');
  const next = advance(sent, run.arriveAt, content);
  expect(next.debris[key]?.metal).toBeLessThan(field.metal);
  Reflect.deleteProperty(next.debris, key);
  chartMineFields(next, target.system, content);
  expect(next.debris[key]).toBeUndefined();
});
describe('breaker salvage', () => {
  it('every yard keeps Salvagers by its tier', () => {
    const s = peaceful(withBuildings({}, 0));
    for (const b of Object.values(s.pirates.bases)) {
      const tier = content.pirates.baseTiers[b.tier - 1];
      expect(b.ships.salvager).toBe(tier?.salvagers);
    }
  });

  it('come for the wrecks after a raid, take what their holds carry, and fly home', () => {
    const { s, region, key } = setup();
    expect(yardsOf(s, region).length).toBeGreaterThan(0);
    sendBreakerSalvage(s, region, home(s), content);
    const run = Object.values(s.pirates.salvage)[0];
    if (!run) throw new Error('no run');
    // No Sensor Array: nothing seen.
    expect(s.inbox.some((r) => r.kind === 'salvageSighted')).toBe(false);
    const base = s.pirates.bases[run.baseId];
    expect(base?.ships.salvager).toBe(0);
    let t = advance(s, run.arriveAt, content);
    const room = 20_000 * run.salvagers;
    const left = t.debris[key];
    expect(50_000 - (left ? left.metal + left.crystal : 0)).toBe(Math.min(room, 50_000));
    expect(t.inbox.at(-1)).toMatchObject({ kind: 'wreckStripped', planetId: 'p1' });
    const back = t.pirates.salvage[run.id]?.returnAt ?? 0;
    t = advance(t, back, content);
    expect(t.pirates.salvage[run.id]).toBeUndefined();
    expect(t.pirates.bases[run.baseId]?.ships.salvager).toBe(run.salvagers);
  });

  it('are seen leaving by a Sensor Array, and find nothing if our Salvagers came first', () => {
    const { s, region, key } = setup(1);
    sendBreakerSalvage(s, region, home(s), content);
    expect(s.inbox.at(-1)).toMatchObject({ kind: 'salvageSighted', planetId: 'p1' });
    const run = Object.values(s.pirates.salvage)[0];
    if (!run) throw new Error('no run');
    Reflect.deleteProperty(s.debris, key);
    const t = advance(s, run.arriveAt, content);
    expect(t.inbox.at(-1)).toMatchObject({
      kind: 'wreckStripped',
      taken: { metal: 0, crystal: 0 },
    });
  });

  it('a yard whose Salvagers were destroyed has them again a day later', () => {
    const { s, region } = setup();
    for (const b of yardsOf(s, region)) {
      b.ships.salvager = 0;
      b.salvagersLostAt = s.time;
    }
    sendBreakerSalvage(s, region, home(s), content);
    expect(Object.keys(s.pirates.salvage)).toHaveLength(0);
    const later = advance(s, s.time + 86_400, content);
    const copy = cloneState(later);
    sendBreakerSalvage(copy, region, home(copy), content);
    expect(Object.keys(copy.pirates.salvage)).toHaveLength(1);
  });
});
