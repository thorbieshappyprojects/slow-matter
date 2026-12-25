import type { Ending, Report } from '@slow-matter/core';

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

/** One picture per event in the Seam. */
const EVENT_ART: Record<string, string> = {
  flare: 'flare',
  debrisCrossing: 'debrisCrossing',
  distressCall: 'distressCall',
  derelictShip: 'derelictShip',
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
    case 'contractOffered':
      return storyImage('contractOffered');
    case 'contractFulfilled':
      return storyImage('contractFulfilled');
    case 'contractMissed':
      return storyImage('contractMissed');
    case 'colonyCaptured':
      return storyImage('colonyCaptured');
    case 'planetRetaken':
      return storyImage('planetRetaken');
    case 'houseWarEnded':
      return storyImage('houseWarEnded');
    case 'licenceArrived':
      return storyImage('licenceDelivery');
    case 'collected':
      return storyImage(Object.keys(report.ships).length > 0 ? 'quenchShipPickup' : 'importPickup');
    case 'letter':
      return storyImage(
        LETTER_ART[`${report.sender}.${report.letter}`] ?? LETTER_ART[report.letter],
      );
    default:
      return null;
  }
}

/** Letters with a header of their own: the sector mail editions and the captain's orders. */
const LETTER_ART: Record<string, string> = {
  missedRun: 'crewRequest',
  firstHouse: 'houseFoundedWide',
  collectionLastCall: 'collectionShip',
  collectionStock: 'collectionShip',
  collectionLate: 'kitDispatch',
  collectionDefault: 'takeoverNotice',
  packingSlip: 'lambdaPackingSlip',
  mailbag: 'orrelMailbag',
  reserveGauge: 'valeReserveGauge',
  twoSignatures: 'assayTwoSignatures',
  firstRing: 'quenchFirstRing',
  ownersCopy: 'lambdaOwnersCopy',
  junctionRecord: 'harbourOrders',
  junctionClue: 'harbourOrders',
  tankFarmClue: 'nerisTankFarm',
  openMarketIndependent: 'registryExit',
  tenderIndependent: 'registryExit',
  collectorOrdersEarly: 'impoundOrder',
  'mara.ticket': 'assayTicket',
  'neri.receipt': 'nerisTankFarm',
  'anik.orders': 'harbourOrders',
  tankFarm: 'nerisTankFarm',
  openMarket: 'registryExit',
  yardGate: 'quenchYardGate',
  captainsCopy: 'lambdaCaptainsCopy',
  passageBook: 'orrelPassageBook',
  whoseFuel: 'valeWhoseFuel',
  registryWindow: 'assayRegistryWindow',
  collectorOrders: 'impoundOrder',
  conflictPosition: 'conflictPosition',
  tender: 'registryExit',
  closingStatement: 'ledger',
  'quench.pact.pact': 'quenchEscort',
  'vale.pact.pact': 'valeReserveTanker',
  'orrel.pact.pact': 'orrelConvoySailing',
  'pact.ceasefire': 'ceasefireTerms',
  'pact.job': 'pactForecast',
  'crew.request': 'assaySupplyGuarantee',
  'crew.charterAsk': 'crewRequest',
  'assay.guaranteePaid': 'guaranteePaid',
};

/** The ending card, full screen: a tall picture for phones, a wide one for wider screens. */
export function endingArt(ending: Ending): { tall: string; wide: string } {
  if (ending === 'returned') {
    const art = storyImage('orrelConvoySailing') ?? '';
    return { tall: art, wide: art };
  }
  const name =
    ending === 'independent'
      ? 'independentCharter'
      : ending === 'charterWorldLost'
        ? 'charterWorldLost'
        : null;
  const tall = storyImage(name ? `${name}Tall` : 'forcedSale');
  const wide = storyImage(name ? `${name}Wide` : 'forcedSale');
  return { tall: tall ?? '', wide: wide ?? tall ?? '' };
}

/** The card when the founder's House is registered (3.0), full screen like an ending. */
export function houseFoundedArt(): { tall: string; wide: string } {
  const tall = storyImage('houseFoundedTall') ?? '';
  return { tall, wide: storyImage('houseFoundedWide') ?? tall };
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
  'lambda.tally': 'claimListing',
  'lambda.proof': 'oreFace',
  'lambda.seal': 'impoundOrder',
  'lambda.standard': 'ledger',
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
  mara: 'mara',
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
