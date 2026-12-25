import { describe, expect, it } from 'vitest';
import { recompute } from './economy';
import { advance } from './advance';
import { applyCommand } from './commands';
import { campaignOver } from './campaign';
import { breakCharter, exportProceeds } from './exports';
import {
  maraLedger,
  leadsOnConvoy,
  leadsOnProbe,
  leadsOnBuild,
  leadsOnPickup,
  lotReady,
} from './leads';
import { boardValues } from './records';
import { decodeSave, encodeSave } from './save';
import { content, home, must, withBuildings } from './testing';
import { newGame } from './newGame';
import type { GameState } from './state';

function yard() {
  const s = withBuildings({ shipyard: 12, nanoforge: 1, solarArray: 20 }, 4_000_000, {
    research: { keelCutting: 9 },
  });
  s.settings.testInstant = true;
  return s;
}
const order = {
  type: 'orderUnits',
  unit: 'flagship',
  planetId: 'p1',
  count: 1,
  breakCharter: true,
} as const;
function reload(s: GameState) {
  const loaded = decodeSave(encodeSave({ format: 'slow-matter-save', state: s })).state;
  return loaded;
}
function pay(s: GameState) {
  s.charter.arrears.loan = { metal: s.charter.principal, crystal: 0 };
  s.account = { notes: s.charter.principal, receipts: [], earned: 0, licences: {}, evidence: [] };
  return must(s, { type: 'payArrearsNotes' });
}
const redeem = { type: 'returnToEarth', confirmed: true } as const;
const letters = (s: GameState, letter: string) =>
  s.inbox.filter((r) => r.kind === 'letter' && r.letter === letter);

describe('the personal fare', () => {
  it('requires full payment and express confirmation, allows staying and survives a break', () => {
    const s = newGame(20, content);
    expect(applyCommand(s, redeem, content)).toMatchObject({ error: 'fareUnavailable' });
    const earned = pay(s);
    expect(letters(earned, 'fareEarned')).toHaveLength(1);
    expect(applyCommand(earned, { ...redeem, confirmed: false }, content)).toMatchObject({
      error: 'confirmDeparture',
    });
    const later = advance(earned, 7 * 86400, content);
    expect(later.charter.delivered.royalty).toBeGreaterThan(0);
    expect(later.charter.standing).toBe('good');
    breakCharter(later, content);
    const loaded = reload(later);
    expect(letters(loaded, 'fareEarned')).toHaveLength(1);
    expect(loaded.charter.fare).toBe('earned');
    const end = reload(must(loaded, redeem));
    expect(end.charter.fare).toBe('redeemed');
    expect(campaignOver(end)).toBe(true);
    expect(advance(end, end.time + 500, content)).toEqual(end);
    expect(applyCommand(end, { type: 'unpause' }, content)).toMatchObject({
      error: 'campaignOver',
    });
    expect(applyCommand(end, redeem, content)).toMatchObject({ error: 'campaignOver' });
  });
  it('keeps an independent founder’s score', () => {
    const s = pay(yard());
    breakCharter(s, content);
    s.campaign.ending = { kind: 'independent', at: s.time };
    expect(boardValues(must(s, redeem))).toEqual(boardValues(s));
  });
  it.each(['forcedSale', 'charterWorldLost'] as const)('never books a journey on %s', (kind) => {
    const s = pay(yard());
    s.campaign.ending = { kind, at: s.time };
    expect(applyCommand(s, redeem, content)).toMatchObject({ error: 'campaignOver' });
    expect(s.charter.fare).toBe('earned');
  });
});

describe('Flagship and charter', () => {
  it('requires confirmation, breaks exactly once at work start and keeps the earned fare', () => {
    const s = pay(yard());
    expect(applyCommand(s, { ...order, breakCharter: false }, content)).toMatchObject({
      error: 'wouldBreakCharter',
    });
    const working = must(s, order);
    expect(working.charter.standing).toBe('broken');
    expect(working.charter.fare).toBe('earned');
    expect(working.campaign.exports).toBe(0);
    expect(working.events.some((e) => e.kind === 'collectionPickup')).toBe(false);
    const cancelled = must(working, {
      type: 'cancelOrder',
      planetId: 'p1',
      orderId: home(working).shipyard[0]?.id ?? '',
    });
    const again = must(cancelled, { ...order, breakCharter: false });
    expect(letters(again, 'closingStatement')).toHaveLength(1);
  });
  it('distinguishes a paid waiting order from work in progress, even offline', () => {
    const busy = must(yard(), { ...order, unit: 'courier' });
    const queued = must(busy, order);
    const [first, second] = home(queued).shipyard;
    if (!first?.nextAt || !second) throw new Error('missing queue');
    expect(second.paid).toBe(true);
    expect(queued.charter.standing).toBe('good');
    const cancel = must(queued, { type: 'cancelOrder', planetId: 'p1', orderId: second.id });
    expect(advance(cancel, first.nextAt, content).charter.standing).toBe('good');
    const later = advance(reload(queued), first.nextAt + 30, content);
    expect(later.campaign.brokeAt).toBe(first.nextAt);
    expect(later.charter.fare).toBe('forfeited');
    expect(letters(reload(later), 'closingStatement')).toHaveLength(1);
  });
  it('waits for funds, then breaks on promotion and closes escrow only once', () => {
    const s = yard();
    s.settings.testInstant = false;
    home(s).stocks.metal.amount = 1;
    const waiting = must(s, order);
    expect(home(waiting).shipyard[0]?.paid).toBe(false);
    expect(waiting.charter.standing).toBe('good');
    home(waiting).stocks.metal.amount = 3_000_000;
    recompute(waiting, home(waiting), content);
    const promoted = advance(reload(waiting), waiting.time + 1, content);
    expect(promoted.charter.standing).toBe('broken');
    expect(letters(promoted, 'closingStatement')).toHaveLength(1);
  });
});
describe('Mara’s evidence', () => {
  it('cannot pay for even one current berth and the lot cannot bridge the shortfall at any difficulty', () => {
    const { cash, due } = maraLedger(content);
    expect(cash).toBeLessThan(content.leads.mara.fare);
    for (const difficulty of content.settings.difficulties) {
      const s = newGame(20, content, { difficulty: difficulty.id });
      for (const buyer of ['lambda', 'independent'] as const)
        expect(
          exportProceeds(s, { metal: content.leads.lotMetal, crystal: 0, fuel: 0 }, buyer, content),
        ).toBeLessThan(due);
    }
  });
  it.each(['ticket', 'tug', 'break'])(
    'keeps the investigation optional and reachable with %s first',
    (first) => {
      const s = newGame(20, content);
      if (first === 'ticket') leadsOnPickup(s);
      if (first === 'break') breakCharter(s, content);
      const base = Object.values(s.pirates.bases)[0];
      if (!base) throw new Error('missing yard');
      leadsOnProbe(s, base);
      leadsOnConvoy(s);
      expect(lotReady(s)).toBe(true);
      expect(letters(s, 'mara.scales')).toHaveLength(0);
      leadsOnBuild(s, 'p1', 'metalMine');
      leadsOnBuild(s, 'p1', 'solarArray');
      leadsOnPickup(s);
      for (const key of ['ticket', 'tug', 'meeting', 'scales', 'pipe'])
        expect(letters(s, 'mara.' + key)).toHaveLength(1);
    },
  );
});
