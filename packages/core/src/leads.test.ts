import { describe, expect, it } from 'vitest';
import { cloneState } from './clone';
import {
  leadsOnBuild,
  leadsOnConvoy,
  leadsOnPickup,
  leadsOnProbe,
  leadsOnResearch,
  leadsOnSurvey,
  leadsView,
  lotReady,
} from './leads';
import { newGame } from './newGame';
import { content } from './testing';

describe('the investigation', () => {
  it("follows Mara's crew in any order the play allows, and offers the lot once she is met", () => {
    const s = cloneState(newGame(3, content));
    leadsOnBuild(s, 'p1', 'solarArray');
    expect(leadsView(s, content)).toEqual([]);
    leadsOnBuild(s, 'p1', 'metalMine');
    leadsOnBuild(s, 'p1', 'solarArray');
    leadsOnPickup(s);
    leadsOnConvoy(s);
    expect(lotReady(s)).toBe(false);
    const yard = Object.values(s.pirates.bases)[0];
    if (!yard) throw new Error('no yard');
    leadsOnProbe(s, { system: yard.system, slot: yard.slot });
    leadsOnConvoy(s);
    expect(lotReady(s)).toBe(true);
    expect(leadsView(s, content)[0]).toEqual({
      lead: 'mara',
      steps: ['scales', 'pipe', 'ticket', 'tug', 'meeting'],
    });
    const letters = s.inbox.flatMap((r) => (r.kind === 'letter' ? [r.letter] : []));
    expect(letters).toEqual([
      'mara.scales',
      'mara.pipe',
      'mara.ticket',
      'mara.tug',
      'mara.meeting',
    ]);
  });

  it('South Cut, Neri, Anik and the findings each have their own trigger', () => {
    const s = cloneState(newGame(3, content));
    leadsOnSurvey(s, content.leads.southCutSystem, content);
    for (const name of ['tankFarm', 'junction']) {
      const c = Object.values(s.houses.colonies).find((x) => x.nameKey === `houseColony.${name}`);
      if (c) leadsOnProbe(s, { system: c.system, slot: c.slot });
    }
    leadsOnResearch(s, 'extraction', 1);
    leadsOnResearch(s, 'extraction', 9);
    expect(leadsView(s, content).map((l) => l.lead)).toEqual([
      'southCut',
      'neri',
      'anik',
      'finding',
    ]);
  });
});
