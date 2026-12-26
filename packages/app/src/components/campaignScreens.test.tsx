import { lessonFor } from './kitLessons';
import { ResourceBar } from './ResourceBar';
import { KitGuide } from './KitGuide';
import { collectionForecast, collectionTransport } from '@slow-matter/core';
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactNode } from 'react';
import {
  CHOICES,
  resourcesAt,
  newGame,
  advance,
  applyCommand,
  encodeSave,
  guaranteePlan,
  routeFuelPerHour,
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
import { Planet } from '../screens/Planet';
import { Shipyard } from '../screens/Shipyard';
import { Research } from '../screens/Research';
import { Settings } from '../screens/Settings';
import { System } from '../screens/System';
import { Trade } from '../screens/Trade';
import { FoundingPanel } from './FoundingPanel';
import { Intro } from './Intro';
import { Leads } from './StoryLists';
import { AccountSheet } from './AccountSheet';
import { CharterPanel } from './CharterPanel';
import { CollectionAim } from './CollectionAim';
import { ScoresPanel } from './ScoresPanel';
import { Attention } from './Attention';
import { Decisions } from './Decisions';
import { DefenceStatus } from './DefenceStatus';
import { EmpireTable } from './EmpireTable';
import { dispatchFor, needsDispatch, isUrgent } from './dispatch';
import { ReportList } from './ReportList';
import { IncomingList } from './HostileBanner';
import { editablePlanetName, placeLabel, planetName, reportText } from './reportText';
import { PlanetTitle } from './RenamePlanet';
import { TradeRoutes } from './TradeRoutes';
import { CargoArea, DeliveryRoom } from './CargoArea';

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
  it('keeps Mara’s eleven fares separate from one personal fare and the freight fee', () => {
    const s = newGame(22, content);
    expect(show(s, <Leads />)).not.toContain('25,700');
    s.campaign.milestones.push('lead:mara:meeting');
    const leads = show(s, <Leads />);
    expect(leads).toContain('25,700');
    expect(leads).toContain('27,500');
    expect(leads).toContain('18,000');
    expect(leads).toContain('lot=18');
    expect(show(s, <Fleet params={new URLSearchParams('mission=export&lot=18')} />)).toContain(
      '18,000',
    );
    expect(show(s, <CharterPanel />)).not.toContain(t('fare.request'));
    s.charter.arrears.loan.metal = s.charter.principal;
    s.account.notes = s.charter.principal;
    const paid = run(s, { type: 'payArrearsNotes' });
    const panel = show(paid, <CharterPanel />);
    expect(panel).toContain(t('fare.request'));
    expect(panel).toContain(t('fare.receipt'));
    const end = run(paid, { type: 'returnToEarth', confirmed: true });
    const result = show(end, <Overview go={vi.fn()} />);
    expect(result).toContain(t('fare.redeemed'));
    expect(result).not.toContain(t('fare.request'));
  });

  it('groups the opening choices and requires a mark before signing the charter', () => {
    const state = newGame(22, content);
    const start = show(state, <NewGame loadError={null} onStart={vi.fn()} />);
    expect(start.match(/<fieldset class="panel">/g)).toHaveLength(4);
    for (const key of ['newGame.difficulty', 'kit.level', 'newGame.speed', 'newGame.charterTitle'])
      expect(start).toContain(`<legend>${t(key)}</legend>`);
    expect(start).toContain('150,000 Assay notes');
    expect(start).toContain('147,000');
    expect(start).toContain('3,000');
    const ledger = show(state, <AccountSheet />);
    expect(ledger).toContain(t('notes.receipt.advance'));
    expect(ledger).toContain(t('notes.advanceHint'));
    expect(start).toContain('10% of the value of newly mined metal and crystal as a royalty');
    expect(start).toMatch(/slow matter[\s\S]*slow iron[\s\S]*Sign the charter/);
    expect(start).toContain(`<details><summary>${t('newGame.terms')}</summary>`);
    expect(start).toContain(t('fare.clause'));
    expect(start).toContain(t('newGame.mark'));
    expect(start).toContain(t('newGame.draw'));
    expect(start).toMatch(/<button[^>]+disabled[^>]*>Sign the charter/);
  });

  it('opens the briefing in the lab and connects the workshop to the Metal Mine', () => {
    const state = newGame(22, content);
    const briefing = show(state, <Intro onDone={vi.fn()} />);
    expect(briefing).toContain(t('intro.matter.title'));
    expect(briefing).toContain('foundryLab.jpg');
    expect(briefing).toContain('The slow state');
    expect(briefing).toMatch(/slow matter.*slow iron.*transit drive.*fuel.*Seam/);
    expect(t('intro.landing.body')).toContain(t('building.metalMine.name'));
    expect(t('letter.log.mara.scales')).toContain('workshop recorder');
    expect(t('intro.chart.body')).not.toContain('Flagship');
    expect(briefing).toContain(t('intro.skip'));
    expect(briefing).toContain(t('intro.next'));
  });

  it('keeps the Earth drive explanation in Research once the design is complete', () => {
    const s = newGame(20, content);
    s.research.levels.keelCutting = 8;
    expect(show(s, <Research />)).not.toContain('two complete sets');
    s.research.levels.keelCutting = 9;
    expect(show(s, <Research />)).toContain(t('research.keelCutting.crossing'));
  });
  it.each(Object.keys(CHOICES))('renders the %s alternatives and default after reload', (event) => {
    const s = newGame(20, content);
    s.decisions.d9 = {
      id: 'd9',
      event,
      planetId: 'p1',
      target: { system: 14, slot: 2 },
      fleetId: null,
      amount: 200,
      offeredAt: 0,
      deadline: 21600,
      chosen: null,
    };
    const screen = show(s, <Decisions />);
    expect(screen).toContain('id="decision-d9"');
    expect(screen).toContain('Without a reply');
    expect(screen.match(/aria-pressed=/g)).toHaveLength(CHOICES[event]?.length ?? 0);
    if (event === 'distressCall') {
      expect(screen).toContain(t('error.missionNeedsSalvager'));
      expect(screen.match(/disabled=""/g)).toHaveLength(1);
    }
    if (event === 'flare') {
      s.decisions.d9.chosen = 'workThrough';
      const committed = show(s, <Decisions />);
      expect(committed).toContain('Decision recorded');
      expect(committed).not.toContain('<button');
    }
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

  it('shows the yard allowance and the projected loss before a manual delivery', () => {
    const s = newGame(22, content);
    const p = s.planets.p1;
    if (!p) throw new Error('Missing start world');
    p.buildings.shipyard = 2;
    p.stocks.metal.amount = 0;
    const cargo = { metal: 50_000, crystal: 0, fuel: 0 };
    const output = show(
      s,
      <>
        <CargoArea />
        <DeliveryRoom planet={p} cargo={cargo} />
      </>,
    );
    expect(output).toContain('Shipyard level 2');
    expect(output).toContain('30,000');
    expect(output).toContain('15,000 above the limit of 35,000');
    expect(output).toContain('loss of 1,250');
    p.stocks.metal.amount = 50_000;
    s.events.push({
      kind: 'cargoLoss',
      planetId: p.id,
      resource: 'metal',
      time: 12 * 3600,
      seq: s.nextEventSeq++,
    });
    s.events.sort((a, b) => a.time - b.time || a.seq - b.seq);
    expect(show(s, <CargoArea />)).toContain('avoid losing 1,250');
  });

  function flyingRoute() {
    const s = newGame(22, content);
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
    return run(s, {
      type: 'startRoute',
      origin: 'p1',
      destination: 'p2',
      ships: { freighter: 1 },
      carry: ['metal'],
      reserve: { metal: 0, crystal: 0, fuel: 0 },
      throttle: 100,
    });
  }

  it('shows net hourly fuel beside pickup, keeping the average separate from the stock', () => {
    const s = run(flyingRoute(), { type: 'setCollectionPayment', fromNotes: false });
    const p = s.planets.p1;
    if (!p) throw new Error('Missing start world');
    const burn = routeFuelPerHour(s, p.id, content);
    expect(burn).toBeGreaterThan(0);
    p.stocks.fuel.amount = 100;
    p.stocks.fuel.ratePerHour = burn + 277;
    p.stocks.crystal.amount = 92821;
    const bar = show(s, <ResourceBar />);
    expect(bar).toContain('92.8k');
    expect(bar).toContain('Pickup 28%');
    expect(bar).toContain('≈+277/h');
    expect(bar).toContain(`−${String(burn)}/h`);
    p.stocks.fuel.ratePerHour = burn - 1;
    expect(show(s, <ResourceBar />)).toContain('≈−1/h');
    const stopped = run(s, { type: 'endRoute', fleetId: Object.keys(s.fleets)[0] ?? '' });
    expect(show(stopped, <ResourceBar />)).not.toContain('route-fuel');
  });

  it('offers editing for a flying route, including when its last available ship is away', () => {
    const s = flyingRoute();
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

  it('links each qualifying letter to its own open offer, never to an answered job', () => {
    const broken = run(newGame(20, content), {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'export',
      buyer: 'independent',
      breakCharter: true,
      target: { system: 1, slot: 1 },
      ships: { courier: 1 },
      throttle: 100,
      cargo: { metal: 1000, crystal: 0, fuel: 0 },
    });
    const s = advance(broken, content.houses.pacts.courierHours * 3600, content);
    const jobs = s.inbox.filter((r) => r.kind === 'letter' && r.letter === 'pact.job');
    const html = show(s, <ReportList reports={jobs} />);
    const home = show(s, <Overview go={() => undefined} />);
    for (const house of ['orrel', 'quench', 'vale']) {
      expect(html).toContain(`href="#home?offer=${house}"`);
      expect(home).toContain(`id="offer-${house}"`);
    }
    expect(html.match(/Accept this job/g)).toHaveLength(3);
    const accepted = run(s, { type: 'answerPact', house: 'orrel', accept: true });
    const updated = show(accepted, <ReportList reports={jobs} />);
    expect(updated).not.toContain('#home?offer=orrel');
    expect(updated).toContain('#home?offer=vale');
    expect(
      show(
        advance(s, s.time + content.houses.pacts.answerDays * 86400, content),
        <ReportList reports={jobs} />,
      ),
    ).not.toContain('#home?offer=');
  });

  it('only offers deterrence during scouting and never for a wartime attack', () => {
    const s = newGame(22, content);
    s.hostiles.h1 = {
      id: 'h1',
      kind: 'conquest',
      house: 'quench',
      stage: 'scouts',
      demand: 'warships',
      tribute: null,
      target: 'p1',
      region: 1,
      ships: {},
      value: 0,
      combatResearch: 0,
      warnedAt: 0,
      arriveAt: 86400,
      launchStockValue: 0,
    };
    const pinned = show(s, <Inbox />);
    expect(pinned).toContain('href="#fleet"');
    expect(pinned).not.toContain('Delay fee:');
    const scouting = show(s, <IncomingList />);
    expect(scouting).toContain('Move all armed ships');
    expect(scouting).toContain('before terms are issued');
    s.hostiles.h1.demand = 'war';
    const war = show(s, <IncomingList />);
    expect(war).not.toContain('before terms are issued');
    expect(war).toContain('wartime attack');
    s.hostiles.h1.demand = 'warships';
    s.hostiles.h1.stage = 'ultimatum';
    s.hostiles.h1.tribute = { metal: 100, crystal: 0, fuel: 0 };
    const terms = show(s, <IncomingList />);
    expect(terms).not.toContain('before terms are issued');
    expect(terms).not.toContain('Move all armed ships');
    expect(terms).toContain('Moving warships now');
  });

  it('shows the starting reserve and the reversible refusal on the Charter screen', () => {
    const s = newGame(22, content);
    const html = show(s, <CharterPanel />);
    expect(html).toContain('Collection Reserve');
    expect(html).toContain('Auto · up to 28%');
    expect(html).toContain('72.25%');
    expect(html).toContain('No ore is being set aside');
    expect(html).toContain('3,000 notes available');
    expect(html).toContain('147,000');
    const ore = show(run(s, { type: 'setCollectionPayment', fromNotes: false }), <CharterPanel />);
    expect(ore).toContain('Ore only');
    expect(ore).toContain('Keep all 3,000 notes');
    expect(ore).toContain('Ore required');
    expect(ore).toContain('Use stock and save 100%');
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

  it('shows only active pickup rates and respects the display preference without touching the reserve', () => {
    const s = newGame(22, content);
    expect(show(s, <ResourceBar />)).not.toContain('pickup-rate');
    const ore = run(s, { type: 'setCollectionPayment', fromNotes: false });
    const half = run(ore, { type: 'setReserve', percent: 50 });
    const bar = () => show(half, <ResourceBar />);
    expect(bar().match(/Pickup 50%/g)).toHaveLength(2);
    const refused = run(half, { type: 'refusePickup', refuse: true });
    expect(show(refused, <ResourceBar />)).not.toContain('pickup-rate');
    const metal = half.planets.p1?.stocks.metal;
    if (!metal) throw new Error('Missing stock');
    metal.amount = metal.capacity;
    // The full depot stops free growth, but Lambda still receives new ore on the pad.
    expect(bar().match(/Pickup 50%/g)).toHaveLength(2);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => (key === 'slow-matter.hidePickupRates' ? '1' : null),
    });
    try {
      expect(bar()).not.toContain('pickup-rate');
    } finally {
      vi.unstubAllGlobals();
    }
    const reserve = half.planets.p1?.stocks.metal.reserve;
    if (!reserve) throw new Error('Missing reserve');
    expect(reserve.percent).toBe(50);
    reserve.saved = reserve.target;
    expect(bar().match(/Pickup 50%/g)).toHaveLength(1);
    expect(show(run(half, { type: 'setReserve', percent: 0 }), <ResourceBar />)).not.toContain(
      'pickup-rate',
    );
  });

  it('checks the selected port before suggesting a probe or first sale', () => {
    const s = newGame(22, content);
    const p = s.planets.p1;
    if (!p) throw new Error('Missing home');
    const visit = () => lessonFor(s, p, 4)?.text;
    expect(visit()).toContain(t('kit.needProbe'));
    p.ships.probe = 1;
    p.stocks.fuel.amount = 0;
    expect(visit()).toContain(t('error.insufficientFuel'));
    s.settings.guidance = 'high';
    s.settings.lessons.collection = 'done';
    Object.assign(p.buildings, { solarArray: 5, metalMine: 2, crystalMine: 2 });
    p.stocks.metal.amount = 400;
    expect(lessonFor(s, p, 'home')?.id).not.toBe('sale');
    p.stocks.fuel.amount = 10000;
    expect(visit()).not.toContain(t('error.insufficientFuel'));
    expect(lessonFor(s, p, 'home')?.id).toBe('sale');
    s.settings.paused = true;
    expect(lessonFor(s, p, 'home')).toBeNull();
  });

  it('distinguishes cash coverage from a deliberate delay in the first reserve lesson', () => {
    const s = newGame(22, content);
    const p = s.planets.p1;
    if (!p) throw new Error('Missing home');
    p.buildings = { ...p.buildings, metalMine: 1, crystalMine: 1, solarArray: 4 };
    expect(lessonFor(s, p, 'home')?.text).toContain('Our notes cover');
    const ore = run(s, { type: 'setCollectionPayment', fromNotes: false });
    expect(lessonFor(ore, p, 'home')?.text).toContain('Off frees ore');
    const off = run(ore, { type: 'setReserve', percent: 0 });
    expect(lessonFor(off, p, 'home')?.text).toContain('restart the reserve');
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
    expect(dispatchFor(kit, alert)?.body).toContain('switch to 100% within 6h');
    const last = advance(alert, s.time + 12 * 3600, content);
    expect(dispatchFor(kit, last)?.body).toContain(t('reserve.now'));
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
    expect(before).toContain('Notes first or Ore only before billing');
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
      expect(storage.getItem('slow-matter.inboxSeen.campaign.g1')).toBe(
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
    expect(show(notice, <Decisions />)).not.toContain(mission(local.target));
    expect(show(notice, <ReportList reports={[local]} />)).toContain(t('decisions.review'));
    const port = notice.planets.p1;
    if (!port) throw Error('no port');
    port.ships.salvager = 1;
    expect(show(notice, <Decisions />)).toContain(mission(local.target));
    const visit = advance(notice, 30 * 3600, war);
    const history = show(visit, <ReportList reports={[local]} />);
    expect(history).toContain(t('decisions.closed'));
    expect(history).not.toContain(t('decisions.review'));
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
    expect(html).toContain('150,000');
    expect(html).toContain('You came alone from Earth');
    expect(html).toContain('The fare covers you alone');
    expect(html).toContain('Publish scores');
    expect(html).not.toContain('Research queue empty');
  });
  it('renders matched pickups and both legs of a direct Earth sale from a saved campaign', () => {
    const state = newGame(9, content);
    const p = state.planets.p1;
    if (!p) throw new Error('no port');
    p.buildings.shipyard = 12;
    p.ships.flagship = 1;
    state.charter.standing = 'broken';
    state.charter.fare = 'forfeited';
    p.stocks.metal.amount = 40000;
    p.stocks.fuel.amount = 50000;
    const posted = run(state, {
      type: 'postOffer',
      planetId: p.id,
      sell: 'metal',
      amount: 1000,
      buy: 'notes',
    });
    const matched = advance(posted, 3600, content);
    expect(show(matched, <Trade />)).toContain(t('broker.accept'));
    const fleet = <Fleet params={new URLSearchParams()} />;
    expect(show(matched, fleet)).toContain(t('earth.launch'));
    const out = run(matched, {
      type: 'launchEarth',
      kind: 'trade',
      planetId: p.id,
      metal: 1000,
      crystal: 0,
      bulk: false,
      confirmed: true,
    });
    expect(show(out, fleet)).toContain(t('earth.phase.outbound'));
    const homeward = advance(out, out.campaign.earth?.arrival ?? 0, content);
    expect(show(homeward, fleet)).toContain(t('earth.phase.returning'));
  });
  it('quotes the visiting convoy’s exact swap at the port where the goods change hands', () => {
    const s = advance(
      newGame(20, content, { difficulty: 'standard', gameSpeed: 'x1' }),
      18 * 3600,
      content,
    );
    const swap = s.traders.convoy?.offers.find((o) => o.kind === 'swap');
    if (!swap) throw new Error('expected a swap');
    const screen = show(s, <Trade />);
    expect(screen).toContain('Swap now at First Light');
    expect(screen).toContain('Give 300 fuel for 600 crystal');
    expect(screen).toContain('One Courier holds 6,000');
    const before = s.planets.p1;
    const paid = run(s, { type: 'acceptOffer', offerId: swap.id, amount: 300 });
    const after = paid.planets.p1;
    if (!before || !after) throw new Error('no port');
    const old = resourcesAt(before, s.time);
    expect(resourcesAt(after, paid.time)).toEqual({
      ...old,
      fuel: old.fuel - 300,
      crystal: old.crystal + 600,
    });
    expect(paid.time).toBe(s.time);
  });

  it('requires flight fuel before signing without a special purchase', () => {
    const state = supply(10000);
    const plan = guaranteePlan(state, content);
    expect(plan?.fuelGap).toBeGreaterThan(0);
    expect(show(state, <FoundingPanel />)).toContain(t('founding.source'));
    expect(applyCommand(state, { type: 'signGuarantee' }, content)).toMatchObject({
      error: 'crewNotReady',
    });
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
    for (const node of [<FoundingPanel />, <Trade />, <Inbox />])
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
    expect(show(sent, <Inbox />)).not.toContain('#fleet?mission=deliver');
    const arrived = advance(sent, flight.arriveAt, content);
    const receipt = arrived.inbox.find((r) => r.kind === 'contractFulfilled');
    if (!receipt) throw new Error('Missing receipt');
    expect(reportText(receipt, arrived)).toContain('released your reserve');
    expect(arrived.account.reserved).toBe(0);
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

describe('Kit and the Lambda forecast', () => {
  function shortage() {
    const s = newGame(22, content);
    const p = s.planets.p1;
    if (!p) throw new Error('Missing start world');
    s.time = 6 * 86400;
    s.events = s.events.filter((e) => e.kind === 'collectionPickup');
    for (const stock of Object.values(p.stocks)) {
      delete stock.reserve;
      stock.since = s.time;
      stock.amount = 0;
    }
    const other = structuredClone(p);
    other.id = 'p2';
    other.slot++;
    other.homeworld = false;
    s.planets.p2 = other;
    p.stocks.metal.amount = 8000;
    p.stocks.crystal.amount = 5000;
    p.stocks.fuel.amount = 3000;
    p.ships = { freighter: 1 };
    const zero = { metal: 0, crystal: 0 };
    s.charter.pickupPlanet = 'p2';
    s.charter.manifest = {
      at: s.time,
      pickupAt: 7 * 86400,
      lines: [{ planetId: 'p2', royalty: { ...zero, metal: 1800 }, loan: zero, loaded: zero }],
    };
    return s;
  }
  function next(s: GameState) {
    const p = s.planets.p1;
    if (!p) throw new Error('Missing home');
    return lessonFor(s, p, 'home');
  }
  it('keeps Low on request, Medium on first encounters and High on the next action', () => {
    const s = shortage();
    s.settings.guidance = 'low';
    expect(show(s, <KitGuide topic="home" />)).toContain(t('kit.ask'));
    expect(show(s, <Attention />)).toContain('avoid Lambda');
    s.settings.guidance = 'medium';
    expect(next(s)?.id).toBe('pickup:send');
    s.settings.lessons['pickup:send'] = 'done';
    expect(next(s)?.id).toBe('combined');
    s.settings.guidance = 'high';
    expect(next(s)?.id).toBe('pickup:commit:0:p2');
    const committed = run(s, { type: 'fillReserve' });
    expect(next(committed)?.id).toBe('pickup:send:0:p2');
    const f = collectionForecast(committed, content);
    const trip = f && collectionTransport(committed, content, f);
    if (!trip) throw new Error('Expected transport');
    const sent = run(committed, trip.command);
    expect(show(sent, <CharterPanel />)).not.toContain(t('collection.prepare'));
    expect(show(sent, <CharterPanel />)).toContain('Check the pad');
  });
  it('renders a fixed manifest and an editable collection transport, with stale links handled', () => {
    const s = shortage();
    const html = show(s, <CharterPanel />);
    expect(html).toContain(t('collection.row.inbound'));
    expect(html).toContain(t('collection.row.additional'));
    expect(html).toContain(t('collection.prepare'));
    expect(html).not.toContain(t('collection.compare'));
    const target = s.planets.p2;
    if (!target) throw new Error('Missing target');
    const params = new URLSearchParams({
      mission: 'transport',
      system: String(target.system),
      slot: String(target.slot),
      collection: '1',
    });
    const fleet = show(s, <Fleet params={params} />);
    expect(fleet).toContain('Collection delivery');
    const f = collectionForecast(s, content);
    expect(fleet).toContain('value="' + String(f?.current.additional.metal) + '"');
    params.set('collection', '2');
    expect(show(s, <Fleet params={params} />)).toContain(t('collection.draftExpired'));
  });
  it('offers a port comparison before billing, then explains the fixed notes and arrears', () => {
    const s = shortage();
    const port = s.planets.p2;
    if (!port) throw new Error('Missing port');
    s.charter.arrears.royalty.metal = 100;
    const billed = show(s, <CharterPanel />);
    expect(billed).toContain(t('collection.arrearsHelp'));
    expect(billed).toContain(t('collection.nextNotes'));
    s.charter.manifest = null;
    port.mined = { metal: 20000, crystal: 2000 };
    const html = show(s, <CharterPanel />);
    expect(html).toContain(t('collection.compare'));
    expect(html).toContain(t('collection.better'));
    expect(html).toContain('The ore stays there');
    expect(s.charter.pickupPlanet).toBe('p2');
  });
});

it('keeps unmet requirements and paid actions readable in compact view across catalogues', () => {
  const s = newGame(22, content);
  const p = s.planets.p1;
  if (!p) throw Error('No planet');
  p.buildings.researchLab = 1;
  p.buildings.shipyard = 3;
  s.research.levels.keelCutting = 2;
  const storage = new MemoryStorage();
  vi.stubGlobal('localStorage', storage);
  try {
    const screens = [<Planet key="planet" />, <Research key="lab" />, <Shipyard key="yard" />];
    const full = screens.map((screen) => show(s, screen));
    storage.setItem('slow-matter.compactView', '1');
    const small = screens.map((screen) => show(s, screen));
    ['building.metalMine', 'research.energySystems', 'unit.courier'].forEach((key, i) => {
      expect(full[i]).toContain(t(key + '.description'));
      expect(small[i]).not.toContain(t(key + '.description'));
      expect(small[i]).toContain(t(key + '.name'));
      expect(small[i]).toContain(t('catalogue.expand'));
      expect(small[i]).toContain('building-meta');
    });
    expect(small[0]).toContain(t('building.fusionPlant.description'));
    expect(small[1]).toContain(t('research.anchorTheory.description'));
  } finally {
    vi.unstubAllGlobals();
  }
});

it('offers Keep first when a battery can lock in its temporary lead on an older build', () => {
  let s = newGame(13, content);
  const p = s.planets.p1;
  if (!p) throw Error('missing planet');
  p.buildings.shipyard = 1;
  p.stocks.metal.amount = 225;
  s = run(s, { type: 'queueBuilding', planetId: 'p1', building: 'metalMine' });
  s = run(s, { type: 'queueBuilding', planetId: 'p1', building: 'solarArray' });
  s = run(s, { type: 'orderUnits', planetId: 'p1', unit: 'flakBattery', count: 1 });
  const order = s.planets.p1?.shipyard[0];
  if (!order) throw Error('missing battery');
  expect(show(s, <Shipyard />)).toContain(t('queue.keepFirst'));
  expect(show(s, <Planet />)).not.toContain('No. 1 in the payment line');
  const pinned = run(s, { type: 'payFirst', queue: 'shipyard', planetId: 'p1', itemId: order.id });
  const after = advance(pinned, 54, content);
  expect(show(after, <Shipyard />)).toContain('No. 1 in the payment line');
  expect(show(after, <Planet />)).toContain('No. 2 in the payment line');
});
