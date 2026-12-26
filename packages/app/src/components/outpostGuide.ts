import { RESOURCES } from '@slow-matter/content';
import {
  canPayFirst,
  fitsStorage,
  levelCost,
  orderCost,
  orderBlocker,
  queueBlocker,
  researchBlocker,
  researchCost,
  researchRequires,
  resourcesAt,
  waitingView,
  type GameState,
  type Planet,
  type QueueKind,
  type ResourceAmounts,
} from '@slow-matter/core';
import { buildingName, content, t } from '../i18n';
import { formatAmounts, formatDuration } from '../format';
import { waitingName } from './waitText';

const destinations = { building: '#planet', research: '#research', shipyard: '#shipyard' };
interface Step {
  id: string;
  key: string;
  name: string;
  queue: QueueKind;
  cost: ResourceAmounts;
  item?: { id: string; paid: boolean };
}

// Follow the next level's requirements, including the lab behind a locked research grade.
function nextStep(s: GameState, p: Planet): Step | null {
  const ship = content.shipsById.colonyShip;
  if (
    !ship ||
    p.ships.colonyShip ||
    p.holding ||
    p.occupation ||
    Object.values(s.fleets).some((f) => f.mission === 'colonise')
  )
    return null;
  function build(id: string): Step {
    const level = (p.buildings[id] ?? 0) + 1;
    const requirements = content.buildingsById[id]?.requires.buildings ?? {};
    for (const [other, n] of Object.entries(requirements))
      if ((p.buildings[other] ?? 0) < n) return build(other);
    return {
      id,
      key: id + String(level),
      name: buildingName(id) + ' ' + String(level),
      queue: 'building',
      cost: levelCost(content, id, level),
      item: p.queue.find((q) => q.building === id && q.level === level),
    };
  }
  function study(id: string): Step {
    const level = (s.research.levels[id] ?? 0) + 1;
    const req = researchRequires(content, id, level);
    if ((p.buildings.researchLab ?? 0) < req.labLevel) return build('researchLab');
    for (const [other, n] of Object.entries(req.research))
      if ((s.research.levels[other] ?? 0) < n) return study(other);
    return {
      id,
      key: id + String(level),
      name: t(`research.${id}.name`) + ' ' + String(level),
      queue: 'research',
      cost: researchCost(content, id, level),
      item: s.research.queue.find((q) => q.research === id && q.level === level),
    };
  }
  for (const [id, n] of Object.entries(ship.requires.buildings))
    if ((p.buildings[id] ?? 0) < n) return build(id);
  for (const [id, n] of Object.entries(ship.requires.research))
    if ((s.research.levels[id] ?? 0) < n) return study(id);
  const item = p.shipyard.find((o) => o.unit === ship.id);
  return {
    id: ship.id,
    key: ship.id,
    name: t('unit.colonyShip.name'),
    queue: 'shipyard',
    cost: item ? orderCost(item) : ship.cost,
    item,
  };
}

export function outpostGuide(s: GameState, p: Planet) {
  if (Object.keys(s.planets).length !== 1) return null;
  const step = nextStep(s, p);
  if (!step) return null;
  const { next, waiting } = waitingView(s, p, content);
  const payer = waiting.find((w) => w.item.id === next?.id);
  const conflict = payer && payer.item.id !== step.item?.id && !step.item?.paid;
  const stock = resourcesAt(p, s.time);
  function short(cost: ResourceAmounts) {
    const missing = Object.fromEntries(RESOURCES.map((r) => [r, cost[r] - stock[r]]));
    return RESOURCES.some((r) => cost[r] > stock[r])
      ? t('outpost.short', { amount: formatAmounts(missing) })
      : t('outpost.covered');
  }
  const action = step.item ? (step.item.paid ? 'paid' : 'queued') : 'next';
  const blocker = step.item
    ? null
    : step.queue === 'building'
      ? queueBlocker(s, p, step.id, content)
      : step.queue === 'research'
        ? researchBlocker(s, p, step.id, content)
        : orderBlocker(s, p, step.id, 1, content);
  const need = blocker
    ? t('outpost.blocked', { name: step.name, reason: t(`error.${blocker}`) })
    : action === 'next' && step.queue === 'shipyard'
      ? t('kit.job.ship')
      : t(`outpost.${action}`, { name: step.name });
  const funds = step.item?.paid
    ? ''
    : !fitsStorage(p, step.cost, s.time)
      ? t('outpost.storage', { cost: formatAmounts(step.cost) })
      : short(step.cost);
  const payment =
    payer && next
      ? t('outpost.payment', {
          name: waitingName(payer),
          short: payer.item.id === step.item?.id ? '' : short(payer.cost),
          when:
            next.at === null
              ? t('outpost.supply')
              : t('outpost.estimate', { time: formatDuration(Math.max(0, next.at - s.time)) }),
        }).replace(/ +/g, ' ')
      : '';
  const priority =
    conflict &&
    step.item &&
    fitsStorage(p, step.cost, s.time) &&
    canPayFirst(s, step.queue, p.id, step.item.id, content);
  const advice =
    !conflict || blocker
      ? ''
      : priority
        ? t('outpost.prioritise', { name: step.name, other: waitingName(payer) })
        : !step.item && fitsStorage(p, step.cost, s.time)
          ? t('outpost.competing', { name: step.name })
          : t('outpost.shared');
  return {
    key: step.key,
    blocker,
    action,
    conflict: !!conflict,
    priority: !!priority,
    href: destinations[step.queue],
    payerHref: payer ? destinations[payer.kind === 'order' ? 'shipyard' : payer.kind] : '',
    need,
    funds,
    payment,
    advice,
  };
}
