import { useCompactView } from '../components/CompactView';
import { CollectionCost, CollectionNotesCost } from '../components/CollectionCost';
import { useState } from 'react';
import type { Research as ResearchData } from '@slow-matter/content';
import {
  licenceOffer,
  readAccount,
  researchRequires,
  researchStreams,
  researchOutcome,
  raidWarningSeconds,
  planetEconomy,
  planetList,
  researchOptions,
  resourcesAt,
  type CommandErrorCode,
  type GameState,
  type Planet,
  type ResearchOption,
} from '@slow-matter/core';
import { Cost } from '../components/Cost';
import { Icon } from '../components/Icon';
import { dependencyText, waitText } from '../components/waitText';
import { ResearchQueue } from '../components/ResearchQueue';
import { researchIcon } from '../components/researchIcon';
import { useGame } from '../game/hooks';
import { planetName } from '../components/reportText';
import { formatDuration, formatExact, formatNumber } from '../format';
import { buildingName, content, t } from '../i18n';
import { PaymentLine } from '../components/PaymentLine';

function blockerText(
  state: GameState,
  planet: Planet,
  option: ResearchOption,
  research: ResearchData,
): string | null {
  switch (option.blocker) {
    case null:
      return null;
    case 'requirementsNotMet': {
      const unmet: string[] = [];
      // A field with grades needs what its next grade needs.
      const requires = researchRequires(content, research.id, option.nextLevel);
      if (planetEconomy(state, planet, content).labLevel < requires.labLevel) {
        unmet.push(`${buildingName('researchLab')} ${String(requires.labLevel)}`);
      }
      for (const [id, level] of Object.entries(requires.research)) {
        if ((state.research.levels[id] ?? 0) < level)
          unmet.push(`${t(`research.${id}.name`)} ${String(level)}`);
      }
      return t('planet.requires', { list: unmet.join(', ') });
    }
    default:
      return t(`error.${option.blocker}`);
  }
}

/**
 * A research licence from the House that sells this line (2.1): price in notes, delivery, and the
 * licence held, if any. Shown once the founder has notes, or holds a licence.
 */
function LicenceLine({
  research,
  onError,
}: {
  research: string;
  onError: (e: CommandErrorCode | null) => void;
}) {
  const { state, store } = useGame();
  const account = readAccount(state);
  const held = account.licences[research];
  const offer = licenceOffer(state, research, content);
  if (!offer) return null;
  if (held)
    return (
      <p className="hint licence">
        <Icon name="resource/notes" />
        {t('licence.held', {
          level: held.level,
          house: t(`house.${held.house}.name`),
          status:
            held.arrivesAt === null
              ? t('licence.ready', { level: held.level })
              : t('licence.onTheWay', { time: formatDuration(held.arrivesAt - state.time) }),
        })}
      </p>
    );
  if (account.notes <= 0 && account.earned <= 0) return null;
  const house = t(`house.${offer.house}.name`);
  if (offer.blocker === 'houseClosed')
    return <p className="hint licence">{t('licence.closed', { house })}</p>;
  return (
    <div className="licence">
      {offer.blocker === null && <CollectionNotesCost price={offer.price} />}
      <p className="hint">
        <Icon name="resource/notes" />
        {t('licence.offer', {
          house,
          notes: formatExact(offer.price),
          hours: content.notes.licence.deliveryHours,
          level: offer.level,
        })}{' '}
        {offer.saving > 0 && t('licence.neri', { saved: formatExact(offer.saving) })}
      </p>
      <button
        type="button"
        className="quiet"
        disabled={offer.blocker !== null}
        onClick={() => {
          onError(store.dispatch({ type: 'buyLicence', research }));
        }}
      >
        {t('licence.buy')}
      </button>
      {offer.blocker === 'insufficientNotes' && (
        <p className="hint">{t('licence.short', { notes: formatExact(offer.price) })}</p>
      )}
    </div>
  );
}

export function Research() {
  const { compact, toggle } = useCompactView();
  const { state, planet, store } = useGame();
  const [error, setError] = useState<CommandErrorCode | null>(null);
  const options = researchOptions(state, planet, content);
  const have = resourcesAt(planet, state.time);
  // Research is queued from a world with a lab: say so plainly, and where one is.
  const labLevel = planetEconomy(state, planet, content).labLevel;
  const withLab =
    labLevel === 0
      ? planetList(state).find(
          (p) => !p.occupation && planetEconomy(state, p, content).labLevel > 0,
        )
      : undefined;

  return (
    <div className="screen">
      <header className="screen-header">
        <div className="catalogue-title">
          <h2>{t('research.title')}</h2>
          {toggle}
        </div>
        <p className="hint">
          {t('research.scope', {
            planet: planetName(state, planet.id),
            streams: researchStreams(state, content),
          })}
        </p>
        {labLevel === 0 && (
          <p className="notice">
            {planet.queue.some((q) => q.building === 'researchLab')
              ? t('research.labQueued')
              : withLab
                ? t('research.noLabElsewhere', {
                    planet: planetName(state, planet.id),
                    other: planetName(state, withLab.id),
                  })
                : t('research.noLab', { planet: planetName(state, planet.id) })}
          </p>
        )}
        <p className="stats">
          <span>
            <Icon name="nav/research" />
            {t('research.labs', { level: planetEconomy(state, planet, content).labLevel })}
          </span>
        </p>
      </header>
      <section>
        <h2 className="section-title">{t('research.queue')}</h2>
        <ResearchQueue />
        <PaymentLine />
      </section>
      {error && (
        <p className="notice" role="alert">
          {t(`error.${error}`)}
        </p>
      )}
      <ul className="buildings">
        {options.map((o) => {
          const research = content.researchById[o.research];
          if (!research) return null;
          const blocked = blockerText(state, planet, o, research);
          const showDetails =
            !compact ||
            !!dependencyText(state, planet, { research: o.research, level: o.nextLevel });
          const locked = o.blocker === 'requirementsNotMet';
          return (
            <li key={o.research} className={`building ${locked ? 'locked' : ''}`}>
              <span className="thumb icon-thumb large">
                <Icon name={researchIcon(o.research)} />
              </span>
              <div className="building-body">
                <div className="building-title">
                  <h3>{t(`research.${o.research}.name`)}</h3>
                  <span className="level">
                    {/* A field with its own levels counts grades (Keel Cutting). */}
                    {t(
                      content.researchById[o.research]?.levels ? 'research.grade' : 'planet.level',
                      {
                        level: o.level,
                      },
                    )}
                    {o.nextLevel - o.level > 1 && (
                      <span className="queued">
                        {' '}
                        {t('planet.queued', { count: o.nextLevel - o.level - 1 })}
                      </span>
                    )}
                  </span>
                </div>
                {showDetails && (
                  <p className="description">{t(`research.${o.research}.description`)}</p>
                )}
                {o.research === 'keelCutting' && o.level === research.maxLevel && (
                  <p className="hint">{t('research.keelCutting.crossing')}</p>
                )}
                {showDetails && o.blocker !== 'maxLevel' && (
                  <ul className="outcome">
                    {researchOutcome(state, o.research, content).map((line) => (
                      <li key={`${line.type}-${line.detail ?? ''}`}>
                        {t(`research.effect.${line.type}`, {
                          notice:
                            line.type === 'sensors'
                              ? formatDuration(raidWarningSeconds(state, content, line.next))
                              : '',
                          now: formatNumber(line.now),
                          next: formatNumber(line.next),
                          now2: formatNumber(line.now2 ?? 0),
                          next2: formatNumber(line.next2 ?? 0),
                          detail: line.detail ? t(`research.detail.${line.detail}`) : '',
                        })}
                      </li>
                    ))}
                  </ul>
                )}
                {/* At the last level there is nothing left to pay for. */}
                {o.blocker !== 'maxLevel' && (
                  <div className="building-meta">
                    <Cost cost={o.cost} have={have} />
                    <span className="duration">
                      <Icon name="ui/timer" />
                      {formatDuration(o.seconds)}
                    </span>
                  </div>
                )}
                {!locked && o.blocker !== 'maxLevel' && (
                  <LicenceLine
                    research={o.research}
                    onError={(e) => {
                      setError(e);
                    }}
                  />
                )}
                {blocked === null ? (
                  <>
                    <CollectionCost cost={o.cost} />
                    <button
                      type="button"
                      className={o.affordable ? 'primary' : undefined}
                      onClick={() => {
                        setError(
                          store.dispatch({
                            type: 'queueResearch',
                            planetId: planet.id,
                            research: o.research,
                          }),
                        );
                      }}
                    >
                      <Icon name={o.affordable ? 'ui/confirm' : 'ui/queue'} />
                      {t(o.affordable ? 'research.start' : 'planet.queueUnpaid', {
                        level: o.nextLevel,
                      })}
                    </button>
                    {!o.affordable && (
                      <p className="hint">
                        {dependencyText(state, planet, {
                          research: o.research,
                          level: o.nextLevel,
                        }) ?? waitText(planet, o.cost, state.time, o.behindUnpaid)}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="blocked">
                    {locked && <Icon name="ui/locked" />}
                    {blocked}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
