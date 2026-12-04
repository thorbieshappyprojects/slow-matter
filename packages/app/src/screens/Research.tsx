import { useState } from 'react';
import type { Research as ResearchData } from '@slow-matter/content';
import {
  researchRequires,
  researchStreams,
  researchOutcome,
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
import { waitText } from '../components/waitText';
import { ResearchQueue } from '../components/ResearchQueue';
import { researchIcon } from '../components/researchIcon';
import { useGame } from '../game/hooks';
import { planetName } from '../components/reportText';
import { formatDuration, formatNumber } from '../format';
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

export function Research() {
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
        <h2>{t('research.title')}</h2>
        <p className="hint">
          {t('research.scope', {
            planet: planetName(state, planet.id),
            streams: researchStreams(state, content),
          })}
        </p>
        {labLevel === 0 && (
          <p className="notice">
            {withLab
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
                <p className="description">{t(`research.${o.research}.description`)}</p>
                {o.blocker !== 'maxLevel' && (
                  <ul className="outcome">
                    {researchOutcome(state, o.research, content).map((line) => (
                      <li key={`${line.type}-${line.detail ?? ''}`}>
                        {t(`research.effect.${line.type}`, {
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
                <div className="building-meta">
                  <Cost cost={o.cost} have={have} />
                  <span className="duration">
                    <Icon name="ui/timer" />
                    {formatDuration(o.seconds)}
                  </span>
                </div>
                {blocked === null ? (
                  <>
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
                      <p className="hint">{waitText(planet, o.cost, state.time, o.behindUnpaid)}</p>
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
      {state.story.sent.includes('firstResearch') && (
        // The previous holder's work, on file and out of reach until a record releases it (P23).
        <p className="closed-file">
          {state.story.records.includes('proof') ? (
            <>
              {t('research.closedFileReleased')} <a href="#inbox">{t('research.closedFileOpen')}</a>
            </>
          ) : (
            t('research.closedFile')
          )}
        </p>
      )}
    </div>
  );
}
