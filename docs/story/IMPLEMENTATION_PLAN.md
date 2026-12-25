# Slow Matter 2.0: implementation plan

Sources:

- `docs/story/slow-matter-story.md`: the story, the sector chart, the mechanics and the glossary.
- `docs/story/slow-matter-open-point-proposals.md`: the decisions on A1 to A20 and on the names.

Version 1 is tagged `v1.0` and its story docs are in `docs/archive/v1/`. `OPEN_POINTS.md` is answered by the proposals and kept for reference.

How the work runs:

- Eleven waves, one commit each, with `pnpm run check` green at the end of each.
- No build or upload unless asked.
- Section 4 records the points decided after the proposals.

## 1. Settled

| Topic | Decision | Source |
|---|---|---|
| Saves | No older save needs to work. 2.0 starts a new game, the migrations go, and the schema starts over. | You |
| Pace | About 28 days on Steady. The day 42 record is dropped as a campaign milestone. Forty-two days is Anik's charter age only. | A1 |
| Map | Forty systems in a line, five regions of eight with their names kept. Recognized: systems 1 to 5 and 17 to 21. Orrel claims 6 to 16, Vale 22 to 30, Quench 31 to 40. Home is fixed at system 20. Registry and the exit are at 1, Forge at 40, and every named place has a system number. | A3 |
| Protection | In good standing, rival Houses cannot start a takeover or an interception inside the recognized ten. Breakers raid anywhere. | A4 |
| What draws a House, what deters it | Activity draws attention: mobile warships, fuel sales, exports. Fixed defences deter: the defence rating against the assigned fleet. A deterred demand comes back only if the activity stops and restarts or grows. | A2 |
| House checks | Quench: warships at a supplied port within one system of a Quench yard. Vale: the first fuel sale from a Trade Port with a working Fuel Refinery in Vale's zone. Orrel: an own cargo ship carrying an export into Orrel's zone. Lambda: a confirmed independent dispatch. | A9 |
| Lambda's turn | At the export desk, the first independent order shows the impound notice. Confirming the dispatch breaks with Lambda once. Its protection then ends in the ten, while rival Houses still respect Lambda's border. | A5 |
| Export | Ore sold to a home-market buyer through the exit at Registry. Lambda buyers pay the Assay quote, an independent tender pays 10% more. Only the founder's stock after the royalty can be exported, and there is no second royalty. | A6 |
| Collection | Principal is the Assay value of the starting equipment. 10% of new Metal and Crystal is the royalty, and another 10% goes against the loan at signing prices. One manifest 24 h before the weekly pickup. A shortfall rolls forward once, make-up deliveries are allowed, two short pickups bring a clerk's demand, and arrears never end the game. Pickups stop after the break. | A8 |
| Endings | Independent Charter: secure Forge by ownership or valid Quench treaty and control Registry at independent dispatch and delivery. Forced sale: the last working yard is held and the last supply route is blocked, with a 24 h relief window on Steady. Total destruction: no inhabited outpost and no crewed ship. A finished save stays readable and can be restarted. | A7, A14 |
| Voices | The Factor is retired. Kit: briefing, probe reading and advice. The collections clerk: manifests and arrears. The captain: cargo and operations. The Chair signs only the impound. The Assay: weights and receipts. Instruments: timestamped observations. Crews: their own dispatches. | A10 |
| Aims | Bring the mine online, prepare the first collection, establish a second outpost, carry a load in your own freighter, the independent tender, secure a yard and an exit, deliver the independent shipment. Completed steps are skipped and urgent warnings come first. The loan and the investigation are separate entries. | A11 |
| Prior charters | Mara (system 20), Neri (Tank Farm, 25), Anik (near Junction, 10), South Cut (18). They can be found in any order, and copies of key records stay with the Assay. | A12 |
| Events | One framework. Recurring: flare, debris crossing, distress call, war closing a route. Once per site: pumping mine, dead courier, exposed vein. Version 1 plans that are kept: Derelict Ship, Discounted Cargo, Coolant Leak, Evacuation Convoy, Cargo Audit. Rock shower merges into Debris Crossing. A required clue never depends on a random roll. | A13 |
| Bonded Warehouse, salvage, Breaker yards, resources | No new systems. Seals explain the protected share, drive rings are flavour on Metal and Crystal, and a reoccupied yard is reported when it is seen. The four resources stay. | A15 to A18 |
| Words and names | All of section 5 of the story file, including combat words (Weapon Damage, Shields, Hull or Structure, Destroyed), travel words (entering, in and leaving transit) and every building, research, ship, defence, mission, trait, place and outpost name. | A19, A20, B |

## 2. Approach

- **Rules before code.** `docs/GAME_DESIGN.md` is rewritten section by section, each wave before its code. Numbers live in `packages/content` and are marked "proposal, to playtest" where the story file says so.
- **Ids stay.** Internal ids such as `fusionPlant`, `anchorStation` and `coldVault` stay. Only the player text changes.
- **Text with each wave.** Each wave writes its own player text in the new voices, and wave 10 is a final pass over all of it. The house style still applies: noir tone, no exclamation marks, no dashes.
- **Reference.** A new `docs/story/STORY.md` (lore, naming, tone, glossary) is drawn from the story file in wave 2 and becomes the reference that CLAUDE.md points to.
- **What stays as it is:** economy curves, buildings, research curves, ships, combat maths, Breakers, the Trade Convoy and exchange, hired escorts, trade routes, salvage, Occupy, Pay first, the hostile arrival stages and the flare.

## 3. Waves

### Wave 1: take out version 1

**Done on 2026-12-04** (uncommitted). Differences from the plan:

- **Save schema:** it starts at 100 instead of 1. A version 1 save (schema 20 or lower) is refused with "save is from Slow Matter 1".
- **Reveal check:** `tools/src/reveal.ts` went in this wave, because it read the removed story tables. A small letter class check replaces it.
- **Takeovers:** `houses.ts` keeps the takeover stages behind `beginConquest`. Nothing calls it yet; wave 5's demands will.
- **Briefing:** it still shows the version 1 pages until wave 10.
- **Kit:** the probe reading's voice is now Kit.

**Removed**, together with their content, text, tests and state:

- the Vigil, stills, the still line and cold contact;
- the finale, the Commitment, the endings and sandbox modifiers;
- the acts, beats, open items and records with their rewards;
- chapter cards, `oreThawed` and the return on statements;
- blanket exposure and the two-Chair rivalry.

**Kept:** a small inbox and Terms layer.

**App:** Choice and ChapterCard are removed and StoryLists is reduced to Terms. The aim line shows nothing until wave 7.

**Save:** the migrations go and the schema starts at 1 again.

**Result:** a sandbox with Breakers, the convoy, flares and two passive Houses.

### Wave 2: words and names

**Done on 2026-12-04** (uncommitted). Differences from the plan:

- **Terms:** the list shows a fixed glossary from `content/data/glossary.json`, and the empty story state is gone.
- **Outpost names:** two pools (`colonyNames`, `icyColonyNames`). Used names are kept in `colonyNamesUsed`.
- **Briefing:** the `intro.*` pages still use the old words until wave 10.

- Every name, description and Terms entry follows section 5 of the story file. New Terms entries: Charter, Royalty, Loan, Consignment, Collection, Recognized system, Disputed system, Kit, Export.
- Combat and travel words follow A19 and A20 throughout reports, forecasts, ship cards and the Sensor Array.
- The outpost name pool is the general pool of 12 plus the 12 kept names. Ice names are used only on Icy worlds.
- Traits: Cryogenic becomes Icy, and Lapsed works becomes Abandoned Mine.
- `tools/src/reveal.ts` and its locked words are removed.
- `docs/story/STORY.md` is written.

### Wave 3: the sector chart

**Done on 2026-12-04**, committed with waves 4 and 5. Content: `planets.homeSystem` and `planets.exitSystem`, `houses.territory`, a fixed system per House place, and Vale and Orrel with their letters. Core: `territory.ts` (`claimOf`, `rivalOf`). App: claim bands on the Seam strip and the claimant in the system header.

- **Map:** home fixed at system 20. Each House gets its own places with their system numbers, and Vale and Orrel are added to `houses.json` with colony levels.
- **Territory:** recognized and disputed systems are content data. The map shows the political border and its claimant independently of the region names.
- **South Cut and Mara's site:** set aside for wave 8.
- **Breakers:** placement is checked against the new home.

### Wave 4: collections

**Done on 2026-12-04.** See `ASSUMPTIONS.md` for the choices made.

**Rules:**

- **Reserves:** each producing site sets aside its royalty and loan share as it mines, in a reserved stock that cannot be spent and can be raided.
- **Manifest:** 24 h before pickup, with one line per site.
- **Pickup:** a Lambda collection ship calls at each site and the reserve is removed.
- **Receipt:** principal, royalty and the founder's stock shown separately.
- **Shortfall:** rolls forward once. A make-up delivery command, and the clerk's demand after two short pickups.
- **The loan:** an account entry.

**App:** the manifest and receipts in the inbox, a collection countdown on Home, and reserved stock shown on the resource bar.

### Wave 5: House demands and defence

**Done on 2026-12-04.** See `ASSUMPTIONS.md` for the choices made.

**Activity checks:** Quench and Vale per A9. They apply only in the claimant's zone and only from a start day per difficulty.

**Takeover Warning:** names the claimant, the activity, the demand, the arrival time and the Required Defence.

**Answers:** Reinforce, Pay for a Delay, stop the activity, or fight.

**Re-trigger rule:** the activity must restart or grow.

**Recognized ten:** no rival action while the charter is in good standing.

**Fleet Sighting:** a House scout or a returning convoy reports observed fleets with the time of sighting. A crowded port within reach of a House fleet can draw a strike.

**Breaker yards:** a reoccupied yard is reported when a sensor or convoy sees it.

`houses.ts` is reworked: the stages, garrisons and Occupy stay.

### Wave 6: exports, interception and Lambda's break

**Done on 2026-12-04.** See `ASSUMPTIONS.md`.

- **Export desk:** buyer, price, Assay fee, net proceeds, risk, and the protection that would be lost.
- **Export flight:** a cargo fleet flies to the exit at system 1. The goods are reserved aboard and the sale settles on delivery.
- **Interception (new):** a House fleet meets a fleet in flight. See O3 for where and when.
- **Orrel:** passage charge, recall or escort, and a successful interception takes the cargo.
- **Lambda:** the impound notice signed by the Chair, a one-time hostile flip, the end of collections with a closing statement, and takeover demands against outposts after the break.

### Wave 7: aims and endings

**Done on 2026-12-04.** See `ASSUMPTIONS.md`.

- **Aim line:** follows A11, with a completion check per step (O6).
- **Independent Charter:** checks yard access and Registry control at dispatch and delivery.
- **Forced sale:** two announced conditions, the relief window, the closing account and a read-only end screen with restart.
- **Total destruction:** depends on O4.

### Wave 8: the investigation

**Done on 2026-12-04.** See `ASSUMPTIONS.md`.

- **Lead list** in Terms or Records: each entry says what is known and who established it, in any order.
- **Mara's thread:** scale ticket on bringing the scales online, the pipe while fitting the pump, the Assay copy with the first collection, the tug registration at a Breaker yard, the log under a flag of trade or from the Assay archive, meeting Mara, and carrying lot eighteen.
- **South Cut:** an early survey of system 18, the launch panel, and Kit's warning later when crews are crowded at one port.
- **Neri** at Tank Farm and **Anik** near Junction: their records.
- **Assay archive:** copies of records from captured sites.
- **Seam Studies findings:** rewritten for levels 1 to 8.

### Wave 9: events

**Done on 2026-12-04.** Twelve events (rock shower merged). See `ASSUMPTIONS.md`.

- **Framework:** a warning with a decision window, the exposed assets, two or three choices with stated consequences, and a default.
- **Thirteen events:** 7 from the story file and 6 kept from version 1. Recurring events use fresh locations, one-off finds stay with their site, and the flare gains shelter and loading choices.

### Wave 10: briefing and voices

**Done on 2026-12-04**, except the Claude doc and the review viewer (see `ASSUMPTIONS.md`).

- **Briefing:** "What you sign": the claim listing, Kit's loan schedule, the chart and the captain's line.
- **Landing:** the drill or the excavator, with the workshop as the first lead.
- **Letters:** every remaining letter in the voices of A10.
- **Docs and tools:** the story Claude doc is rebuilt, and the review viewer is refreshed.

### Wave 11: balance and pace

- **Bot:** new runs on all four difficulties, with collection, export, demand and relief window numbers.
- **GAME_DESIGN section 2:** the pace table is rebuilt.
- **First playtest:** as written in the proposals file.

## 4. Points decided on 2026-12-04

All eleven follow my suggestion. For O1, the fitted starting kit is chosen: about 150,000 in value, with the loan share kept at 10%.

| # | Wave | Point | Decision |
|---|---|---|---|
| O1 | 4 | **The loan is paid off within days.** The starting equipment today is the Anchor Station at level 1 plus start stock, about 28,000 in value with no ship. At 10% of Metal and Crystal (about 4,000 a day in the first week) the loan is gone by the first or second collection. The story expects the loan to matter until the first own freighter. | Count a fitted starting kit at signing, about 150,000 in value (two weeks on the model player's curve). Or raise the loan share to 20% and keep the principal. |
| O2 | 4, 10 | **"One ship" in the story.** The game starts without any ship. | Give one Courier at signing, counted in the principal. |
| O3 | 6 | **Where an interception happens.** Fleets have travel times but no position along the way, and today hostiles only attack planets. | Contact happens at the moment the fleet crosses into the claimant's zone along the line. The battle uses the normal rules, a won battle takes the cargo, and the fleet's survivors return home. |
| O4 | 7 | **Total destruction** needs inhabited sites, crewed ships and attacks that destroy a site. None of these exist today, and planets can only be occupied. | Keep it out of the first 2.0 playtest and add it after wave 11 if wanted. |
| O5 | 7 | **"Last usable supply route"** for the forced sale. | Blocked means a House holds or blockades every system between the founder's yards and both the exit (1) and a fuel source. Simpler: the founder has no outpost left that is not occupied or under a live takeover. |
| O6 | 7 | **When each aim is complete.** | Mine online: Metal Mine level 2. First collection: the first receipt. Second outpost: two worlds. Own freighter load: a Freighter delivers cargo. Then the tender is offered. Yard and exit: Forge controlled or available by honoured treaty; Registry controlled. Shipment: delivered. |
| O7 | 4 | **"Suspension of further House advances"** after two short pickups. The game has no advances today. | Lambda stops the drill-head deliveries and the escort of collections until a make-up delivery is made. Both effects are visible. |
| O8 | 8 | **Units and people.** "Eighteen tonnes", "eleven aboard", "six people" and "crews accounted for": the game has no crews or people and its stocks have no unit. | Tonnes are flavour (lot eighteen is a fixed amount of Metal in content). People appear only in text, with no crew model. This is linked to O4. |
| O9 | 8 | **Meeting Mara.** Where is she, and what does "under a flag of trade" mean as an action? | Mara runs salvage out of a named Breaker yard. A Courier sent there on a new "Request records" mission gets the log or a meeting without a battle. |
| O10 | 5 | **A start day for House demands per difficulty**, as in version 1 (day 21, 14, 10 or 7). | Keep it, since activity checks alone could fire on day 2. |
| O11 | 3 | **Lambda's five places before the break.** Can they be visited, traded with or attacked? | Visible and friendly. Attacking them counts as the break, after a confirmation. |

## Follow-on wave: House pacts

After the existing war, export and mail systems, implement evidence capture, courier offers, contract settlement, fleet support, shared yard-access checks and forecast copy in that order. Enable note-backed escrow alongside the account wave. [House pacts and implementation guideline](HOUSE_PACTS.md) contains the rules and release checks.
