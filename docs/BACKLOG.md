# Backlog

Features asked for but not yet scheduled in a milestone. Newest last.

## Top: website and feedback server on playslowmatter.com (asked 2026-12-12)

**Live since 2026-12-12:** built in `packages/site` and `packages/feedback`, deploy files in `deploy/`; setup and the Cloudflare steps in `docs/WEBSITE.md`. The app still sends feedback through the share sheet until a build with the upload ships.

First on the list. A mostly static site on `playslowmatter.com`:

- the glossary (from `packages/content/data/glossary.json` and `en.json`, generated at build time, so it never drifts from the game);
- the world and the story as the player meets it (Part 1 material only, nothing sealed);
- the legal pages: imprint, privacy policy (the app collects nothing; the feedback upload below is the one exception and must be described), terms for testers.

One dynamic part: the screenshot feedback from the app (build 2.0 (15) sends it through the share sheet) goes straight to the server instead. The app posts the picture, the note and the save to an upload endpoint; each report lands in its own folder on the server with the comment beside it, where Claude can read it (for example pulled to the Mac with `rsync`). Needs: a small upload service with size and rate limits and no other access; a privacy note in the app before sending; the endpoint in content, not code.

Hosting: the usual netcup VPS, as its own Compose project beside the existing stacks, in the same pattern as the other projects there (Caddy serving static files, cloudflared tunnel, no published port; see the deploy guide in the family archive repository). No Cloudflare Access login, since the site is public, but traffic still goes through a Cloudflare Tunnel. The owner is guided through the Cloudflare steps (tunnel, public hostname, DNS for `playslowmatter.com`) when the work starts.

## System view: next steps

The first version is in (`packages/app/src/screens/System.tsx`): the game opens on it, one system
at a time, planets on their orbits, markers for holdings, yards, debris, consignments, and inbound
hostiles, a slot list, and the 40-system strip. Still open:

- Fleets in flight: show them as light trails between orbits, or only in the Fleet screen.
- Orbits run on the wall clock and are decorative. Decide whether they should follow game time.
- Art: a proper star illustration and planet art per trait would lift it further.
- A touch gesture (swipe) to switch systems on phones.

## Hide the test speeds and the admin page

The x10 and x20 game speeds are for playtesting. Hide them before a release: build with
`VITE_TEST_MODE=false` or change the default in `packages/app/src/testMode.ts`.

The admin page (`#admin`, linked from Settings) overrides queue sizes, the speeds offered on New Game, and the running game's speed. Remove the Settings link and the route, or gate them behind test mode, before a release.

**2026-12-02:** the admin page, its Settings link and its stored overrides are gated behind test mode. `pnpm ios:release` builds the phone app without test mode; `pnpm ios` keeps it for playtests on the phone, as the user asked. Switch the archive to `ios:release` before the first build for outside testers or the App Store.

## Energy storage (iOS playtest, 2026-12-02)

A building that stores surplus energy and releases it when supply falls short: during an event, or while a new building comes online. It would come with a new kind of event that cuts energy, such as a solar storm. Numbers and the event belong in `GAME_DESIGN.md` first. `QUESTIONS.md` point 81.

## Hidden time acceleration (iOS playtest, 2026-12-02)

A hidden control in Settings that makes real time run 2x, 5x, 10x or 100x, as if the wall clock ran faster, so everything speeds up: production, builds, flights, raids and their warnings. `QUESTIONS.md` point 82.

**Done 2026-12-02:** the clock rate (`app/src/game/timeRate.ts`), see `ARCHITECTURE.md` section 6.

- Story plan, not built by decision (QUESTIONS 121, 125): breakers stripping wreck fields (`STORY_PLAN.md` 10.2), the Derelict hull event (10.5), the Solar flare's fleet delay, the other events of `GAME_DESIGN.md` 11.4.

## Another House backs the founder against Lambda (asked 2026-12-12)

If the founder attacks Lambda before any other House, a second House may step in and offer support, for example resources or escorts. Its pitch: break the charter and sign with us, or break it and take the chance to become a House of your own. The most likely candidate is the second biggest House, which wants to become the biggest and would rather accept a small new House than submit to Lambda. Needs a design pass first: which House, what it offers, what it asks in return, and how it fits the break and the endings. Check against the story plan before building.

## Own economy curves (needs testing) (asked 2026-12-12)

Before a public release, give Slow Matter's numbers their own shape. `docs/DISTANCE_AUDIT.md` lists
where they follow OGame: identical combat research, a ship roster that maps one-to-one with
several identical costs and cargo capacities, scaled building costs, OGame's production formula
`c × level × 1.1^level`, and OGame's constants for debris (30%), loot (50%), travel (5 and 95) and
value weights (3 : 2 : 1).

A possible redesign, to be designed in `GAME_DESIGN.md` first and decided number by number:

- production that grows with the planet (fields, traits, sun and cold) and levels off, favouring
  more outposts over ever-taller mines;
- costs and growth set from own targets (for example "level 10 takes about a day at Standard");
- a smaller ship roster with roles from the setting, own costs and cargo;
- own combat research effects, own debris, loot and travel constants;
- a `docs/DESIGN_ORIGINS.md` that records each formula, its target and the date.

**Needs testing:** it changes the whole pace. Run the balance bot (`pnpm bot`) against the
targets in `GAME_DESIGN.md` section 2 before and after, playtest on TestFlight, and expect
playtest saves to need a new game. Builds on the planned wave 11 balance pass.

