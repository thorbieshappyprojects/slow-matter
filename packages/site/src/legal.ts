/**
 * Imprint and privacy policy. The operator's name, address and email are personal data: they are
 * read at build time from `site.env` in the repository root (gitignored, see
 * deploy/site.env.example), never stored in git. Without them the pages show a marker, and
 * scripts/site-deploy.sh refuses to upload.
 */

export interface Owner {
  name: string;
  /** Address lines. */
  address: string[];
  email: string;
}

export const MISSING = '[to be filled in site.env]';

export const UPDATED = '18 December 2026';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function contact(owner: Owner): string {
  return `<p>${esc(owner.name)}<br>${owner.address.map(esc).join('<br>')}</p>
<p>Email: <a href="mailto:${esc(owner.email)}">${esc(owner.email)}</a></p>`;
}

export function imprint(owner: Owner): string {
  return `<h1>Imprint</h1>
<p class="lead">Impressum. Information according to § 5 DDG.</p>
${contact(owner)}
<h2>Responsible for the content</h2>
<p>According to § 18 (2) MStV:</p>
<p>${esc(owner.name)}<br>${owner.address.map(esc).join('<br>')}</p>
<h2>Consumer dispute resolution</h2>
<p>I am neither willing nor obliged to take part in dispute resolution proceedings before a consumer arbitration board.</p>`;
}

export function privacy(owner: Owner): string {
  return `<h1>Privacy</h1>
<p class="lead">What this website and the Slow Matter app do with your data. Last updated ${UPDATED}.</p>

<h2>Who is responsible</h2>
${contact(owner)}

<h2>This website</h2>
<p>The site is a set of static pages. It sets no cookies, runs no analytics or tracking, and loads nothing from other services: fonts and pictures come from this server.</p>
<p>The server is rented from netcup GmbH in Germany. Its web server keeps no access logs.</p>
<p>Pages are delivered through Cloudflare, Inc., which protects the site and passes requests on to the server. To do that, Cloudflare processes connection data such as your IP address, the page requested and your browser details, and may process them in the United States. Cloudflare is certified under the EU-U.S. Data Privacy Framework. The legal basis is Art. 6 (1) (f) GDPR: the legitimate interest in delivering the site securely and reliably.</p>

<h2>The app</h2>
<p>Slow Matter keeps your games on your device. It has no account, no analytics and no advertising. By default it collects nothing and sends nothing anywhere. Optional notifications are scheduled on the device. Game recovery copies are private to the app. Removing the app or clearing its storage can erase your games.</p>

<h2>Published scores</h2>
<p>The game sends scores only if you turn on Publish scores in Settings. Then it sends to this server:</p>
<ul>
<li>the name you chose, which is shown publicly on the <a href="/scores">Scores</a> page,</li>
<li>a random player number made on your device, which is never shown and keeps your entries together,</li>
<li>the app version and build,</li>
<li>the game’s slot number, difficulty and speed,</li>
<li>the records and achievements listed on the Scores page.</li>
</ul>
<p>None of it is linked to your identity: there is no account and no email address. Your IP address is used in memory only, to limit how many scores one address can send per hour. It is not stored.</p>
<p>The legal basis is your consent, Art. 6 (1) (a) GDPR, given by turning on Publish scores. Turning it off in Settings stops the sending. To have entries already published removed, write to the address above. Published scores are kept for as long as the Scores page runs.</p>

<h2>Earlier test builds</h2>
<p>Screenshot reporting has been removed. The following information applies to reports voluntarily sent through earlier test builds.</p>
<p>The reports are used only to find and fix problems and to balance the game. They are stored on the server in Germany and read by the developer, who analyses them with the help of the AI assistant Claude by Anthropic PBC (United States). The legal basis is your consent, Art. 6 (1) (a) GDPR, given by tapping Send. You can withdraw it at any time by email; reports already sent are then deleted.</p>
<p>Reports are deleted once they are no longer needed for testing, at the latest twelve months after they arrive.</p>

<h2>Your rights</h2>
<p>You have the right to access, rectification, erasure and restriction of processing of your data, to data portability, and to object to processing based on legitimate interest. You can withdraw consent at any time with effect for the future. Write to the address above.</p>
<p>You also have the right to lodge a complaint with a data protection supervisory authority.</p>`;
}

export { esc };
