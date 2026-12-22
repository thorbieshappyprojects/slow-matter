import { describe, expect, it } from 'vitest';
import { accountOf } from './account';
import { advance } from './advance';
import { applyCommand } from './commands';
import { schedule } from './events';
import { targetBlocker } from './fleets';
import { leadsAtLambdaPlace } from './leads';
import { decodeSave, encodeSave } from './save';
import { openDecisions } from './seamEvents';
import { coordKey, type Coordinates, type GameState } from './state';
import { content, home, must, withBuildings } from './testing';
import { systemView } from './views';

const hour = 3600;
const war = { ...content, events: { ...content.events, weights: { warClosesRoute: 1 } } };

function notice(state = withBuildings({ solarArray: 25, metalMine: 22 })) {
  state.events = [];
  home(state).ships = { salvager: 10, probe: 1 };
  schedule(state, { kind: 'seamEvent', time: 0 });
  const s = advance(state, 0, war);
  const decision = openDecisions(s).find((d) => d.event === 'warClosesRoute');
  if (!decision?.target) throw new Error('missing harbour notice');
  return { s, decision, target: decision.target };
}

function fly(s: GameState, target: Coordinates, mission: 'salvage' | 'probe') {
  const sent = must(s, {
    type: 'sendFleet',
    origin: 'p1',
    target,
    mission,
    throttle: 100,
    ships: mission === 'probe' ? { probe: 1 } : { salvager: 10 },
    cargo: { metal: 0, crystal: 0, fuel: 0 },
  });
  const fleet = Object.values(sent.fleets)[0];
  if (!fleet) throw new Error('missing flight');
  return advance(sent, fleet.arriveAt, content);
}

function returningConvoy() {
  const { s, decision } = notice();
  const closed = must(s, { type: 'decide', decisionId: decision.id, choice: 'ownShips' });
  schedule(closed, { kind: 'convoyArrive', time: closed.traders.convoysStoppedUntil });
  const visit = advance(closed, closed.traders.convoysStoppedUntil, war);
  const saved = decodeSave(encodeSave({ format: 'slow-matter-save', state: visit })).state;
  expect(saved).toEqual(visit);
  const chart = saved.traders.convoy?.offers.find((o) => o.kind === 'wreckChart');
  if (!chart) throw new Error('missing chart');
  const buy = { type: 'acceptOffer', offerId: chart.id, amount: 0, inNotes: true } as const;
  return { saved, chart, buy };
}

describe('war on the convoy route', () => {
  it('marks a real field immediately and never replenishes it on a choice or timeout', () => {
    const { s, decision, target } = notice();
    expect(target.system).toBe(home(s).system);
    const field = s.debris[coordKey(target)];
    if (!field) throw new Error('no field');
    expect(decision.amount).toBe(field.metal + field.crystal);
    const worked = fly(s, target, 'salvage');
    expect(worked.inbox).toContainEqual(
      expect.objectContaining({ kind: 'salvaged', target, collected: field }),
    );
    for (const choice of ['ownShips', 'localBuyer', null]) {
      const after = choice
        ? must(worked, { type: 'decide', decisionId: decision.id, choice })
        : advance(worked, decision.deadline, content);
      expect(after.debris[coordKey(target)]).toBeUndefined();
      expect(after.traders.convoysStoppedUntil).toBe(
        after.time + content.events.convoysStopHours * hour,
      );
      expect(after.traders.unchartedWrecks).toHaveLength(1);
    }
  });

  it('keeps small finds local and never sells a survey of known space', () => {
    const all = withBuildings({ solarArray: 25, metalMine: 22 });
    all.discovered = Array.from({ length: content.planets.systems }, (_, n) => n + 1);
    for (const state of [withBuildings({}), all]) {
      const { s, target } = notice(state);
      expect(s.debris[coordKey(target)]?.metal).toBeGreaterThan(0);
      expect(s.traders.unchartedWrecks ?? []).toHaveLength(0);
    }
  });

  it('creates a field when a pending notice from an older save expires', () => {
    const { s, decision } = notice();
    decision.target = null;
    decision.amount = 0;
    s.debris = {};
    s.traders.unchartedWrecks = [];
    const after = advance(s, decision.deadline, content);
    const report = after.inbox.find((r) => r.kind === 'warWreck');
    if (!report) throw new Error('missing coordinates');
    expect(after.debris[coordKey(report.target)]).toEqual(report.debris);
    expect(after.traders.unchartedWrecks).toHaveLength(1);
  });

  it('rejects a saved chart with a missing field or invalid charge', () => {
    const { saved, chart } = returningConvoy();
    const load = () => decodeSave(encodeSave({ format: 'slow-matter-save', state: saved }));
    chart.notes = -1;
    expect(load).toThrow('invalid game state');
    chart.notes = 1;
    saved.traders.unchartedWrecks = [];
    expect(load).toThrow('invalid game state');
  });

  it('sells a saved field once, charges notes and leaves the haul to the Salvagers', () => {
    const { saved, chart, buy } = returningConvoy();
    const { target, debris } = chart.wreck;
    expect(saved.traders.convoy?.offers).toHaveLength(content.traders.convoyOffers + 1);
    expect(saved.discovered).not.toContain(target.system);
    expect(systemView(saved, target.system, content).slots.every((slot) => !slot.debris)).toBe(
      true,
    );
    expect(targetBlocker(saved, content, home(saved), 'salvage', target)).toBe('noDebris');
    expect(applyCommand(saved, buy, content)).toEqual({ ok: false, error: 'insufficientNotes' });
    accountOf(saved).notes = chart.notes;
    const paid = must(saved, buy);
    expect(paid.account?.notes).toBe(0);
    expect(paid.account?.receipts[0]?.notes).toBe(-chart.notes);
    expect(paid.discovered).toContain(target.system);
    expect(paid.inbox).toContainEqual(
      expect.objectContaining({ kind: 'warWreck', target, debris }),
    );
    expect(paid.debris[coordKey(target)]).toEqual(debris);
    expect(paid.traders.unchartedWrecks).toEqual([]);
    expect(applyCommand(paid, buy, content)).toEqual({ ok: false, error: 'unknownOffer' });
    const worked = fly(paid, target, 'salvage');
    expect(worked.debris[coordKey(target)]).toBeUndefined();
    expect(worked.inbox).toContainEqual(
      expect.objectContaining({ kind: 'salvaged', collected: debris }),
    );
  });

  it('withdraws the chart if a probe beats the sale, with the same survey discoveries', () => {
    const { saved, chart, buy } = returningConvoy();
    const { target, debris } = chart.wreck;
    accountOf(saved).notes = chart.notes;
    const probed = fly(saved, { system: target.system, slot: 1 }, 'probe');
    expect(probed.debris[coordKey(target)]).toEqual(debris);
    expect(probed.account?.notes).toBe(chart.notes);
    expect(applyCommand(probed, buy, content)).toEqual({ ok: false, error: 'unknownOffer' });
    const finds = (s: GameState) => openDecisions(s).map((d) => d.event);
    expect(finds(probed)).toEqual(finds(must(saved, buy)));
  });

  it('reveals wrecks when Tally charts Lambda places', () => {
    const { s: saved } = notice();
    const target = Object.values(saved.houses.colonies).find(
      (c) => c.nameKey === 'houseColony.proof',
    );
    if (!target) throw new Error('missing Proof');
    const wreck = {
      target: { system: target.system, slot: 1 },
      debris: { metal: 22000, crystal: 9000 },
    };
    saved.traders.unchartedWrecks = [wreck];
    leadsAtLambdaPlace(saved, 'houseColony.tally', target);
    expect(saved.debris[coordKey(wreck.target)]).toEqual(wreck.debris);
    expect(saved.traders.unchartedWrecks).toEqual([]);
  });
});
