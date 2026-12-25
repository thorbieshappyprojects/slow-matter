/**
 * Builds the static site for playslowmatter.com into packages/site/dist (docs/WEBSITE.md).
 * Game text, the glossary and the numbers come from @slow-matter/content; the app supplies the pictures.
 * The legal pages read the operator's details from site.env (see legal.ts).
 *
 *   pnpm --filter @slow-matter/site build
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent, translate } from '@slow-matter/content';
import { BRIEFING, FOOTER, GLOSSARY, HOME, LEGAL_NAV, NAV, SITE } from './copy';
import { MISSING, esc, imprint, privacy, termsOfService, type Owner } from './legal';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..', '..');
const app = join(root, 'packages', 'app');
const out = join(here, '..', 'dist');

const content = loadContent();
const t = (key: string, params?: Record<string, string | number>) =>
  translate(content.locale, key, params);

/** Text with paragraphs separated by blank lines, as the game writes it. */
const paragraphs = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((p) => `<p>${esc(p.trim())}</p>`)
    .join('\n');

function readOwner(): { owner: Owner; complete: boolean } {
  const file = join(root, 'site.env');
  const values: Record<string, string> = {};
  if (existsSync(file))
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const m = /^\s*([A-Z_]+)\s*=\s*(.*)\s*$/.exec(line);
      if (m?.[1] && m[2] !== undefined) values[m[1]] = m[2].replace(/^"(.*)"$/, '$1');
    }
  const name = values.SITE_OWNER_NAME ?? '';
  const address = (values.SITE_OWNER_ADDRESS ?? '')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);
  const email = values.SITE_OWNER_EMAIL ?? '';
  const complete = name !== '' && address.length > 0 && email !== '';
  return {
    owner: {
      name: name || MISSING,
      address: address.length > 0 ? address : [MISSING],
      email: email || MISSING,
    },
    complete,
  };
}

function page(path: string, title: string, body: string, description = SITE.description): string {
  const link = (l: { href: string; label: string }) =>
    `<a href="${l.href}"${l.href === path ? ' aria-current="page"' : ''}>${esc(l.label)}</a>`;
  const full = path === '/' ? SITE.title : `${title} · ${SITE.title}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${SITE.url}/art/claimListing.jpg">
<link rel="canonical" href="${SITE.url}${path}">
<link rel="icon" href="/icon-192.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/style.css">
</head>
<body>
<header class="top">
<a class="brand" href="/">${esc(SITE.title)}</a>
<nav>${NAV.map(link).join('')}</nav>
</header>
<main>
${body}
</main>
<footer>
<p>${esc(FOOTER)}</p>
<nav>${LEGAL_NAV.map(link).join('')}<a href="/fonts/OFL.txt">${esc(t('website.fontLicense'))}</a></nav>
</footer>
</body>
</html>
`;
}

const picture = (name: string, alt = '') =>
  `<img class="art" src="/art/${name}.jpg" alt="${esc(alt)}" loading="lazy">`;

function home(): string {
  return page(
    '/',
    SITE.title,
    `<section class="hero">
${picture('claimListing')}
<h1>${esc(t('game.title'))}</h1>
<p class="tagline">${esc(t('game.tagline'))}</p>
</section>
<section>
${HOME.pitch.map((p) => `<p>${esc(p)}</p>`).join('\n')}
<p class="status">${esc(HOME.status)}</p>
</section>
<section>
<h2>${esc(HOME.worldTitle)}</h2>
${HOME.world.map((p) => `<p>${esc(p)}</p>`).join('\n')}
</section>
<section>
<h2>${esc(HOME.housesTitle)}</h2>
<dl class="houses">
${HOME.houses.map((h) => `<div><dt>${esc(t(`house.${h.id}.name`))}</dt><dd>${esc(h.text)}</dd></div>`).join('\n')}
</dl>
</section>
<section>
<h2>${esc(HOME.regionsTitle)}</h2>
<p>${esc(HOME.regions)}</p>
<ol class="regions">
${[1, 2, 3, 4, 5].map((r) => `<li>${esc(t(`region.${String(r)}.name`))}</li>`).join('\n')}
</ol>
</section>
<p class="more"><a class="button" href="/briefing">${esc(HOME.readMore)}</a> <a href="/glossary">${esc(HOME.glossaryLink)}</a></p>`,
  );
}

const briefingSlides = [
  { id: 'matter', art: 'quenchFirstRing' },
  { id: 'sign', art: 'claimListing' },
  { id: 'landing', art: 'workshop' },
  { id: 'chart', art: 'kitDispatch' },
];

function briefing(): string {
  const c = content.charter;
  const home = content.planets.homeSystem;
  const params = {
    system: home,
    coords: t('coords', { system: home, slot: content.planets.homeworld.slot }),
    loan: c.loanPrincipal.toLocaleString('en-GB'),
    royalty: Math.round((c.royaltyShare.num * 100) / c.royaltyShare.den),
    share: Math.round((c.loanShare.num * 100) / c.loanShare.den),
    days: c.periodDays,
  };
  return page(
    '/briefing',
    BRIEFING.title,
    `<h1>${esc(BRIEFING.title)}</h1>
<p class="lead">${esc(BRIEFING.intro)}</p>
${briefingSlides
  .map(
    (s) => `<article class="slide">
${picture(s.art)}
<h2>${esc(t(`intro.${s.id}.title`, params))}</h2>
${paragraphs(t(`intro.${s.id}.body`, params))}
</article>`,
  )
  .join('\n')}`,
  );
}

function glossary(): string {
  const terms = content.glossary.terms
    .map((id) => ({ name: t(`term.${id}.name`), text: t(`term.${id}.text`) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return page(
    '/glossary',
    GLOSSARY.title,
    `<h1>${esc(GLOSSARY.title)}</h1>
<p class="lead">${esc(GLOSSARY.intro)}</p>
<dl class="terms">
${terms.map((x) => `<div><dt>${esc(x.name)}</dt><dd>${esc(x.text)}</dd></div>`).join('\n')}
</dl>`,
  );
}

function notFound(): string {
  return page(
    '/404',
    'Not found',
    `<h1>Not on the chart</h1><p><a href="/">Back to the game</a></p>`,
  );
}

const { owner, complete } = readOwner();
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'art'), { recursive: true });
mkdirSync(join(out, 'fonts'), { recursive: true });

const pages: Record<string, string> = {
  'index.html': home(),
  'briefing.html': briefing(),
  'glossary.html': glossary(),
  'imprint.html': page('/imprint', 'Imprint', imprint(owner)),
  'privacy.html': page(
    '/privacy',
    'Privacy Policy',
    privacy(owner),
    'How Slow Matter handles saved games, reminders and optional public scores on Android, iOS and playslowmatter.com. Find out how to remove a score or contact the developer.',
  ),
  'terms.html': page(
    '/terms',
    'Terms of Service',
    termsOfService(owner),
    'Terms for Slow Matter on Android and iOS, including one-time purchases, refunds, saved games, optional public scores and developer support.',
  ),
  '404.html': notFound(),
};
for (const [name, html] of Object.entries(pages)) writeFileSync(join(out, name), html);

copyFileSync(join(here, 'style.css'), join(out, 'style.css'));
for (const { art } of briefingSlides)
  copyFileSync(join(app, 'src', 'assets', 'story', `${art}.jpg`), join(out, 'art', `${art}.jpg`));
// Achievement badges for the Scores page, served as files: an <img> does not inherit the page's
// colour, so the line colour is fixed to Starlight here.
mkdirSync(join(out, 'art', 'achievements'), { recursive: true });
const badges = join(here, '..', '..', '..', 'visuals', 'icons', 'achievements');
for (const file of readdirSync(badges).filter(
  (f) => f.endsWith('.svg') && !f.includes('_unearned'),
))
  writeFileSync(
    join(out, 'art', 'achievements', file),
    readFileSync(join(badges, file), 'utf8').replaceAll('currentColor', '#FFECD9'),
  );
// Website-only art (visuals/app_ready/website, sized by the tools' asset script into packages/site/art).
for (const art of ['scores'])
  copyFileSync(join(here, '..', 'art', `${art}.jpg`), join(out, 'art', `${art}.jpg`));
for (const icon of ['icon-192.png', 'apple-touch-icon.png'])
  copyFileSync(join(app, 'public', icon), join(out, icon));
const jost = join(
  here,
  '..',
  'node_modules',
  '@fontsource-variable',
  'jost',
  'files',
  'jost-latin-wght-normal.woff2',
);
copyFileSync(jost, join(out, 'fonts', 'jost.woff2'));
copyFileSync(join(dirname(jost), '..', 'LICENSE'), join(out, 'fonts', 'OFL.txt'));
writeFileSync(
  join(out, 'robots.txt'),
  `User-agent: *\nAllow: /\nSitemap: ${SITE.url}/sitemap.xml\n`,
);
writeFileSync(
  join(out, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...NAV, ...LEGAL_NAV].map(({ href }) => `<url><loc>${SITE.url}${esc(href)}</loc></url>`).join('\n')}
</urlset>
`,
);
// The deploy script refuses an upload while the legal pages are incomplete.
writeFileSync(join(out, '.legal'), complete ? 'complete\n' : 'missing\n');
console.log(
  `site built in ${out}${complete ? '' : ' (legal details missing: fill in site.env before deploying)'}`,
);
