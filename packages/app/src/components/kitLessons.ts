import {
  campaignOver,
  ownsFlagship,
  charterView,
  hostileViews,
  openDecisions,
  planetEconomy,
  researchRequires,
  collectionForecast,
  safeReservePercent,
  readAccount,
  visitGuide,
  type Guidance,
  type GameState,
  type Planet,
} from '@slow-matter/core';
import { content, t } from '../i18n';
import { formatCoords, formatExact, formatDuration, formatWhen } from '../format';
import { collectionAdvice, collectionDanger } from './collectionAdvice';
import { outpostGuide } from './outpostGuide';
import { planetName } from './reportText';
export const levels = ['low', 'medium', 'high'] as const;
const key = 'slow-matter.kitChoice';
export function preferredGuidance(): Guidance {
  try {
    return levels.find((l) => l === localStorage.getItem(key)) ?? 'high';
  } catch {
    return 'high';
  }
}
export function rememberGuidance(value: Guidance) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* The campaign still remembers its own choice. */
  }
}
export type Topic = 'home' | 'export' | number;
export function lessonFor(s: GameState, p: Planet, topic: Topic) {
  const card = (
    id: string,
    href: string,
    params: Record<string, string | number> = {},
    scope = '',
  ) => ({ id: id + scope, href, text: t(`kit.job.${id}`, params) });
  const pending = (id: string) => !s.settings.lessons[id] || s.settings.lessons[id] === 'seen';
  const charter = '#home?section=charter';
  if (
    campaignOver(s) ||
    hostileViews(s, content).length ||
    openDecisions(s).length ||
    s.campaign.saleDueAt !== null
  )
    return null;
  if (topic !== 'home') {
    const { letter, figure, target } = visitGuide(s, topic, content);
    return {
      id: letter + String(topic),
      href: '',
      text: t(`letter.kit.${letter}`, { figure, coords: target ? formatCoords(target) : '' }),
    };
  }
  const ch = charterView(s, content);
  const high = s.settings.guidance === 'high';
  const scope = high ? ':' + String(s.charter.period) : '';
  const working = Object.values(s.planets).filter((world) => !world.occupation).length;
  if (ch.standing !== 'broken') {
    const f = collectionForecast(s, content);
    const when = formatWhen(s, ch.nextPickupAt - s.time);
    if (f && !s.charter.refusePickup && !f.current.onTrack) {
      const tip = collectionAdvice(s, f);
      const id = 'pickup:' + tip.key + scope + (high ? ':' + f.current.id : '');
      if (pending(id) || s.settings.guidance === 'low') {
        const danger = f.current.critical ? collectionDanger(f) + ' ' : '';
        const step =
          high &&
          tip.key === 'send' &&
          !s.charter.fillReserve &&
          (f.current.load.metal || f.current.load.crystal || f.plan.percent < 100)
            ? t('collection.step.commit', { world: planetName(s, f.current.id) })
            : '';
        const first = 'pickup:commit' + scope + ':' + f.current.id;
        if (step && pending(first)) return { id: first, href: charter, text: danger + step };
        return { id, href: charter, text: danger + tip.text };
      }
    }
    const multi = 'combined' + (high ? ':' + String(working) : '');
    if (working > 1 && !s.charter.refusePickup && pending(multi))
      return card(
        'combined',
        charter,
        { count: working, world: planetName(s, f?.current.id ?? s.charter.pickupPlanet ?? 'p1') },
        high ? ':' + String(working) : '',
      );
    if (
      high &&
      working > 1 &&
      f &&
      !ch.manifestOpen &&
      !s.charter.refusePickup &&
      f.current.onTrack &&
      !f.current.reserveOnly &&
      !f.current.covered
    ) {
      const id = 'pickup:protect' + scope + ':' + f.current.id;
      if (pending(id)) return { id, href: charter, text: collectionAdvice(s, f).text };
    }
    if (ch.arrears && pending('arrears' + scope))
      return card(
        'arrears',
        charter,
        { amount: formatExact(ch.arrears), notes: formatExact(readAccount(s).notes) },
        scope,
      );
    if (ch.carried && !ch.manifestOpen && pending('carry' + scope))
      return card('carry', charter, { amount: formatExact(ch.carried) }, scope);
    if (ch.manifestOpen && !s.charter.refusePickup) {
      const m = s.charter.manifest;
      if (pending('manifest' + scope))
        return card(
          'manifest',
          charter,
          {
            when,
            world: planetName(s, m?.lines[0]?.planetId ?? s.charter.pickupPlanet ?? 'p1'),
            notes: formatExact((m?.notes?.royalty ?? 0) + (m?.notes?.loan ?? 0)),
          },
          scope,
        );
      if (f?.current.onTrack && !f.current.covered && pending('filling' + scope))
        return card('filling', charter, { when }, scope);
      if ((!f || f.current.covered) && pending('covered' + scope))
        return card('covered', charter, { when }, scope);
    }
    if (
      !ch.manifestOpen &&
      s.charter.period > 0 &&
      !ch.arrears &&
      !ch.carried &&
      pending('receipt' + scope)
    ) {
      const receipt = s.inbox.findLast((r) => r.kind === 'collectionReceipt');
      if (
        receipt &&
        receipt.period === s.charter.period &&
        s.time - receipt.time < content.charter.manifestHoursBefore * 3600
      )
        return card(
          'receipt',
          charter,
          {
            royalty: formatExact(receipt.royaltyValue),
            loan: formatExact(receipt.loanValue),
            amount: formatExact(receipt.principal),
          },
          scope,
        );
    }
  }
  const ready = s.traders.pickups.find((o) => o.status === 'matched');
  if (ready && pending('match'))
    return card('match', '#trade', { world: planetName(s, ready.planetId) });
  if (s.campaign.founding?.stage === 'honoured' && !s.campaign.houseName && !ownsFlagship(s))
    return card('foundingDrive', '#shipyard');
  if (s.campaign.founding) return null;
  if (s.campaign.ending)
    return card('guarantee', '#fleet?mission=export', {
      count: Math.max(0, content.notes.founding.qualifyingExports - s.campaign.independentExports),
    });
  if (p.occupation || p.holding) return null;
  const worlds = Object.keys(s.planets).length;
  const flights = Object.values(s.fleets);
  const has = (id: string) => !!p.buildings[id] || p.queue.some((q) => q.building === id);
  const build = (id: string, level = 1) =>
    card(
      'build',
      '#planet',
      { name: t(`building.${id}.name`), level, world: planetName(s, p.id) },
      p.id + id + String(level),
    );
  if (
    !has('solarArray') ||
    (planetEconomy(s, p, content).energyFactorPermille < 1000 &&
      !p.queue.some((q) => q.building === 'solarArray'))
  )
    return build('solarArray', (p.buildings.solarArray ?? 0) + 1);
  if (!has('metalMine')) return build('metalMine');
  if (!has('crystalMine')) return build('crystalMine');
  if (!p.buildings.metalMine) return null;
  if (
    !s.charter.period &&
    !ch.manifestOpen &&
    !s.charter.refusePickup &&
    s.charter.standing !== 'broken' &&
    pending('collection')
  )
    return card('collection', charter, {
      when: formatDuration(ch.nextPickupAt - s.time),
      rate: safeReservePercent(s, content),
      world: planetName(s, s.charter.pickupPlanet ?? 'p1'),
    });
  if (
    s.settings.guidance === 'high' &&
    !s.campaign.exports &&
    !flights.some((f) => f.mission === 'export') &&
    s.charter.standing !== 'broken' &&
    p.ships.courier &&
    pending('sale')
  )
    return card('sale', '#fleet?mission=export');
  if (flights.some((f) => f.mission === 'export' && f.phase === 'returning'))
    return card('return', '#fleet');
  const study = (id: string, target: number): ReturnType<typeof card> | null => {
    if (s.research.queue.some((item) => item.research === id)) return null;
    const level = (s.research.levels[id] ?? 0) + 1;
    const req = researchRequires(content, id, level);
    if ((p.buildings.researchLab ?? 0) < req.labLevel)
      return p.queue.some((item) => item.building === 'researchLab')
        ? null
        : build('researchLab', req.labLevel);
    for (const [field, n] of Object.entries(req.research))
      if ((s.research.levels[field] ?? 0) < n) return study(field, n);
    return card(
      'research',
      '#research',
      { name: t(`research.${id}.name`), level: Math.min(target, level) },
      id + String(level),
    );
  };
  if (!has('shipyard')) {
    const level = content.buildingsById.shipyard?.requires.buildings.assemblyWorks ?? 0;
    if ((p.buildings.assemblyWorks ?? 0) < level)
      return p.queue.some((q) => q.building === 'assemblyWorks')
        ? null
        : build('assemblyWorks', level);
    return build('shipyard');
  }
  if (!p.buildings.shipyard) return null;
  if (pending('assay') && !s.traders.pickups.length) return card('assay', '#trade');
  if (s.discovered.length === 1) {
    if (flights.some((f) => f.mission === 'probe')) return null;
    const sensors = content.shipsById.probe?.requires.research.sensors ?? 0;
    if ((s.research.levels.sensors ?? 0) < sensors) return study('sensors', sensors);
    if (p.ships.probe) return card('survey', '#galaxy');
    return p.shipyard.some((o) => o.unit === 'probe') ? null : card('probe', '#shipyard');
  }
  if (worlds === 1) {
    if (flights.some((f) => f.mission === 'colonise')) return null;
    if (p.ships.colonyShip) return card('outpost', '#sites');
    const guide = outpostGuide(s, p);
    if (!guide || guide.action === 'paid') return null;
    const text = [guide.need, guide.funds, guide.payment, guide.advice].filter(Boolean).join(' ');
    if (s.settings.guidance === 'medium' && guide.conflict && pending('outpostConflict'))
      return { id: 'outpostConflict', href: guide.href, text };
    if (s.settings.guidance === 'medium')
      return guide.action === 'next' ? card('shipPlan', '#shipyard') : null;
    return {
      id: 'outpostStep:' + guide.key + ':' + guide.action + (guide.priority ? ':priority' : ''),
      href: guide.href,
      text,
    };
  }
  if (worlds > 1 && pending('worlds')) return card('worlds', '#planet');
  if (worlds > 1 && pending('routes')) return card('routes', '#fleet?tab=routes');
  if (Object.values(s.houses.houses).some((h) => h.war && !h.war.ended))
    return card('war', '#fleet');
  if (s.charter.standing !== 'broken') return card('risk', '#fleet?mission=export');
  if (p.ships.flagship && pending('earth')) return card('earth', '#fleet');
  return card('rights', '#galaxy');
}
