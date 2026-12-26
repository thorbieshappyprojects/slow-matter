import { canPayFirst, waitingView, queueMoves, type QueueKind } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { content, t } from '../i18n';

/**
 * Up, down and to-the-top for a waiting queue item (USABILITY_PLAN.md point 63), and Pay first for an
 * unpaid one: first in the planet's payment line, across all three queues.
 */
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
  const moves = queueMoves(state, queue, planetId, itemId, content);
  const payable = canPayFirst(state, queue, planetId, itemId, content);
  if (!moves.up && !moves.down && !payable) return null;
  const payerId = planetId ?? state.research.queue.find((q) => q.id === itemId)?.planetId;
  const payer = payerId && state.planets[payerId];
  const keep = payable && payer && waitingView(state, payer, content).next?.id === itemId;
  const at = planetId === undefined ? {} : { planetId };
  const move = (to: 'up' | 'down' | 'top') => {
    store.dispatch({
      type: 'moveQueueItem',
      queue,
      itemId,
      to,
      ...at,
    });
  };
  return (
    <span className="move-buttons">
      {payable && (
        <button
          type="button"
          className="quiet"
          title={t(keep ? 'queue.keepFirstHint' : 'queue.payFirstHint')}
          onClick={() => {
            store.dispatch({ type: 'payFirst', queue, itemId, ...at });
          }}
        >
          {t(keep ? 'queue.keepFirst' : 'queue.payFirst')}
        </button>
      )}
      {(moves.up || moves.down) &&
        (['top', 'up', 'down'] as const).map((to) => (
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
