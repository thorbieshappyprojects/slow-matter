import { EarthDesk } from '../components/EarthDesk';
import { AssayBoard } from '../components/AssayBoard';
import { EarthPassage } from '../components/EarthPassage';
import { campaignOver } from '@slow-matter/core';
import { FoundingPanel } from '../components/FoundingPanel';
import { PactsPanel } from '../components/PactsPanel';
import { Icon } from '../components/Icon';
import { ReportList } from '../components/ReportList';
import { WaitingList } from '../components/WaitingList';
import { CharterPanel } from '../components/CharterPanel';
import { Decisions } from '../components/Decisions';
import { planetName, placeLabel } from '../components/reportText';
import { ShipNames } from '../components/ShipNames';
import { useGame } from '../game/hooks';
import { reportGroup } from '../game/reportGroup';
import { formatDuration } from '../format';
import { t } from '../i18n';
import type { ScreenId } from './screens';

/**
 * The empire below Home's table: the convoy, fleets in flight, what waits for payment on each
 * world, and the latest reports. A single planet's production is on the Buildings screen, its
 * defence in the Shipyard. The charter panel comes first.
 */
export function Overview({ go }: { go: (screen: ScreenId) => void }) {
  const { state } = useGame();
  const convoy = state.traders.convoy;
  const mail = state.inbox.filter((r) => reportGroup(r) !== 'history');
  const latest = mail
    .filter((r) => r.kind !== 'letter')
    .slice(-3)
    .reverse();
  if (campaignOver(state))
    return (
      <>
        <EarthPassage />
        <ReportList reports={latest} />
      </>
    );
  const fleets = Object.values(state.fleets);

  return (
    <div className="screen">
      <Decisions />
      <EarthDesk summary />
      <AssayBoard summary />
      <CharterPanel />
      <PactsPanel />
      <FoundingPanel />
      {convoy && (
        <p className="hint">
          <Icon name="nav/trade" />
          <ShipNames
            text={t('overview.convoy', {
              convoy: t(convoy.nameKey),
              planet: planetName(state, convoy.planetId),
              time: formatDuration(convoy.leaveAt - state.time),
            })}
          />{' '}
          <button
            type="button"
            className="link"
            onClick={() => {
              go('trade');
            }}
          >
            {t('overview.toTrade')}
          </button>
        </p>
      )}

      {fleets.length > 0 && (
        <section>
          <h2 className="section-title">{t('overview.fleets')}</h2>
          <ul className="compact">
            {fleets.map((f) => (
              <li key={f.id}>
                <span>
                  {t(`mission.${f.mission}.name`)} · {placeLabel(state, f.target)}
                </span>
                <span className="queue-time">
                  {formatDuration(
                    (f.phase === 'outbound' ? f.arriveAt : (f.returnAt ?? f.arriveAt)) - state.time,
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <WaitingList />

      <section>
        <h2 className="section-title">{t('overview.reports')}</h2>
        {latest.length === 0 ? (
          <p className="empty">{t('inbox.empty')}</p>
        ) : (
          <ReportList reports={latest} />
        )}
        {mail.length > latest.length && (
          <button
            type="button"
            className="link"
            onClick={() => {
              go('inbox');
            }}
          >
            {t('overview.allReports')}
          </button>
        )}
      </section>
    </div>
  );
}
