import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand } from './commands';
import { cloneState } from './clone';
import { exportProceeds } from './exports';
import type { GameState, Report } from './state';
import { content, home, must, withBuildings } from './testing';

const DAY = 86_400;
const exit = { system: content.planets.exitSystem, slot: 1 };

/** Day 15, freighters and stock at home, no other events. */
function ready(): GameState {
  const s = cloneState(withBuildings({ solarArray: 20, metalMine: 16 }, 500_000));
  s.time = 15 * DAY;
  s.events = [];
  home(s).ships = { freighter: 10, courier: 1 };
  return s;
}

const send = (s: GameState, extra: Record<string, unknown> = {}) =>
  applyCommand(
    s,
    {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'export',
      target: exit,
      ships: { freighter: 4 },
      cargo: { metal: 40_000, crystal: 20_000, fuel: 0 },
      throttle: 100,
      buyer: 'lambda',
      ...extra,
    },
    content,
  );

const reports = <K extends Report['kind']>(s: GameState, kind: K) =>
  s.inbox.filter((r): r is Extract<Report, { kind: K }> => r.kind === kind);

describe('exports', () => {
  it('sell to a Lambda buyer at the exit and pay notes into the account', () => {
    const sent = send(ready());
    if (!sent.ok) throw new Error(sent.error);
    const fleet = Object.values(sent.state.fleets)[0];
    const s = advance(sent.state, fleet?.arriveAt ?? 0, content);
    const sold = reports(s, 'exportSold')[0];
    expect(sold?.buyer).toBe('lambda');
    const expected = exportProceeds(
      sent.state,
      { metal: 40_000, crystal: 20_000, fuel: 0 },
      'lambda',
      content,
    );
    expect(sold?.proceeds).toBe(expected);
    expect(s.charter.standing).toBe('good');
    // Paid into the account at the exit; the ship comes home empty.
    expect(s.account?.notes).toBe(expected);
    expect(s.account?.receipts[0]?.kind).toBe('export');
    // The founder's own freighters completed their first paying run: a note home.
    expect(s.inbox.some((r) => r.kind === 'letter' && r.letter === 'firstRun')).toBe(true);
    expect(s.fleets[fleet?.id ?? '']?.cargo).toEqual({ metal: 0, crystal: 0, fuel: 0 });
  });

  it('carry ore only, to the exit only', () => {
    expect(send(ready(), { cargo: { metal: 0, crystal: 0, fuel: 100 } })).toEqual({
      ok: false,
      error: 'exportOreOnly',
    });
    expect(send(ready(), { target: { system: 2, slot: 1 } })).toEqual({
      ok: false,
      error: 'notTheExit',
    });
  });

  it('an independent buyer needs confirmation, breaks the charter, and pays a premium', () => {
    expect(send(ready(), { buyer: 'independent' })).toEqual({
      ok: false,
      error: 'wouldBreakCharter',
    });
    const s = must(ready(), {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'export',
      target: exit,
      ships: { freighter: 4 },
      cargo: { metal: 40_000, crystal: 20_000, fuel: 0 },
      throttle: 100,
      buyer: 'independent',
      breakCharter: true,
    });
    expect(s.charter.standing).toBe('broken');
    expect(s.events.some((e) => e.kind === 'collectionPickup')).toBe(false);
    // Orrel waits where the cargo enters its systems; Lambda on the approach to the exit.
    const houses = s.events.flatMap((e) => (e.kind === 'interception' ? [e.house] : []));
    expect(houses).toEqual(['orrel', 'lambda']);
    const cargo = { metal: 40_000, crystal: 20_000, fuel: 0 };
    expect(exportProceeds(s, cargo, 'independent', content)).toBeGreaterThan(
      exportProceeds(s, cargo, 'lambda', content),
    );
  });

  it('an unescorted independent export is taken by the first interception; passage lets Orrel go', () => {
    let s = must(ready(), {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'export',
      target: exit,
      ships: { freighter: 4 },
      cargo: { metal: 40_000, crystal: 20_000, fuel: 0 },
      throttle: 100,
      buyer: 'independent',
      breakCharter: true,
    });
    const fleetId = Object.keys(s.fleets)[0] ?? '';
    // Passage is paid in notes: none on the account, none paid.
    expect(applyCommand(s, { type: 'payPassage', fleetId }, content)).toEqual({
      ok: false,
      error: 'insufficientNotes',
    });
    const funded = cloneState(s);
    funded.account = { notes: 10_000, earned: 0, receipts: [], licences: {}, evidence: [] };
    const paid = must(funded, { type: 'payPassage', fleetId });
    expect(paid.events.some((e) => e.kind === 'interception' && e.house === 'orrel')).toBe(false);
    expect(paid.fleets[fleetId]?.cargo.metal).toBe(40_000);
    // 10% of 40,000 metal and 20,000 crystal at the value weights: 7,000 notes.
    expect(paid.account?.notes).toBe(3_000);
    expect(paid.account?.evidence.map((e) => e.action)).toEqual(['passagePaid']);
    const at = s.events.find((e) => e.kind === 'interception')?.time ?? 0;
    s = advance(s, at, content);
    const fight = reports(s, 'battle').at(-1);
    expect(fight?.attacker.owner).toBe('house');
    expect(fight?.loot.metal).toBe(40_000);
    expect(s.inbox.some((r) => r.kind === 'exportSold')).toBe(false);
  });

  it('an attack on a Lambda place needs confirmation and breaks the charter', () => {
    const s = ready();
    home(s).ships = { cruiser: 20 };
    const tally = Object.values(s.houses.colonies).find((c) => c.nameKey === 'houseColony.tally');
    if (!tally) throw new Error('no Tally');
    s.discovered = [...s.discovered, tally.system];
    const order = {
      type: 'sendFleet' as const,
      origin: 'p1',
      mission: 'raid' as const,
      target: { system: tally.system, slot: tally.slot },
      ships: { cruiser: 20 },
      cargo: { metal: 0, crystal: 0, fuel: 0 },
      throttle: 100,
    };
    expect(applyCommand(s, order, content)).toEqual({ ok: false, error: 'wouldBreakCharter' });
    expect(must(s, { ...order, breakCharter: true }).charter.standing).toBe('broken');
  });
});
