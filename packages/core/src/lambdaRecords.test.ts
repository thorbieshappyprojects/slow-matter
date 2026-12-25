import { describe, expect, it } from 'vitest';
import { licenceOffer, passageNotes } from './account';
import { cloneState } from './clone';
import { breakCharter } from './exports';
import { leadsOnProbe } from './leads';
import { newGame } from './newGame';
import type { GameState } from './state';
import { content } from './testing';

const placeOf = (s: GameState, nameKey: string) => {
  const c = Object.values(s.houses.colonies).find((x) => x.nameKey === nameKey);
  if (!c) throw new Error(`no ${nameKey}`);
  return { system: c.system, slot: c.slot };
};
const letters = (s: GameState) =>
  s.inbox.flatMap((r) => (r.kind === 'letter' ? [`${r.sender}.${r.letter}`] : []));

describe("records at Lambda's empty places", () => {
  it('a probe at Tally reads the register and charts the other places', () => {
    const s = cloneState(newGame(3, content));
    leadsOnProbe(s, placeOf(s, 'houseColony.tally'));
    expect(letters(s)).toContain('assay.lambda.tally');
    expect(s.discovered).toContain(placeOf(s, 'houseColony.standard').system);
  });

  it("Proof's assay serves as a delivered licence for the next Seam Studies level", () => {
    const s = cloneState(newGame(3, content));
    leadsOnProbe(s, placeOf(s, 'houseColony.proof'));
    expect(s.account.licences.extraction).toMatchObject({ house: 'lambda', arrivesAt: null });
  });

  it('leads pay: Orrel passage halves after Anik, Vale licences are cheaper after Neri', () => {
    const s = cloneState(newGame(3, content));
    const cargo = { metal: 10_000, crystal: 0 };
    const full = passageNotes(cargo, content, s);
    const vale = licenceOffer(s, 'depth', content)?.price ?? 0;
    s.campaign.milestones.push('lead:anik:orders', 'lead:neri:receipt');
    expect(passageNotes(cargo, content, s)).toBe(Math.floor(full / 2));
    const offer = licenceOffer(s, 'depth', content);
    if (!offer) throw new Error('Expected Vale licence offer');
    expect(offer.price).toBeLessThan(vale);
    expect(offer.saving).toBe(vale - offer.price);
  });

  it('Mara writes at the break once the founder has met her', () => {
    const s = cloneState(newGame(3, content));
    s.campaign.milestones.push('lead:mara:meeting');
    breakCharter(s, content);
    expect(letters(s)).toContain('mara.atBreak');
  });
});
