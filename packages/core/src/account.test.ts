import { describe, expect, it } from 'vitest';
import { licenceOffer } from './account';
import { newGame } from './newGame';
import { decodeSave, encodeSave } from './save';
import { collectionReserve } from './collection';
import { advance } from './advance';
import { applyCommand } from './commands';
import { cloneState } from './clone';
import type { GameState } from './state';
import { content, must, peaceful, withBuildings } from './testing';

const HOUR = 3600;

/** A home world with a lab, stock, and notes on account. */
function funded(notes: number): GameState {
  const s = cloneState(peaceful(withBuildings({ researchLab: 1 })));
  s.account = { notes, earned: notes, receipts: [], licences: {}, evidence: [] };
  return s;
}

const startedSeconds = (s: GameState) => {
  const item = s.research.queue[0];
  return (item?.endsAt ?? 0) - (item?.startedAt ?? 0);
};

describe('cash included in the charter', () => {
  it('credits once, earns no Fortune and buys imports without increasing the loan', () => {
    const s = newGame(22, content);
    expect(s.charter.principal).toBe(150_000);
    expect(s.account).toMatchObject({
      notes: 3_000,
      earned: 0,
      receipts: [{ kind: 'advance', time: 0, notes: 3_000 }],
    });
    const paid = must(s, { type: 'buyImport', resource: 'fuel', amount: 400 });
    const restored = decodeSave(encodeSave({ format: 'slow-matter-save', state: paid })).state;
    expect(restored.account).toEqual(paid.account);
    expect(restored.account).toMatchObject({
      notes: 1_500,
      earned: 0,
      waiting: { imports: { fuel: 400 } },
    });
    expect(restored.charter.principal).toBe(s.charter.principal);
  });

  it('can fund a Sensors licence and then starts saving ore', () => {
    const s = withBuildings({ researchLab: 1 }, 500);
    const paid = must(s, { type: 'buyLicence', research: 'sensors' });
    expect(paid.account).toMatchObject({ notes: 0, earned: 0 });
    expect(paid.charter.principal).toBe(content.charter.loanPrincipal);
    expect(collectionReserve(paid, content).rows.length).toBe(1);
  });

  it('sets cash aside only at billing and applies it at pickup unless the player chose ore', () => {
    const s = newGame(22, content);
    s.events = s.events.filter(
      (e) => e.kind === 'collectionManifest' || e.kind === 'collectionPickup',
    );
    const plan = collectionReserve(s, content);
    expect(plan.rows).toHaveLength(0);
    expect(plan.notes).toBeGreaterThan(0);
    const at = plan.pickupAt - content.charter.manifestHoursBefore * HOUR;
    const billed = advance(s, at, content);
    const spent = s.account.notes - billed.account.notes;
    expect(spent).toBeGreaterThan(0);
    expect(billed.charter.principal).toBe(s.charter.principal);
    const paid = advance(billed, plan.pickupAt, content);
    expect(paid.charter.delivered.loan + paid.charter.delivered.royalty).toBe(spent);
    const ore = advance(must(s, { type: 'setCollectionPayment', fromNotes: false }), at, content);
    expect(ore.account.notes).toBe(3_000);
    expect(ore.planets.p1?.pad?.metal).toBeGreaterThan(0);
  });
});

describe('research licences', () => {
  it('cost notes, come from the House that sells the line, and arrive after the delivery time', () => {
    const s = funded(100_000);
    const offer = licenceOffer(s, 'energySystems', content);
    expect(offer).toMatchObject({ house: 'lambda', level: 1, blocker: null });
    // 75% of the value of 800 crystal and 200 fuel: (1,200 + 600) x 0.75.
    expect(offer?.price).toBe(1_350);
    const bought = must(s, { type: 'buyLicence', research: 'energySystems' });
    expect(bought.account.notes).toBe(100_000 - 1_350);
    expect(bought.account.receipts[0]).toMatchObject({ kind: 'licence', notes: -1_350 });
    expect(licenceOffer(bought, 'energySystems', content)?.blocker).toBe('licenceHeld');
    const arrived = advance(bought, bought.time + 12 * HOUR, content);
    expect(arrived.account.licences.energySystems?.arrivesAt).toBeNull();
    expect(arrived.inbox.some((r) => r.kind === 'licenceArrived')).toBe(true);
  });

  it('halve the level they cover when it starts, once', () => {
    const plain = must(funded(0), {
      type: 'queueResearch',
      planetId: 'p1',
      research: 'energySystems',
    });
    let s = must(funded(100_000), { type: 'buyLicence', research: 'energySystems' });
    s = advance(s, s.time + 12 * HOUR, content);
    s = must(s, { type: 'queueResearch', planetId: 'p1', research: 'energySystems' });
    expect(startedSeconds(s)).toBe(Math.floor(startedSeconds(plain) / 2));
    expect(s.account.licences.energySystems).toBeUndefined();
  });

  it('shorten a level already under way when they arrive', () => {
    let s = must(funded(100_000), { type: 'buyLicence', research: 'energySystems' });
    // Level 1 starts at once, before the designs arrive: full time for now.
    s = must(s, { type: 'queueResearch', planetId: 'p1', research: 'energySystems' });
    const full = startedSeconds(s);
    const item = s.research.queue[0];
    s = advance(s, s.time + 12 * HOUR, content);
    const running = s.research.queue.find((q) => q.id === item?.id);
    if (running) {
      expect((running.endsAt ?? 0) - (item?.startedAt ?? 0)).toBe(Math.floor(full / 2));
      expect(s.account.licences.energySystems).toBeUndefined();
    } else {
      // Level 1 finished first: the designs serve level 2 instead.
      expect(s.research.levels.energySystems).toBe(1);
      expect(s.account.licences.energySystems).toMatchObject({ level: 2, arrivesAt: null });
    }
  });

  it('need notes, and a House that still sells', () => {
    expect(
      applyCommand(funded(0), { type: 'buyLicence', research: 'energySystems' }, content),
    ).toEqual({ ok: false, error: 'insufficientNotes' });
    const broken = funded(100_000);
    broken.charter.standing = 'broken';
    expect(licenceOffer(broken, 'energySystems', content)?.blocker).toBe('houseClosed');
    expect(licenceOffer(broken, 'keelCutting', content)?.house).toBe('quench');
  });
});
