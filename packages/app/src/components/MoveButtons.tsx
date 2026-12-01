import { queueMoves, type QueueKind } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { t } from '../i18n';

/** Up, down and to-the-top for a waiting queue item (USABILITY_PLAN.md point 63). */
export function MoveButtons({
  queue,
  planetId,
  itemId,
}: {
  queue: QueueKind;
  planetId?: string;
  itemId: string;
}) {
  const { state, store } = useGame();
  const moves = queueMoves(state, queue, planetId, itemId);
  if (!moves.up && !moves.down) return null;
  const move = (to: 'up' | 'down' | 'top') => {
    store.dispatch({
      type: 'moveQueueItem',
      queue,
      itemId,
      to,
      ...(planetId === undefined ? {} : { planetId }),
    });
  };
  return (
    <span className="move-buttons">
      {(['top', 'up', 'down'] as const).map((to) => (
        <button
          key={to}
          type="button"
          className="quiet icon-only"
          disabled={!moves[to]}
          aria-label={t(`queue.move${to === 'top' ? 'Top' : to === 'up' ? 'Up' : 'Down'}`)}
          title={t(`queue.move${to === 'top' ? 'Top' : to === 'up' ? 'Up' : 'Down'}`)}
          onClick={() => {
            move(to);
          }}
        >
          <span aria-hidden="true">{to === 'top' ? '⤒' : to === 'up' ? '↑' : '↓'}</span>
        </button>
      ))}
    </span>
  );
}
