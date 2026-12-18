import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { applyCommand } from './commands';
import { cloneState } from './clone';
import { exportProceeds } from './exports';
import { deliverArrives } from './traders';
import { exitAt, forgeAt, importPrice, shipPrice, waitingOf } from './markets';
import { boardValues, recordsCheck } from './records';
import type { GameState } from './state';
import { content, home, must, withBuildings } from './testing';

const DAY = 86_400;

function ready(notes: number): GameState {
  const s = cloneState(withBuildings({ solarArray: 20, metalMine: 16 }, 100_000));
  s.time = 15 * DAY;
  s.events = [];
  home(s).ships = { freighter: 4 };
  s.account = { notes, earned: notes, receipts: [], licences: {}, evidence: [] };
  return s;
}

const collect = (s: GameState, target = exitAt(content)) =>
  must(s, {
    type: 'sendFleet',
    origin: 'p1',
    mission: 'collect',
    target,
    ships: { freighter: 4 },
    cargo: { metal: 0, crystal: 0, fuel: 0 },
    throttle: 100,
  });

describe('markets for notes', () => {
  it('sell imports at Registry above any export price, collected by a Collect mission', () => {
    // 10,000 fuel is worth 30,000; it costs 37,500 notes, and the same value sells for less.
    expect(importPrice('fuel', 10_000, content)).toBe(37_500);
    expect(
      exportProceeds(ready(0), { metal: 30_000, crystal: 0, fuel: 0 }, 'lambda', content),
    ).toBeLessThan(37_500);
    let s = must(ready(50_000), { type: 'buyImport', resource: 'fuel', amount: 10_000 });
    expect(s.account?.notes).toBe(12_500);
    expect(s.account?.earned).toBe(12_500);
    expect(waitingOf(s).imports.fuel).toBe(10_000);
    s = collect(s);
    const fleet = Object.values(s.fleets)[0];
    s = advance(s, fleet?.returnAt ?? (fleet?.arriveAt ?? 0) * 2, content);
    s = advance(s, s.time + 30 * DAY, content);
    expect(waitingOf(s).imports.fuel).toBe(0);
    expect(s.inbox.some((r) => r.kind === 'collected')).toBe(true);
  });

  it('send no Collect mission when nothing waits', () => {
    const result = applyCommand(
      ready(0),
      {
        type: 'sendFleet',
        origin: 'p1',
        mission: 'collect',
        target: exitAt(content),
        ships: { freighter: 1 },
        cargo: { metal: 0, crystal: 0, fuel: 0 },
        throttle: 100,
      },
      content,
    );
    expect(result).toEqual({ ok: false, error: 'nothingToCollect' });
  });

  it('sell Quench ships at Forge at the yard price, only with the research', () => {
    const s = ready(1_000_000);
    s.research.levels = { keelCutting: 3 };
    const forge = forgeAt(s);
    expect(forge).not.toBeNull();
    const bought = must(s, { type: 'buyShips', unit: 'freighter', count: 1 });
    expect(bought.account?.notes).toBe(1_000_000 - shipPrice('freighter', 1, content));
    expect(waitingOf(bought).ships.freighter).toBe(1);
    expect(applyCommand(s, { type: 'buyShips', unit: 'dreadnought', count: 1 }, content)).toEqual({
      ok: false,
      error: 'requirementsNotMet',
    });
  });

  it('count the Fortune only once the charter is independent', () => {
    const s = ready(40_000);
    expect(boardValues(s).fortune).toBeUndefined();
    s.campaign.ending = { kind: 'independent', at: s.time };
    expect(boardValues(s).fortune).toBe(40_000);
  });

  it('pay a contract in notes to the account, counted toward the Fortune', () => {
    const s = ready(0);
    const target = { system: 3, slot: 4 };
    s.traders.contracts = [
      {
        id: 'k2',
        resource: 'metal',
        amount: 1_000,
        reward: { resource: 'crystal', amount: 1_200, inNotes: true },
        target,
        offeredAt: s.time,
        deadline: s.time + DAY,
      },
    ];
    const fleet = {
      id: 'f1',
      mission: 'deliver' as const,
      origin: 'p1',
      target,
      ships: { freighter: 1 },
      cargo: { metal: 1_000, crystal: 0, fuel: 0 },
      throttle: 100,
      departAt: s.time,
      arriveAt: s.time,
      returnAt: null,
      phase: 'outbound' as const,
    };
    deliverArrives(s, fleet, content);
    expect(s.account?.notes).toBe(1_200);
    expect(s.account?.earned).toBe(1_200);
    expect(fleet.cargo).toEqual({ metal: 0, crystal: 0, fuel: 0 });
  });
});

it('keeps the best independent Fortune when an import reduces current net earnings', () => {
  const s = ready(40_000);
  s.campaign.ending = { kind: 'independent', at: s.time };
  recordsCheck(s, content);
  const bought = must(s, { type: 'buyImport', resource: 'metal', amount: 10_000 });
  expect(bought.account?.earned).toBe(27_500);
  expect(boardValues(bought).fortune).toBe(40_000);
});
