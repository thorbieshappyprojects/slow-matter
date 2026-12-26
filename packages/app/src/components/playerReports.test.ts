import { describe, expect, it } from 'vitest';
import {
  advance,
  applyCommand,
  decisionEffect,
  newGame,
  readBattle,
  type Command,
  type GameState,
  type Report,
} from '@slow-matter/core';
import { content, t } from '../i18n';
import { dispatchFor, needsDispatch } from './dispatch';
import { reportText } from './reportText';
import { formatMoment } from '../format';

const hour = 3600;
const start = () => newGame(20, content, { difficulty: 'standard', gameSpeed: 'x1' });
function order(s: GameState, cmd: Command) {
  const result = applyCommand(s, cmd, content);
  if (!result.ok) throw new Error(result.error);
  return result.state;
}
function latest<K extends Report['kind']>(s: GameState, kind: K) {
  const report = [...s.inbox]
    .reverse()
    .find((r): r is Extract<Report, { kind: K }> => r.kind === kind);
  if (!report) throw new Error(kind);
  return report;
}
const refusal = () => order(start(), { type: 'refusePickup', refuse: true });

describe('what a returning player reads', () => {
  it('updates rescue options and the last safe departure while preserving the original call', () => {
    const s = start();
    const p = s.planets.p1;
    if (!p) throw new Error('Missing port');
    const call: Report = {
      id: 'r1',
      time: 0,
      kind: 'letter',
      sender: 'crew',
      letter: 'distress',
      target: { system: 19, slot: 4 },
      planetId: null,
      period: null,
      figure: 96,
    };
    s.campaign.rescue = { status: 'distress', deadline: 96 * hour };
    s.account.reserved = content.notes.founding.passageReserve;
    s.time = (96 - content.notes.earth.rescueHours - 4) * hour;
    expect(needsDispatch(call, s)).toBe(true);
    expect(dispatchFor(call, s)?.body).toContain('4h');
    expect(dispatchFor(call, s)?.body).toContain(t('rescue.reserveReady'));
    p.ships.flagship = 1;
    p.stocks.fuel.amount = content.notes.earth.fuel;
    expect(dispatchFor(call, s)?.body).toContain(t('rescue.bothReady'));
    s.campaign.rescue.status = 'assay';
    expect(needsDispatch(call, s)).toBe(false);
    expect(dispatchFor(call, s, 'archive')?.body).toContain('96 hours');
  });

  it('credits the approved buyer’s notes only on arrival', () => {
    const s = order(start(), {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'export',
      buyer: 'lambda',
      target: { system: 1, slot: 1 },
      ships: { courier: 1 },
      throttle: 100,
      cargo: { metal: 1000, crystal: 0, fuel: 0 },
    });
    const signed = advance(s, 3 * hour, content);
    const sale = latest(signed, 'exportSold');
    expect(sale.proceeds).toBe(850);
    expect(reportText(sale, signed)).toContain('850 notes');
    expect(advance(s, sale.time - 1, content).campaign.exports).toBe(0);
    expect(signed.campaign.exports).toBe(1);
  });

  it('sends one explanation at Drive Manufacturing 5 without postponing Kit’s other mail', () => {
    let s = start();
    const p = s.planets.p1;
    if (!p) throw new Error('missing home');
    p.buildings.researchLab = 2;
    s.settings.testInstant = true;
    s.research.levels.keelCutting = 3;
    let last = s.correspondence.lastSent.kit;
    for (const level of [4, 5, 6]) {
      s = order(s, { type: 'queueResearch', planetId: 'p1', research: 'keelCutting' });
      s = advance(s, s.research.queue[0]?.endsAt ?? 0, content);
      expect(s.research.levels.keelCutting).toBe(level);
      if (level === 4) last = s.correspondence.lastSent.kit;
      expect(
        s.inbox.filter((r) => r.kind === 'letter' && r.letter === 'driveCrossing'),
      ).toHaveLength(level < 5 ? 0 : 1);
    }
    expect(s.correspondence.lastSent.kit).toBe(last);
  });

  it('records the actual exchange and keeps its receipt independent of later stock', () => {
    const s = start();
    const d = (s.decisions.d9 = {
      id: 'd9',
      event: 'discountedCargo',
      planetId: 'p1',
      target: null,
      fleetId: null,
      amount: 200,
      offeredAt: 0,
      deadline: 21600,
      chosen: null,
    });
    const estimate = decisionEffect(s, d, 'buy', content);
    const paid = order(s, { type: 'decide', decisionId: d.id, choice: 'buy' });
    const receipt = latest(paid, 'decisionMade');
    expect(receipt.effect).toEqual(estimate);
    expect(receipt.automatic).toBe(false);
    expect(receipt.effect?.transfer?.amounts.metal).toBe(-200);
    expect(reportText(receipt, paid)).toContain('200 metal');
    expect(reportText(receipt, advance(paid, 86400, content))).toBe(reportText(receipt, paid));
  });

  it('distinguishes an intercepted export from the loss of First Light', () => {
    const s = advance(
      order(start(), {
        type: 'sendFleet',
        origin: 'p1',
        mission: 'export',
        buyer: 'independent',
        breakCharter: true,
        target: { system: 1, slot: 1 },
        ships: { courier: 1 },
        throttle: 100,
        cargo: { metal: 1000, crystal: 0, fuel: 0 },
      }),
      hour,
      content,
    );
    const battle = latest(s, 'battle');
    expect(battle.rounds).toBe(0);
    expect(battle.planetId).toBeNull();
    expect(reportText(battle, s)).toMatch(/seized.*16:1/i);
    expect(reportText(battle, s)).not.toContain('First Light');
    expect(dispatchFor(battle, s)?.body).toMatch(/returning empty/i);
    expect(readBattle(battle, content)).toBeNull();
  });
  it('lets Mara acknowledge an early attack without inventing an export', () => {
    const s = start();
    const tally = Object.values(s.houses.colonies).find((c) => c.nameKey === 'houseColony.tally');
    const home = s.planets.p1;
    if (!home || !tally) throw new Error('missing port');
    s.discovered.push(tally.system);
    home.ships = { cruiser: 20 };
    home.stocks.fuel.amount = 500000;
    s.campaign.milestones.push('lead:mara:meeting');
    const broken = order(s, {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'raid',
      target: { system: tally.system, slot: tally.slot },
      ships: { cruiser: 20 },
      cargo: { metal: 0, crystal: 0, fuel: 0 },
      throttle: 100,
      breakCharter: true,
    });
    expect(broken.charter.standing).toBe('broken');
    expect(broken.campaign.exports).toBe(0);
    const reply = latest(broken, 'letter');
    expect(reply.letter).toBe('atBreak');
    expect(reportText(reply, broken)).toContain('parted company');
  });
  it('counts down to the actual arrival and keeps a dated notice', () => {
    const s = advance(refusal(), 188 * hour, content);
    const launch = latest(s, 'conquestLaunched');
    expect(launch.arriveAt - s.time).toBe(4 * hour);
    expect(dispatchFor(launch, s)?.body).toContain('4h');
    expect(reportText(launch, s)).toContain(formatMoment(launch.arriveAt));
  });
  it('keeps the evidence but only interrupts with the ending after terminal defeat', () => {
    const s = advance(refusal(), 192 * hour, content);
    expect(s.campaign.ending?.kind).toBe('charterWorldLost');
    for (const r of [latest(s, 'battle'), latest(s, 'planetOccupied')]) {
      expect(dispatchFor(r, s)?.body).not.toContain('Occupy');
    }
    expect(s.inbox.filter((r) => needsDispatch(r, s)).map((r) => r.kind)).toEqual([
      'campaignEnded',
    ]);
  });
  it('records what the flare actually did even after the arrays recover', () => {
    let s = start();
    for (const building of ['metalMine', 'solarArray', 'metalMine'])
      s = order(s, { type: 'queueBuilding', planetId: 'p1', building });
    const pending = advance(s, 646896, content);
    const offer = latest(pending, 'decisionOffered');
    expect(offer.event).toBe('flare');
    expect(dispatchFor(offer, pending)?.body).toContain('Without a reply');
    const committed = order(pending, {
      type: 'decide',
      decisionId: offer.decisionId,
      choice: 'workThrough',
    });
    expect(needsDispatch(offer, committed)).toBe(false);
    expect(dispatchFor(offer, committed, 'archive')?.body).not.toContain('Answer on Home');
    const worked = advance(committed, offer.deadline, content);
    expect(latest(worked, 'decisionMade').automatic).toBe(false);
    expect(reportText(latest(worked, 'solarFlare'), worked)).toContain('No Solar Arrays remain');
    s = advance(s, 646897, content);
    expect(latest(s, 'decisionMade').automatic).toBe(true);
    const flare = latest(s, 'solarFlare');
    expect(s.planets.p1?.flareShelter).toBe(true);
    expect(reportText(flare, s)).toMatch(/offline/i);
    expect(dispatchFor(flare, s)?.body).toMatch(/offline/i);
    expect(reportText(flare, advance(s, flare.until + 1, content))).toMatch(/offline/i);
  });
});
