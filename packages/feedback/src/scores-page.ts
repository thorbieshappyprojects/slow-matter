import {
  DIFFICULTIES,
  SCORES,
  SPEEDS,
  type Difficulty,
  type Speed,
  type Standings,
  type Unit,
} from './scores.ts';

/**
 * The Scores page on playslowmatter.com, rendered by the inbox server. It wears the site's own
 * chrome and stylesheet (/style.css), but cannot import packages/site at runtime: the server is
 * deployed as bare source files. Keep SITE, NAV, LEGAL_NAV and FOOTER in step with
 * packages/site/src/copy.ts (scores.test.ts checks it).
 *
 * No scripts and no inline styles: the site's CSP allows neither.
 */

export const SITE = { title: 'Slow Matter', url: 'https://playslowmatter.com' };

export const NAV = [
  { href: '/', label: 'The game' },
  { href: '/briefing', label: 'Briefing' },
  { href: '/glossary', label: 'Glossary' },
  { href: '/scores', label: 'Scores' },
];

export const LEGAL_NAV = [
  { href: '/imprint', label: 'Imprint' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms of Service' },
];

export const FOOTER = 'Slow Matter. One planet, one charter, one debt.';

export const PAGE = {
  title: 'Scores',
  description:
    'Records and achievements sent in by Slow Matter founders who chose to publish them.',
  intro:
    'Sent in only by founders who chose to, under a name they picked. The game runs offline, so nothing here is verified.',
  difficulty: 'Difficulty',
  speed: 'Speed',
  rank: 'Rank',
  name: 'Founder',
  value: 'Record',
  empty: 'No one on this board yet.',
  achievements: 'Achievements',
  earned: (n: number) =>
    n === 0 ? 'Not earned yet' : n === 1 ? 'Earned by 1 founder' : `Earned by ${count(n)} founders`,
};

export const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Whole number with thousands separators, without relying on the runtime's locale data. */
function count(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatValue(value: number, unit: Unit): string {
  switch (unit) {
    case 'days': {
      const days = (Math.round(value * 10) / 10).toFixed(1);
      return `${days} ${days === '1.0' ? 'day' : 'days'}`;
    }
    case 'level':
      return `Level ${count(value)}`;
    case 'count':
      return count(value);
    case 'resources':
      return count(value);
  }
}

const query = (difficulty: Difficulty, speed: Speed) =>
  `/scores?difficulty=${difficulty}&speed=${encodeURIComponent(speed)}`;

function chrome(body: string, canonical: string): string {
  const link = (l: { href: string; label: string }) =>
    `<a href="${l.href}"${l.href === '/scores' ? ' aria-current="page"' : ''}>${esc(l.label)}</a>`;
  const full = `${PAGE.title} · ${SITE.title}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(full)}</title>
<meta name="description" content="${esc(PAGE.description)}">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(PAGE.description)}">
<meta property="og:image" content="${SITE.url}/art/claimListing.jpg">
<link rel="canonical" href="${SITE.url}${esc(canonical)}">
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
<nav>${LEGAL_NAV.map(link).join('')}</nav>
</footer>
</body>
</html>
`;
}

/** The whole Scores page for one difficulty and speed. */
export function scoresPage(s: Standings): string {
  const current = (on: boolean) => (on ? ' aria-current="page"' : '');
  const difficulties = DIFFICULTIES.map(
    (d) =>
      `<a href="${esc(query(d, s.speed))}"${current(d === s.difficulty)}>${esc(SCORES.difficulties[d])}</a>`,
  ).join('');
  const speeds = SPEEDS.map(
    (v) =>
      `<a href="${esc(query(s.difficulty, v))}"${current(v === s.speed)}>${esc(SCORES.speeds[v])}</a>`,
  ).join('');
  const boards = s.boards
    .map((b) => {
      const def = SCORES.boards[b.id];
      const rows =
        b.rows.length === 0
          ? `<p class="empty">${esc(PAGE.empty)}</p>`
          : `<table class="board">
<thead><tr><th scope="col">${esc(PAGE.rank)}</th><th scope="col">${esc(PAGE.name)}</th><th scope="col">${esc(PAGE.value)}</th></tr></thead>
<tbody>
${b.rows.map((r) => `<tr><td>${String(r.rank)}</td><td>${esc(r.name)}</td><td>${esc(formatValue(r.value, def.unit))}</td></tr>`).join('\n')}
</tbody>
</table>`;
      return `<section>
<h2>${esc(def.title)}</h2>
${rows}
</section>`;
    })
    .join('\n');
  const achievements = s.achievements
    .map((a) => {
      const def = SCORES.achievements[a.id];
      return `<div><img class="badge" src="/art/achievements/${esc(a.id)}.svg" alt="" width="28" height="28"><dt>${esc(def.title)}</dt><dd>${esc(def.description)}</dd><dd class="earned">${esc(PAGE.earned(a.earned))}</dd></div>`;
    })
    .join('\n');
  return chrome(
    `<h1>${esc(PAGE.title)}</h1>
<img class="art" src="/art/scores.jpg" alt="" loading="lazy">
<p class="lead">${esc(PAGE.intro)}</p>
<div class="switch">
<div><span>${esc(PAGE.difficulty)}</span><nav aria-label="${esc(PAGE.difficulty)}">${difficulties}</nav></div>
<div><span>${esc(PAGE.speed)}</span><nav aria-label="${esc(PAGE.speed)}">${speeds}</nav></div>
</div>
${boards}
<section>
<h2>${esc(PAGE.achievements)}</h2>
<dl class="terms">
${achievements}
</dl>
</section>`,
    query(s.difficulty, s.speed),
  );
}

/** The same standings as JSON: titles, units and formatted values included. */
export function scoresJson(s: Standings): unknown {
  return {
    difficulty: s.difficulty,
    speed: s.speed,
    founders: s.founders,
    boards: s.boards.map((b) => ({
      id: b.id,
      ...SCORES.boards[b.id],
      top: b.rows.map((r) => ({ ...r, text: formatValue(r.value, SCORES.boards[b.id].unit) })),
    })),
    achievements: s.achievements.map((a) => ({ ...SCORES.achievements[a.id], ...a })),
  };
}
