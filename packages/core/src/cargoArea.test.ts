import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { cargoDeadline, cargoLimits, cargoLoss } from './cargoArea';
import { recompute, resourcesAt, settle, unprotectedAt } from './economy';
import { decodeSave, encodeSave } from './save';
import { content, home, peaceful, withBuildings } from './testing';

const hour = 3600;
const stocked = () => peaceful(withBuildings({ shipyard: 2 }, 50_000));

describe('Shipyard cargo area', () => {
  it('expands freight room per resource without changing production or raid protection', () => {
    const s = stocked();
    const p = home(s);
    expect(cargoLimits(p, 'metal', content)).toEqual({
      yard: 20000,
      receiving: 30000,
      safe: 35000,
      severe: 40000,
    });
    expect(p.stocks.metal.capacity).toBe(10000);
    const noYard = peaceful(withBuildings({}, 50000));
    expect(unprotectedAt(s, p, content, 0)).toEqual(
      unprotectedAt(noYard, home(noYard), content, 0),
    );
    expect(resourcesAt(home(advance(s, hour, content)), hour).metal).toBe(50000);
    p.buildings.metalDepot = 2;
    recompute(s, p, content);
    expect(cargoLimits(p, 'metal', content).safe).toBe(68600);
    expect(cargoDeadline(s, p, 'metal')).toBeUndefined();
    expect(cargoDeadline(s, p, 'crystal')).toBe(12 * hour);
  });

  it('charges only the exposed portion in each band and stops after spending', () => {
    const s = stocked();
    const p = home(s);
    expect([35000, 37000, 40000, 50000].map((n) => cargoLoss(p, 'metal', n, content))).toEqual([
      0, 100, 250, 1250,
    ]);
    const before = advance(s, 12 * hour - 1, content);
    expect(resourcesAt(home(before), before.time).metal).toBe(50000);
    const first = advance(before, 12 * hour, content);
    expect(resourcesAt(home(first), first.time).metal).toBe(48750);
    expect(cargoDeadline(first, home(first), 'metal')).toBe(36 * hour);
    expect(home(first).stocks.metal.cargoLost).toBe(1250);
    const world = home(first);
    world.stocks.metal.amount = 35000;
    recompute(first, world, content);
    expect(cargoDeadline(first, world, 'metal')).toBeUndefined();
    const later = advance(first, 36 * hour, content);
    expect(resourcesAt(home(later), later.time).metal).toBe(35000);
    expect(resourcesAt(home(later), later.time).crystal).toBe(47625);
  });

  it('keeps the first deadline after more deliveries and lets Shipyard expansion clear it', () => {
    const s = advance(stocked(), 11 * hour, content);
    const p = home(s);
    settle(p, s.time);
    p.stocks.metal.amount += 10000;
    recompute(s, p, content);
    expect(cargoDeadline(s, p, 'metal')).toBe(12 * hour);
    p.buildings.shipyard = 4;
    recompute(s, p, content);
    expect(cargoDeadline(s, p, 'crystal')).toBeUndefined();
    expect(cargoDeadline(s, p, 'metal')).toBe(12 * hour);
    expect(resourcesAt(home(advance(s, 12 * hour, content)), 12 * hour).metal).toBe(59750);
  });

  it('preserves ongoing timers across save and offline advances', () => {
    const s = advance(stocked(), 3 * hour, content);
    expect(cargoDeadline(s, home(s), 'fuel')).toBe(12 * hour);
    const saved = decodeSave(
      encodeSave({ format: 'slow-matter-save', state: advance(s, 8 * hour, content) }),
    ).state;
    expect(cargoDeadline(saved, home(saved), 'fuel')).toBe(12 * hour);
    expect(advance(saved, 65 * hour, content)).toEqual(advance(s, 65 * hour, content));
  });
});
