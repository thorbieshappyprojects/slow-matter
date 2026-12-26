import { describe, expect, it } from 'vitest';
import { applyCommand } from './commands';
import { cloneState } from './clone';
import { recompute } from './economy';
import { queuedSeq, waitingOn } from './payments';
import { canPayFirst, queueMoves } from './reorder';
import { content, home, must, peaceful, queue, withBuildings } from './testing';
import type { GameState } from './state';

/** Under way: a metal mine. Waiting, paid: crystal mine, solar array, metal mine (next level). */
function threeWaiting(): GameState {
  let s = peaceful(withBuildings({ researchLab: 1 }));
  for (const b of ['metalMine', 'crystalMine', 'solarArray', 'metalMine']) s = queue(s, b);
  return s;
}

const order = (s: GameState) => home(s).queue.map((q) => `${q.building}${String(q.level)}`);
const move = (s: GameState, itemId: string, to: 'up' | 'down' | 'top') =>
  applyCommand(
    s,
    { type: 'moveQueueItem', queue: 'building', planetId: 'p1', itemId, to },
    content,
  );

describe('moving queue items', () => {
  it('moves a waiting item up, down, or to the top, behind the item under way', () => {
    const s = threeWaiting();
    const [active, crystal, solar] = home(s).queue;
    if (!active || !crystal || !solar) throw new Error('queue');
    const top = must(s, {
      type: 'moveQueueItem',
      queue: 'building',
      planetId: 'p1',
      itemId: solar.id,
      to: 'top',
    });
    expect(order(top)).toEqual(['metalMine1', 'solarArray1', 'crystalMine1', 'metalMine2']);
    const down = must(top, {
      type: 'moveQueueItem',
      queue: 'building',
      planetId: 'p1',
      itemId: solar.id,
      to: 'down',
    });
    expect(order(down)).toEqual(['metalMine1', 'crystalMine1', 'solarArray1', 'metalMine2']);
    // The item under way stays where it is.
    expect(move(s, active.id, 'down')).toEqual({ ok: false, error: 'itemUnderWay' });
    expect(move(s, crystal.id, 'up')).toEqual({ ok: false, error: 'cannotMove' });
    expect(queueMoves(s, 'building', 'p1', crystal.id, content)).toEqual({
      up: false,
      down: true,
      top: false,
    });
  });

  it('keeps the levels of one building in order', () => {
    const s = threeWaiting();
    const next = home(s).queue[3];
    if (!next) throw new Error('queue');
    // Metal mine 2 may pass the solar array and crystal mine, never metal mine 1 (under way here).
    expect(move(s, next.id, 'up').ok).toBe(true);
    const w = threeWaiting();
    const p = home(w);
    // Nothing under way: the two metal mine levels may not swap.
    p.queue = p.queue.map((q) => ({ ...q, startedAt: null, endsAt: null }));
    const second = p.queue[3];
    if (!second) throw new Error('queue');
    expect(move(w, second.id, 'top')).toEqual({ ok: false, error: 'levelOrder' });
  });

  it('starts a moved item the stock covers when the head is waiting for one it does not', () => {
    let s = peaceful(withBuildings({ researchLab: 1 }, 0));
    s = queue(s, 'researchLab');
    s = queue(s, 'metalMine');
    const p = home(s);
    const [lab, mine] = p.queue;
    if (!lab || !mine) throw new Error('queue');
    expect(lab.paid).toBe(false);
    // Enough for the mine, not the lab.
    const rich = cloneState(s);
    const r = home(rich);
    r.stocks.metal.amount = mine.cost.metal;
    r.stocks.crystal.amount = mine.cost.crystal;
    recompute(rich, r, content);
    const after = must(rich, {
      type: 'moveQueueItem',
      queue: 'building',
      planetId: 'p1',
      itemId: mine.id,
      to: 'top',
    });
    const head = home(after).queue[0];
    expect(head?.building).toBe('metalMine');
    expect(head?.startedAt).not.toBeNull();
  });

  it('gives a moved unpaid item the payment place it took over', () => {
    let s = peaceful(withBuildings({ researchLab: 1 }, 0));
    s = queue(s, 'metalMine');
    s = must(s, { type: 'queueResearch', planetId: 'p1', research: 'energySystems' });
    s = queue(s, 'crystalMine');
    s = queue(s, 'solarArray');
    // Payment order: metal mine, research, crystal mine, solar array.
    const solar = home(s).queue[2];
    if (!solar) throw new Error('queue');
    const moved = must(s, {
      type: 'moveQueueItem',
      queue: 'building',
      planetId: 'p1',
      itemId: solar.id,
      to: 'top',
    });
    const seqs = waitingOn(moved, home(moved), content).map((w) =>
      w.kind === 'research' ? 'research' : w.kind === 'building' ? w.item.building : 'order',
    );
    expect(seqs).toEqual(['solarArray', 'research', 'metalMine', 'crystalMine']);
    // Paid places are numbers the queue already held.
    const before = home(s)
      .queue.map(queuedSeq)
      .sort((a, b) => a - b);
    expect(
      home(moved)
        .queue.map(queuedSeq)
        .sort((a, b) => a - b),
    ).toEqual(before);
  });
});

describe('paying an item first', () => {
  /** Stock 0. Payment order: metal mine, crystal mine, research. */
  function researchBehindBuildings(): GameState {
    let s = peaceful(withBuildings({ researchLab: 1 }, 0));
    s = queue(s, 'metalMine');
    s = queue(s, 'crystalMine');
    return must(s, { type: 'queueResearch', planetId: 'p1', research: 'energySystems' });
  }
  const kinds = (s: GameState) =>
    waitingOn(s, home(s), content).map((w) => (w.kind === 'building' ? w.item.building : w.kind));
  /** Stock for exactly the research, nothing over. */
  function fundResearch(s: GameState): GameState {
    const rich = cloneState(s);
    const item = rich.research.queue[0];
    if (!item) throw new Error('research');
    const p = home(rich);
    p.stocks.metal.amount = item.cost.metal;
    p.stocks.crystal.amount = item.cost.crystal;
    p.stocks.fuel.amount = item.cost.fuel;
    recompute(rich, p, content);
    return rich;
  }

  it('puts research ahead of the buildings queued before it, and pays it first', () => {
    const s = researchBehindBuildings();
    expect(kinds(s)).toEqual(['metalMine', 'crystalMine', 'research']);
    const item = s.research.queue[0];
    if (!item) throw new Error('research');
    expect(canPayFirst(s, 'research', undefined, item.id, content)).toBe(true);
    const first = must(fundResearch(s), { type: 'payFirst', queue: 'research', itemId: item.id });
    expect(first.research.queue[0]?.paid).toBe(true);
    expect(home(first).queue.every((q) => !q.paid)).toBe(true);
    // Without it, the stock goes to the buildings queued first.
    const moved = must(fundResearch(s), {
      type: 'moveQueueItem',
      queue: 'building',
      planetId: 'p1',
      itemId: home(s).queue[1]?.id ?? '',
      to: 'top',
    });
    expect(moved.research.queue[0]?.paid).toBe(false);
  });

  it('moves a building to the top of its queue and the front of the line', () => {
    const s = researchBehindBuildings();
    const crystal = home(s).queue[1];
    if (!crystal) throw new Error('queue');
    const after = must(s, {
      type: 'payFirst',
      queue: 'building',
      planetId: 'p1',
      itemId: crystal.id,
    });
    expect(order(after)).toEqual(['crystalMine1', 'metalMine1']);
    expect(kinds(after)).toEqual(['crystalMine', 'metalMine', 'research']);
  });

  it('refuses a paid item, and one already first', () => {
    const s = researchBehindBuildings();
    const [mine] = home(s).queue;
    if (!mine) throw new Error('queue');
    const cmd = { type: 'payFirst', queue: 'building', planetId: 'p1', itemId: mine.id } as const;
    expect(applyCommand(s, cmd, content)).toEqual({ ok: false, error: 'cannotMove' });
    expect(canPayFirst(s, 'building', 'p1', mine.id, content)).toBe(false);
    const paid = threeWaiting();
    const crystal = home(paid).queue[1];
    if (!crystal) throw new Error('queue');
    expect(
      applyCommand(
        paid,
        { type: 'payFirst', queue: 'building', planetId: 'p1', itemId: crystal.id },
        content,
      ),
    ).toEqual({ ok: false, error: 'alreadyPaid' });
  });
});
