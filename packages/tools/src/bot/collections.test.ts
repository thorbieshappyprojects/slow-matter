import { expect, it } from 'vitest';
import { loadContent } from '@slow-matter/content';
import {
  applyCommand,
  collectionReserve,
  newGame,
  type Command,
  type GameState,
} from '@slow-matter/core';
import { collectionShortage, manageCollections } from './collections';
import { RecoveryBot, recoveryRun } from './recovery';

const content = loadContent();

function manage(initial: GameState) {
  let state = initial;
  const actions: Command[] = [];
  manageCollections(
    () => state,
    content,
    (cmd) => {
      const result = applyCommand(state, cmd, content);
      if (!result.ok) throw new Error(cmd.type + ' failed with ' + result.error);
      actions.push(cmd);
      state = result.state;
      return true;
    },
  );
  return { state, actions };
}

function atPickup() {
  const state = newGame(11, content);
  const pickupAt = collectionReserve(state, content).pickupAt;
  state.time = pickupAt - 1;
  const home = state.planets.p1;
  if (!home) throw new Error('Missing charter world');
  home.stocks.metal.since = state.time;
  home.stocks.crystal.since = state.time;
  state.charter.manifest = {
    at: state.time - 1,
    pickupAt,
    lines: [
      {
        planetId: home.id,
        royalty: { metal: 100, crystal: 50 },
        loan: { metal: 0, crystal: 0 },
        loaded: { metal: 0, crystal: 0 },
      },
    ],
  };
  return { state, home, pickupAt };
}

it('pays arrears in notes and loads the named pad from free stores before spending', () => {
  const { state, home } = atPickup();
  state.charter.arrears.royalty.metal = 100;
  state.account.notes = 500;
  home.stocks.metal.amount = 500;
  home.stocks.crystal.amount = 500;
  const result = manage(state);
  expect(result.actions.map((c) => c.type)).toEqual(['payArrearsNotes', 'makeUpDelivery']);
  expect(result.state.charter.arrears.royalty.metal).toBe(0);
  expect(result.state.account.notes).toBeLessThan(500);
  expect(collectionReserve(result.state, content).rows[0]?.onTrack).toBe(true);
  expect(manage(result.state).actions).toEqual([]);
});

it('can change a forecast port before the manifest but honours a fixed pickup', () => {
  const { state, home } = atPickup();
  const other = structuredClone(home);
  other.id = 'p2';
  other.homeworld = false;
  state.planets.p2 = other;
  for (const r of ['metal', 'crystal'] as const) {
    home.stocks[r].ratePerHour = 0;
    home.stocks[r].amount = 0;
    other.stocks[r].amount = 5000;
  }
  expect(manage(state).actions.some((c) => c.type === 'setPickupPlanet')).toBe(false);
  state.charter.manifest = null;
  state.charter.payFromNotes = false;
  state.time -= content.charter.manifestHoursBefore * 3600;
  for (const p of [home, other])
    for (const r of ['metal', 'crystal', 'fuel'] as const) p.stocks[r].since = state.time;
  home.mined = { metal: 5000, crystal: 2000 };
  expect(manage(state).state.charter.pickupPlanet).toBe(other.id);
});

it('counts only cargo reaching the collection world before the deadline', () => {
  const { state, home, pickupAt } = atPickup();
  for (const r of ['metal', 'crystal'] as const) {
    home.stocks[r].ratePerHour = 0;
    home.stocks[r].amount = 0;
  }
  const shortage = collectionShortage(state, content);
  expect(shortage?.metal).toBeGreaterThan(0);
  state.fleets.f1 = {
    id: 'f1',
    mission: 'transport',
    phase: 'outbound',
    origin: 'p2',
    target: { system: home.system, slot: home.slot },
    ships: { courier: 1 },
    throttle: 100,
    cargo: { metal: 500, crystal: 500, fuel: 0 },
    departAt: 0,
    arriveAt: pickupAt,
    returnAt: null,
  };
  expect(collectionShortage(state, content)).toEqual(shortage);
  state.fleets.f1.arriveAt = pickupAt - 1;
  expect(collectionShortage(state, content)).toBeUndefined();
  state.charter.standing = 'broken';
  expect(manage(state).actions).toEqual([]);
});

it('keeps the Expansion opening and builds armed ships separately from fixed defences', () => {
  const early = recoveryRun(new RecoveryBot(254, 'brutal', content, 'expansion', 0), 14);
  const bot = new RecoveryBot(254, 'brutal', content, 'fleet', 0);
  const firstWeek = recoveryRun(bot, 7, true);
  expect(firstWeek.pickupPaid).toBeGreaterThan(0);
  const fleet = recoveryRun(bot, 14, true);
  expect(fleet.paid).toBe((firstWeek.pickupPaid ?? 0) + (fleet.pickupPaid ?? 0));
  expect(fleet.first).toBe(early.first);
  expect(fleet.first).not.toBeNull();
  expect(fleet.fleet).toBeGreaterThan(0);
  expect(fleet.defences).toBeGreaterThan(0);
  expect(fleet.military).toBe((fleet.fleet ?? 0) + (fleet.defences ?? 0));
  expect(fleet.paid).toBeGreaterThan(0);
}, 30000);

it('stops after losing the charter world and reports no commandable assets', () => {
  const bot = new RecoveryBot(13, 'hard', content, 'fleet', 0);
  const home = bot.state.planets.p1;
  if (!home) throw new Error('Missing charter world');
  home.ships.cruiser = 1;
  expect(bot.row(0).fleetValue).toBeGreaterThan(0);
  bot.state.campaign.ending = { kind: 'charterWorldLost', house: 'lambda', at: 0 };
  expect(recoveryRun(bot, 36, true)).toMatchObject({
    playable: false,
    ending: 'charterWorldLost',
    worlds: 0,
    production: 0,
    military: 0,
    fleet: 0,
    defences: 0,
    pickupPaid: null,
  });
  expect(bot.state.time).toBe(0);
});
