import { campaignOver, readAccount, valueOf } from '@slow-matter/core';
import { RESOURCES } from '@slow-matter/content';
import { hostileViews, resourcesAt, type GameState, type HostileView } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatAmounts, formatNumber, formatWhen } from '../format';
import { content, t } from '../i18n';
import { Icon } from './Icon';
import { fleetReadout, threatText } from './reportText';

function strength(h: HostileView): string {
  if (h.stage === 'scouts' && h.requiredDefence === null) return t('hostile.notLaunched.war');
  if (h.kind === 'conquest' && h.stage !== 'launched')
    return t(`hostile.notLaunched.${h.stage ?? 'scouts'}`);
  return fleetReadout(h) ?? t('hostile.unknown');
}

function Conquest({ h }: { h: HostileView }) {
  const { state, store } = useGame();
  const planet = state.planets[h.target];
  const tribute = h.tribute;
  const war = h.house ? state.houses.houses[h.house]?.war : undefined;
  // At war: how many worlds it has taken, never how many it means to.
  const atWar = war && !war.ended ? war : null;
  const canPay =
    tribute !== null &&
    planet !== undefined &&
    RESOURCES.every((r) => resourcesAt(planet, state.time)[r] >= tribute[r]);
  return (
    <div className="hostile conquest" id={'incoming-' + h.id}>
      <Icon name="ui/exposure" />
      <span className="hostile-text">
        {headline(state, h)}
        <span className="hostile-detail">{strength(h)}</span>
        {h.demand && (
          <span className="hostile-detail">
            {h.demand === 'warships' && h.stage === 'scouts'
              ? t('hostile.withdrawWarships')
              : t(`hostile.demand.${h.demand}`)}
          </span>
        )}
        {atWar && (
          <span className="hostile-detail">{t('hostile.war', { taken: atWar.taken })}</span>
        )}
        {h.stage === 'scouts' && h.requiredDefence !== null && (
          <span className="hostile-detail">
            {t('hostile.requiredDefence', {
              need: formatNumber(h.requiredDefence),
              have: formatNumber(h.defence ?? 0),
            })}
          </span>
        )}
        {tribute && (
          <span className="hostile-detail">
            {t('hostile.tribute', {
              tribute: formatAmounts(tribute),
              house: t(`house.${h.house ?? ''}.name`),
              days: content.houses.tributeSafeDays,
            })}{' '}
            <button
              type="button"
              className="quiet"
              disabled={!canPay}
              title={canPay ? undefined : t('hostile.tributeShort')}
              onClick={() => store.dispatch({ type: 'payTribute', hostileId: h.id })}
            >
              <Icon name="ui/tribute" />
              {t('hostile.payTribute')}
            </button>{' '}
            {readAccount(state).notes >= valueOf(tribute, content) && (
              <button
                type="button"
                className="quiet"
                onClick={() =>
                  store.dispatch({ type: 'payTribute', hostileId: h.id, inNotes: true })
                }
              >
                {t('hostile.payTributeNotes', { notes: formatNumber(valueOf(tribute, content)) })}
              </button>
            )}
          </span>
        )}
      </span>
    </div>
  );
}

/** The headline of one hostile: who, where, when. One line in the banner, the title of a row on Fleet. */
function headline(state: GameState, h: HostileView): string {
  return threatText(state, h.id, h.target, formatWhen(state, h.arriveAt - state.time));
}

function sorted(state: GameState): HostileView[] {
  if (campaignOver(state)) return [];
  return [...hostileViews(state, content)].sort((a, b) => a.arriveAt - b.arriveAt);
}

/**
 * Every detected hostile is visible from every screen (ARCHITECTURE.md section 15), but the banner
 * stays small: the soonest as one line, the rest as one count. Both open the Incoming list on Fleet,
 * which has the strength, the terms and the delay.
 */
export function HostileBanner() {
  const { state } = useGame();
  const hostiles = sorted(state);
  const first = hostiles[0];
  if (first === undefined) return null;
  const rest = hostiles.slice(1);
  return (
    <div className="hostiles">
      <a
        className={`hostile hostile-line ${first.kind === 'conquest' ? 'conquest' : ''}`}
        href="#fleet"
      >
        <Icon name={first.kind === 'conquest' ? 'ui/exposure' : 'ui/hostile_incoming'} />
        <span className="hostile-text">{headline(state, first)}</span>
      </a>
      {rest.length > 0 && (
        <a className="hostile hostile-line" href="#fleet">
          <Icon name="ui/hostile_incoming" />
          <span className="hostile-text">
            {t('hostile.more', {
              count: rest.length,
              time: formatWhen(state, (rest[0]?.arriveAt ?? state.time) - state.time),
            })}
          </span>
        </a>
      )}
    </div>
  );
}

/** Every incoming hostile in full, soonest first, on Fleet. */
export function IncomingList() {
  const { state } = useGame();
  const hostiles = sorted(state);
  if (hostiles.length === 0) return null;
  return (
    <section id="incoming" className="hostiles incoming">
      <h2 className="section-title">{t('hostile.listTitle')}</h2>
      {hostiles.map((h) =>
        h.kind === 'conquest' ? (
          <Conquest key={h.id} h={h} />
        ) : (
          <div key={h.id} className="hostile">
            <Icon name="ui/hostile_incoming" />
            <span className="hostile-text">
              {headline(state, h)}
              <span className="hostile-detail">{strength(h)}</span>
              {state.settings.guidance === 'high' && Object.keys(state.planets).length === 1 && (
                <a className="hostile-detail" href="#shipyard">
                  {t('kit.defence')}
                </a>
              )}
            </span>
          </div>
        ),
      )}
    </section>
  );
}
