import { RESOURCES } from '@slow-matter/content';
import { MISSIONS, type Report, type ReportKind } from './state';

// Historical payloads must stand alone. Their planets, fleets and contracts may be gone.
type Check = (value: unknown) => boolean;
const object = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const planet: Check = (v) => text(v) && /^p[0-9]+$/.test(v);
const flag: Check = (v) => typeof v === 'boolean';
const integer: Check = Number.isSafeInteger;
const natural = (v: unknown): v is number => typeof v === 'number' && integer(v) && v >= 0;
const positive: Check = (v) => natural(v) && v > 0;
const optional =
  (check: Check): Check =>
  (v) =>
    v === undefined || check(v);
const nullable =
  (check: Check): Check =>
  (v) =>
    v === null || check(v);
const list =
  (check: Check): Check =>
  (v) =>
    Array.isArray(v) && v.every(check);
const oneOf =
  (...values: string[]): Check =>
  (v) =>
    text(v) && values.includes(v);
const counts: Check = (v) => object(v) && Object.values(v).every(natural);
function shape(fields: Record<string, Check>): Check {
  const tests = Object.entries(fields);
  return (v) => object(v) && tests.every(([key, check]) => check(v[key]));
}

const target = shape({ system: positive, slot: positive });
const pair = shape({ metal: natural, crystal: natural });
const cargo = shape({ metal: natural, crystal: natural, fuel: natural });
const resource = oneOf(...RESOURCES);
const mission = oneOf(...MISSIONS);
const side = shape({
  owner: oneOf('player', 'pirates', 'traders', 'house'),
  start: counts,
  lost: counts,
  research: natural,
});
const contract = shape({
  id: text,
  resource,
  amount: natural,
  target,
  offeredAt: natural,
  deadline: natural,
  reward: shape({ resource, amount: natural, inNotes: optional(flag) }),
  guarantee: optional(flag),
});
const lines = list(shape({ planetId: planet, royalty: pair, loan: pair, loaded: pair }));
const effect = shape({
  transfer: optional(shape({ planetId: planet, amounts: cargo })),
  debris: optional(pair),
  charge: optional(natural),
  lost: optional(counts),
  delay: optional(natural),
  arrival: optional(natural),
});

// Adding a report kind or payload field requires an explicit validation rule here.
type Payloads = {
  [K in ReportKind]: Record<
    Exclude<keyof Extract<Report, { kind: K }>, 'id' | 'time' | 'kind'>,
    Check
  >;
};
const fields: Payloads = {
  buildComplete: { planetId: planet, building: text, level: positive },
  researchComplete: { research: text, level: positive },
  collected: { target, cargo, ships: counts },
  licenceArrived: { research: text, level: positive, house: text },
  houseFounded: { house: text },
  unitsBuilt: { planetId: planet, unit: text, count: positive },
  fleetArrived: { mission, target, ships: counts, cargo },
  fleetReturned: { mission, planetId: planet, ships: counts, cargo },
  systemSurveyed: { system: positive },
  warWreck: { target, debris: pair },
  probeReport: {
    intel: shape({
      time: natural,
      target,
      detail: integer,
      stock: nullable(cargo),
      ships: nullable(counts),
      defences: nullable(counts),
      research: nullable(natural),
      level: optional(nullable(natural)),
    }),
  },
  battle: {
    stationed: optional(flag),
    interception: optional(shape({ house: text, fleetId: text, taken: flag, returning: flag })),
    strikeBy: optional(text),
    hostileId: optional(text),
    bondedBy: optional(text),
    location: target,
    planetId: nullable(planet),
    attacker: side,
    defender: side,
    outcome: oneOf('attacker', 'defender', 'draw'),
    rounds: natural,
    loot: cargo,
    debris: pair,
    rebuilt: counts,
    baseDestroyed: flag,
    collateral: optional(shape({ building: text, level: natural })),
  },
  raidWarning: {
    hostileId: text,
    planetId: planet,
    arriveAt: natural,
    ships: nullable(counts),
    band: optional(nullable(oneOf('small', 'medium', 'large'))),
    size: optional(nullable(natural)),
    types: optional(nullable(list(text))),
    house: optional(nullable(text)),
    sighting: optional(flag),
  },
  solarFlare: {
    planetId: planet,
    until: natural,
    sheltered: flag,
    arrayLevel: natural,
    levelLost: flag,
    solarPercent: natural,
  },
  raidCalledOff: { planetId: planet, hostileId: optional(text), strikeBy: optional(text) },
  salvaged: { target, collected: pair },
  salvageSighted: { planetId: planet, salvagers: natural, arriveAt: natural },
  wreckStripped: { planetId: planet, target, taken: pair },
  fleetSighting: { house: text, planetId: planet, observedAt: natural, value: natural },
  collectionManifest: {
    period: natural,
    pickupAt: natural,
    lines,
    notes: optional(natural),
    short: optional(pair),
  },
  saleWarning: { house: text, at: natural },
  saleCancelled: {},
  decisionOffered: {
    decisionId: text,
    event: text,
    planetId: nullable(planet),
    target: nullable(target),
    deadline: natural,
    amount: natural,
  },
  decisionMade: {
    event: text,
    choice: text,
    planetId: nullable(planet),
    decisionId: optional(text),
    target: optional(nullable(target)),
    amount: optional(natural),
    deadline: optional(natural),
    automatic: optional(flag),
    fleetId: optional(nullable(text)),
    effect: optional(effect),
  },
  campaignEnded: {
    ending: oneOf('independent', 'forcedSale', 'charterWorldLost', 'returned'),
    house: nullable(text),
    shipment: optional(shape({ metal: natural, crystal: natural, notes: natural, treaty: flag })),
  },
  exportSold: {
    buyer: oneOf('lambda', 'independent'),
    sold: cargo,
    proceeds: natural,
    lot: flag,
    freightFee: optional(natural),
    settlement: shape({
      quench: natural,
      vale: natural,
      passage: natural,
      net: integer,
      quoted: integer,
    }),
  },
  collectionReceipt: {
    period: natural,
    lines,
    royaltyValue: natural,
    loanValue: natural,
    principal: natural,
    carried: natural,
    arrears: natural,
  },
  colonyFounded: { planetId: planet, find: cargo, landed: cargo, cargo },
  coloniseFailed: { target, reason: oneOf('occupied', 'colonyLimit') },
  convoyArrived: {
    planetId: planet,
    leaveAt: natural,
    offers: natural,
    wreckChart: optional(flag),
    convoy: text,
  },
  contractOffered: { contract },
  contractFulfilled: { contract },
  contractMissed: { target },
  mercenariesLeft: { planetId: planet, ships: counts },
  routeEnded: {
    origin: planet,
    destination: planet,
    reason: oneOf('ended', 'destinationLost', 'originLost'),
    trips: natural,
    delivered: cargo,
    fuelBurned: natural,
  },
  conquestScouts: { hostileId: text, house: text, planetId: planet, arriveAt: natural },
  conquestUltimatum: { hostileId: text, house: text, planetId: planet, tribute: cargo },
  conquestLaunched: {
    lastStand: optional(flag),
    recovery: optional(flag),
    hostileId: text,
    house: text,
    planetId: planet,
    arriveAt: natural,
    tribute: cargo,
  },
  conquestStoodDown: {
    house: text,
    planetId: planet,
    reason: oneOf('defended', 'tribute', 'withdrawn'),
  },
  planetOccupied: { house: text, planetId: planet },
  planetRetaken: { planetId: planet },
  colonyCaptured: {
    house: text,
    planetId: planet,
    level: natural,
    goal: optional(nullable(natural)),
  },
  houseWarEnded: { exile: optional(flag), house: text, taken: natural },
  letter: {
    sender: text,
    letter: text,
    planetId: nullable(planet),
    target: nullable(target),
    period: nullable(natural),
    figure: optional(nullable(integer)),
    extra: optional(nullable(text)),
    figure2: optional(nullable(integer)),
  },
};

const checks = new Map(Object.entries(fields).map(([kind, rules]) => [kind, shape(rules)]));
export function validReport(value: unknown, now: number): value is Report {
  return (
    object(value) &&
    text(value.id) &&
    /^r[0-9]+$/.test(value.id) &&
    natural(value.time) &&
    value.time <= now &&
    text(value.kind) &&
    checks.get(value.kind)?.(value) === true
  );
}
