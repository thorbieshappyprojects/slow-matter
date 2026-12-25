import { advance } from './advance';
import { expect, it } from 'vitest';
import { content, must } from './testing';
import { newGame } from './newGame';
import { encodeSave, decodeSave } from './save';
import { visitGuide } from './guide';
import { fleetBlocker } from './fleets';
it('records a contextual guide once across visits, reloads and pauses', () => {
  let s = must(newGame(11, content), { type: 'pause' });
  const orrel = Object.values(s.houses.colonies).find((c) => c.house === 'orrel');
  if (!orrel) throw new Error('no port');
  const topic = orrel.system;
  s.discovered.push(topic);
  const before = s;
  expect(visitGuide(s, topic, content)).toMatchObject({
    letter: 'guideHouse',
    target: { system: topic, slot: orrel.slot },
  });
  s = must(s, { type: 'lesson', topic: 'guideHouse' + String(topic), status: 'skipped' });
  const loaded = decodeSave(encodeSave({ format: 'slow-matter-save', state: s })).state;
  expect(loaded.settings.lessons).toEqual(s.settings.lessons);
  expect(visitGuide(loaded, 'export', content).letter).toBe('guideExport');
  expect({ ...s, settings: before.settings }).toEqual(before);
  expect(
    fleetBlocker(s, content, {
      type: 'sendFleet',
      origin: 'p1',
      mission: 'probe',
      ships: { probe: 1 },
      target: { system: topic, slot: 1 },
      cargo: { metal: 0, crystal: 0, fuel: 0 },
      throttle: 100,
    }),
  ).toBe('paused');
});

it('keeps simulation, contacts and discoveries identical across coaching settings', () => {
  const initial = newGame(20, content);
  expect(initial.settings.guidance).toBe('high');
  const baseline = advance(initial, 10 * 86400, content);
  for (const level of ['low', 'medium', 'high'] as const) {
    let s = must(initial, { type: 'guidance', level });
    s = must(s, { type: 'lesson', topic: 'collection', status: 'seen' });
    s = must(s, { type: 'lesson', topic: 'collection', status: 'skipped' });
    s = must(s, { type: 'guidance', level, resetLessons: true });
    expect(s.settings.lessons).toEqual({});
    expect({ ...advance(s, baseline.time, content), settings: baseline.settings }).toEqual(
      baseline,
    );
  }
});
