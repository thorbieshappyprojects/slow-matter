import { expect, it } from 'vitest';
import { advance } from './advance';
import { waitingOn } from './payments';
import { decodeSave, encodeSave } from './save';
import { content, deepFreeze, home, must, peaceful, queue, withBuildings } from './testing';

it('preserves payment order and completion times across all three queues after reopening', () => {
  const start = peaceful(
    withBuildings(
      {
        researchLab: 1,
        shipyard: 1,
        metalMine: 5,
        crystalMine: 5,
        fuelRefinery: 4,
        solarArray: 10,
      },
      0,
      { research: { keelCutting: 1 } },
    ),
  );
  const lab = must(queue(start, 'metalMine'), {
    type: 'queueResearch',
    planetId: 'p1',
    research: 'energySystems',
  });
  const queued = deepFreeze(
    must(lab, {
      type: 'orderUnits',
      planetId: 'p1',
      unit: 'interceptor',
      count: 1,
    }),
  );
  expect(waitingOn(queued, home(queued), content).map((w) => w.kind)).toEqual([
    'building',
    'research',
    'order',
  ]);
  const state = advance(queued, 4000, content);
  const reopened = decodeSave(encodeSave({ format: 'slow-matter-save', state })).state;
  expect(waitingOn(reopened, home(reopened), content).map((w) => w.kind)).toEqual([
    'research',
    'order',
  ]);
  const end = advance(reopened, 86_400, content);
  expect(end.inbox.filter((r) => r.kind !== 'letter').map((r) => [r.time, r.kind])).toEqual([
    [5732, 'buildComplete'],
    [8848, 'researchComplete'],
    [15790, 'unitsBuilt'],
  ]);
  expect(end).toEqual(advance(queued, 86_400, content));
});
