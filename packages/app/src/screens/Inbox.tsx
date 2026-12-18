import { useEffect, useState } from 'react';
import { planetList, type Report } from '@slow-matter/core';
import { ReportList } from '../components/ReportList';
import { Leads, Terms } from '../components/StoryLists';
import { planetName, placeLabel } from '../components/reportText';
import { useGame } from '../game/hooks';
import { markSeen, reportSeq, useUnread } from '../game/unread';
import { formatAmounts, formatNumber, formatWhen } from '../format';
import { t } from '../i18n';
import { hashFor } from './screens';
import { ShipNames } from '../components/ShipNames';

type Filter = 'all' | 'combat' | 'fleet' | 'build' | 'trade' | 'correspondence' | 'leads' | 'terms';
const FILTERS: readonly Filter[] = [
  'all',
  'combat',
  'fleet',
  'build',
  'trade',
  'correspondence',
  'leads',
  'terms',
];

const CATEGORY: Partial<Record<Report['kind'], Filter>> = {
  battle: 'combat',
  raidWarning: 'combat',
  raidCalledOff: 'combat',
  salvageSighted: 'combat',
  wreckStripped: 'combat',
  conquestScouts: 'combat',
  conquestUltimatum: 'combat',
  conquestLaunched: 'combat',
  conquestStoodDown: 'combat',
  planetOccupied: 'combat',
  planetRetaken: 'combat',
  colonyCaptured: 'combat',
  houseWarEnded: 'combat',
  saleWarning: 'combat',
  decisionOffered: 'correspondence',
  decisionMade: 'correspondence',
  saleCancelled: 'combat',
  campaignEnded: 'correspondence',
  houseFounded: 'correspondence',
  fleetArrived: 'fleet',
  fleetReturned: 'fleet',
  systemSurveyed: 'fleet',
  probeReport: 'fleet',
  salvaged: 'fleet',
  collectionManifest: 'trade',
  exportSold: 'trade',
  fleetSighting: 'combat',
  collectionReceipt: 'trade',
  colonyFounded: 'fleet',
  coloniseFailed: 'fleet',
  routeEnded: 'fleet',
  buildComplete: 'build',
  researchComplete: 'build',
  unitsBuilt: 'build',
  convoyArrived: 'trade',
  contractOffered: 'trade',
  contractFulfilled: 'trade',
  contractMissed: 'trade',
  mercenariesLeft: 'trade',
  letter: 'correspondence',
};

/** The planet a report is about, where it names one. */
function planetOf(r: Report): string | null {
  return 'planetId' in r && typeof r.planetId === 'string' ? r.planetId : null;
}

/** Open items with a deadline, each with a countdown and one way to act (USABILITY_PLAN.md 1.6). */
function Pinned() {
  const { state } = useGame();
  const rows: { key: string; text: string; href: string; action: string }[] = [];
  for (const h of Object.values(state.hostiles)) {
    const when = formatWhen(state, h.arriveAt - state.time);
    rows.push({
      key: h.id,
      text:
        h.kind === 'conquest'
          ? t('pinned.conquest', {
              planet: planetName(state, h.target),
              when,
              tribute: h.tribute ? formatAmounts(h.tribute) : '',
            })
          : t('pinned.raid', {
              planet: planetName(state, h.target),
              when,
            }),
      href: '#overview',
      action: t(h.kind === 'conquest' && h.tribute ? 'pinned.openTribute' : 'pinned.openDefence'),
    });
  }
  const convoy = state.traders.convoy;
  if (convoy && convoy.leaveAt > state.time)
    rows.push({
      key: convoy.id,
      text: t('pinned.convoy', {
        convoy: t(convoy.nameKey),
        planet: planetName(state, convoy.planetId),
        when: formatWhen(state, convoy.leaveAt - state.time),
      }),
      href: '#trade',
      action: t('pinned.openOffers'),
    });
  for (const c of state.traders.contracts)
    rows.push({
      key: c.id,
      text: t('pinned.contract', {
        amount: formatNumber(c.amount),
        resource: t(`resource.${c.resource}`).toLowerCase(),
        target: placeLabel(state, c.target),
        when: formatWhen(state, c.deadline - state.time),
      }),
      href: hashFor('fleet', { mission: 'deliver', system: c.target.system, slot: c.target.slot }),
      action: t('pinned.deliver'),
    });
  if (rows.length === 0) return null;
  return (
    <section className="pinned">
      <h2 className="section-title">{t('pinned.title')}</h2>
      <ul>
        {rows.map((r) => (
          <li key={r.key}>
            <span>
              <ShipNames text={r.text} />
            </span>
            <a className="button quiet" href={r.href}>
              {r.action}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Reports and correspondence: open items pinned, filters, a planet filter, unread marks. */
export function Inbox() {
  const { state } = useGame();
  const [filter, setFilter] = useState<Filter>('all');
  const [planetId, setPlanetId] = useState<string>('');
  const unread = useUnread(state);
  // What was new when the inbox opened stays marked until the player leaves; the counts clear now.
  const [since] = useState(() => unread.seen);
  const all = [...state.inbox].reverse();
  // "All" holds letters too (STORY_PLAN.md 1.1); Correspondence stays a filter of its own.
  const shown = all.filter((r) => {
    const category = CATEGORY[r.kind] ?? 'fleet';
    if (filter !== 'all' && category !== filter) return false;
    return planetId === '' || planetOf(r) === planetId;
  });
  const newest = shown[0]?.id;
  useEffect(() => {
    // A cross-category watermark must never hide reports outside the current view.
    if (planetId !== '') return;
    if (filter === 'all' || filter === 'correspondence') markSeen(state, 'letters');
    if (filter === 'all') markSeen(state, 'reports');
  }, [state, filter, planetId, newest]);
  return (
    <div className="screen">
      <header className="screen-header">
        <h2>{t('inbox.title')}</h2>
      </header>
      <Pinned />
      <div className="inbox-filters">
        <div className="segmented tabs-inline filter-pills" role="tablist">
          {FILTERS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={filter === id}
              className={filter === id ? 'selected' : undefined}
              onClick={() => {
                setFilter(id);
              }}
            >
              {t(`inbox.filter.${id}`)}
              {id === 'correspondence' && unread.letters > 0 && (
                <span className="count-badge">{unread.letters}</span>
              )}
            </button>
          ))}
        </div>
        <label className="inbox-planet">
          <span className="visually-hidden">{t('inbox.planetFilter')}</span>
          <select
            value={planetId}
            onChange={(e) => {
              setPlanetId(e.target.value);
            }}
          >
            <option value="">{t('inbox.allPlanets')}</option>
            {planetList(state).map((p) => (
              <option key={p.id} value={p.id}>
                {planetName(state, p.id)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {filter === 'leads' ? (
        <Leads />
      ) : filter === 'terms' ? (
        <Terms />
      ) : shown.length === 0 ? (
        <p className="empty">
          {t(filter === 'correspondence' ? 'inbox.noLetters' : 'inbox.emptyFilter')}
        </p>
      ) : (
        <ReportList
          reports={shown}
          isUnread={(r) => reportSeq(r) > (r.kind === 'letter' ? since.letters : since.reports)}
          group
        />
      )}
    </div>
  );
}
