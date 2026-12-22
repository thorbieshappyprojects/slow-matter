# Backlog

Features asked for but not yet scheduled in a milestone. Newest last.

## Audited release work

See [the prioritized game and code audit](GAME_AUDIT_BACKLOG.md) for fixes, evidence, remaining device checks and decisions. See [the website](WEBSITE.md) for the public site and score service. The screenshot reporting project was retired on 18 December 2026. Voluntary scores and local notifications remain.

## System view: next steps

The first version is in (`packages/app/src/screens/System.tsx`): the game opens on it, one system
at a time, planets on their orbits, markers for holdings, yards, debris, consignments, and inbound
hostiles, a slot list, and the 40-system strip. Still open:

- Fleets in flight: show them as light trails between orbits, or only in the Fleet screen. *Done: the System view draws flight paths (confirmed by the owner 2026-12-14).*
- Orbits stay on the wall clock and decorative (decided 2026-12-14): at high game speeds they would spin too fast to select a planet.
- Art: a proper star illustration and planet art per trait would lift it further. *Delivered and wired in 2026-12-14.*
- A touch gesture (swipe) to switch systems on phones. *Built 2026-12-14.*

## Hide the test speeds and the admin page

The x10 and x20 game speeds are for playtesting. Hide them before a release: build with
`VITE_TEST_MODE=false` or change the default in `packages/app/src/testMode.ts`.

The admin page (`#admin`, linked from Settings) overrides queue sizes, the speeds offered on New Game, and the running game's speed. Remove the Settings link and the route, or gate them behind test mode, before a release.

**2026-12-02:** the admin page, its Settings link and its stored overrides are gated behind test mode. `pnpm ios:release` builds the phone app without test mode; `pnpm ios` keeps it for playtests on the phone, as the user asked. Switch the archive to `ios:release` before the first build for outside testers or the App Store.

## Energy storage (iOS playtest, 2026-12-02)

**Built 2026-12-14:** the Accumulator (GAME_DESIGN.md section 3, Energy). The solar flare already cuts power; no new event was added.

A building that stores surplus energy and releases it when supply falls short: during an event, or while a new building comes online. It would come with a new kind of event that cuts energy, such as a solar storm. Numbers and the event belong in `GAME_DESIGN.md` first. `QUESTIONS.md` point 81.

## Hidden time acceleration (iOS playtest, 2026-12-02)

A hidden control in Settings that makes real time run 2x, 5x, 10x or 100x, as if the wall clock ran faster, so everything speeds up: production, builds, flights, raids and their warnings. `QUESTIONS.md` point 82.

**Done 2026-12-02:** the clock rate (`app/src/game/timeRate.ts`), see `ARCHITECTURE.md` section 6.

- Story plan, not built by decision (QUESTIONS 121, 125): the Solar flare's fleet delay, the other events of `GAME_DESIGN.md` 11.4. *Breakers stripping wreck fields (`STORY_PLAN.md` 10.2) built 2026-12-15 (owner) as breaker Salvagers that fly in after a raid (GAME_DESIGN.md section 9). The Derelict hull event (10.5) is covered by the Derelict ship event.*

## House pacts after the break with Lambda (built 2026-12-14)

Keep Assay banking and military sponsorship distinct. Quench, Vale and Orrel can each back an expedition under written terms. The founder’s past dealings determine an offer, a qualifying job or ceasefire terms. The Assay records agreements. Its later guarantee of the founder’s first charter remains a separate sandbox milestone.

- Capture receipts, warning resolutions and grievances; queue courier offers on either confirmed sponsor-break path.
- Implement commitments, remedies, compatible pacts and conflicts over cargo, reserves and sailing windows.
- Add the Quench escort and Forge treaty, Vale tanker rendezvous, and Orrel convoy with escort through Registry.
- Update the forecast, aims and dispatch/delivery checks; verify lone, allied, mixed and breached runs. Tune after all paths work.

Implementation order, dependencies and acceptance tests: [House pacts and implementation guideline](story/HOUSE_PACTS.md).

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

## Assay notes, guarantees and the founder’s first charter (approved design, 2026-12-14)

**Decisions 2026-12-14.** Notes are a separate account shown like a resource in the bar (GAME_DESIGN.md section 3). Licences arrive by timed delivery. Pact simplifications: the Vale tanker is one fuel top-up at a Vale place on the route, the Orrel convoy is a departure window, loaned escorts ride with one export order and go home after; Fortune nets import purchases. Release 2.1: waves 1 to 3 (account, collections, licences, services, markets, Fortune). Release 3.0: House pacts, guarantees and the first charter, then the balance pass. Saves from 2.0 do not carry over. Independence opens the sandbox but no longer names a House; House Founded waits for the first charter.

The export playtest identified a missing reward: mining every resource made an export another resource swap. The agreed design pays exports in notes and lets founders buy expertise, services and the backing of a neutral bank. See GAME_DESIGN.md section 3 and the story chapter “A guarantee for the next crew”. Deliver in this order.

1. **Account, exports and licences.** *Built 2026-12-14: Notes tile and Assay account sheet, exports and Mara's freight fee paid in notes, passage in notes, licences on the Research screen (timed delivery, half time, carried to the next level if the covered one finishes first), pact evidence (passage, demands met, evacuation aid, captures). Story text pass partly done in the user's edits.* Add the Notes display, ledger and settlement receipts. Pay on delivery at Registry, show the Lambda and independent quotes, revise the export desk and impound letters, and split Mara’s sale proceeds from the founder’s freight fee. Add House-specific, courier-delivered licences for one half-time research level. Record eligible earnings from the first sale. Verify interception before settlement, raid safety afterwards, single settlement on reload, and the licence’s travel, prerequisites and single use.
2. **Collections in notes or ore.** *Built 2026-12-14: notes first at the manifest (switchable), ore on the pads at Lambda's credit price, arrears in notes, notes released on a break.* Bill royalties and instalments in notes. Show Lambda’s ore credit price and net export quote. Support mixed payment, pledged pad loads, arrears, make-up payments and release on charter break. Verify a founder with zero notes can still pay in ore and a split payment reduces the bill exactly once.
3. **Markets, services and Fortune.** *Built 2026-12-14: tribute and convoy offers (mercenaries, ship batches) payable in notes at their value; imports at Registry (125% of value) and Quench ships at Forge (150% of cost value, research required, not while at war) bought in notes and brought home by the new Collect mission; Fortune (lifetime earnings, imports netted) shown on the account and published as a board after independence. Every second contract pays notes (value at the export price times its premium), counted toward the Fortune. Hull scrapping dropped (owner, 2026-12-15: no more ways to earn notes).* Price delays, passage and mercenaries in notes. Add friendly Quench ship purchases at Forge, Registry imports with a buy/sell spread, note-paying contracts and sales of recovered cargo. Track import cost for resale earnings. Reveal lifetime Fortune after independence under existing Scores eligibility. Verify spending preserves rank, refunds and cargo round trips cannot generate artificial earnings, and purchases require physical pickup.
4. **Assay guarantees and House founding.** *Built 2026-12-14 (GAME_DESIGN.md section 3).* Offer a supply guarantee based on available funds and delivery history. Implement reservation, fee, fulfilment and claim settlement. After independence and an honoured agreement, let the founder write a first mining charter with equipment, royalty, collection and return-passage terms. Have the Assay guarantee passage to the named crew. Acceptance registers the House and creates an enforceable agreement. Verify refusal releases holds, default pays the crew once, and independence still opens the sandbox. Preserve existing House names and awards when introducing the new recognition trigger.
5. **Balance and playtest.** *Bot extended 2026-12-14: policy `freight` (model play plus exports to Lambda's buyers and licences) and notes, Fortune, exports and licences per day. First findings (3 seeds, 35 days): contracts paying notes already give the model player notes (Fortune 0.6M by day 34). Exporting all surplus leaves the empire far weaker (7 worlds and half the output by day 34, no flagship), and even exporting only what storage would waste costs growth (10 worlds against 17, flagship late), because exports take the freighters and notes have few growth sinks; licences did not speed research measurably. Decided (owner, 2026-12-14): option c, cheaper export runs: the ships fly home in half the time on half the fuel. Rerun: a player exporting most surplus now ends close to the mining player (16 worlds against 17, 5.7M against 6.2M production a day at day 34, similar military) with 3.4M notes of Fortune. Still to watch in playtest: whether licences are worth their price.* Extend the balance bot through approved exports, mixed collections, licences, imports, guarantees and the first House charter. Compare a self-sufficient mining path with a freight-focused path at early and late output. Tune prices, spreads, reserve sizes and qualification thresholds after the loops work.

## Records at Lambda's empty places (built 2026-12-14, with the review's smaller ideas)

`docs/story/SEALED_REVIEW.md` section 5, items 2 and 3: one human document at each of Tally, Proof, Seal and Standard, found by probe or raid, each with a play effect (Tally's register of claim 20 and what Lambda earned reselling it; Proof's own assay; Seal's standing orders; Standard's buyer list with Lambda's margin). The review's other ideas (Mara's second letter at the break, the captain's letter after an interception, Kit wrong once about lot eighteen, leads that pay, both prices on collection receipts) were built with it where `GAME_DESIGN.md` section 11 lists them; any not listed there are not planned (owner, 2026-12-15). Nothing here is open.

## Breaker raids, ruins and Kit’s briefings (2026-12-21)

- [x] Increase Breaker activity. Regions check every four hours. The pause after a raid is 36, 20, 12 or 8 hours from Calm through Brutal.
- [x] Explain the mining camps, their former crews and the supplies a new outpost can recover. Kit’s field notes change with the selected site.
- [x] Add Kit’s accounts of travel through the Seam, Breaker yards and the interests of the four Houses to the system chart.

## Raid warnings, defence and outposts (2026-12-22)

- [x] **Apply Fortification to deterrence.** Fixed defences gain 5% per level in the forecast, target selection and final review. Stationed ships retain face value. Ten Scatter Batteries now count for 15,000 at level 0 and 18,750 at level 5.
- [x] **Unlock assessments with Fortification.** Hide both at level 0. Rate exposed stock at 1 and deterrence at 2. Levels 3–5 estimate how often each condition holds over 24 hours, with increasing precision. Level 6 gives exact figures and thresholds. Checked against independent raid decisions on both sides of each threshold.
- [x] **Separate detection from flight.** Level 0 Sensors gives no advance warning of Breaker raids, including bonded ones. Each level adds 80, 60, 50 or 40 minutes from Calm through Brutal. Research can reveal an inbound raid without delaying it. Keep undetected raids and recalls out of the interface and alerts.
- [x] **Read incoming fleets at the target.** The Sensor Array reveals size band, total ships, types and counts by type at levels 1–4. A message records what was known at detection.
- [x] **Review caps.** Sensors tops out at 11 for full single-probe readings against the toughest yard, the Sensor Array at 4 and the Trade Port at 9 on Calm or 10 elsewhere. Research Lab speed and Fortification durability continue to improve. Keep the existing caps for Operations Centre (5), Recovery Dock (10), Drive Manufacturing (9), Outpost Logistics (14) and Research Network (8).
- [x] **Spend over-capacity stock.** A ruins find or shipment can cover a queued upgrade, including the level 22 Metal Mine at exactly 10,351 metal and 3,450 crystal. A genuine shortfall still lets a depot go first. Repair missing payment events when loading old saves.
- [x] **Allow civilian damage on Hard and Brutal.** Larger victorious House or Breaker fleets are more likely to cost one civilian building level. The battle report names the loss. Protect queued upgrades. See GAME_DESIGN.md sections 11.1 and 12 for tuning.

## Outpost choices and Kit’s guidance (2026-12-22)

- [x] **Compare finds and production in the balance bot.** Use the actual settlement formula and a 14-day production comparison. Keep pumps running, weigh reopening against a survey sale and include the result in site rankings. Check survey decisions at probe arrival, even overnight.
- [x] **Tell the story through Kit’s pop-ups.** The dry shift book and the surveyor’s chart explain what is at stake. Reserve each first encounter for a free site.
