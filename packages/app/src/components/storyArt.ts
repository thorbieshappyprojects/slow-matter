import type { Report } from '@slow-matter/core';

/**
 * Story art for 2.0 moments (docs/story/VISUALS.md): version 1 part A pictures that still fit,
 * resized into assets/story by the tools' asset script. A moment without a fitting picture shows
 * none; the missing ones are listed in docs/story/VISUALS.md.
 */
const images = import.meta.glob<string>('../assets/story/*.jpg', {
  eager: true,
  import: 'default',
});

export function storyImage(name: string | null): string | null {
  if (!name) return null;
  return images[`../assets/story/${name}.jpg`] ?? null;
}

/** The picture at the head of a dispatch, by what it reports. */
export function dispatchArt(report: Report): string | null {
  switch (report.kind) {
    case 'raidWarning':
      return storyImage(report.sighting ? null : 'raidWarning');
    case 'conquestScouts':
    case 'conquestUltimatum':
    case 'conquestLaunched':
      return storyImage('takeoverNotice');
    case 'planetOccupied':
      return storyImage('occupied');
    case 'battle':
      // A raid that broke through at one of the founder's worlds: the emptied depot.
      return report.defender.owner === 'player' &&
        report.planetId !== null &&
        report.outcome === 'attacker'
        ? storyImage('emptyDepot')
        : null;
    case 'decisionOffered':
      return report.event === 'distressCall' ? storyImage('breakerYard') : null;
    default:
      return null;
  }
}

/** The picture beside a lead step in the Leads tab. */
const LEAD_ART: Record<string, string> = {
  'mara.scales': 'instruments',
  'mara.ticket': 'assayTicket',
  'mara.tug': 'registration',
  'mara.meeting': 'convoy',
  'mara.lot': 'assayTicket',
};

export function leadArt(lead: string, step: string): string | null {
  if (lead === 'finding') return storyImage('oreFace');
  return storyImage(LEAD_ART[`${lead}.${step}`] ?? null);
}
