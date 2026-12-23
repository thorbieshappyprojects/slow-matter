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

export const UPDATED = '23 December 2026';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Cloudflare otherwise replaces mail links with a decoder script blocked by our CSP.
function emailLink(owner: Owner, label = owner.email): string {
  return `<!--email_off--><a href="mailto:${esc(owner.email)}">${esc(label)}</a><!--/email_off-->`;
}

function contact(owner: Owner): string {
  return `<p>${esc(owner.name)}<br>${owner.address.map(esc).join('<br>')}</p>
<p>${emailLink(owner)}</p>`;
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
  return `<h1>Slow Matter Privacy Policy</h1>
<p>Last updated ${UPDATED} · Android, iOS and playslowmatter.com</p>
<p class="lead">You can play offline without an account. Your saved games stay on your device. You choose whether to publish scores under a name other people can see.</p>
<p><a href="#remove">Remove a published score</a> · <a href="#contact">Contact the developer</a></p>

<h2>What stays on your device</h2>
<p>Slow Matter stores your games, a recovery copy, names you give to games and planets, and your preferences in the app’s private storage. The app does not upload your saves or screenshots. It has no ads, analytics or tracking tools.</p>
<p>To delete a game, open a different game, then go to <strong>Settings → Games</strong> and choose <strong>Delete</strong> beside the game you want to remove. Clearing app storage or uninstalling the app can erase all your progress. There is no server copy to restore.</p>
<p>If you allow notifications, the app schedules reminders on your device. Game details can appear on your lock screen. You can turn reminders off in Settings or in your phone’s notification controls.</p>

<h2>What happens when you publish scores</h2>
<p>Publishing is off by default. In <strong>Settings → Records</strong>, choose a name and tap <strong>Publish scores</strong> to share results. Use a nickname if you want to keep your real name private. This choice applies to eligible games on this device. The app sends updates when your results change or you tap <strong>Send now</strong>.</p>
<p>To calculate rankings and count achievements, the app sends the following data over HTTPS to playslowmatter.com.</p>
<ul>
<li>Your chosen name and a random player number generated on this device when you opt in. The number lets the server update your entries across games.</li>
<li>Your game slot number, difficulty, speed, record values and earned achievements.</li>
<li>The app version and build or platform, used to identify the submitting version.</li>
</ul>
<p><strong>What others see.</strong> The public <a href="/scores">Scores page</a> and its public data feed show the names, ranks and results of the top ten players on each board by difficulty and speed. Achievements appear as totals. Anyone can copy public results.</p>
<p><strong>What the server keeps.</strong> The score file contains your player number, latest name, best results and their game slots, achievements and submission times. The player number, slot numbers and times are private. The server checks the version information without saving it in the score file.</p>
<p>Publishing relies on your consent under Article 6(1)(a) GDPR. You can play the full game without publishing.</p>

<h2 id="remove">How to stop publishing or remove a score</h2>
<p>Choose <strong>Settings → Records → Stop publishing</strong> to stop future uploads. Your name and player number can remain on the device so you can resume later. Stopping uploads or deleting the app leaves earlier entries on the server.</p>
<p>To withdraw consent for existing entries and have them deleted, ${emailLink(owner, 'email the developer')} with your leaderboard name and, if possible, the board, difficulty and speed. These details help distinguish players who use the same name. Please keep your saved game private.</p>
<p>Unless you request deletion earlier, the developer keeps your score file entry for as long as the leaderboard operates. Removal cannot recall copies other people have saved.</p>

<h2>Website, hosting and security</h2>
<p>The website serves its own fonts and images. Its pages set no advertising or analytics cookies and use no analytics scripts. Opening a website link in the app sends a web request even if you keep score publishing off.</p>
<p>netcup GmbH hosts the website and score service in Germany. The web server is configured without access logs. To limit abuse, the score service holds IP addresses in memory for an hourly submission limit. It clears inactive entries during periodic checks as submissions arrive. IP addresses are excluded from the score file.</p>
<p>Cloudflare, Inc. handles HTTPS requests for the site and the score service. It processes request contents and connection information, including your IP address, requested address and browser details, to deliver and protect the service. This can involve processing in the United States. <a href="https://www.cloudflare.com/privacypolicy/" rel="noreferrer">Cloudflare’s privacy policy</a> explains its retention practices and transfer safeguards, including the EU–US Data Privacy Framework.</p>
<p>The legal basis for delivering the website and protecting the service is the developer’s legitimate interest in reliable operation and abuse prevention under Article 6(1)(f) GDPR.</p>

<h2>Reports from earlier TestFlight builds</h2>
<p>Earlier versions let testers send a screenshot, note, saved game, app and device details by tapping <strong>Send</strong>. The current app has no reporting feature. The developer uses earlier reports only to investigate problems and balance the game, with the tester’s consent under Article 6(1)(a) GDPR.</p>
<p>Reports are stored in Germany. The developer may use Claude by Anthropic PBC to analyse them, which can involve processing in the United States. <a href="https://www.anthropic.com/legal/privacy" rel="noreferrer">Anthropic’s privacy policy</a> describes its international transfers and safeguards. The developer deletes reports when they are no longer needed, within twelve months of receipt at the latest, or earlier if you withdraw consent by email.</p>

<h2 id="contact">Developer and privacy contact</h2>
<p>The developer responsible for the app and website is the data controller.</p>
${contact(owner)}
<p>If you write to the developer, your email address and message are used to answer your request. Correspondence is kept as long as needed to resolve it and meet legal obligations. The legal bases are the legitimate interest in answering inquiries and compliance with legal obligations under Articles 6(1)(f) and 6(1)(c) GDPR, respectively.</p>

<h2>Your rights</h2>
<p>You can ask for access, correction, erasure, restriction or a portable copy of your data where applicable. You may object to processing based on legitimate interests for reasons relating to your circumstances. You may withdraw consent at any time. This does not affect the lawfulness of processing before withdrawal.</p>
<p>Use the contact details above to exercise your rights or ask about transfer safeguards. You can also complain to a data protection authority, including the one where you live or work.</p>`;
}

export { esc };
