# playslowmatter.com: website and feedback inbox

The public site and the inbox for screenshot feedback from test builds. Started 2026-12-12 (`BACKLOG.md`).

```
visitor / app ──HTTPS──▶ Cloudflare ──▶ Cloudflare Tunnel ◀── cloudflared ──▶ web (Caddy, :80)
                                          (outbound only)                      ├─ /        static site
                                                                               └─ /api/*, /scores ──▶ feedback (Node, :8080)
                                                                                                      writes /opt/slow-matter/feedback/
```

- **Site** (`packages/site`): static pages built by `src/build.ts`: the game, the briefing, the glossary, imprint and privacy. The nav also links the Scores page, which the inbox renders. Game text, the glossary and numbers come from `@slow-matter/content`, pictures and the font from the app, so the site never drifts from the game. The site's own words are in `src/copy.ts`. Nothing sealed is used: only the briefing and terms the player sees at the start, and the world paragraph of `docs/story/STORY.md`.
- **Inbox** (`packages/feedback`): a Node service with no dependencies. `POST /api/feedback` takes one report from a test build (picture, note, save, build, screen, clock rate, device) and writes it to its own folder: `screenshot.png`, `note.txt`, `save.json`, `report.json`. Limits: 12 MB a report, 20 reports an hour per address, 300 a day in all, 2,000 kept. It answers only the app's web view across origins. Nothing is ever served back. `GET /api/health` answers `{"ok":true}`.
- **Scores** (`packages/feedback/src/scores.ts`, `scores-page.ts`): opt in public high scores, in the same Node process. See [Scores](#scores).
- **App** (`packages/app/src/game/feedback.ts`): Send posts to `settings.json` `feedbackUrl`. If that fails, "Share instead" offers the old share sheet. Only TestFlight and Xcode builds show the sheet.
- **Legal details**: the operator's name, address and email are personal data and never go into git. The build reads them from `site.env` in the repository root (gitignored; template `deploy/site.env.example`). Without them the pages show a marker and the deploy script refuses.

It runs on the netcup VPS as its own Compose project in **`/opt/slow-matter`**, beside the other stacks there, which it never touches. It publishes no port.

| File | Purpose |
|---|---|
| `deploy/compose.yml` | Compose project `slow-matter`: `web` (Caddy), `feedback` (Node), `tunnel` (cloudflared) |
| `deploy/Caddyfile` | static site, `/api/*` to the inbox, security and cache headers, 404 page |
| `deploy/deploy.env.example` | template for the local, gitignored `deploy.env` (SSH target, folder, URL) |
| `deploy/site.env.example` | template for the local, gitignored `site.env` (imprint and privacy details) |
| `scripts/site-deploy.sh` | build, refuse unsafe or incomplete builds, upload site, config and inbox, bring the stack up |
| `scripts/site-verify.sh` | read-only checks of the live site and inbox |
| `scripts/feedback-pull.sh` | copy new reports into `./feedback/` (gitignored), where Claude reads them |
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

**e. Optional, a rate limit in front of the inbox.** The inbox limits itself, but Cloudflare can stop a flood before it reaches the server. **Security → WAF → Rate limiting rules → Create rule**: when the URI path equals `/api/feedback`, with the same IP, more than 10 requests in 10 seconds, action **Block** for 10 seconds. The Free plan allows one such rule. Leave **Bot Fight Mode** off, so it never challenges the app's posts.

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
- `site.env` in the repository root: copy `deploy/site.env.example` and fill in the name, address and email for the imprint and privacy pages. Read both pages before the first deploy; they are a careful draft, not legal advice.

### 4. First deploy

```sh
scripts/site-deploy.sh --dry-run   # build, show what would be uploaded
scripts/site-deploy.sh             # upload, then docker compose up -d
scripts/site-verify.sh             # read-only checks
```

**Done when:** `https://playslowmatter.com/` shows the site; `/api/health` answers `{"ok":true}`; the tunnel is **Healthy** under Zero Trust → Networks → Tunnels; `ss -tlnp` on the VPS shows no new port; and a screenshot in a test build, sent from the sheet, arrives with `scripts/feedback-pull.sh`.

## Updates

```sh
scripts/site-deploy.sh --dry-run
scripts/site-deploy.sh
scripts/site-verify.sh
```

The script rebuilds the site, uploads it with `--delete`, uploads `compose.yml`, the `Caddyfile` and the inbox code, runs `docker compose up -d`, and restarts `feedback` and `web` when their code or config changed. Deploy only when the owner asks.

## Reading feedback

```sh
scripts/feedback-pull.sh
```

Copies new reports into `./feedback/<time>-b<build>-<id>/`. Tell Claude "check the feedback": it reads the picture and note, and can load `save.json` to replay the moment. Reports are deleted on the server after testing, at the latest after twelve months, as the privacy page says: `ssh deploy@SERVER 'rm -r /opt/slow-matter/feedback/<folder>'`.

## Scores

Players who turn on Publish scores in Settings send their records and achievements; `playslowmatter.com/scores` shows them. The game runs offline, so nothing is verified, and the page says so.

- **`POST /api/scores`**: one JSON `ScoreSubmission` (`format: "slow-matter-scores"`, see `scores.ts`): a player id (32 lowercase hex digits, random per device, never shown), a name (3 to 24 letters, digits, spaces and `. ' - _`; trimmed, spaces collapsed), app version and build, the game's id, difficulty and speed, `records` per board and `achievements`. Unknown boards and achievements are ignored; bad fields answer 400. Same origins and CORS as the feedback post. Limits: 16 KB a body, 30 an hour per address, 2,000 a day in all, 20,000 players (507 beyond, known players still update). Answers `200 {"ok":true}`.
- **`GET /scores`**: the page, rendered by the server in the site's chrome with `/style.css`, no scripts. `?difficulty=calm|standard|hard|brutal&speed=x0.5|x1|x2|x4`, anything else falls back to Steady at ×1. Top 10 per board, then every achievement with how many founders earned it. **`GET /api/scores.json`** gives the same as JSON. Both cached 60 seconds.
- **Boards and achievements** (ids, direction, titles, descriptions) are one table, `SCORES` in `scores.ts`. The page's nav and footer copy `packages/site/src/copy.ts`; a test fails when they drift.
- **Storage**: `scores.json` in the inbox folder (`/opt/slow-matter/feedback/scores.json`), loaded at start, kept in memory, rewritten whole through a temporary file and a rename after each accepted post, one write at a time. Per player id: the last name, `updatedAt`, the best value per `board|difficulty|speed` (lower or higher as the board says) with game id and time, and the first time of each achievement. If the file cannot be read at start the server keeps it untouched, shows empty boards and answers posts with 503 until fixed.
- **Removing a founder** (a request through the imprint address):

  ```sh
  scripts/scores-remove.sh "Name on the page"            # list matches, change nothing
  scripts/scores-remove.sh "Name on the page" --delete   # stop feedback, remove, start it again
  ```

  Several founders can share a name: the listing prints the first digits of each player number; pass those instead of the name to remove just one. By hand: `docker compose stop feedback`, edit `feedback/scores.json` (delete the player's key under `players`), `docker compose start feedback`. Never edit it while the service runs; it would write its memory back over the change.

## What leaves the machine

- The site: pages, three pictures from the briefing, the icon and the font.
- Feedback reports, only when a tester taps Send: the game screen, the note, the save, the build, the screen, the clock rate and the device description. The IP address is used in memory for the rate limit and not stored.
- Published scores, only when the player turns on Publish scores: the chosen name, the random player number, the build, difficulty and speed, records and achievements. The IP address is used in memory for the rate limit and not stored.
- Cloudflare terminates TLS and sees the traffic; the privacy page says so.
- App Store builds never show the feedback sheet. Once a build can publish scores, the App Store privacy answers must cover it (opt in, not linked to identity: a user ID, the name, gameplay content).
