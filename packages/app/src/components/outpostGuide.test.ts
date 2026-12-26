import { describe, expect, it } from 'vitest';
import {
  applyCommand,
  newGame,
  planetEconomy,
  type Command,
  type GameState,
} from '@slow-matter/core';
import { content, t } from '../i18n';
import { outpostGuide } from './outpostGuide';
import { lessonFor } from './kitLessons';

function order(s: GameState, cmd: Command) {
  const result = applyCommand(s, cmd, content);
  if (!result.ok) throw new Error(result.error);
  return result.state;
}
function home(s: GameState) {
  const p = s.planets.p1;
  if (!p) throw new Error('no home');
  return p;
}
function ready() {
  const s = newGame(13, content);
  const p = home(s);
  Object.assign(p.buildings, {
    solarArray: 10,
    metalMine: 3,
    crystalMine: 2,
    assemblyWorks: 2,
    shipyard: 4,
    researchLab: 1,
  });
  Object.assign(s.research.levels, { keelCutting: 3, sensors: 2 });
  s.discovered.push(2);
  s.settings.lessons = { collection: 'done', sale: 'done', assay: 'done' };
  p.stocks.crystal.amount = 0;
  return s;
}

describe('first outpost guidance', () => {
  it('explains a full construction queue before prompting for the next lab upgrade', () => {
    let s = ready();
    const slots = planetEconomy(s, home(s), content).queueSlots;
    for (let i = 0; i < slots; i++)
      s = order(s, { type: 'queueBuilding', planetId: 'p1', building: 'metalMine' });
    expect(outpostGuide(s, home(s))?.blocker).toBe('queueFull');
    expect(lessonFor(s, home(s), 'home')?.text).toContain(t('error.queueFull'));
  });

  it('walks through lab and research requirements one level at a time', () => {
    const s = ready();
    const p = home(s);
    const lesson = lessonFor(s, p, 'home');
    expect(lesson?.href).toBe('#planet');
    expect(lesson?.text).toContain('Research Lab 2');
    expect(outpostGuide(s, p)?.funds).toContain('950 crystal');
    p.buildings.researchLab = 2;
    expect(outpostGuide(s, p)).toMatchObject({ href: '#research', key: 'keelCutting4' });
    s.research.levels.keelCutting = 4;
    expect(outpostGuide(s, p)?.key).toBe('researchLab3');
    p.buildings.researchLab = 3;
    expect(outpostGuide(s, p)?.key).toBe('anchorTheory1');
    s.research.levels.anchorTheory = 1;
    expect(outpostGuide(s, p)?.key).toBe('colonyShip');
    p.ships.colonyShip = 1;
    expect(outpostGuide(s, p)).toBeNull();
    expect(lessonFor(s, p, 'home')?.href).toBe('#sites');
  });

  it('names the competing payment and the actual priority action, then updates when reordered', () => {
    let s = order(ready(), { type: 'queueResearch', planetId: 'p1', research: 'energySystems' });
    s = order(s, { type: 'queueBuilding', planetId: 'p1', building: 'researchLab' });
    const plan = outpostGuide(s, home(s));
    expect(plan).toMatchObject({ priority: true, payerHref: '#research', action: 'queued' });
    expect(plan?.payment).toContain('800 crystal');
    expect(plan?.advice).toContain('Energy Systems 1');
    expect(plan?.advice).toContain('Pay first');
    s.settings.guidance = 'medium';
    expect(lessonFor(s, home(s), 'home')?.id).toBe('outpostConflict');
    s.settings.lessons.outpostConflict = 'done';
    expect(lessonFor(s, home(s), 'home')).toBeNull();
    const item = home(s).queue[0];
    if (!item) throw new Error('no lab order');
    s = order(s, { type: 'payFirst', queue: 'building', planetId: 'p1', itemId: item.id });
    expect(outpostGuide(s, home(s))).toMatchObject({
      priority: false,
      conflict: false,
      payerHref: '#planet',
    });
  });
  it('only offers priority for stock that will fit and never repeats a paid job', () => {
    const s = ready();
    const p = home(s);
    p.stocks.crystal.capacity = 500;
    expect(outpostGuide(s, p)?.funds).toContain('storage');
    p.stocks.crystal.capacity = 5000;
    p.stocks.crystal.amount = 1000;
    const paid = order(s, { type: 'queueBuilding', planetId: 'p1', building: 'researchLab' });
    expect(outpostGuide(paid, home(paid))?.action).toBe('paid');
    expect(lessonFor(paid, home(paid), 'home')).toBeNull();
  });
});
