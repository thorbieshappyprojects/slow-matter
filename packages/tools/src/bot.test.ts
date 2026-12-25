import { describe, expect, it } from 'vitest';
import { loadContent } from '@slow-matter/content';
import { applyCommand, colonySites, mapSlot, valueOf } from '@slow-matter/core';
import { Bot, runBot, siteValue } from './bot/model';

const content = loadContent();

describe('balance bot', () => {
  it('plays deterministically and grows the economy', () => {
    const a = runBot(content, { seed: 3, difficulty: 'standard', days: 4 });
    const b = runBot(content, { seed: 3, difficulty: 'standard', days: 4 });
    expect(a).toStrictEqual(b);
    const [first, last] = [a.days[0], a.days[a.days.length - 1]];
    expect(last?.productionPerDay).toBeGreaterThan(first?.productionPerDay ?? 0);
    expect(last?.homeMetalMine).toBeGreaterThan(5);
    expect(a.commands).toBeGreaterThan(50);
  });
});

describe('outpost choices', () => {
  it.each([
    [14, 'reopen'],
    [15, 'sellSurvey'],
  ] as const)(
    'answers overnight survey choices in system %i before their deadline',
    (system, choice) => {
      const bot = new Bot(1, 'standard', content, 'model');
      const p = bot.state.planets.p1;
      if (!p) throw new Error('No homeworld');
      p.ships.probe = 1;
      const sent = applyCommand(
        bot.state,
        {
          type: 'sendFleet',
          origin: p.id,
          mission: 'probe',
          target: { system, slot: 1 },
          ships: { probe: 1 },
          cargo: { metal: 0, crystal: 0, fuel: 0 },
          throttle: 100,
        },
        content,
      );
      if (!sent.ok) throw new Error(sent.error);
      bot.state = sent.state;
      bot.advanceTo(9 * 3600);
      const decisions = bot.state.inbox.filter((r) => r.kind === 'decisionMade');
      expect(decisions).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ event: 'pumpingMine', choice: 'keepPowered' }),
          expect.objectContaining({ event: 'exposedVein', choice }),
        ]),
      );
      const sites = colonySites(bot.state, p, content).filter((s) => s.target.system === system);
      const ruins = sites.find((s) => s.trait === 'ruins');
      const mine = sites.find((s) => s.trait === 'lapsedWorks');
      if (!ruins || !mine) throw new Error('Expected both survey sites');
      const original = mapSlot(bot.state, content, ruins.target);
      if (original.kind !== 'planet') throw new Error('Expected a planet');
      expect(ruins.fields - original.fields).toBe(
        choice === 'reopen' ? content.events.veinFields : 0,
      );
      const dry = valueOf(mine.find, content);
      expect(dry).toBeGreaterThan(0);
      expect(dry).toBeCloseTo(valueOf(ruins.find, content) * 0.6, -1);
    },
  );

  it('can prefer sustained output over a small find and a valuable find over extra output', () => {
    const bot = new Bot(7, 'standard', content);
    const p = bot.state.planets.p1;
    if (!p) throw new Error('No homeworld');
    const site = colonySites(bot.state, p, content).find((s) => s.trait === 'ruins');
    if (!site) throw new Error('Missing ruins');
    const alternative = { ...site, trait: 'oreRich', find: { metal: 0, crystal: 0, fuel: 0 } };
    const production = siteValue(bot.state, content, alternative);
    expect(siteValue(bot.state, content, site)).toBeLessThan(production);
    expect(
      siteValue(bot.state, content, { ...site, find: { ...site.find, metal: 10000000 } }),
    ).toBeGreaterThan(production);
  });
});
