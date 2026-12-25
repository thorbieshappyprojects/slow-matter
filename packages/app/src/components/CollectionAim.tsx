import { collectionAdvice, anyOre } from './collectionAdvice';
import { collectionForecast, charterView } from '@slow-matter/core';
import { formatAmounts, formatDuration } from '../format';
import { useGame } from '../game/hooks';
import { content, t } from '../i18n';
import { focusCharter, hashFor } from '../screens/screens';
import { planetName } from './reportText';

const charterHash = hashFor('home', { section: 'charter' });

export function CollectionLink({ onFollow }: { onFollow?: () => void }) {
  return (
    <a
      href={charterHash}
      className={onFollow ? 'button quiet' : undefined}
      onClick={(event) => {
        const details = event.currentTarget.closest('details');
        if (details) details.open = false;
        onFollow?.();
        if (window.location.hash === charterHash) {
          event.preventDefault();
          requestAnimationFrame(focusCharter);
        }
      }}
    >
      {t('aim.viewCollection')}
    </a>
  );
}

export function CollectionAim() {
  const { state } = useGame();
  const view = charterView(state, content);
  const pickup = formatDuration(view.nextPickupAt - state.time);
  const short = view.short[0];
  const forecast = collectionForecast(state, content);
  const local = forecast?.current.load;
  const title = state.charter.refusePickup
    ? t('collection.tip.refused')
    : !view.manifestOpen
      ? t('aim.firstCollection')
      : !short
        ? t('aim.collectionReady', { pickup })
        : local && anyOre(local)
          ? t(forecast.current.onTrack ? 'collection.optionalLoad' : 'aim.collectionShort', {
              planet: planetName(state, short.planetId),
              missing: formatAmounts(local),
            })
          : t(forecast?.current.onTrack ? 'collection.filling' : 'collection.review', { pickup });
  return (
    <details className="aim aim-how">
      <summary title={t('aim.label')}>{title}</summary>
      <p>
        {!view.manifestOpen
          ? t('aim.how.firstCollection', {
              manifest: formatDuration(view.manifestAt - state.time),
              pickup,
            })
          : short && forecast
            ? collectionAdvice(state, forecast).text
            : t('aim.how.collectionReady', { pickup })}
      </p>
      <CollectionLink />
    </details>
  );
}
