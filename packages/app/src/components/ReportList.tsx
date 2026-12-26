import { useState } from 'react';
import { campaignOver, pactsOf, readBattle, type Report } from '@slow-matter/core';
import { hashFor } from '../screens/screens';
import { useGame } from '../game/hooks';
import { formatAmounts, formatMoment, formatNumber, formatUnits } from '../format';
import { IntelSummary } from './IntelSummary';
import { dispatchFor, isUrgent, needsDispatch } from './dispatch';
import { content, t, unitName } from '../i18n';
import { houseName, planetName, reportText } from './reportText';
import { ShipNames } from './ShipNames';
import { Icon } from './Icon';
import { SalvageLink } from './SalvageLink';
import { dispatchArt, senderMark } from './storyArt';

/** The fight, unit by unit for both sides, with how it went and what it left behind. */
function BattleDetail({ report }: { report: Extract<Report, { kind: 'battle' }> }) {
  const reading = readBattle(report, content);
  const side = (label: string, s: typeof report.attacker) => {
    const source =
      s === report.attacker ? (report.strikeBy ?? report.interception?.house) : undefined;
    const ids = Object.keys(s.start).filter((id) => (s.start[id] ?? 0) > 0);
    return (
      <div className="battle-side">
        <h4>
          {label}: {source ? houseName(source) : t(`battle.${s.owner}`)}
          <span className="level"> · {t('battle.tech', { level: s.research })}</span>
        </h4>
        <ul className="battle-units" aria-label={t('battle.columns')}>
          {ids.map((id) => {
            const start = s.start[id] ?? 0;
            const lost = s.lost[id] ?? 0;
            return (
              <li key={id} className={lost >= start ? 'gone' : undefined}>
                <span>{unitName(id, start)}</span>
                <span className="count">
                  {t('battle.unitLine', {
                    start: formatNumber(start),
                    left: formatNumber(start - lost),
                  })}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };
  const has = (a: object) => Object.values(a).some((n) => typeof n === 'number' && n > 0);
  return (
    <div className="report-detail">
      {reading && (
        <p className="battle-verdict">
          <strong>{t(`verdict.${reading.verdict}`)}</strong>{' '}
          {t('verdict.shares', {
            ours: reading.oursLostPercent,
            theirs: reading.theirsLostPercent,
          })}
        </p>
      )}
      <p className="hint">{t('battle.rounds', { rounds: report.rounds })}</p>
      {side(t('battle.attacker'), report.attacker)}
      {side(t('battle.defender'), report.defender)}
      {Object.keys(report.rebuilt).length > 0 && (
        <p>{t('battle.rebuilt', { list: formatUnits(report.rebuilt) })}</p>
      )}
      {has(report.loot) && <p>{t('battle.loot', { loot: formatAmounts(report.loot) })}</p>}
      {has(report.debris) && <p>{t('battle.debris', { debris: formatAmounts(report.debris) })}</p>}
    </div>
  );
}

function ProbeDetail({ report }: { report: Extract<Report, { kind: 'probeReport' }> }) {
  return (
    <div className="report-detail">
      <IntelSummary intel={report.intel} />
    </div>
  );
}

export function ReportList({
  reports,
  unreadAfter,
  isUnread,
  group = false,
}: {
  reports: readonly Report[];
  /** Reports newer than this sequence number are marked unread. */
  unreadAfter?: number;
  /** Which reports are unread, when letters and reports keep separate marks. */
  isUnread?: (report: Report) => boolean;
  /** Collapse runs of routine returns with nothing aboard into one row. */
  group?: boolean;
}) {
  const { state } = useGame();
  const [open, setOpen] = useState<string | null>(null);
  // Runs of fleets back with nothing aboard, from the same mission and planet, read as one row.
  const empty = (r: Report) =>
    r.kind === 'fleetReturned' && r.cargo.metal + r.cargo.crystal + r.cargo.fuel === 0;
  const rows: (Report | Report[])[] = [];
  for (const r of reports) {
    const last = rows.at(-1);
    if (
      group &&
      empty(r) &&
      Array.isArray(last) &&
      last[0]?.kind === 'fleetReturned' &&
      r.kind === 'fleetReturned' &&
      last[0].mission === r.mission &&
      last[0].planetId === r.planetId
    ) {
      last.push(r);
      continue;
    }
    rows.push(group && empty(r) ? [r] : r);
  }
  return (
    <ol className="reports">
      {rows.map((row) => {
        if (Array.isArray(row) && row.length > 1) {
          const first = row[0];
          if (first?.kind !== 'fleetReturned') return null;
          return (
            <li key={first.id} className="grouped">
              <time>{formatMoment(first.time)}</time>
              <div className="report-body">
                <span>
                  {t('report.fleetsReturnedEmpty', {
                    count: row.length,
                    mission: t(`mission.${first.mission}.name`),
                    planet: planetName(state, first.planetId),
                  })}
                </span>
              </div>
            </li>
          );
        }
        const r = Array.isArray(row) ? (row[0] as Report) : row;
        const mark = senderMark(r);
        const decisionOpen = r.kind === 'decisionOffered' && needsDispatch(r, state);
        const offer = r.kind === 'letter' ? pactsOf(state)[r.sender] : undefined;
        const told = isUrgent(r) ? dispatchFor(r, state, 'archive') : null;
        // Letters and reports with a header picture open to show it (2026-12-14 art).
        const art = dispatchArt(r);
        const expandable =
          r.kind === 'battle' || r.kind === 'probeReport' || told !== null || art !== null;
        const hostile =
          r.kind === 'raidWarning' || (r.kind === 'battle' && r.attacker.owner === 'pirates');
        return (
          <li
            key={r.id}
            className={
              [
                hostile ? 'hostile-report' : '',
                (
                  isUnread
                    ? isUnread(r)
                    : unreadAfter !== undefined && Number(r.id.slice(1)) > unreadAfter
                )
                  ? 'unread'
                  : '',
                r.kind === 'letter' ? 'letter-row' : '',
              ]
                .filter(Boolean)
                .join(' ') || undefined
            }
          >
            <time>{formatMoment(r.time)}</time>
            <div className={mark ? 'report-body with-mark' : 'report-body'}>
              {mark && <Icon name={mark} className="sender-mark" />}
              {r.kind === 'decisionOffered' && !decisionOpen && (
                <span className="hint">{t('decisions.closed')} </span>
              )}
              {expandable ? (
                <button
                  type="button"
                  className="report-toggle"
                  aria-expanded={open === r.id}
                  onClick={() => {
                    setOpen(open === r.id ? null : r.id);
                  }}
                >
                  <ShipNames text={reportText(r, state)} />
                </button>
              ) : (
                <span>
                  <ShipNames text={reportText(r, state)} />
                </span>
              )}
              {decisionOpen && (
                <a className="button quiet" href={hashFor('home', { decision: r.decisionId })}>
                  {t('decisions.review')}
                </a>
              )}
              {r.kind === 'letter' &&
                r.sender === 'crew' &&
                r.letter === 'distress' &&
                state.campaign.rescue?.status === 'distress' &&
                !campaignOver(state) && (
                  <a className="button quiet" href="#home?section=rescue">
                    {t('rescue.review')}
                  </a>
                )}
              {r.kind === 'letter' &&
                offer &&
                r.letter === `pact.${offer.kind}` &&
                r.time === offer.arrivesAt &&
                offer.status === 'offered' &&
                state.time < offer.deadline &&
                !campaignOver(state) && (
                  <a className="button quiet" href={hashFor('home', { offer: offer.house })}>
                    {t('pacts.review', { when: formatMoment(offer.deadline) })}
                  </a>
                )}
              {(r.kind === 'warWreck' ||
                (r.kind === 'decisionOffered' &&
                  ['warClosesRoute', 'derelictShip'].includes(r.event)) ||
                (r.kind === 'decisionMade' &&
                  r.event === 'distressCall' &&
                  r.choice === 'investigate')) &&
                r.target && <SalvageLink target={r.target} />}
              {open === r.id && art && <img className="story-art report-art" src={art} alt="" />}
              {open === r.id && told && (
                <div className="report-detail">
                  <p className="hint">{told.from}</p>
                  <p>{told.body}</p>
                </div>
              )}
              {open === r.id && r.kind === 'battle' && <BattleDetail report={r} />}
              {open === r.id && r.kind === 'probeReport' && <ProbeDetail report={r} />}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
