import { expect, it } from 'vitest';
import { decodeSave, SaveError } from './save';
import { validReport } from './saveReports';
import { newGame } from './newGame';
import { content } from './testing';
import type { Report, ReportKind } from './state';

const base = { id: 'r4', time: 0 };
const target = { system: 3, slot: 2 };
const cargo = { metal: 1, crystal: 0, fuel: 0 };
const pair = { metal: 0, crystal: 0 };
const side = { owner: 'player' as const, start: {}, lost: {}, research: 0 };
const intel = {
  time: 0,
  target,
  detail: -3,
  stock: null,
  ships: null,
  defences: null,
  research: null,
};
const lines = [{ planetId: 'p8', royalty: pair, loan: pair, loaded: pair }];
const contract = {
  id: 'k1',
  resource: 'metal' as const,
  amount: 2,
  target,
  offeredAt: 0,
  deadline: 500,
  reward: { resource: 'fuel' as const, amount: 1 },
};
const raid = { hostileId: 'h1', planetId: 'p8', house: 'vale' };
const example = {
  buildComplete: { planetId: 'p8', building: 'metalMine', level: 2 },
  researchComplete: { research: 'depth', level: 1 },
  collected: { target, cargo, ships: {} },
  licenceArrived: { research: 'depth', level: 1, house: 'vale' },
  houseFounded: { house: 'Test' },
  unitsBuilt: { planetId: 'p8', unit: 'probe', count: 1 },
  fleetArrived: { mission: 'probe', target, ships: {}, cargo },
  fleetReturned: { mission: 'transport', planetId: 'p8', ships: {}, cargo },
  systemSurveyed: { system: 3 },
  warWreck: { target, debris: pair },
  probeReport: { intel },
  battle: {
    location: target,
    planetId: null,
    attacker: side,
    defender: side,
    outcome: 'draw',
    rounds: 1,
    loot: cargo,
    debris: pair,
    rebuilt: {},
    baseDestroyed: false,
  },
  raidWarning: { hostileId: 'h1', planetId: 'p8', arriveAt: 20, ships: null },
  solarFlare: {
    planetId: 'p8',
    until: 20,
    sheltered: false,
    arrayLevel: 0,
    levelLost: false,
    solarPercent: 0,
  },
  raidCalledOff: { planetId: 'p8' },
  salvaged: { target, collected: pair },
  salvageSighted: { planetId: 'p8', salvagers: 1, arriveAt: 20 },
  wreckStripped: { planetId: 'p8', target, taken: pair },
  fleetSighting: { planetId: 'p8', house: 'vale', observedAt: 0, value: 1 },
  collectionManifest: { period: 1, pickupAt: 100, lines },
  saleWarning: { house: 'lambda', at: 10 },
  saleCancelled: {},
  decisionOffered: {
    decisionId: 'd1',
    event: 'flare',
    planetId: null,
    target: null,
    deadline: 9,
    amount: 0,
  },
  decisionMade: { event: 'flare', choice: 'wait', planetId: null },
  campaignEnded: { ending: 'independent', house: null },
  exportSold: {
    buyer: 'lambda',
    sold: cargo,
    proceeds: 1,
    lot: false,
    settlement: { quench: 0, vale: 0, passage: 3, net: -2, quoted: -2 },
  },
  collectionReceipt: {
    period: 1,
    lines,
    royaltyValue: 0,
    loanValue: 0,
    principal: 1,
    carried: 0,
    arrears: 0,
  },
  colonyFounded: { planetId: 'p8', find: cargo, landed: cargo, cargo },
  coloniseFailed: { target, reason: 'occupied' },
  convoyArrived: { planetId: 'p8', leaveAt: 10, offers: 2, convoy: 'convoy.trueMeasure' },
  contractOffered: { contract },
  contractFulfilled: { contract },
  contractMissed: { target },
  mercenariesLeft: { planetId: 'p8', ships: {} },
  routeEnded: {
    origin: 'p1',
    destination: 'p8',
    reason: 'ended',
    trips: 1,
    delivered: cargo,
    fuelBurned: 1,
  },
  conquestScouts: { ...raid, arriveAt: 20 },
  conquestUltimatum: { ...raid, tribute: cargo },
  conquestLaunched: { ...raid, arriveAt: 20, tribute: cargo },
  conquestStoodDown: { house: 'vale', planetId: 'p8', reason: 'tribute' },
  planetOccupied: { house: 'vale', planetId: 'p8' },
  planetRetaken: { planetId: 'p8' },
  colonyCaptured: { house: 'vale', planetId: 'p8', level: 1 },
  houseWarEnded: { house: 'vale', taken: 1 },
  letter: { sender: 'kit', letter: 'lot', planetId: null, target: null, period: null },
} satisfies { [K in ReportKind]: Omit<Extract<Report, { kind: K }>, 'id' | 'time' | 'kind'> };

it.each(Object.entries(example))(
  'accepts historical %s and requires its mandatory fields',
  (kind, payload) => {
    const report = { ...base, kind, ...payload };
    expect(validReport(report, 0)).toBe(true);
    for (const field of Object.keys(payload))
      expect(validReport({ ...report, [field]: undefined }, 0), field).toBe(false);
  },
);

it('rejects unknown reports, invalid enums, nested damage and malformed optional fields on load', () => {
  const state = newGame(2, content);
  for (const item of [
    { kind: 'toString' },
    { kind: 'typo' },
    { kind: 'saleCancelled', time: 1 },
    { kind: 'probeReport', intel: { ...intel, ships: { probe: -1 } } },
    { kind: 'battle', ...example.battle, attacker: { ...side, owner: 'unknown' } },
    { kind: 'battle', ...example.battle, interception: { taken: true } },
    {
      kind: 'collectionManifest',
      ...example.collectionManifest,
      lines: [{ ...lines[0], loan: [] }],
    },
    { kind: 'contractOffered', contract: { ...contract, reward: { amount: 4 } } },
    { kind: 'decisionMade', ...example.decisionMade, effect: { transfer: { amounts: cargo } } },
    { kind: 'raidWarning', ...example.raidWarning, types: [7] },
  ]) {
    expect(() =>
      decodeSave(
        JSON.stringify({
          format: 'slow-matter-save',
          state: { ...state, inbox: [{ ...base, ...item }] },
        }),
      ),
    ).toThrow(SaveError);
  }
});
