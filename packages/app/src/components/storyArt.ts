import type { Report } from '@slow-matter/core';

/**
 * Story art for 2.0 moments (docs/story/VISUALS.md): the 2.0 headers (N8 to N24) and the version 1
 * part A pictures that still fit, resized into assets/story by the tools' asset script. A moment
 * without a fitting picture shows none.
 */
const images = import.meta.glob<string>('../assets/story/*.jpg', {
  eager: true,
  import: 'default',
});

export function storyImage(name: string | null | undefined): string | null {
  if (!name) return null;
  return images[`../assets/story/${name}.jpg`] ?? null;
}

/** One picture per event in the Seam; the derelict has none of its own yet. */
const EVENT_ART: Record<string, string> = {
  flare: 'flare',
  debrisCrossing: 'debrisCrossing',
  distressCall: 'breakerYard',
  warClosesRoute: 'routeClosedByWar',
  pumpingMine: 'pumpingMine',
  deadCourier: 'deadCourier',
  exposedVein: 'exposedVein',
  discountedCargo: 'discountedCargo',
  coolantLeak: 'coolantLeak',
  evacuationConvoy: 'evacuationConvoy',
  cargoAudit: 'cargoAudit',
};

export function eventArt(event: string): string | null {
  return storyImage(EVENT_ART[event]);
}

/** The picture at the head of a dispatch, by what it reports. */
export function dispatchArt(report: Report): string | null {
  switch (report.kind) {
    case 'raidWarning':
      return storyImage(report.sighting ? 'fleetSighting' : 'raidWarning');
    case 'fleetSighting':
      return storyImage('fleetSighting');
    case 'solarFlare':
      return storyImage('flare');
    case 'conquestScouts':
    case 'conquestUltimatum':
    case 'conquestLaunched':
      return storyImage('takeoverNotice');
    case 'planetOccupied':
      return storyImage('occupied');
    case 'battle':
      // A House met an export on its way: the interception.
      if (report.attacker.owner === 'house' && report.planetId === null)
        return storyImage('interception');
      // A raid that broke through at one of the founder's worlds: the emptied depot.
      return report.defender.owner === 'player' &&
        report.planetId !== null &&
        report.outcome === 'attacker'
        ? storyImage('emptyDepot')
        : null;
    case 'decisionOffered':
      return eventArt(report.event);
    default:
      return null;
  }
}

/** The ending card, full screen: a tall picture for phones, a wide one for wider screens. */
export function endingArt(ending: 'independent' | 'forcedSale'): { tall: string; wide: string } {
  const tall = storyImage(ending === 'independent' ? 'independentCharterTall' : 'forcedSale');
  const wide = storyImage(ending === 'independent' ? 'independentCharterWide' : 'forcedSale');
  return { tall: tall ?? '', wide: wide ?? tall ?? '' };
}

/** The picture beside a lead step in the Leads tab. */
const LEAD_ART: Record<string, string> = {
  'mara.scales': 'instruments',
  'mara.pipe': 'pipeFromPad',
  'mara.ticket': 'assayTicket',
  'mara.tug': 'registration',
  'mara.meeting': 'convoy',
  'mara.lot': 'assayTicket',
  'southCut.panel': 'southCut',
  'neri.receipt': 'nerisTankFarm',
  'anik.orders': 'harbourOrders',
};

export function leadArt(lead: string, step: string): string | null {
  if (lead === 'finding') return storyImage('oreFace');
  return storyImage(LEAD_ART[`${lead}.${step}`]);
}

/** The sender mark before a letter in the inbox (N6): a 24 px line icon, "senders/<file>". */
const SENDER_MARK: Record<string, string> = {
  kit: 'kit',
  log: 'instruments',
  assay: 'assay',
  clerk: 'collections_clerk',
  lambda: 'house_lambda',
  quench: 'house_quench',
  vale: 'house_vale',
  orrel: 'house_orrel',
};

export function senderMark(report: Report): string | null {
  if (report.kind === 'letter') {
    const mark = SENDER_MARK[report.sender];
    return mark ? `senders/${mark}` : null;
  }
  if (report.kind === 'collectionManifest' || report.kind === 'collectionReceipt')
    return 'senders/collections_clerk';
  return null;
}
