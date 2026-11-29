import { useState } from 'react';
import { RESOURCES, type Research as ResearchData } from '@slow-matter/content';
import {
  affordableAt,
  planetEconomy,
  researchOptions,
  resourcesAt,
  type CommandErrorCode,
  type GameState,
  type Planet,
  type ResearchOption,
} from '@slow-matter/core';
import { Cost } from '../components/Cost';
import { Icon } from '../components/Icon';
import { ResearchQueue } from '../components/ResearchQueue';
import { researchIcon } from '../components/researchIcon';
import { useGame } from '../game/hooks';
import { formatDuration } from '../format';
import { buildingName, content, t } from '../i18n';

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
      if (planetEconomy(state, planet, content).labLevel < research.requires.labLevel) {
        unmet.push(`${buildingName('researchLab')} ${String(research.requires.labLevel)}`);
      }
      for (const [id, level] of Object.entries(research.requires.research)) {
        if ((state.research.levels[id] ?? 0) < level)
          unmet.push(`${t(`research.${id}.name`)} ${String(level)}`);
      }
      return t('planet.requires', { list: unmet.join(', ') });
    }
    case 'insufficientResources': {
      const at = affordableAt(planet, option.cost, state.time);
      if (at !== null) return t('planet.affordableIn', { time: formatDuration(at - state.time) });
      return t(
        RESOURCES.some((r) => option.cost[r] > planet.stocks[r].capacity)
          ? 'planet.exceedsStorage'
          : 'planet.notProduced',
      );
    }
    default:
      return t(`error.${option.blocker}`);
  }
}

export function Research() {
  const { state, homeworld, store } = useGame();
  const [error, setError] = useState<CommandErrorCode | null>(null);
  const options = researchOptions(state, homeworld, content);
  const have = resourcesAt(homeworld, state.time);

  return (
    <div className="screen">
      <header className="screen-header">
        <h2>{t('research.title')}</h2>
        <p className="stats">
          <span>
            <Icon name="nav/research" />
            {t('research.labs', { level: planetEconomy(state, homeworld, content).labLevel })}
          </span>
        </p>
      </header>
      <section>
        <h2 className="section-title">{t('research.queue')}</h2>
        <ResearchQueue />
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
          const blocked = blockerText(state, homeworld, o, research);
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
                    {t('planet.level', { level: o.level })}
                    {o.nextLevel - o.level > 1 && (
                      <span className="queued">
                        {' '}
                        {t('planet.queued', { count: o.nextLevel - o.level - 1 })}
                      </span>
                    )}
                  </span>
                </div>
                <p className="description">{t(`research.${o.research}.description`)}</p>
                <div className="building-meta">
                  <Cost cost={o.cost} have={have} />
                  <span className="duration">
                    <Icon name="ui/timer" />
                    {formatDuration(o.seconds)}
                  </span>
                </div>
                {blocked === null ? (
                  <button
                    type="button"
                    className="primary"
                    onClick={() => {
                      setError(
                        store.dispatch({
                          type: 'queueResearch',
                          planetId: homeworld.id,
                          research: o.research,
                        }),
                      );
                    }}
                  >
                    <Icon name="ui/confirm" />
                    {t('research.start', { level: o.nextLevel })}
                  </button>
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
