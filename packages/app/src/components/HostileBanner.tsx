import { readAccount } from '@slow-matter/core';
import { RESOURCES } from '@slow-matter/content';
import { hostileViews, resourcesAt, type GameState, type HostileView } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatAmounts, formatNumber, formatWhen } from '../format';
import { content, t } from '../i18n';
import { Icon } from './Icon';
import { planetName } from './reportText';

function strength(h: HostileView): string {
  if (h.kind === 'conquest' && h.stage !== 'launched')
    return t(`hostile.notLaunched.${h.stage ?? 'scouts'}`);
  return h.size === null
    ? t('hostile.unknown')
    : [
        t('hostile.size', { count: formatNumber(h.size) }),
        ...(h.types ?? []).map((u) => t(`unit.${u}.name`)),
      ].join(' · ');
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
    <div className="hostile conquest">
      <Icon name="ui/exposure" />
      <span className="hostile-text">
        {headline(state, h)}
        <span className="hostile-detail">{strength(h)}</span>
        {h.demand && <span className="hostile-detail">{t(`hostile.demand.${h.demand}`)}</span>}
        {atWar && (
          <span className="hostile-detail">{t('hostile.war', { taken: atWar.taken })}</span>
        )}
        {h.requiredDefence !== null && (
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
            {readAccount(state).notes >= tributeNotes(tribute) && (
              <button
                type="button"
                className="quiet"
                onClick={() =>
                  store.dispatch({ type: 'payTribute', hostileId: h.id, inNotes: true })
                }
              >
                {t('hostile.payTributeNotes', { notes: formatNumber(tributeNotes(tribute)) })}
              </button>
            )}
          </span>
        )}
      </span>
    </div>
  );
}

/** A tribute's value at the signing prices: what it costs in notes (2.1). */
function tributeNotes(tribute: Readonly<Record<'metal' | 'crystal' | 'fuel', number>>): number {
  const w = content.economy.valueWeights;
  return (['metal', 'crystal', 'fuel'] as const).reduce(
    (n, r) => n + Math.floor((tribute[r] * w[r].num) / w[r].den),
    0,
  );
}

/** The headline of one hostile: who, where, when. One line in the banner, the title of a row on Fleet. */
function headline(state: GameState, h: HostileView): string {
  const params = {
    house: t(`house.${h.house ?? ''}.name`),
    planet: planetName(state, h.target),
    time: formatWhen(state, h.arriveAt - state.time),
  };
  if (h.kind === 'conquest') return t(`hostile.conquest.${h.stage ?? 'scouts'}`, params);
  return t(
    h.sighting ? 'hostile.bannerSighting' : h.house ? 'hostile.bannerBonded' : 'hostile.banner',
    params,
  );
}

function sorted(state: GameState): HostileView[] {
  return [...hostileViews(state, content)].sort((a, b) => a.arriveAt - b.arriveAt);
}

/**
 * Every incoming hostile is visible from every screen (ARCHITECTURE.md section 15), but the banner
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
    <div className="hostiles" role="alert">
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
            </span>
          </div>
        ),
      )}
    </section>
  );
}
