import { useState } from 'react';
import { queueToPlan, type CommandErrorCode } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { content, t } from '../i18n';

/**
 * "Build to level N" / "research to level N" (USABILITY_PLAN.md point 64): one order fills as many
 * queue slots as are free and says how many it could not place.
 */
export function LevelOrder({
  kind,
  id,
  nextLevel,
  maxLevel,
  onError,
}: {
  kind: 'building' | 'research';
  id: string;
  nextLevel: number;
  maxLevel?: number;
  onError: (code: CommandErrorCode | null) => void;
}) {
  const { state, planet, store } = useGame();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState(nextLevel + 1);
  const top = maxLevel ?? nextLevel + 50;
  if (nextLevel >= top) return null;
  if (!open)
    return (
      <button
        type="button"
        className="quiet"
        onClick={() => {
          setTarget(Math.min(top, Math.max(target, nextLevel + 1)));
          setOpen(true);
        }}
      >
        {t('levelOrder.open')}
      </button>
    );
  const level = Math.min(top, Math.max(nextLevel, target));
  const command =
    kind === 'building'
      ? { type: 'queueBuildingTo' as const, planetId: planet.id, building: id, level }
      : { type: 'queueResearchTo' as const, planetId: planet.id, research: id, level };
  const plan = queueToPlan(state, command, content);
  const step = (d: number) => {
    setTarget(Math.min(top, Math.max(nextLevel, level + d)));
  };
  return (
    <div className="level-order">
      <span className="stepper">
        <button
          type="button"
          className="quiet icon-only"
          aria-label={t('levelOrder.fewer')}
          disabled={level <= nextLevel}
          onClick={() => {
            step(-1);
          }}
        >
          −
        </button>
        <span className="stepper-value">{t('levelOrder.toLevel', { level })}</span>
        <button
          type="button"
          className="quiet icon-only"
          aria-label={t('levelOrder.more')}
          disabled={level >= top}
          onClick={() => {
            step(1);
          }}
        >
          +
        </button>
      </span>
      <button
        type="button"
        disabled={plan.placed === 0}
        onClick={() => {
          onError(store.dispatch(command));
          setOpen(false);
        }}
      >
        {t('levelOrder.queue', { level: nextLevel + Math.max(1, plan.placed) - 1 })}
      </button>
      <button
        type="button"
        className="quiet"
        onClick={() => {
          setOpen(false);
        }}
      >
        {t('levelOrder.close')}
      </button>
      {plan.stoppedBy !== null && plan.wanted > 0 && (
        <p className="hint">
          {t('levelOrder.short', {
            level: nextLevel + plan.placed,
            reason: t(`error.${plan.stoppedBy}`),
          })}
        </p>
      )}
    </div>
  );
}
