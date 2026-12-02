# Slow Matter: Usability Plan

Status: draft 1, 2026-12-01. Written for Claude Code. It turns three independent usability reviews of the day 5 playtest build (by Gemini, ChatGPT, and Claude, all from `SCREENS.md` and the same screenshot set) into decisions and a build order.

This file is free of story spoilers.

## 1. How to use this file

- Section 3 lists what is decided. Build it in the order of section 4.
- Section 9 lists what is **not** decided. Do not build those; add them to `QUESTIONS.md` as points 63 to 69 and ask.
- Where this file and `GAME_DESIGN.md` disagree on a rule or a number, `GAME_DESIGN.md` wins. Nothing here changes a game rule.
- The standing conditions in `QUESTIONS.md` apply: noir tone and no exclamation marks in new copy, all text in `packages/content/locales/en.json`, work non-destructively while the playtest runs on port 5173, run `pnpm run check` before calling work done.

### Three rules for every change in this file

1. **The game does the arithmetic, `core` does the game's arithmetic.** Every derived figure below (yield after an upgrade, payback, deterrence gap, time to full, trips needed) is a pure view function in `core`, tested like any formula. `app` only renders it. No formula from `GAME_DESIGN.md` is re-implemented in `app`.
2. **No new state.** Everything in waves 1 and 2 is derived from the existing `GameState`. If a change seems to need a new field, stop and ask.
3. **Phone first.** The target is a 390 px wide phone. Every control has a tap path; hover and drag are extras. Touch targets are at least 44 px. Desktop must stay usable and gets its own polish only in wave 3.

## 2. What the three reviews say

They agree far more than they differ. The shared diagnosis: the game shows every number and leaves the comparing, the prioritising, and the noticing to the player.

| Theme | Gemini | ChatGPT | Claude | Outcome |
|---|---|---|---|---|
| Merge Overview and Dashboard | Yes | Yes | Yes | Decided |
| Merge System and Galaxy into one Map | Yes | Yes | Yes | Decided |
| Settings out of the main navigation | Yes | Yes | Yes | Decided |
| A "needs attention" list for the returning player | Yes | Yes | Yes | Decided |
| Status marks on the planet switcher | Yes | - | Yes | Decided |
| Building cards show yield, energy after, payback | Yes | Yes | Yes | Decided |
| Rewrite the breaker threat panel | Yes | Yes | Yes | Decided |
| Fleet form: valid defaults, fewer invalid states | Yes | Yes | Yes | Decided |
| Start missions from the map | Yes | Yes | Yes | Decided |
| Mission presets | Yes | Yes | Yes | Decided, wave 3 |
| Labels on ship statistics, role in words | Yes | Yes | Yes | Decided |
| Consignments show whether they can be met | Yes | Yes | Yes | Decided (display). Size: open, point 65 |
| Inbox: filters, grouping, pinned open items | Yes | Yes | Yes | Decided |
| The Seam as a strip map, list kept beneath | Yes | Yes | Yes | Decided |
| Empty orbits as faint rings | Yes | Yes | Yes | Decided by the user: closes point 46 |
| Scope labels: planet against empire | Yes | Yes | Yes | Decided |
| One number format | Yes | - | Yes | Decided |
| Queue reordering | Yes | Yes | Yes | Open, point 63: it touches a `core` rule |
| Where Research, Shipyard, Trade, Inbox live | 8 screens | 6 plus utilities | 5 tabs | Decided by the user: five tabs |
| Planet picture with placed buildings | - | Schematic | No | Not adopted. Header scene: open, point 66 |
| Desktop second column | Yes | Yes | Yes | Wave 3. Scope: open, point 68 |

Where the reviews were uncertain and the rules settle it:

- **The breaker panel's units.** ChatGPT warned against computing a defence shortfall because the figures might not share a unit. They do: defence, the deterrence line, and unprotected stock are all value (`GAME_DESIGN.md` section 1 and 11.1). "Deters raids above" is the defence needed, `pirate strength / 1.5`.
- **"Colonies 4 / 7" with five planets listed.** Not a bug: four colonies plus the charter world. The label is what needs fixing.
- **Probe accepting a Colony Ship.** A bug: probe missions take probes only (`GAME_DESIGN.md` section 10).

## 3. Decisions

| # | Decision | Wave |
|---|---|---|
| D1 | Five destinations: **Home, Planet, Map, Fleet, Inbox**. Settings is a gear in the top bar. | 2 |
| D2 | Planet has four tabs: Buildings, Shipyard (ships and defences), Research, Trade. | 2 |
| D3 | Home replaces Overview and Dashboard and leads with a "needs attention" list. Charts survive as a collapsed "Trends" section at the bottom. | 2 |
| D4 | Map replaces System and Galaxy, with a System and Seam toggle that keeps the selection. | 2 |
| D5 | Missions can be started from the Map. The Fleet form stays as the full editor. | 2 |
| D6 | Every card that costs something shows what it changes, before and after. | 1 |
| D7 | The breaker threat panel becomes one state, two bars, one sentence. | 1 |
| D8 | The Fleet form never opens in an invalid state and offers only what the mission accepts. | 1 |
| D9 | Icon-only figures get labels. One number format, one sign convention, names beside coordinates, countdown plus clock time. | 1 |
| D10 | Planet switcher and tabs carry status marks. A convoy in orbit shows a countdown. | 1 |
| D11 | Inbox is triaged: open items pinned, routine lines grouped, filters, unread marks. | 1 |
| D12 | Consignments and exchanges state feasibility and rate in plain terms. | 1 |
| D13 | Empty orbits are drawn as faint numbered rings. Closes `QUESTIONS.md` point 46. | 1 |
| D14 | Planet scope and empire scope are always labelled. | 1 |
| D15 | Breaker yards use a neutral glyph with the tier. The warning triangle is reserved for something that is coming at the player. | 1 |
| D16 | No game rule and no number changes as part of this plan. | All |

Order of work, decided by the user: **wave 1, then wave 2, then story step 7a** (`CAMPAIGN.md`, once points 51 to 62 are answered), **then wave 3**. The story layer is built straight into the new Home and Inbox, so nothing is built twice.

## 4. Build order

| Step | Item | Effort | Decisions |
|---|---|---|---|
| 1.1 | Breaker threat panel | S | D7 |
| 1.2 | Fleet form defaults and filtering | S | D8 |
| 1.3 | Labels, formats, names, times | S | D9, D14, D15 |
| 1.4 | Card outcome lines and affordability | M | D6 |
| 1.5 | Status marks and countdown badges | S | D10 |
| 1.6 | Inbox triage | M | D11 |
| 1.7 | Trade clarity and consignment feasibility | S | D12 |
| 1.8 | Empty orbits | S | D13 |
| 1.9 | Verify list (section 8) | S | |
| 2.1 | Five-tab navigation, Planet tabs, Settings gear | M | D1, D2 |
| 2.2 | Home with the attention list | M | D3 |
| 2.3 | Map: System and Seam, strip map, selection panel | M | D4 |
| 2.4 | Mission sheet from the Map, sticky launch bar | L | D5 |
| 2.5 | Colony site finder | M | D4 |
| 2.6 | Shipyard: role and counters in words | S | D9 |
| - | Story step 7a | | `CAMPAIGN.md` |
| 3.1 | Fleet presets and repeat | M | |
| 3.2 | Resource tiles as gauges | S | |
| 3.3 | Local notifications | M | iOS milestone. Done 2026-12-02 |
| 3.4 | Desktop layout | M | Point 68 |

S is hours, M is days, L is a week or more.

## 5. Wave 1: fixes on the existing screens

Nothing in this wave moves a screen. Each item can ship on its own.

### 1.1 Breaker threat panel

The rule, from `GAME_DESIGN.md` section 11.1: a planet is a raid candidate only if its unprotected stock is worth at least the greed threshold (a share of storage as value, and at least 20,000), and breakers only come if the planet's defence value is below `pirate strength / 1.5`. So there are two ways to be safe, and the panel must show both.

- **One state line**, first and largest:
  - "No raid expected. Stock is below what draws breakers."
  - "Deterred. Defence is above the line."
  - "Exposed. Stock draws breakers and defence does not deter them."
  - "Raid under way" belongs to the hostile banner, not here. Keep exposure and an approaching raid visibly different.
- **Two bars**, each with a mark at the threshold:
  - Defence against the deterrence line: "Defence at 17% of what deters a raid."
  - Unprotected stock against the greed threshold: "Unprotected stock at 310% of what draws one."
- **One sentence on the ways out**, only when exposed: "Raise defence to the line, or spend, ship, or vault stock until it falls below the mark."
- Value is not a currency the player holds (`GAME_DESIGN.md` section 1). Lead with percentages and bars. Exact figures go in an expandable detail row labelled "metal equivalent".
- The panel exists for every planet. The state also feeds the planet switcher mark (1.5) and the Home table (2.2).
- Use the same component for the conquest exposure rating: defence against the conquest threshold, with the 72-hour clock.

### 1.2 Fleet form

- The target defaults to the last valid target for the chosen mission. If there is none: for Probe, the nearest unsurveyed system; for Transport and Station, the planet with the most free storage; otherwise empty with a prompt. Never a target that disables Launch.
- Only missions the chosen target allows are offered. Only ships the chosen mission accepts are listed: Probe takes probes only.
- Own planets are offered as targets only for Transport and Station.
- The disabled reason keeps its current wording and gains a repair action beside it: "Choose a valid target".
- The "Stationed at" list and the ship picker become one list.
- The summary line reads origin, destination with name and coordinates, mission, arrival as countdown and clock time, and the time the ships are home again.
- Transport and Station show the free storage at the destination.
- Raid shows the forecast with the age of the probe report it rests on.

### 1.3 Labels and formats

| Rule | Detail |
|---|---|
| Statistics have labels | Every icon-only figure gets a text label: costs, ship statistics, Overview's empire columns. On a phone there is no hover, so the label is always visible. |
| One number format | Exact integers below 100,000. Above that, three significant digits with a unit: 4.11M, 18.7M. Never both forms in one table. The exact figure is available on tap. |
| One sign convention | Modifiers always carry a sign: +10%, -20%, ±0%. |
| Names beside coordinates | "Serac (21:6)". Unnamed places keep coordinates alone. Coordinates link to the map. |
| Time | Anything in the future: countdown plus local clock time, "in 11h 49m, at 03:20". The game day stays in logs and reports. |
| The slash | "/" means stock of capacity everywhere. Metal, crystal, and fuel in a row are separated by labelled columns. |
| Scope | The resource bar names its planet. Any empire figure says "Empire". Research says "Empire research, paid by First Light". |
| Colony count | "Colonies 4 of 7" wherever a colony can be founded, with the charter world listed apart. |
| Yards | A neutral yard glyph with the tier. No warning triangle. |
| Affordance | Expandable rows get a chevron. "Unarmed" is a tag, not a link. "Current planet" arrows say what they step through. |
| Alerts | The Settings card reads "Browser alerts, while this page is open". |

### 1.4 Card outcome lines

Every card states what the next level changes, as now and next, and what it does to the planet. All figures include planet factors, traits, research, difficulty, and the energy ratio.

| Card | Outcome line |
|---|---|
| Mines and refinery | Production per hour, now and next. Energy use, now and next. Planet energy balance after. If the upgrade deepens a shortfall: "Energy after: -967. All mines at 94%." |
| Mines and refinery, payback | Cost as value divided by the net gain in the planet's hourly production as value: "Pays back in 19h." If the net gain is zero or less: "Does not pay back until energy is fixed." |
| Solar Array, Fusion Plant | Energy, now and next. If the planet is short: the production it restores. Fusion Plant: fuel burned per hour. |
| Depots and tanks | Capacity, now and next, and as time: "Holds 20h of output, 33h after." |
| Cold Vault | "Protects 26,000 of each, 42,000 after." |
| Assembly Works, Shipyard, Research Lab | Speed as a change in time: "Build times 17% shorter." |
| Sensor Array, Trade Port, Salvage Yard, Terraformer | The number from the design: one more hour of warning, one point off the fee, and so on. |
| Every building | "Uses 1 field. 15 left." A bar for fields, with a warning near the limit. |
| Research | The effect, now and next, from the research table. The lab levels that apply and what they do to the time. |
| Ships and defences | Total cost and total time for the quantity entered. "Max 205." Stock left after the order. |

Affordability, on every card: the cost that is short is shown in the warning colour with "affordable in 11m". The button label alone must not carry it. "Nothing under construction" is shown as a state, not as grey text.

No card is marked "best". Buildings can be sorted by payback; the choice stays the player's.

### 1.5 Status marks

- **Planet switcher:** one mark per planet, the most serious of: hostile fleet inbound, exposed to breakers or to a house, storage full, build queue empty.
- **Tabs:** Inbox shows an unread count. The destination that holds the build queue shows a mark when the selected planet's queue is empty.
- **Convoy:** while a convoy is in orbit, a countdown badge is visible from every screen and on the planet it visits.

### 1.6 Inbox triage

- **Pinned at the top:** anything that needs a decision and has a deadline (convoy in orbit, open consignments, tribute that can be paid, warnings), each with a countdown and one button. An expired offer leaves the pinned area and is greyed in the log.
- **Grouping:** related events of one mission form one row. Routine returns with nothing to report are collapsed: "3 probe fleets returned. Nothing found."
- **Filters:** All, Combat, Fleet, Build, Trade, Correspondence. A planet filter.
- **Unread:** marked per row, counted on the tab, and counted separately for Correspondence.
- Leave room for the lists that story step 7a adds to the Inbox (`QUESTIONS.md` point 53).

### 1.7 Trade

- The exchange states its rate in words: "3 metal buys 2 crystal, less the 13% fee." It shows the amount received, the rate after the trade (rates move as the player trades), and the stock left.
- Amount entry gets 25%, 50%, and Max chips and a reverse field: "I need 600,000 crystal".
- Each consignment gets one feasibility line and one state:
  - "You hold 53% of the crystal asked. Your cargo ships carry 1.5M a trip: 13 trips. One way takes 2h 10m. 11h 49m left."
  - State: Ready, Needs several trips, or Cannot be met in time.
  - "Pays 1.4 times the exchange rate."
- Deliver opens the Fleet form filled in for that consignment.
- Find out and state in the interface whether partial deliveries count and whether stock from several planets can be used. If the code does not define it, ask (point 65).

### 1.8 Empty orbits

All nine orbits of a system are drawn. Empty ones are faint and numbered. An unsurveyed system shows its rings as unknown, not as empty. An empty ring offers no action unless a rule allows one there.

## 6. Wave 2: structure

### 2.1 Navigation

```
Phone tab bar     [ Home ][ Planet ][ Map ][ Fleet ][ Inbox ]
Planet tabs       Buildings | Shipyard | Research | Trade
Map toggle        System | Seam
Top bar           planet switcher, resources, gear (Settings)
```

- Desktop uses the same five in the left rail, with the tabs of the current destination beneath.
- Shipyard keeps ships and defences as two sections.
- Research sits under Planet because the selected planet pays for it and its lab sets the time. It is labelled as empire research (1.3), and its queue is reachable from Home.
- Switching destination keeps the active planet, the selected map target, any mission draft, filters, and scroll position.
- Three things are always distinguishable on screen: the active planet (who pays, who launches), the selected target, and the scope of a figure.
- The briefing replay stays in Settings.

### 2.2 Home

Top to bottom:

1. **Hostile banner**, as now.
2. **Needs attention.** One sentence and one button per row. Sorted by consequence, then by time left. At most seven rows, then "and 3 more".
3. **Empire table.** One row per planet: stock against capacity with time to full per resource, queue states, threat state.
4. **Trends**, collapsed: the former Dashboard charts, with a planet and empire toggle.

Attention rows, in priority order. Thresholds are starting values.

| Priority | Row | Shown when | Button |
|---:|---|---|---|
| 1 | Hostile fleet inbound | Always | Open the planet's defence |
| 2 | Conquest stage running, or tribute payable | Always | Open the conquest |
| 3 | Planet exposed to breakers or to a house | State is "Exposed" (1.1) | Open the threat panel |
| 4 | Storage full, or full within 8 hours | Per planet and resource | Open storage, or start a transport |
| 5 | Offer open | Convoy in orbit, consignment open | Open the offer |
| 6 | Energy short | Mines below 95% only. A planet at 99% is not worth a row. | Open Solar Array |
| 7 | Idle | Build queue empty; no research running | Open the queue |
| 8 | Ships idle | Free fleet slots and cargo ships docked | Open Fleet |
| 9 | Unread correspondence | Any | Open it |

- The list is a pure view function over the state. It stores nothing and is never dismissed: a row disappears when its cause does.
- **"While you were away"** leads with events, not with resources gained, and hands over to this list when dismissed. After a long absence, dispatches are shown as one list with hostile ones first. Each opens on tap. None blocks the next.

### 2.3 Map

- **Seam view:** the 40 systems as one strip in five labelled regions, with system numbers and a legend. Markers for the charter world, colonies, breaker yards with tier, house holdings, unsurveyed systems, and fleets in flight. On a phone it scrolls sideways and snaps per region. Built in DOM or SVG; no canvas (`ARCHITECTURE.md` section 15).
- Selecting a system shows its travel time from the active planet and opens its slots beneath. The existing list stays as that detail, with filters: All, My colonies, Unsurveyed, Yards, Colony sites.
- **System view:** the orbital diagram with the selection panel beside it on desktop and as a bottom sheet on a phone. The panel shows identity, coordinates, what is known, and the actions available.
- After a probe, a yard or holding shows its defence against the fleet the active planet could send.

### 2.4 Mission sheet

1. Tap a slot on the Map.
2. The sheet shows the target and the missions valid for it.
3. Pick the mission: the sheet shows ships, cargo, time, and fuel, live.
4. Launch from the sheet, or open the full Fleet form with everything carried over.

- On desktop, dragging from an own planet to a target starts the same sheet. Dragging never launches anything.
- Direct coordinate entry stays in the Fleet form for players who know where they are going.
- On a phone the Fleet form gets a sticky bottom bar with the summary line and Launch. Check it with the keyboard open.

### 2.5 Colony site finder

A sortable list of every free planet in surveyed systems: fields, sun factor, cold factor, trait, travel time for a Colony Ship from the active planet, known yards in the system. "Colonies 4 of 7" at the top. Colonise opens the mission sheet.

### 2.6 Shipyard

- Each ship and defence states its class, its bonus in words ("2.5 times against Light"), and one line each for what it is strong and weak against.
- The strong and weak lines come from the equal-value matchup tables in `GAME_DESIGN.md` section 9, stored as content, not written by hand per card.
- The six statistics move into an expandable detail row, labelled.
- Not adopted: a "rounds before overheating" figure. It depends on the opposing fleet, so it is not a property of a ship. The battle forecast answers that question.

## 7. Wave 3: later

| Step | What | Note |
|---|---|---|
| 3.1 | Presets: probe the nearest unsurveyed system, all Freighters with full cargo, repeat the last mission, deliver the next load of a consignment | A preset fills a draft the player reviews. It recalculates stock, ships, fuel, and validity, and says what changed. It never launches by itself. |
| 3.2 | Resource tiles as gauges: fill, the protected share marked, time to full on tap | Replaces the 2 px bars |
| 3.3 | Local notifications for raid arrival, storage full, and idle queues | With the iOS milestone. Hostile warnings keep first priority (`ARCHITECTURE.md` section 10). Permission is asked at the first raid warning. |
| 3.4 | Desktop: one content width for all screens, a second column for the queue and a detail panel | Scope is point 68 |
| 3.5 | Save status "Saved on this device, 14:02" and a prompt to export after long sessions | |

## 8. Verify and report

Check each in the running build and report what you find before fixing anything that is not plainly a bug.

1. Probe accepts ships other than probes, and offers own planets as targets. Expected: a bug.
2. The outlined cells on the region strip do not seem to match the systems where the list shows breaker yards (4, 6, 14, 16).
3. Dashboard shows energy at 100% in empire scope while the bar shows -206 for First Light. Expected: a scope label problem, fixed by 1.3.
4. Dashboard's "Full in 8h 28m" is an empire total. Storage fills per planet.
5. Consignment sizes in the playtest save: 18.7M crystal against about 9.9M held empire-wide and about 1.5M of cargo capacity. Report the same three figures for the balance bot's model player at normal speed on days 7, 14, and 21 (point 65).
6. A breaker yard found at tier 3 with no introduction. Check that the first-contact entry for yards fires when a survey first finds one, and that it says what a tier means.
7. Convoy Steady Hand came and went with one report line. Check that a convoy raises an alert when alerts are on.
8. Import and New game: confirm that both ask before replacing a save.
9. Sign display: "Fuel Refineries 10%" beside "-20%", and "±0%" on one screen against "+0%" on another.
10. The order quantity on Shipyard: confirm cost and time update with it.

## 9. Open: add to `QUESTIONS.md` and ask

| # | Point | Why it is open | Proposal |
|---|---|---|---|
| 63 | **Queue reordering.** All three reviews want it. | It is a rule, not a layout. The queue pays in the order items were queued, across build, research, and shipyard, and levels of one building must keep their order (`GAME_DESIGN.md` section 5). | Waiting items can be moved up, down, or to the top with buttons; drag is an extra. Levels of the same building keep their order. An item that has been paid keeps its payment. An unpaid item takes its new place in the payment order. |
| 64 | **"Build to level N" and "research to level N" orders.** | Each level takes a queue slot, and the queue has 10. | One order fills as many slots as are free and says how many it could not place. |
| 65 | **Consignment size.** In the x20 save the consignments could not be met by any means. | It may be a test-speed effect or a rule problem: a consignment is worth 0.2 days of the whole empire's production, asked for in one resource. | Decide after verify item 5. If it holds at normal speed: size a consignment against the production of the resource asked and cap it at what the player's cargo ships can carry in the time. |
| 66 | **A planet header scene that changes as the colony grows.** | It needs art, and it is the answer to the "sense of place" note from the playtest. Placed buildings are not adopted: eighteen buildings at level 30 need numbers, not a picture. | One scene per planet type in three or four stages of development, chosen by total building levels. |
| 67 | **Research as a tree.** | Low value once the early game is past. | Later, or never. |
| 68 | **How much desktop polish before iOS.** | The reviews saw desktop only; the product is a phone game. | Keep desktop usable through wave 2. Do 3.4 only if the browser stays a real way to play. |
| 69 | **Trends.** Two reviews would drop the production charts; one would keep them as a secondary view. | They were built on request. | Keep them collapsed at the bottom of Home (as in 2.2). Add a per-planet storage forecast as the first chart. |

## 10. Not adopted

| Suggestion | From | Why not |
|---|---|---|
| Research, Shipyard, and Trade as top-level screens | Gemini, ChatGPT | The user chose five tabs. Eight destinations do not fit a phone without a "More" menu. |
| Consignments moved under Fleet | Claude | Trade stays in one place. Deliver opens the mission, and Home lists open consignments. |
| Dropping Dashboard entirely | Claude | Kept as Trends (point 69). |
| Planet picture with placed buildings | Raised in `SCREENS.md` | See point 66. |
| "Rounds before overheating" on ship cards | Gemini | See 2.6. |
| A "best upgrade" mark | Claude, in part | The right upgrade depends on the player's goal. Payback is shown and sortable instead. |
| Drag as the main way to launch or reorder | All, in part | Drag conflicts with scrolling and panning on a phone. It exists only as a desktop extra. |

## 11. How to tell it worked

Run these with the playtest save and, when possible, with two or three people who have not seen the game. On a phone-sized window at 390 px, at normal speed.

| Task | It worked if |
|---|---|
| "You have been away eight hours. What do you do first?" | The player names the most serious open item and its planet within ten seconds, from Home. |
| "Are you safe from a raid tonight, and what would make you safe?" | The player gives the state and one of the two ways out, from the threat panel alone. |
| "Pick the next upgrade on First Light while energy is short." | The player can say what the upgrade does to energy before queueing it. |
| "Send all Freighters with metal to Serac. Then do it again." | The second run takes clearly fewer taps than the first, and neither passes through an invalid state. |
| "Can you meet this consignment?" | The player answers yes or no, with the reason, without leaving Trade. |
| "Find the best free site for a fuel colony." | The player answers from the site finder without opening a system. |

Also check, in the build and not from screenshots: text contrast of at least 4.5 to 1 for the grey secondary figures, touch targets of 44 px, and the Fleet form with the keyboard open and with enlarged text.
