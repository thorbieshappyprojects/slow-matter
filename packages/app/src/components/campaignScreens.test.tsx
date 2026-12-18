import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactNode } from 'react';
import {
  newGame,
  advance,
  applyCommand,
  encodeSave,
  guaranteePlan,
  type GameState,
  type Command,
} from '@slow-matter/core';
import { content } from '../i18n';
import { StoreContext } from '../game/storeContext';
import { GameStore } from '../game/gameStore';
import { MemoryStorage, StorageSaveStore } from '../game/saveStore';
import { Fleet } from '../screens/Fleet';
import { Trade } from '../screens/Trade';
import { FoundingPanel } from './FoundingPanel';
import { CharterPanel } from './CharterPanel';
import { ScoresPanel } from './ScoresPanel';
import { Attention } from './Attention';
import { reportText } from './reportText';

function show(state: GameState, screen: ReactNode) {
  const files = new StorageSaveStore(new MemoryStorage());
  files.save(encodeSave({ format: 'slow-matter-save', state }));
  const store = new GameStore(content, files, () => 0);
  store.start();
  expect(store.getSnapshot().loadError).toBeNull();
  const result = renderToStaticMarkup(<StoreContext value={store}>{screen}</StoreContext>);
  expect(result).not.toMatch(/NaN|undefined|\{\w+\}/);
  return result;
}
function supply(fuel: number) {
  const state = newGame(22, content);
  const p = state.planets.p1;
  if (!p) throw new Error('Missing start world');
  state.events = [];
  state.charter.standing = 'broken';
  state.campaign.ending = { kind: 'independent', at: 0 };
  state.campaign.independentExports = content.notes.founding.qualifyingExports;
  state.campaign.founding = {
    stage: 'guaranteeOffered',
    site: { system: 19, slot: 4 },
    resource: 'fuel',
    amount: 10000,
    fee: 1500,
    covered: 30000,
    deadline: 86400,
    exportsAt: state.campaign.independentExports,
  };
  state.account = { notes: 150000, earned: 150000, receipts: [], licences: {}, evidence: [] };
  p.ships = { freighter: 1 };
  p.stocks.fuel.amount = fuel;
  p.stocks.metal.amount = 500000;
  return state;
}
function run(state: GameState, cmd: Command) {
  const result = applyCommand(state, cmd, content);
  if (!result.ok) throw new Error(result.error);
  return result.state;
}
describe('campaign screens after loading from private storage', () => {
  it('shows local records and the initial bill without an impossible lab prompt', () => {
    const state = newGame(5, content);
    const html = show(
      state,
      <>
        <CharterPanel />
        <Attention />
        <ScoresPanel />
      </>,
    );
    expect(html).toContain('150k');
    expect(html).toContain('Publish scores');
    expect(html).not.toContain('Research queue empty');
  });
  it('offers the precise fuel swap including travel and stages it without taking payment', () => {
    const state = supply(10000);
    const plan = guaranteePlan(state, content);
    if (!plan?.swap) throw new Error('Missing swap');
    expect(plan.fuelGap).toBe(plan.route.fuel);
    expect(plan.fuelGap).toBeGreaterThan(0);
    expect(show(state, <FoundingPanel />)).toContain('#trade?stage=p1');
    const html = show(state, <Trade params={new URLSearchParams('stage=p1')} />);
    expect(html).toContain(`value="${String(plan.fuelGap)}"`);
    const prepared = run(state, {
      type: 'exchange',
      planetId: 'p1',
      sell: plan.swap.sell,
      buy: 'fuel',
      amount: plan.swap.amount,
    });
    expect(guaranteePlan(prepared, content)?.route.state).toBe('ready');
    expect(prepared.account?.reserved).toBeUndefined();
  });
  it('carries a guaranteed run from signing to the receipt without advertising a zero reward', () => {
    const state = run(supply(150000), { type: 'signGuarantee' });
    const plan = guaranteePlan(state, content);
    if (!plan?.route.bestPlanet) throw new Error('Missing plan');
    const { contract, route } = plan;
    const params = new URLSearchParams({
      mission: 'deliver',
      contract: contract.id,
      system: String(contract.target.system),
      slot: String(contract.target.slot),
    });
    for (const node of [<FoundingPanel />, <Trade />])
      expect(show(state, node)).toContain('#fleet?mission=deliver&amp;contract=' + contract.id);
    for (const node of [<Trade />, <Fleet params={params} />]) {
      const html = show(state, node);
      expect(html).toContain('release the reserve');
      expect(html).not.toContain('for 0 fuel');
    }
    const sent = run(state, {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'deliver',
      ships: route.ships,
      cargo: { metal: 0, crystal: 0, fuel: contract.amount },
      target: contract.target,
      throttle: 100,
    });
    const flight = guaranteePlan(sent, content)?.flight;
    if (!flight) throw new Error('Missing flight');
    const waiting = show(sent, <FoundingPanel />);
    expect(waiting).toContain('Delivery underway');
    expect(waiting).not.toContain('#fleet?mission=deliver');
    const arrived = advance(sent, flight.arriveAt, content);
    const receipt = arrived.inbox.find((r) => r.kind === 'contractFulfilled');
    if (!receipt) throw new Error('Missing receipt');
    expect(reportText(receipt, arrived)).toContain('released your reserve');
    expect(arrived.account?.reserved).toBe(0);
    expect(show(arrived, <FoundingPanel />)).toContain('71,000');
  });
});
