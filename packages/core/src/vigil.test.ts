import { describe, expect, it } from 'vitest';
import { advance } from './advance';
import { cloneState } from './clone';
import { difficultyOf, resourcesAt } from './economy';
import { newGame } from './newGame';
import { decodeSave, encodeSave } from './save';
import { content, home, peaceful } from './testing';
import { firstStrikesAt, gatheredValue, scheduleVigil, stillLine } from './vigil';
import type { GameState } from './state';

const HOUR = 3600;
const DAY = 86_400;

/** A quiet game with only the Vigil's events, and a fleet gathered at the charter world. */
function quiet(ships: Record<string, number> = { cruiser: 40 }): GameState {
  const s = cloneState(peaceful(newGame(5, content)));
  scheduleVigil(s, content);
  home(s).ships = ships;
  return s;
}

const conquestStart = (s: GameState) => difficultyOf(s, content).conquestStartDay * DAY;

describe('the Vigil', () => {
  it('schedules its world events after conquest start and its strikes from the first-strikes day', () => {
    const s = newGame(5, content);
    const world = s.events.find((e) => e.kind === 'vigilWorld');
    const check = s.events.find((e) => e.kind === 'vigilCheck');
    expect(world?.time).toBe(conquestStart(s) + content.vigil.worldEventsAfterConquestDays * DAY);
    expect(check?.time).toBe(firstStrikesAt(s, content));
  });

  it('strikes the planet with ships above the Still Line, after at least ten hours of warning', () => {
    let s = quiet();
    const at = firstStrikesAt(s, content);
    s = advance(s, at, content);
    expect(gatheredValue(home(s), content)).toBeGreaterThan(stillLine(s, content));
    const strike = Object.values(s.hostiles).find((h) => h.kind === 'vigil');
    if (!strike) throw new Error('no strike');
    expect(strike.target).toBe('p1');
    expect(strike.arriveAt - strike.warnedAt).toBeGreaterThanOrEqual(10 * HOUR);
    expect(s.inbox.some((r) => r.kind === 'vigilWarning')).toBe(true);
    expect(s.story.sent).toContain('floorDropping');
    expect(s.vigil.firstStrikeAt).toBe(at);
  });

  it('leaves planets with ships under the line alone', () => {
    let s = quiet({ interceptor: 1 });
    s = advance(s, firstStrikesAt(s, content) + DAY, content);
    expect(Object.values(s.hostiles).some((h) => h.kind === 'vigil')).toBe(false);
  });

  it('turns back an hour before contact if the ships have gone', () => {
    let s = quiet();
    s = advance(s, firstStrikesAt(s, content), content);
    const strike = Object.values(s.hostiles).find((h) => h.kind === 'vigil');
    if (!strike) throw new Error('no strike');
    const gone = cloneState(s);
    home(gone).ships = {};
    const after = advance(gone, strike.arriveAt, content);
    expect(after.hostiles[strike.id]).toBeUndefined();
    expect(after.inbox.some((r) => r.kind === 'vigilWithdrawn')).toBe(true);
    expect(after.inbox.some((r) => r.kind === 'battle')).toBe(false);
  });

  it('fights everything at the planet, takes nothing, leaves nothing, and is followed by a note', () => {
    let s = quiet();
    s = advance(s, firstStrikesAt(s, content), content);
    const strike = Object.values(s.hostiles).find((h) => h.kind === 'vigil');
    if (!strike) throw new Error('no strike');
    const before = resourcesAt(home(s), strike.arriveAt);
    s = advance(s, strike.arriveAt, content);
    const battle = s.inbox.find((r) => r.kind === 'battle');
    if (battle?.kind !== 'battle') throw new Error('no battle');
    expect(battle.attacker.owner).toBe('vigil');
    expect(battle.loot).toEqual({ metal: 0, crystal: 0, fuel: 0 });
    expect(battle.debris).toEqual({ metal: 0, crystal: 0 });
    expect(Object.keys(s.debris)).toHaveLength(0);
    expect(resourcesAt(home(s), s.time)).toEqual(before);
    expect(s.story.sent).toContain('stillSeen');
    s = advance(s, s.time + content.vigil.secondNoteHours * HOUR, content);
    expect(s.inbox.some((r) => r.kind === 'letter' && r.letter === 'secondNote')).toBe(true);
    // The pause: no new strike right after.
    expect(Object.values(s.hostiles).some((h) => h.kind === 'vigil')).toBe(false);
  });

  it('empties a surveyed yard, which comes back at the same tier, then loses a convoy', () => {
    let s = quiet({});
    const yard = Object.values(s.pirates.bases).find((b) => s.discovered.includes(b.system));
    if (!yard) {
      // Survey every system with a yard, so one is in view.
      for (const b of Object.values(s.pirates.bases)) s.discovered.push(b.system);
    }
    const first = conquestStart(s) + content.vigil.worldEventsAfterConquestDays * DAY;
    s = advance(s, first, content);
    const emptied = Object.values(s.pirates.bases).find((b) => b.destroyedAt === first);
    if (!emptied) throw new Error('no yard emptied');
    const tier = emptied.tier;
    expect(s.story.sent).toContain('emptyYard');
    expect(s.pirates.destroyed).toHaveLength(0);

    const convoy = conquestStart(s) + content.vigil.firstConvoyLostAfterConquestDays * DAY;
    s = advance(s, convoy, content);
    expect(s.story.sent).toContain('convoyLost');
    const next = s.events.find((e) => e.kind === 'convoyArrive');
    expect(next?.time).toBe(convoy + content.vigil.convoyPauseDays * DAY);

    s = advance(s, first + content.vigil.yardEmptyDays * DAY, content);
    const back = s.pirates.bases[emptied.id];
    expect(back?.destroyedAt).toBeNull();
    expect(back?.tier).toBe(tier);
  });

  it('is added to an older save, with its events', () => {
    const s = cloneState(newGame(5, content));
    const old = s as unknown as Record<string, unknown>;
    delete old.vigil;
    s.events = s.events.filter((e) => e.kind !== 'vigilCheck' && e.kind !== 'vigilWorld');
    s.schemaVersion = 14;
    const loaded = decodeSave(encodeSave({ format: 'slow-matter-save', state: s }), content).state;
    expect(loaded.vigil).toMatchObject({
      firstStrikeAt: null,
      lastStrikeEnd: null,
      worldEvents: 0,
    });
    expect(loaded.events.some((e) => e.kind === 'vigilCheck')).toBe(true);
    expect(loaded.events.some((e) => e.kind === 'vigilWorld')).toBe(true);
  });
});
