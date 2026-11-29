import { hostileViews } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatDuration, formatNumber } from '../format';
import { t } from '../i18n';
import { Icon } from './Icon';
import { planetName } from './reportText';

/** An incoming hostile fleet is visible from every screen, with its countdown (ARCHITECTURE.md section 15). */
export function HostileBanner() {
  const { state } = useGame();
  const hostiles = hostileViews(state);
  if (hostiles.length === 0) return null;
  return (
    <div className="hostiles" role="alert">
      {hostiles.map((h) => (
        <a key={h.id} className="hostile" href="#fleet">
          <Icon name="ui/hostile_incoming" />
          <span className="hostile-text">
            {t('hostile.banner', {
              planet: planetName(state, h.target),
              time: formatDuration(h.arriveAt - state.time),
            })}
            <span className="hostile-detail">
              {h.size === null
                ? t('hostile.unknown')
                : [
                    t('hostile.size', { count: formatNumber(h.size) }),
                    ...(h.types ?? []).map((u) => t(`unit.${u}.name`)),
                  ].join(' · ')}
            </span>
          </span>
        </a>
      ))}
    </div>
  );
}
