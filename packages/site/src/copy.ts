/**
 * The site's own words (docs/WEBSITE.md). Game text comes from packages/content/locales/en.json, so
 * the site never drifts from the game; this file holds only what the game does not say itself.
 * House style as in the game: plain, noir, no exclamation marks, no dashes.
 */

export const SITE = {
  title: 'Slow Matter',
  url: 'https://playslowmatter.com',
  description:
    'A slow strategy game for iPhone. A proven claim, a House loan, and a mine that runs in real time whether the app is open or not.',
};

export const NAV = [
  { href: '/', label: 'The game' },
  { href: '/briefing', label: 'Briefing' },
  { href: '/glossary', label: 'Glossary' },
  // Served by the inbox server (packages/feedback/src/scores-page.ts), which copies this nav.
  { href: '/scores', label: 'Scores' },
];

export const LEGAL_NAV = [
  { href: '/imprint', label: 'Imprint' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms of Service' },
];

export const HOME = {
  pitch: [
    'The Assay registers your mining charter in system 20. House Lambda finances the equipment. The royalty is due every week, and the collection ship keeps its schedule.',
    'Slow Matter runs in real time. Mines fill their stores while the phone is in your pocket, builds and flights take hours, and a raid announced for tonight arrives tonight. You check in, give orders, and come back later.',
  ],
  status: 'In testing on TestFlight. The App Store release follows.',
  worldTitle: 'The Seam',
  world: [
    'Iron and other elements can enter the slow state. When a field bends space around slow matter, the bend lingers briefly after the field is switched off. Earth foundries make slow iron. In the Seam miners dig it out of the ground. Transit drives use rings of it to shorten distances. Every transit costs fuel and needs a braking reserve.',
    'Four Houses grew from the firms that built freight between the stars. Each is run by a Chair appointed by family trusts. The Assay weighs and certifies cargo for everyone. Breakers came from licensed shipbreakers and now take what is not guarded.',
  ],
  housesTitle: 'The Houses',
  houses: [
    {
      id: 'lambda',
      text: 'Foundries and charters. They sponsor your claim and collect the royalty.',
    },
    { id: 'quench', text: 'Shipyards. Their yards at Forge build the hulls.' },
    { id: 'vale', text: 'Fuel. They sell it at the far stops.' },
    { id: 'orrel', text: 'Mail, passengers and the routes home.' },
  ],
  regionsTitle: 'Forty systems, five regions',
  regions:
    'Ten systems are recognized as Lambda’s. In the other thirty another House claims the same ground.',
  readMore: 'Read the briefing',
  glossaryLink: 'The terms, in the glossary',
};

export const BRIEFING = {
  title: 'The briefing',
  intro: 'From an Earth foundry to your first mine. The fifth and final page is in the game.',
};

export const GLOSSARY = {
  title: 'Glossary',
  intro: 'The words the Seam uses, as the game explains them.',
};

export const FOOTER = 'Slow Matter. One planet, one charter, one debt.';
