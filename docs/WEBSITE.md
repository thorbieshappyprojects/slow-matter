# playslowmatter.com and the public scores service

The public site and voluntary score publishing share the same deployment. The existing `feedback` service and data directory names are retained for upgrades.

```
visitor / app ──HTTPS──▶ Cloudflare ──▶ Cloudflare Tunnel ◀── cloudflared ──▶ web (Caddy, :80)
                                          (outbound only)                      ├─ /        static site
                                                                               └─ /api/*, /scores ──▶ feedback (Node, :8080)
                                                                                                      writes /opt/slow-matter/feedback/
```

- **Site** (`packages/site`): static pages built by `src/build.ts`: the game, the briefing, the glossary, imprint, [Privacy Policy](https://playslowmatter.com/privacy) and [Terms of Service](https://playslowmatter.com/terms). The nav also links the Scores page, which the inbox renders. Game text, the glossary and numbers come from `@slow-matter/content`. Pictures come from the app. The site declares its own Jost dependency and copies the font and licence directly from it. The site's own words are in `src/copy.ts`. Nothing sealed is used: only the briefing and terms the player sees at the start, and the world paragraph of `docs/story/STORY.md`.
- **Service** (`packages/feedback`) handles health checks, scores and the public board. The retired upload route returns 404. Deployment leaves prior private reports untouched. Review retention independently.
- **Scores** (`packages/feedback/src/scores.ts`, `scores-page.ts`): opt in public high scores, in the same Node process. See [Scores](#scores).
- **App** (`packages/app/src/game/scores.ts`) sends a score only after opt-in. Screenshots, notes and saves have no upload path.
- **Legal details**: the operator's name, address and email are personal data and never go into git. The build reads them from `site.env` in the repository root (gitignored; template `deploy/site.env.example`). Without them the pages show a marker and the deploy script refuses.

It runs on the netcup VPS as its own Compose project in **`/opt/slow-matter`**, beside the other stacks there, which it never touches. It publishes no port.

Compose pins all three images by digest. Dependabot checks for updates weekly. Run `bash scripts/check-images.sh` with Docker before changing pins. CI checks the Caddy configuration, the tunnel executable and score persistence after a Node 24 restart using disposable storage. The test and deployment use the same source list in `scripts/score-files.sh`.

| File | Purpose |
|---|---|
| `deploy/compose.yml` | Compose project `slow-matter`: `web` (Caddy), `feedback` (Node), `tunnel` (cloudflared) |
| `deploy/Caddyfile` | static site, `/api/*` to the inbox, security and cache headers, 404 page |
| `deploy/deploy.env.example` | template for the local, gitignored `deploy.env` (SSH target, folder, URL) |
| `deploy/site.env.example` | template for the local, gitignored `site.env` (imprint and privacy details) |
| `scripts/site-deploy.sh` | build, refuse unsafe or incomplete builds, upload site, config and inbox, bring the stack up |
| `scripts/site-verify.sh` | read-only checks of the live site and inbox |
| `scripts/scores-remove.sh` | list or remove a founder's published scores |

## One-time setup

Steps marked **owner** need your accounts or the server. Secrets (the tunnel token) never pass through the chat.

### 1. Cloudflare (owner, in the dashboard)

**a. The domain.** If `playslowmatter.com` is not on Cloudflare yet: Cloudflare dashboard, **Add a domain**, enter `playslowmatter.com`, choose the **Free** plan, and let it import the existing DNS records (delete any old A or CNAME records for `@` and `www`; the tunnel creates its own). Cloudflare then shows two nameservers. At the registrar where you bought the domain, replace its nameservers with those two. The domain shows **Active** in Cloudflare once the change has spread, usually within an hour, at most a day. If you bought the domain at Cloudflare Registrar, it is already there: skip this step.

**b. The tunnel.** Zero Trust (left menu in the dashboard), **Networks → Tunnels → Create a tunnel**, type **Cloudflared**, name `slow-matter`. Pick **Docker** as the environment and copy only the token: the long string after `--token`, starting `eyJ`. Do not run the command it shows, and never press "Refresh token". Keep the token in your clipboard for step 2.

**c. Routes.** In the tunnel, **Routes → Add route → Published application**, twice:

| Hostname | Service URL |
|---|---|
| `playslowmatter.com` | `http://web:80` |
| `www.playslowmatter.com` | `http://web:80` |

This creates the DNS records for both names. No Access application: the site is public. Do not change the other tunnels or their applications.

**d. HTTPS and www.** For the domain: **SSL/TLS → Edge Certificates**, turn on **Always Use HTTPS**, and set **Minimum TLS Version** to 1.2. Then **Rules → Redirect Rules → Create rule from template → "Redirect from WWW to root"**, and deploy it.

**e. Optional rate limiting.** Apply edge rate limits to `/api/scores` if needed. Keep normal submissions and OPTIONS preflight working.

### 2. The server (owner, or Claude once SSH works from this Mac)

As `deploy` on the VPS (root login is disabled; Docker is installed):

```sh
sudo install -d -m 750 -o deploy -g deploy /opt/slow-matter
install -d -m 755 /opt/slow-matter/site /opt/slow-matter/feedback-server
install -d -m 750 /opt/slow-matter/feedback
```

**Token and ids (owner only).** Run this, then type the two `FEEDBACK_` lines it prints, then `TUNNEL_TOKEN=` and paste the token, press Enter, then Ctrl-D. The token goes straight into the file on the server and never into shell history or the chat:

```sh
ssh deploy@SERVER 'echo "FEEDBACK_UID=$(id -u)"; echo "FEEDBACK_GID=$(id -g)"; umask 077 && cat > /opt/slow-matter/.env'
```

The file should end up with three lines: `FEEDBACK_UID=…`, `FEEDBACK_GID=…`, `TUNNEL_TOKEN=eyJ…`.

### 3. On the Mac

- `deploy.env` in the repository root holds the SSH target, folder and URL (already written, gitignored). `ssh -o BatchMode=yes deploy@SERVER true` must succeed without a prompt. From this Mac it was refused (no key for `deploy` here yet): add your key, or run the deploy from the Mac that has it. fail2ban bans an address for an hour after 5 failed logins, so do not retry in a loop.
- `site.env` in the repository root: copy `deploy/site.env.example` and fill in the name, address and email for the imprint and privacy pages. Review all three legal pages before launch. The developer contact is shared across them.

### 4. First deploy

```sh
scripts/site-deploy.sh --dry-run   # build, show what would be uploaded
scripts/site-deploy.sh             # upload, then docker compose up -d
scripts/site-verify.sh             # read-only checks
```


## Updates

```sh
scripts/site-deploy.sh --dry-run
scripts/site-deploy.sh
scripts/site-verify.sh
```

The script rebuilds the site, uploads it with `--delete`, uploads `compose.yml`, the `Caddyfile` and the scores service code, runs `docker compose up -d`, and restarts `feedback` and `web` when their code or config changed. Deploy only when the owner asks. Confirm the footer on both the homepage and the separately served Scores page links to `/terms`. Check the live policy date and mail links after deployment.

## Scores

Players who turn on Publish scores in Settings send their records and achievements; `playslowmatter.com/scores` shows them. The game runs offline, so nothing is verified, and the page says so.

- The game and service use `packages/feedback/src/scoreName.ts` for public names. Both normalize to NFC, trim and collapse whitespace and count 3 to 24 Unicode code points. A name must contain a letter or decimal digit. Combining marks, spaces, full stops, straight apostrophes, hyphens and underscores are allowed.
- `GET /api/health` checks that the process is alive. `GET /api/ready` returns 503 for unreadable storage at startup or a failed write. A subsequent successful write restores readiness after a transient failure. The endpoint reports known failures without writing test data.
- **`POST /api/scores`**: one JSON `ScoreSubmission` (`format: "slow-matter-scores"`, see `scores.ts`): a player id (32 lowercase hex digits, random per device, never shown), a public name, app version and build, the game's id, difficulty and speed, `records` per board and `achievements`. Unknown boards and achievements are ignored; bad fields answer 400. CORS permits the iOS and Android local WebView origins and the local Vite development origin. Limits: 16 KB a body, 30 an hour per address, 2,000 a day in all, 20,000 players (507 beyond, known players still update). Answers `200 {"ok":true}`.
- **`GET /scores`**: the page, rendered by the server in the site's chrome with `/style.css`, no scripts. `?difficulty=calm|standard|hard|brutal&speed=x0.5|x1|x2|x4`, anything else falls back to Steady at ×1. Top 10 per board, then every achievement with how many founders earned it. **`GET /api/scores.json`** gives the same as JSON. Both cached 60 seconds.
- **Boards and achievements** (ids, direction, titles, descriptions) are one table, `SCORES` in `scores.ts`. The page's nav and footer copy `packages/site/src/copy.ts`; a test fails when they drift.
- **Storage**: `scores.json` in the existing data folder (`/opt/slow-matter/feedback/scores.json`), loaded at start, kept in memory, rewritten whole through a temporary file and a rename after each accepted post, one write at a time. The server queues capacity checks and updates, then publishes each new board only after the rename succeeds. A write failure returns 500 and leaves the previous board and cached standings intact. Per player id: the last name, `updatedAt`, the best value per `board|difficulty|speed` (lower or higher as the board says) with game id and time, and the first time of each achievement. Startup validates each player, board key, score, slot, achievement and timestamp. If the file is unreadable or damaged, the server leaves it untouched and returns 503 for readiness, public boards and submissions. Restore a verified copy and restart the service. Check readiness and the public boards before accepting new submissions.
- **Removing a founder** (a request through the imprint address):

  ```sh
  scripts/scores-remove.sh "Name on the page"            # list matches, change nothing
  scripts/scores-remove.sh "Name on the page" --delete   # stop feedback, remove, start it again
  ```

  Several founders can share a name: the listing prints the first digits of each player number; pass those instead of the name to remove just one. By hand: `docker compose stop feedback`, edit `feedback/scores.json` (delete the player's key under `players`), `docker compose start feedback`. Never edit it while the service runs; it would write its memory back over the change.

## What leaves the machine

- The site includes the pages, four pictures from the briefing, the icon and the font.
- Published scores, only when the player turns on Publish scores: the chosen name, the random player number, the build, difficulty and speed, records and achievements. The IP address is used in memory for the rate limit and not stored.
- Cloudflare terminates TLS and sees the traffic; the privacy page says so.
- Store disclosures should cover optional score publication, including the player name, random identifier and gameplay data.
