import { RESOURCES } from '@slow-matter/content';
import { hostileViews, resourcesAt, type HostileView } from '@slow-matter/core';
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
  const canPay =
    tribute !== null &&
    planet !== undefined &&
    RESOURCES.every((r) => resourcesAt(planet, state.time)[r] >= tribute[r]);
  return (
    <div className="hostile conquest">
      <Icon name="ui/exposure" />
      <span className="hostile-text">
        {t(`hostile.conquest.${h.stage ?? 'scouts'}`, {
          house: t(`house.${h.house ?? ''}.name`),
          planet: planetName(state, h.target),
          time: formatWhen(state, h.arriveAt - state.time),
        })}
        <span className="hostile-detail">{strength(h)}</span>
        {h.demand && <span className="hostile-detail">{t(`hostile.demand.${h.demand}`)}</span>}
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
            </button>
          </span>
        )}
      </span>
    </div>
  );
}

/** Every incoming hostile is visible from every screen, with its countdown (ARCHITECTURE.md section 15). */
export function HostileBanner() {
  const { state } = useGame();
  const hostiles = hostileViews(state, content);
  if (hostiles.length === 0) return null;
  return (
    <div className="hostiles" role="alert">
      {hostiles.map((h) =>
        h.kind === 'conquest' ? (
          <Conquest key={h.id} h={h} />
        ) : (
          <a key={h.id} className="hostile" href="#fleet">
            <Icon name="ui/hostile_incoming" />
            <span className="hostile-text">
              {t(
                h.sighting
                  ? 'hostile.bannerSighting'
                  : h.house
                    ? 'hostile.bannerBonded'
                    : 'hostile.banner',
                {
                  planet: planetName(state, h.target),
                  time: formatWhen(state, h.arriveAt - state.time),
                  house: h.house ? t(`house.${h.house}.name`) : '',
                },
              )}
              <span className="hostile-detail">{strength(h)}</span>
            </span>
          </a>
        ),
      )}
    </div>
  );
}
