/**
 * Imprint, privacy policy and terms of service. The operator's name, address and email are personal data: they are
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

export function termsOfService(owner: Owner): string {
  return `<h1>Slow Matter Terms of Service</h1>
<p>Last updated 23 December 2026 · Android, iOS and playslowmatter.com</p>
<p class="lead">Slow Matter is a single-player game. You can play offline without a Slow Matter account. If the store charges for the game, you pay once. There are no subscriptions, in-app purchases or ads.</p>
<p><a href="#purchases">Purchases and refunds</a> · <a href="#scores">Public scores</a> · <a href="#contact">Get help</a></p>

<h2>Who provides the game</h2>
<p>The <a href="#contact">developer named below</a> provides Slow Matter, this website and the optional public leaderboard. These terms cover those services. The store identifies the seller for your purchase at checkout or on your receipt.</p>
<p>The charter you sign in the game is part of the story. Loans, collections, fines and trades use fictional resources. Missing a delivery can cost you ships or a planet, but it can never create a real debt or charge your payment method. In-game assets and scores have no cash value.</p>

<h2 id="purchases">Purchases and refunds</h2>
<p>When you buy the game, the store shows the price and currency before you confirm. The store handles payment, delivery and any eligible redownloads or family sharing. The purchase covers the store where you bought it. Switching between Android and iOS may require a separate purchase.</p>
<p>For a billing problem or refund request, use <a href="https://support.apple.com/en-us/118223" rel="noreferrer">Apple’s refund process</a> or <a href="https://support.google.com/googleplay/answer/2479637" rel="noreferrer">Google Play’s refund process</a>. You can also contact the seller directly. Uninstalling the game does not request a refund.</p>
<p>EU consumers generally have 14 days from the conclusion of an online purchase to withdraw without giving a reason. For paid digital content, this right can end early when supply begins if you expressly agreed to immediate delivery, acknowledged losing the right and received the required confirmation. To withdraw, clearly tell the seller within the applicable period. Your rights if the game is faulty are separate.</p>

<h2>Using the app</h2>
<p>You may install and play the game on compatible devices as permitted by the store licence and applicable law. Follow the store’s age and purchase rules. If you need a parent’s or guardian’s permission to buy or use the game, obtain it first.</p>
<p>The licence provided with your download governs that copy. For App Store downloads, see <a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/" rel="noreferrer">Apple’s standard licence</a> unless the store specifies another licence. These terms supplement the store rules. They preserve any rights you have under separate open source licences, including the project’s MIT licence.</p>

<h2>Saved games and reminders</h2>
<p>Time passes in an unpaused game even while the app is closed. Raids and collections can happen while you are away. Reminders are optional and depend on your device. A delayed or missed reminder does not pause the game.</p>
<p>The app saves your games and recovery copies on your device. Clearing app storage, uninstalling or losing the device can erase your progress. Reinstalling the app does not restore a saved game from the developer. Publishing a score does not back up a game.</p>

<h2 id="scores">Public scores and fair play</h2>
<p>Publishing is optional. If you choose <strong>Publish scores</strong> in <strong>Settings → Records</strong>, you allow the service to process your results and show your chosen name, rank and qualifying scores on the <a href="/scores">leaderboard</a> and its public data feed. Anyone can see and copy these entries. Use a nickname you are comfortable sharing.</p>
<ul>
<li>Submit results from your own eligible games. Do not fabricate scores, impersonate someone else or interfere with the service.</li>
<li>Keep personal contact details, harassment, threats and unlawful material out of public names.</li>
</ul>
<p>The developer may remove entries that break these rules or restrict abusive submissions. To report an entry or ask for a decision to be reviewed, <a href="#contact">contact the developer</a> with the name and board. You can continue playing offline.</p>
<p>Choose <strong>Stop publishing</strong> to stop future uploads. For existing entries, follow the <a href="/privacy#remove">instructions for requesting removal</a>. The <a href="/privacy">Privacy Policy</a> explains how data is handled.</p>

<h2>Updates, test builds and availability</h2>
<p>Use your store to check device compatibility and install updates. Test builds may expire or contain unfinished features. Saves from a test version may be incompatible with a later build. The website and leaderboard require an internet connection and may be temporarily unavailable during maintenance. Offline play works independently of these services.</p>

<h2>Consumer rights and changes</h2>
<p>Applicable law governs liability and your rights if the game is faulty. Depending on the circumstances, you may be entitled to a fix, a price reduction, termination and a refund, or damages. These terms preserve your statutory rights, including rights to necessary updates and security fixes.</p>
<p>Revisions will be dated on this page. Publishing a new version here does not by itself change the terms of an earlier purchase. Where the law requires notice or consent, the developer will provide notice or seek consent before a change applies.</p>

<h2 id="contact">Developer and support</h2>
${contact(owner)}
<p>For technical help, include your device model, the app version and a description of what happened. Please keep passwords and payment details out of your message. The <a href="/imprint">imprint</a> includes the developer’s consumer dispute resolution information.</p>`;
}

export { esc };
