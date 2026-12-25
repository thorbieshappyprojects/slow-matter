import { HOUR } from './time';
import type { Pickup, GameState, Planet } from './state';
import type { Content, ResourceId } from '@slow-matter/content';
import { unschedule, schedule } from './events';
import { settle, recompute } from './economy';

export const activePickup = (o: Pickup) => o.completed === undefined;
export function close(
  s: GameState,
  o: Pickup,
  status: 'failed' | 'cancelled' | 'expired' | 'settled',
  c: Content,
) {
  if (!activePickup(o)) return;
  if (status === 'settled') delete o.reason;
  o.status = status;
  o.completed = s.time;
  unschedule(s, (e) => e.kind === 'pickup' && e.order === o.id);
  const p = s.planets[o.planetId];
  if (!p || p.occupation) {
    o.amount = 0;
    return;
  }
  settle(p, s.time);
  if (status !== 'settled') p.stocks[o.sell].amount += o.amount;
  recompute(s, p, c);
}
export function retry(s: GameState, o: Pickup, c: Content, reason: Pickup['reason']) {
  unschedule(s, (e) => e.kind === 'pickup' && e.order === o.id && e.step !== 'expire');
  delete o.voyage;
  if (reason) o.reason = reason;
  o.status = 'posted';
  if (!o.amount) {
    close(s, o, 'failed', c);
    return;
  }
  const time = Math.max(s.time + c.traders.broker.matchHours * HOUR, s.traders.convoysStoppedUntil);
  if (time < o.expires) schedule(s, { kind: 'pickup', order: o.id, step: 'match', time });
}
export function physicalLoss(s: GameState, p: Planet, r: ResourceId, loss: number, c: Content) {
  // Cargo waiting on the apron is exposed first. Reduce each order once and void its quote.
  for (const o of s.traders.pickups) {
    if (!loss) break;
    if (o.planetId !== p.id || o.sell !== r || !activePickup(o)) continue;
    const take = Math.min(loss, o.amount);
    loss -= take;
    o.amount -= take;
    retry(s, o, c, 'stock');
  }
  p.stocks[r].amount = Math.max(0, p.stocks[r].amount - loss);
}
