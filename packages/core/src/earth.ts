import type { Content } from '@slow-matter/content';
import { settleNotes } from './account';
import { cloneState } from './clone';
import { recompute, resourcesAt, settle } from './economy';
import { fail, type CommandResult } from './errors';
import { schedule, unschedule } from './events';
import { sendLetter } from './letters';
import { finishReturn } from './passage';
import type { GameState, Planet } from './state';
import { valueOf } from './units';
const hour = 3600;

export function ownsFlagship(s: GameState) {
  return (
    !!s.campaign.earth ||
    Object.values(s.planets).some((p) => !p.occupation && p.ships.flagship) ||
    Object.values(s.fleets).some((f) => f.ships.flagship)
  );
}
export type EarthCommand =
  | {
      type: 'launchEarth';
      planetId: string;
      kind: 'trade' | 'return';
      bulk: boolean;
      metal: number;
      crystal: number;
      confirmed: boolean;
    }
  | { type: 'rescueCrew'; via: 'flagship' | 'assay' };
export function earthQuote(
  s: GameState,
  p: Planet,
  bulk: boolean,
  metal: number,
  crystal: number,
  c: Content,
) {
  const r = c.notes.earth;
  const drive = c.shipsById.flagship;
  const hold = (drive?.cargo ?? 0) + (bulk ? (c.shipsById.bulkCarrier?.cargo ?? 0) : 0);
  const fuel = bulk ? r.bulkFuel : r.fuel;
  const stock = resourcesAt(p, s.time);
  const arrival = s.time + r.oneWayHours * hour;
  const back = arrival + r.oneWayHours * hour;
  const valid =
    [metal, crystal].every((n) => Number.isSafeInteger(n) && n >= 0) && metal + crystal <= hold;
  const notes = valid
    ? Math.floor((valueOf({ metal, crystal, fuel: 0 }, c) * r.tradePercent) / 100)
    : 0;
  const ready =
    !!drive?.crossing &&
    !s.campaign.earth &&
    s.charter.standing === 'broken' &&
    !p.occupation &&
    !!p.ships.flagship &&
    (!bulk || !!(s.campaign.houseName && p.ships.bulkCarrier)) &&
    valid &&
    stock.metal >= metal &&
    stock.crystal >= crystal &&
    stock.fuel >= fuel;
  return { hold, fuel, arrival, back, notes, ready };
}
export function rescueQuote(s: GameState, c: Content) {
  const p = Object.values(s.planets).find((p) => p.ships.flagship && !p.occupation);
  const r = c.notes.earth;
  const arrival = s.time + r.rescueHours * hour;
  const fuel = r.fuel;
  const call = s.campaign.rescue;
  const possible = call?.status === 'distress' && arrival <= call.deadline;
  return {
    origin: p?.id,
    arrival,
    fuel,
    flagship: !!(possible && p && !s.campaign.earth && resourcesAt(p, s.time).fuel >= fuel),
    assay: possible && (s.account.reserved ?? 0) >= c.notes.founding.passageReserve,
  };
}
function passage(s: GameState, c: Content) {
  const reserve = c.notes.founding.passageReserve;
  s.account.reserved = (s.account.reserved ?? 0) - reserve;
  settleNotes(s, c, {
    kind: 'rescue',
    notes: 0,
    order: s.campaign.houseName ?? '',
    party: 'assay',
  });
}
export function earthCommand(state: GameState, cmd: EarthCommand, c: Content): CommandResult {
  const s = cloneState(state);
  const r = c.notes.earth;
  if (cmd.type === 'rescueCrew') {
    const call = s.campaign.rescue;
    const q = rescueQuote(s, c);
    if (
      !call ||
      call.status !== 'distress' ||
      !['assay', 'flagship'].includes(cmd.via) ||
      !q[cmd.via]
    )
      return fail('rescueUnavailable');
    call.status = cmd.via;
    call.arrive = q.arrival;
    unschedule(s, (e) => e.kind === 'rescueDeadline');
    if (cmd.via === 'assay') {
      passage(s, c);
      schedule(s, { kind: 'passageArrive', time: q.arrival });
      return { ok: true, state: s };
    }
    const p = q.origin ? s.planets[q.origin] : undefined;
    if (!p) return fail('noDrive');
    s.campaign.earth = {
      id: 'e' + String(s.nextId++),
      kind: 'rescue',
      origin: p.id,
      bulk: false,
      depart: s.time,
      arrival: q.arrival,
      back: q.arrival + 2 * r.oneWayHours * hour,
      metal: 0,
      crystal: 0,
      fuel: q.fuel,
      notes: 0,
      phase: 'outbound',
    };
  } else {
    const p = s.planets[cmd.planetId];
    if (!p) return fail('unknownPlanet');
    if (!cmd.confirmed) return fail(cmd.kind === 'trade' ? 'earthUnavailable' : 'confirmDeparture');
    const { bulk, metal, crystal, kind } = cmd;
    const q = earthQuote(s, p, bulk, metal, crystal, c);
    if (
      typeof bulk !== 'boolean' ||
      !q.ready ||
      !['trade', 'return'].includes(kind) ||
      (kind === 'trade'
        ? metal + crystal === 0
        : !!(metal + crystal || bulk || s.campaign.rescue?.status === 'distress'))
    )
      return fail('earthUnavailable');
    s.campaign.earth = {
      id: 'e' + String(s.nextId++),
      kind,
      origin: p.id,
      bulk,
      depart: s.time,
      arrival: q.arrival,
      back: kind === 'return' ? q.arrival : q.back,
      metal,
      crystal,
      fuel: q.fuel,
      notes: q.notes,
      phase: 'outbound',
    };
  }
  const trip = s.campaign.earth;
  const origin = s.planets[trip.origin] as Planet;
  settle(origin, s.time);
  origin.stocks.metal.amount -= trip.metal;
  origin.stocks.crystal.amount -= trip.crystal;
  origin.stocks.fuel.amount -= trip.fuel;
  delete origin.ships.flagship;
  if (trip.bulk) delete origin.ships.bulkCarrier;
  recompute(s, origin, c);
  schedule(s, { kind: 'earthArrive', time: trip.arrival });
  return { ok: true, state: s };
}
function safe(s: GameState, c: Content) {
  const call = s.campaign.rescue;
  if (!call || !['assay', 'flagship'].includes(call.status)) return;
  if (call.status === 'flagship') {
    const amount = c.notes.founding.passageReserve;
    s.account.reserved = (s.account.reserved ?? 0) - amount;
    settleNotes(s, c, { kind: 'released', notes: amount, party: 'assay' });
  }
  sendLetter(s, c, 'crew', call.status === 'flagship' ? 'rescued' : 'assayRescue', {}, false);
  call.status = 'safe';
}
export function earthEvent(s: GameState, kind: string, c: Content) {
  if (s.campaign.ending && s.campaign.ending.kind !== 'independent') return;
  const camp = s.campaign;
  const f = camp.founding;
  const r = c.notes.earth;
  if (kind === 'driveInspection') {
    const test = camp.testSite;
    if (
      !test ||
      test.observed !== undefined ||
      test.inspection !== s.time ||
      s.charter.standing === 'broken'
    )
      return;
    const p = s.planets[test.planetId];
    const port = test.source ? s.houses.colonies[test.source] : undefined;
    if (port?.house !== c.houses.charterHouse || !p || p.occupation || !p.buildings.researchLab)
      return;
    test.observed = s.time;
    sendLetter(s, c, 'lambda', 'driveWitness', { planetId: p.id, figure: port.system }, false);
    return;
  }
  if (kind === 'distress') {
    if (!f || !camp.houseName || camp.rescue) return;
    unschedule(s, (e) => e.kind === 'crewRoyalty');
    camp.rescue = { status: 'distress', deadline: s.time + r.deadlineHours * hour };
    schedule(s, { kind: 'rescueDeadline', time: camp.rescue.deadline - r.rescueHours * hour });
    sendLetter(s, c, 'crew', 'distress', { target: f.site, figure: r.deadlineHours }, false);
    return;
  }
  if (kind === 'rescueDeadline') {
    const call = camp.rescue;
    if (!call || call.status !== 'distress') return;
    // At the last safe departure, the registered guarantee authorizes the clerk to act.
    passage(s, c);
    call.status = 'assay';
    call.arrive = call.deadline;
    sendLetter(s, c, 'assay', 'passageCalled', {}, false);
    schedule(s, { kind: 'passageArrive', time: call.deadline });
    return;
  }
  if (kind === 'passageArrive') {
    safe(s, c);
    return;
  }
  const trip = camp.earth;
  if (!trip) return;
  if (kind === 'earthArrive' && trip.phase === 'outbound' && s.time === trip.arrival) {
    if (trip.kind === 'return') {
      delete camp.earth;
      finishReturn(s, true);
      return;
    }
    if (trip.kind === 'rescue') safe(s, c);
    else {
      settleNotes(
        s,
        c,
        {
          kind: 'earth',
          order: trip.id,
          notes: trip.notes,
          sold: { metal: trip.metal, crystal: trip.crystal },
        },
        true,
      );
      sendLetter(s, c, 'assay', 'earthSale', { figure: trip.notes }, false);
      const orrel = s.houses.houses.orrel;
      if (
        orrel &&
        orrel.war?.finalOutcome !== 'exiled' &&
        !orrel.war?.ended &&
        !camp.milestones.includes('earth:orrel')
      ) {
        camp.milestones.push('earth:orrel');
        sendLetter(s, c, 'orrel', 'bypass', {}, false);
      }
    }
    trip.phase = 'returning';
    schedule(s, { kind: 'earthReturn', time: trip.back });
    return;
  }
  if (kind === 'earthReturn' && trip.phase !== 'outbound' && trip.back === s.time) {
    const origin = s.planets[trip.origin];
    const p =
      origin && !origin.occupation ? origin : Object.values(s.planets).find((x) => !x.occupation);
    if (!p) {
      trip.phase = 'waiting';
      trip.back += hour;
      schedule(s, { kind: 'earthReturn', time: trip.back });
      return;
    }
    p.ships.flagship = 1;
    if (trip.bulk) p.ships.bulkCarrier = 1;
    delete camp.earth;
    sendLetter(s, c, 'kit', 'earthHome', { planetId: p.id }, false);
  }
}
