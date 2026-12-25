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

## Trade routes and queue controls (2026-12-23)

- [x] **Show when the fleet gets back.** When the player ends a trade route, show the origin planet’s name and the local time the fleet will arrive there. If the fleet is still outbound, include the trip back. If it is already at the origin, say so.
- [x] **Keep reordering within each queue.** Move ships only among ships, buildings among buildings and research among research. Moving an item up, down or to the top must preserve the other queues’ places in the planet’s payment order. Only “Pay first” can move an unpaid item ahead of orders from other queues.

## Building disassembly and Salvage Engineering (2026-12-23)

- [x] **Let players disassemble buildings for a fee.** Remove one completed level at a time on Planet. Pay 5% of that level’s construction cost upfront. Without Salvage Engineering, disassembly returns nothing. See [building rules](GAME_DESIGN.md#5-buildings).
- [x] **Recover construction resources through Salvage Engineering.** Levels 1–5 recover 5%, 10%, 15%, 20% and 25% of each resource spent on construction, respectively. Cap recovery at 25%. The disassembly fee still applies and is excluded from recovery.

## Shipyard upgrade costs (2026-12-23)

- [ ] **Review whether additional Shipyard levels are too cheap.** At the current 1.6× cost multiplier, building a Shipyard from scratch through level 5 costs less than half a Cruiser. Compare upgrade costs with the ships each level unlocks and the time saved building ships and defences. Playtest a steeper early and midgame curve and use the balance bot to check that level 12 and the first Flagship remain within reach. See the [previous balance tests](ECONOMY_CURVES_TEST.md#round-3-cheaper-shipyard-curve-2026-12-12).

**First balance pass, 25 December.** In signing value, levels 1–5 together cost 17,148 at 1.6× and 20,448 at 1.7×. A Cruiser costs 34,500. Through level 12 the totals rise to 507,166 and 901,479 respectively. Three 35-day Steady model runs (seeds 1–3) reached the Flagship unlock on days 31.4 and 24 at 1.6×, with one charter lost. At 1.7× none unlocked it and two charters were lost. Keep 1.6× pending a wider balance pass with a player that hauls ore to one pickup planet.

## Playtest implementation and follow-up (2026-12-25)

- [x] **Export the active campaign.** Settings → Saves → Export current game writes a JSON copy for manual attachment. Native apps use a document picker. The browser requests a download. Export leaves the recovery copy alone.
- [x] **Replay Orrel’s four losses.** In an isolated Steady war simulation beginning on day 10, four captures five hours apart prompted the reserve launch on day 11. With the first port defended, Orrel bypassed it, recovered the next port on day 13 and took a second by day 18. With overwhelming defence everywhere, Orrel went into exile. See [the war rules](GAME_DESIGN.md#112-the-houses).
- [ ] **Test the balance on a long campaign.** Compare garrison losses and the cost of the last offensive with a player’s actual day-10 fleet. Check the first two weekly collections with ore hauled to the selected planet.
- [ ] **Verify exported files on devices.** Try save, cancel and retry in Files on iPhone and the Android picker. Attach a copy from each platform and check the campaign, planet names and timing.

The following entries retain the original playtest observations. Checked entries have an implementation or a verified existing behaviour. The first pass uses a deeper seam and separate orbital salvage at surveyed mines, exile after a failed final offensive, and automated trade routes at Standing Orders 6. The open Exchange is removed from the game screen. The exact fuel purchase for a crew guarantee remains.

## Kit’s guidance and abandoned mines (2026-12-25)

- [x] **Match Kit’s briefing to the selected place.** A single note can start with a House and end at an unrelated abandoned mine. Check the system, selected planet and survey results together. Test switching between a House planet and a free mine in the same system.
- [x] **Introduce each system once.** Replace the easy-to-miss text below the chart with a small, dismissible message featuring Kit’s portrait on the first visit. Give one useful observation and a next step. Keep the message in the Inbox with a Kit filter. Revisiting the system or reloading the save should never repeat the pop-up.
- [x] **Explain why a productive mine was abandoned.** Were all these sites part of one earlier charter? Did a crew exhaust a vein, lose the site in a war or leave for another reason? Account for the ore still being mined. Explore giving Abandoned Mine planets a finite salvage field from the start. Each Breaker salvage trip would shrink it. Have Kit explain what can still be recovered and why waiting matters. Decide how the field relates to the existing pump choice and settlement find.
- [x] **Have Kit walk the player through a first export.** Rewrite the export instructions around the actions in Fleet → Export. Pick a departure planet, assign Freighters or Couriers, load metal or crystal, choose a buyer, review the payout and risks, then dispatch to Registry in system 1. Explain before confirmation that selling to an independent buyer breaks the charter with Lambda. Show when the Assay credits the notes and why the ships return empty.

## Power and production (2026-12-25)

- [x] **Explain “Yard and lab at 80%” on a world with no mines or power.** Reproduce with zero generation and an empty Accumulator. The [emergency power rule](GAME_DESIGN.md#energy) sets an 80% minimum even here. Verify actual job times against the display and identify emergency power beside the percentage. Review whether the line makes sense when neither facility exists.
- [x] **Show the electricity icon once.** Keep it beside the energy bar. Remove the repeated icon from the production and mine slowdown text while keeping the percentages readable.

## Lambda collections and local trade (2026-12-25)

- [x] **Investigate 12 days of short payments with no visible response.** The player never paid in full and saw no message or consequence from Lambda. Test repeated partial payments separately from “Refuse payment”. Check the clerk’s demand and loss of pad protection after two consecutive short pickups. Verify that paying below half launches Lambda’s fleet and exactly half follows the arrears rules. Show what Lambda credited, what remains due and what happens next.
- [x] **Consider one bill paid from one planet.** The list of local amounts grows with every planet. Show the total due for royalties, loan payments and carried debt, credit any notes paid and show the remaining ore requirement. Let the player choose one pickup planet and haul the material there. Other planets’ stores should remain untouched.
- [x] **Review removing the local Exchange from Planet.** Instant resource swaps make shortages too easy to solve. Playtest removing that option while retaining Assay trade, visiting ships, exports and freight routes.

## Raids, occupation and House responses (2026-12-25)

- [x] **Give players a reason to raid.** A raid pays once, while an annex keeps producing. Compare both choices against the same target. Raids should provoke aggression, including raids on the player’s worlds. Occupation should bring a much costlier war. Check why the [existing House war rules](GAME_DESIGN.md#112-the-houses) produced so little visible resistance in the Orrel playtest. Verify attempts to reclaim lost planets first and to occupy the player’s other worlds.
- [x] **Make the losing House’s warning credible.** After the player took every Orrel world, the only message was “10:8 is removed from our schedules. We will restore it.” Give the loss the weight of a declaration of war. Name the captured world and make clear what the House intends to do about it.
- [x] **Decide what happens when a House loses its last planet.** Test whether a dispossessed House can still mount a counterattack. Consider one final, large-scale offensive to retake a single world and rebuild from there. Define what happens if that effort fails.
- [x] **Keep punitive Breaker attacks committed.** The only retaliation the player saw was a Breaker fleet that turned back because the occupied planet held too little loot. A fleet sent as punishment should press the attack even if the player empties the stores. Keep the loot check for ordinary raids.
- [x] **Have Lambda and the Assay respond to raids and occupations.** When Lambda is in conflict with the target House, offer encouragement tempered by a warning about retaliation. Otherwise give a strong warning. Have the Assay acknowledge the incident and say it will be watching closely.
- [x] **Correct the fleet’s report after a successful occupation.** The dispatch ends with “Coming home” even though the surviving ships stay on the captured planet. Report where they are stationed. Keep return wording for fleets actually flying home.

## Fleet orders, planets and navigation (2026-12-25)

- [x] **Explain why a fleet cannot launch while paused.** The launch button accepts a tap and nothing happens. Disable it with a visible prompt to resume play or explain the block on tap. Verify that resuming allows a single launch.
- [x] **Colour-code fleets by mission.** Make raids and occupations easy to distinguish at a glance. Keep a label or symbol so the distinction survives without colour.
- [x] **Mark occupied planets in both views.** Give captured annexes a consistent marker in the planet selector and System view so players can distinguish them from their own settled outposts.
- [x] **Offer planet sorting in Settings.** Keep acquisition order as an option. Add alphabetical order using the displayed name, including custom names, and numeric order by system then orbit. Remember the choice.
- [x] **Explain gaps in orbit numbers.** A system with three planets can still show orbit 5 because some of its nine slots are empty. Show the empty positions or clarify the slot labels so the player can match the chart to coordinates without counting visible planets.
- [x] **Keep trade routes from consuming every Standing Orders slot.** Compare these options on a large network with A as the central depot. Check how many slots remain for other missions while freight is moving.
  - Exempt Freighters from the slot limit.
  - Allow a single route to revisit its hub, for example A → B → C → A → D → A → E → A.
  - Unlock civilian automation through research or a high Standing Orders level so Freighters or Salvagers can operate without a captain or a slot.
  - Let a trade admiral manage all routes using one slot.
