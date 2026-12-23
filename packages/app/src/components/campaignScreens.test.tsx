import { describe, expect, it, vi } from 'vitest';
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
import { content, t } from '../i18n';
import { useGame } from '../game/hooks';
import { markSeen, useUnread } from '../game/unread';
import { StoreContext } from '../game/storeContext';
import { GameStore } from '../game/gameStore';
import { MemoryStorage, StorageSaveStore } from '../game/saveStore';
import { Fleet } from '../screens/Fleet';
import { Inbox } from '../screens/Inbox';
import { NewGame } from '../screens/NewGame';
import { Overview } from '../screens/Overview';
import { Settings } from '../screens/Settings';
import { System } from '../screens/System';
import { Trade } from '../screens/Trade';
import { FoundingPanel } from './FoundingPanel';
import { Intro } from './Intro';
import { CharterPanel } from './CharterPanel';
import { CollectionAim } from './CollectionAim';
import { ScoresPanel } from './ScoresPanel';
import { Attention } from './Attention';
import { Decisions } from './Decisions';
import { DefenceStatus } from './DefenceStatus';
import { EmpireTable } from './EmpireTable';
import { dispatchFor, needsDispatch, isUrgent } from './dispatch';
import { ReportList } from './ReportList';
import { editablePlanetName, placeLabel, planetName, reportText } from './reportText';
import { PlanetTitle } from './RenamePlanet';
import { TradeRoutes } from './TradeRoutes';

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
function UnreadCounts() {
  const { reports, letters } = useUnread(useGame().state);
  return `${String(reports)} reports, ${String(letters)} letters`;
}

describe('campaign screens after loading from private storage', () => {
  it('introduces slow matter before signing and opens the replay with the drive ring test', () => {
    const state = newGame(22, content);
    const start = show(state, <NewGame loadError={null} onStart={vi.fn()} />);
    expect(start).toContain('150k notes');
    expect(start).toContain('10% as a royalty');
    expect(start).toMatch(/slow matter[\s\S]*slow iron[\s\S]*Sign the charter/);
    const briefing = show(state, <Intro onDone={vi.fn()} />);
    expect(briefing).toContain(t('intro.matter.title'));
    expect(briefing).toMatch(/slow matter.*slow iron.*transit drive.*fuel.*Seam/);
    expect(briefing).toContain(t('intro.skip'));
    expect(briefing).toContain(t('intro.next'));
  });

  it('pairs names with coordinates once and keeps them out of the rename field', () => {
    const s = newGame(22, content);
    const home = s.planets.p1;
    if (!home) throw new Error('Missing start world');
    expect(planetName(s, home.id)).toBe('First Light (20:5)');
    expect(editablePlanetName(home)).toBe('First Light');
    home.name = 'Base';
    expect(placeLabel(s, home)).toBe('Base (20:5)');
    expect(editablePlanetName(home)).toBe('Base');
    home.name = null;
    home.nameKey = null;
    expect(placeLabel(s, home)).toBe('Outpost 20:5');
    expect(planetName(s, 'lost')).toBe(t('planet.lost'));
  });

  it('offers Rename on the system map, planet and empire, keeping the correct world and coordinates', () => {
    const start = newGame(22, content);
    const home = start.planets.p1;
    if (!home) throw new Error('Missing start world');
    start.planets.p2 = {
      ...structuredClone(home),
      id: 'p2',
      homeworld: false,
      slot: 6,
      name: null,
      nameKey: null,
    };
    const s = run(start, { type: 'renamePlanet', planetId: 'p2', name: 'Port Meridian' });
    const empire = show(s, <EmpireTable />);
    expect(empire).toContain('aria-label="Rename First Light (20:5)"');
    expect(empire).toContain('aria-label="Rename Port Meridian (20:6)"');
    expect(show(s, <PlanetTitle />)).toContain('aria-label="Rename First Light (20:5)"');
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) });
    try {
      const map = show(s, <System params={new URLSearchParams()} />);
      expect(map).toContain('aria-label="Rename First Light (20:5)"');
      expect(map).toContain('Port Meridian (20:6)');
    } finally {
      vi.unstubAllGlobals();
    }
    const reset = run(s, { type: 'renamePlanet', planetId: 'p2', name: null });
    expect(planetName(reset, 'p2')).toBe('Outpost 20:6');
    if (!reset.planets.p2) throw new Error('Missing second planet');
    reset.planets.p2.occupation = { house: 'vale', since: 0, original: {}, lost: {} };
    expect(show(reset, <EmpireTable />)).not.toContain('Rename Outpost 20:6');
  });

  it('offers editing for a flying route, including when its last available ship is away', () => {
    let s = newGame(22, content);
    const home = s.planets.p1;
    if (!home) throw new Error('Missing start world');
    home.ships = { freighter: 1 };
    home.stocks.fuel.amount = 50000;
    s.planets.p2 = {
      ...structuredClone(home),
      homeworld: false,
      id: 'p2',
      slot: 6,
      nameKey: null,
      name: 'Rock',
      ships: {},
    };
    s = run(s, {
      type: 'startRoute',
      origin: 'p1',
      destination: 'p2',
      ships: { freighter: 1 },
      carry: ['metal'],
      reserve: { metal: 0, crystal: 0, fuel: 0 },
      throttle: 100,
    });
    const fleet = Object.values(s.fleets)[0];
    if (!fleet) throw new Error('Missing route');
    expect(fleet.phase).toBe('outbound');
    const html = show(s, <TradeRoutes />);
    expect(html).toContain('First Light (20:5) → Rock (20:6)');
    expect(html).toContain('Edit route');
    expect(html).toContain('Next trip at 100% speed · Keep in storage: Metal 0');
    expect(html).toContain('End route');
    const ending = run(s, { type: 'endRoute', fleetId: fleet.id });
    expect(show(ending, <TradeRoutes />)).not.toContain('Edit route');
  });

  it('shows the starting reserve and the reversible refusal on the Charter screen', () => {
    const s = newGame(22, content);
    const html = show(s, <CharterPanel />);
    expect(html).toContain('Collection Reserve');
    expect(html).toContain('Auto · 28%');
    expect(html).toContain('Use stock and save 100%');
    expect(html).toContain('Below 50%');
    const refuse = applyCommand(s, { type: 'refusePickup', refuse: true }, content);
    if (!refuse.ok) throw new Error('Expected refusal to be available');
    const refused = show(refuse.state, <CharterPanel />);
    expect(refused).toContain('Resume payment');
    expect(refused).toContain('Payment refused');
    const launched = advance(refuse.state, 7 * 86400, content);
    const warning = show(launched, <CharterPanel />);
    expect(warning).toContain('Defend the charter world');
    expect(warning).not.toContain('In good standing');
    const fleet = launched.inbox.find((r) => r.kind === 'conquestLaunched' && r.recovery);
    if (!fleet) throw new Error('Expected a recovery fleet');
    expect(needsDispatch(fleet, launched)).toBe(true);
    expect(dispatchFor(fleet, launched)?.body).toContain('No payment will delay');
    expect(reportText(fleet, launched)).toContain('No delay fee');
  });

  it('updates Kit’s advice after an absence and dismisses it once caught up', () => {
    const s = newGame(22, content);
    const planet = s.planets.p1;
    if (!planet) throw new Error('Missing start world');
    s.time = 6 * 86400;
    s.events = s.events.filter((e) => e.kind === 'collectionPickup');
    for (const stock of Object.values(planet.stocks)) {
      delete stock.reserve;
      stock.since = s.time;
      stock.amount = 0;
    }
    const zero = { metal: 0, crystal: 0 };
    s.charter.manifest = {
      at: s.time,
      pickupAt: 7 * 86400,
      lines: [{ planetId: 'p1', royalty: { ...zero, metal: 520 }, loan: zero, loaded: zero }],
    };
    const off = run(s, { type: 'setReserve', percent: 0 });
    const alert = advance(off, s.time + 6 * 3600, content);
    const kit = alert.inbox.find((r) => r.kind === 'letter' && r.letter === 'collectionLastCall');
    if (!kit) throw new Error('Missing last call');
    expect(isUrgent(kit)).toBe(true);
    expect(needsDispatch(kit, alert)).toBe(true);
    const back = advance(alert, s.time + 13 * 3600, content);
    expect(dispatchFor(kit, back)?.title).toBe(t('dispatch.kit.collectionStock'));
    expect(needsDispatch(kit, run(back, { type: 'fillReserve' }))).toBe(false);
  });

  it('explains the first bill, points to Charter, and reflects changes on the pad', () => {
    let s = newGame(22, content);
    const home = s.planets.p1;
    if (!home) throw new Error('Missing start world');
    home.buildings.metalMine = 2;
    s.events = s.events.filter(
      (e) => e.kind === 'collectionManifest' || e.kind === 'collectionPickup',
    );
    s = run(s, { type: 'setCollectionPayment', fromNotes: true });
    s = run(s, { type: 'setCollectionPayment', fromNotes: false });
    const letters = s.inbox.filter((r) => r.kind === 'letter' && r.letter === 'firstCollection');
    expect(letters).toHaveLength(1);
    const kit = letters[0];
    if (!kit) throw new Error('Missing Kit briefing');
    expect(needsDispatch(kit, s)).toBe(true);
    const briefing = dispatchFor(kit, s);
    expect(briefing?.from).toBe('Kit');
    expect(briefing?.body).toContain('landing pad');
    const before = show(s, <CollectionAim />);
    expect(before).toContain('href="#home?section=charter"');
    expect(before).toContain('View collection');
    expect(before).toContain('manifest');
    expect(show(s, <CharterPanel />)).toContain('id="charter"');
    const packed = advance(s, 6 * 86400, content);
    expect(needsDispatch(kit, packed)).toBe(false);
    expect(show(packed, <CollectionAim />)).toContain('All set for pickup');
    const pad = packed.planets.p1?.pad;
    if (!pad || pad.metal < 12) throw new Error('Missing packed metal');
    pad.metal -= 12;
    expect(show(packed, <CollectionAim />)).toContain('Load 12 metal');
    expect(show(packed, <CharterPanel />)).toContain('Load from stock');
    const full = run(packed, { type: 'makeUpDelivery', planetId: 'p1' });
    expect(show(full, <CollectionAim />)).toContain('All set for pickup');
  });

  it('shows Kit’s emergency advice only while the local power shortage lasts', () => {
    const s = newGame(22, content);
    const home = s.planets.p1;
    if (!home) throw new Error('Missing start world');
    home.buildings.researchLab = 1;
    const active = run(s, { type: 'queueResearch', planetId: 'p1', research: 'energySystems' });
    const kit = active.inbox.find((r) => r.kind === 'letter' && r.letter === 'emergencyPower');
    if (!kit || !active.planets.p1) throw new Error('Missing emergency briefing');
    expect(needsDispatch(kit, active)).toBe(true);
    const briefing = dispatchFor(kit, active);
    expect(briefing?.from).toBe('Kit');
    expect(briefing?.body).toContain('emergency power');
    active.planets.p1.buildings.solarArray = 1;
    expect(needsDispatch(kit, active)).toBe(false);
  });

  it('flies a survey straight to the star and back, then tracks the revealed yard on a reading', () => {
    const state = newGame(5, content);
    const home = state.planets.p1;
    const yard = Object.values(state.pirates.bases).find((b) => b.slot === 1);
    if (!home || !yard) throw new Error('Expected a homeworld and a yard in the first orbit');
    home.ships.probe = 1;
    const order = {
      type: 'sendFleet',
      origin: home.id,
      mission: 'probe',
      target: { system: yard.system, slot: 1 },
      ships: { probe: 1 },
      cargo: { metal: 0, crystal: 0, fuel: 0 },
      throttle: 100,
    } as const;
    const sent = run(state, order);
    const fleet = Object.values(sent.fleets)[0];
    if (!fleet) throw new Error('Expected a probe in flight');
    const params = new URLSearchParams({ system: String(yard.system) });
    const flight = (s: GameState) =>
      show(s, <System params={params} />).match(/<g class="flights">(.*?)<\/svg>/s)?.[1];
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
    const clock = vi.spyOn(performance, 'now').mockReturnValue(0);
    try {
      const outbound = advance(sent, Math.floor(fleet.arriveAt / 2), content);
      const path = flight(outbound);
      expect(path).toContain('500.0,225.0" class="trajectory"');
      const marker = path?.match(/translate\(([\d.]+) ([\d.]+)\) rotate\(([-\d.]+)\)/);
      if (!marker) throw new Error('Expected the survey marker');
      const bearing = Math.atan2(225 - Number(marker[2]), 500 - Number(marker[1]));
      expect(Number(marker[3])).toBeCloseTo((bearing * 180) / Math.PI, 0);
      clock.mockReturnValue(10000); // A quarter turn of the first orbit.
      expect(flight(outbound)).toBe(path);
      const arrived = advance(outbound, fleet.arriveAt, content);
      expect(arrived.discovered).toContain(yard.system);
      expect(flight(arrived)).toContain('translate(500.0 225.0)');
      delete fleet.survey; // An older save with the same probe still outbound.
      expect(flight(sent)).toContain('500.0,225.0" class="trajectory"');
      const reading = run(advance(arrived, fleet.arriveAt * 2, content), order);
      const atYard = flight(reading);
      expect(atYard).not.toContain('500.0,225.0" class="trajectory"');
      clock.mockReturnValue(20000);
      expect(flight(reading)).not.toBe(atYard);
    } finally {
      clock.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it('previews the glossary in Settings and expands to every term in content order', () => {
    const state = newGame(5, content);
    const html = show(state, <Settings onIntro={vi.fn()} />);
    const names = content.glossary.terms.map((id) => t(`term.${id}.name`));
    expect(html).toContain(
      `<details><summary><h3>Glossary<span>${names.slice(0, 3).join(' · ')}</span>`,
    );
    const entries = html.match(/<dl class="terms">(.*?)<\/dl>/s)?.[1] ?? '';
    expect([...entries.matchAll(/<dt>(.*?)<\/dt>/g)].map((m) => m[1])).toEqual(names);
    expect(show(state, <Inbox />)).not.toMatch(/>Terms<|>Glossary<|>Build<|Build history/);
  });

  it('keeps completions in newest-first history without unread marks or Home reports', () => {
    const state = newGame(5, content);
    state.inbox = [
      { kind: 'buildComplete', id: 'r2', time: 0, planetId: 'p1', building: 'metalMine', level: 2 },
      { kind: 'researchComplete', id: 'r3', time: 0, research: 'energySystems', level: 3 },
      { kind: 'unitsBuilt', id: 'r4', time: 0, planetId: 'p1', unit: 'probe', count: 4 },
    ];
    expect(show(state, <UnreadCounts />)).toBe('0 reports, 0 letters');
    const settings = show(state, <Settings onIntro={vi.fn()} />);
    expect(settings).toMatch(
      /Build history.*4 Survey Probes completed.*Energy Systems level 3 complete.*Metal Mine level 2 complete/s,
    );
    expect(settings).not.toContain('class="unread"');
    expect(show(state, <Inbox />)).toContain(t('inbox.emptyFilter'));
    expect(show(state, <Overview go={vi.fn()} />)).not.toContain(t('overview.allReports'));

    state.inbox.unshift({ kind: 'systemSurveyed', id: 'r1', time: 0, system: 7 });
    state.inbox.push({
      kind: 'letter',
      id: 'r5',
      time: 0,
      sender: 'founder',
      letter: 'firstRun',
      planetId: null,
      target: null,
      period: null,
    });
    expect(show(state, <UnreadCounts />)).toBe('1 reports, 1 letters');
    for (const screen of [<Inbox />, <Overview go={vi.fn()} />]) {
      const html = show(state, screen);
      expect(html).toContain('System 7 surveyed.');
      expect(html).not.toMatch(/level [23] complete|Survey Probes completed/);
    }
  });

  it('does not advance the Inbox read marker for later builds', () => {
    const state = newGame(5, content);
    state.inbox = [
      { kind: 'systemSurveyed', id: 'r10', time: 0, system: 7 },
      {
        kind: 'buildComplete',
        id: 'r11',
        time: 0,
        planetId: 'p1',
        building: 'solarArray',
        level: 2,
      },
    ];
    const storage = new MemoryStorage();
    vi.stubGlobal('localStorage', storage);
    try {
      markSeen(state, 'reports');
      expect(storage.getItem('slow-matter.inboxSeen')).toBe(
        JSON.stringify({ seed: state.seed, reports: 10, letters: 0 }),
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('links the harbour notice and the purchased chart to the right salvage orders', () => {
    const state = supply(10000);
    state.events = [
      { kind: 'seamEvent', time: 0, seq: state.nextEventSeq++ },
      { kind: 'convoyArrive', time: 30 * 3600, seq: state.nextEventSeq++ },
    ];
    const war = {
      ...content,
      events: {
        ...content.events,
        weights: { warClosesRoute: 1 },
        remoteWreckDays: { num: 10, den: 1 },
      },
    };
    const notice = advance(state, 0, war);
    const local = notice.inbox.find((r) => r.kind === 'decisionOffered');
    if (!local?.target) throw new Error('Missing wreck');
    const mission = (c: { system: number; slot: number }) =>
      `#fleet?mission=salvage&amp;system=${String(c.system)}&amp;slot=${String(c.slot)}`;
    expect(show(notice, <Decisions />)).toContain(mission(local.target));
    const visit = advance(notice, 30 * 3600, war);
    const offer = visit.traders.convoy?.offers.find((o) => o.kind === 'wreckChart');
    if (!offer) throw new Error('Missing chart');
    const html = show(visit, <Trade />);
    expect(html).toContain('Buy chart for');
    expect(html).not.toContain(mission(offer.wreck.target));
    const paid = run(visit, { type: 'acceptOffer', offerId: offer.id, amount: 0, inNotes: true });
    const reports = show(paid, <ReportList reports={paid.inbox} />);
    expect(reports).toContain(mission(local.target));
    expect(reports).toContain(mission(offer.wreck.target));
    expect(show(paid, <Trade />)).not.toContain('Buy chart for');
    const params = new URLSearchParams({
      mission: 'salvage',
      system: String(offer.wreck.target.system),
      slot: String(offer.wreck.target.slot),
    });
    expect(show(paid, <Fleet params={params} />)).toContain('Wreck field');
  });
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

describe('research and site guidance', () => {
  it('reveals only the unlocked Breaker estimates on Home and in the Shipyard', () => {
    const state = newGame(5, content);
    state.time = 20 * 86400;
    state.events = [];
    const p = state.planets.p1;
    if (!p) throw new Error('Missing start world');
    p.stocks.metal.amount = 100000;
    const render = (level: number) => {
      state.research.levels.fortification = level;
      return show(
        state,
        <>
          <EmpireTable />
          <DefenceStatus />
        </>,
      );
    };
    expect(render(0)).not.toMatch(/Stock exposure|Deterrence |Deters raids at/);
    const stock = render(1);
    expect(stock.match(/Stock exposure high/g)).toHaveLength(2);
    expect(stock).not.toMatch(/Deterrence |Deters raids at/);
    expect(render(2).match(/Deterrence low/g)).toHaveLength(2);
    const estimate = render(4);
    expect(estimate).toContain('Stock exposure ≈100%');
    expect(estimate).toContain('Deterrence ≈0%');
    expect(estimate).not.toContain('Deters raids at');
    expect(render(6)).toContain('Deters raids at');
  });

  it.each(['pumpingMine', 'exposedVein'])(
    'gives Kit the %s dispatch and keeps the story free of odds',
    (event) => {
      const report = dispatchFor(
        {
          id: 'r10',
          time: 0,
          kind: 'decisionOffered',
          event,
          decisionId: 'd9',
          planetId: null,
          target: { system: 14, slot: 2 },
          deadline: 21600,
          amount: 0,
        },
        newGame(1, content),
      );
      expect(report?.from).toBe('Kit');
      expect(report?.body).toContain(event === 'pumpingMine' ? 'shift book' : 'old camp');
      expect(report?.body).not.toMatch(/%|[0-9]/);
    },
  );
});
