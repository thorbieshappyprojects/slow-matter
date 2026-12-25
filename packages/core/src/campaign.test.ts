import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand } from './commands';
import { cloneState } from './clone';
import { campaignCheck, currentAim, independenceCheck } from './campaign';
import { makePlanet } from './colonies';
import { recompute } from './economy';
import { newGame } from './newGame';
import type { GameState } from './state';
import { content, home } from './testing';

const HOUR = 3600;

/** A seat as one of the founder's worlds, by its House place name. */
function withSeat(s: GameState, id: string, name: string, system: number): void {
  const p = makePlanet(
    id,
    { system, slot: 9, fields: 200, trait: null },
    false,
    s.time,
    content,
    undefined,
    `houseColony.${name}`,
  );
  s.planets[id] = p;
  recompute(s, p, content);
}

describe('aims', () => {
  it('start with the mine, and skip what is done', () => {
    const s = cloneState(newGame(3, content));
    expect(currentAim(s)).toBe('mineOnline');
    home(s).buildings.metalMine = 2;
    expect(currentAim(s)).toBe('firstCollection');
    s.charter.period = 1;
    withSeat(s, 'p2', 'tally', 2);
    expect(currentAim(s)).toBe('ownFreighter');
    s.campaign.milestones = ['ownFreighter'];
    expect(currentAim(s)).toBe('tender');
    s.campaign.independentExports = 1;
    expect(currentAim(s)).toBe('seats');
  });
});

describe('endings', () => {
  it('an independent shipment dispatched and delivered while both seats are held wins', () => {
    const s = cloneState(newGame(3, content));
    withSeat(s, 'p2', 'forge', 40);
    independenceCheck(s, false);
    expect(s.campaign.ending).toBeNull();
    withSeat(s, 'p3', 'registry', 1);
    independenceCheck(s, true);
    expect(s.campaign.ending?.kind).toBe('independent');
    expect(currentAim(s)).toBeNull();
  });

  it('a forced sale is announced, can be relieved, and otherwise ends the founder’s orders', () => {
    const s = cloneState(newGame(3, content));
    home(s).buildings.shipyard = 1;
    campaignCheck(s, content);
    expect(s.campaign.hadShipyard).toBe(true);
    // Lambda holds the charter world, the only yard: nothing is free.
    home(s).occupation = { house: 'lambda', since: s.time, original: {}, lost: {} };
    campaignCheck(s, content);
    expect(s.campaign.saleDueAt).toBe(s.time + content.charter.reliefHours * HOUR);
    expect(s.inbox.some((r) => r.kind === 'saleWarning')).toBe(true);
    // Retaken in time: the sale is called off.
    const relieved = cloneState(s);
    home(relieved).occupation = null;
    campaignCheck(relieved, content);
    expect(relieved.campaign.saleDueAt).toBeNull();
    // Not retaken: the sale goes through and orders stop.
    const sold = advance(s, s.campaign.saleDueAt ?? 0, content);
    expect(sold.campaign.ending?.kind).toBe('forcedSale');
    expect(
      applyCommand(sold, { type: 'queueBuilding', planetId: 'p1', building: 'metalMine' }, content),
    ).toEqual({ ok: false, error: 'campaignOver' });
  });
});

describe('sector mail', () => {
  it('covers four weeks and all five senders without repeating an edition', () => {
    const s = cloneState(newGame(3, content));
    for (let day = 1; day <= 27; day += 2) {
      s.time = day * 24 * HOUR;
      campaignCheck(s, content);
      campaignCheck(s, content);
    }
    const editions = s.correspondence.occasions.filter((id) => /^mail:[^:]+$/.test(id));
    expect(editions).toHaveLength(14);
    expect(s.inbox.filter((r) => r.kind === 'letter').map((r) => r.sender)).toEqual(
      expect.arrayContaining(['assay', 'lambda', 'orrel', 'vale', 'quench']),
    );
  });

  it('uses the current political position on a late return', () => {
    const s = cloneState(newGame(3, content));
    s.time = 21 * 24 * HOUR;
    s.charter.standing = 'broken';
    // Pickups happened before the break: the captain's orders letter, with shared receipts.
    s.charter.period = 3;
    campaignCheck(s, content);
    expect(s.inbox.some((r) => r.kind === 'letter' && r.letter === 'collectorOrders')).toBe(true);
    expect(s.correspondence.occasions).not.toContain('mail:packingSlip');
  });
});
