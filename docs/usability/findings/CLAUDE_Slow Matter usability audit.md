# Slow Matter: usability audit

Dec 1, 2026 · @Thorben

## Summary

Slow Matter is legible, calm and consistent, but it works like a ledger. Every number is shown, and the player does the comparing, the prioritising and the noticing.

Three changes would do the most:

1. **A home screen with a "needs attention" list.** Idle queues, free fleet slots, raid exposure and expiring offers in one place, each row linking to its fix.
2. **Comparisons on every card.** Affordable or not, what it yields, what it does to energy, fields and storage time.
3. **Five destinations instead of eleven.** The map becomes the place where missions start.

What already works and should be kept:

- The resource bar, including the energy hint "Short: mines at 99%".
- The line that explains why Launch is disabled.
- The energy note on Overview, which states the hourly loss and names the fix.
- The Settings copy, which is the clearest writing in the game.
- The restrained tone and the visual style.

Scope: 24 desktop screenshots of a day 5 playtest save at x20, plus SCREENS.md and GAME\_DESIGN.md. No phone layouts, overlays or live interaction were available; see Limits at the end.

## Top findings

Ten findings, the first five rated High. High means it leads to wrong decisions or missed events in normal play. Medium means it slows or confuses.

| # | Severity | Finding | Evidence in the save | Fix |
| --- | --- | --- | --- | --- |
| 1 | High | Nothing tells the player what needs them. | First Light has no build, no research, no ship orders and 0 of 11 fleets out. Each fact is grey text on its own screen. The last completed item in the Inbox is from Day 4, 07:39, about 28 game hours earlier. | Attention list on a home screen. Idle badges on the navigation and the planet switcher. |
| 2 | High | Time-limited offers pass unnoticed. | Convoy Steady Hand arrived Day 5, 06:00 for 6 hours. At 12:10 Trade says "No convoy in orbit". The only trace is one report line. | Countdown badge while a convoy is in orbit. Pin open offers at the top of the Inbox. |
| 3 | High | Costs, yields and capacity are shown but never compared. | No card says what a level adds or what it does to energy and fields. Affordability shows only as a changed button label ("Queue level 8"). | See question 3. |
| 4 | High | The breaker threat panel is easy to misread. | "Deters raids above 5,581,728" is the defence needed, but reads like a stock limit. "Unprotected stock 9,034,571" is value-weighted; the table above it gives 5,871,087 unweighted. The warning is styled like a footnote. | One sentence and one bar: "Raids likely. Defence 925,000 of 5,581,728 needed (17%)." Add the stock level that would stop raids. |
| 5 | High | The Fleet form opens in an error state. | Probe defaults to 18:1, which is invalid. Own planets are offered as probe targets. Colony Ship and Freighter can be added to a probe. | Default to the last valid target. Show only ships and targets the mission accepts. |
| 6 | Medium | Consignments show no feasibility. | One asks for 18.7M crystal; the empire holds about 9.9M. One asks for 9,330,812 fuel; the empire holds about 4.3M. Fifty Freighters carry about 1.5M. | Add "you hold X, your freighters carry Y, travel takes Z". Check whether contract size scales correctly at test speed. |
| 7 | Medium | Finding a colony site means opening up to 40 rows. | Galaxy lists sites inside each system row. Nothing sorts or compares them, and the colony limit is not shown there. | A sortable site finder: fields, solar, fuel, trait, travel time. |
| 8 | Medium | The story sits behind the second tab of the last content screen. | Correspondence is a tab inside Inbox. Lore terms such as casts, Assay and Chair's holding appear in functional copy first. | Deliver letters as dispatches and on the home screen. Introduce each term once, at first contact. |
| 9 | Medium | Desktop uses about half the window. | Content ends near the middle on every screen, while queues and details sit below the fold. | Second column for the queue and a detail panel. |
| 10 | Medium | Alerts are off by default and only work while the page is open. | Settings, Alerts card. Raids arrive while the player is away. | Ask for alerts at the first raid warning. Schedule local notifications in the iOS build. |

## Heuristic review

Measured against Nielsen's ten heuristics, the game is weakest on system status, recognition and efficiency, and strongest on error messages.

| Heuristic | Rating | Evidence |
| --- | --- | --- |
| Visibility of system status | Poor | Idle queues and free fleet slots are invisible outside their own screen. The Inbox dot has no count. The resource bar covers one planet. A convoy in orbit has no indicator. |
| Match with the player's world | Fair | Functional copy uses unexplained lore terms: casts, surfacing, thaw, Assay, Chair's holding. Times are game time ("Day 5, 12:11"), not a countdown or clock time. |
| User control and freedom | Partly assessable | Pause, recall and save export exist. Cancel, undo and the New game confirmation are not visible in the stills. |
| Consistency and standards | Fair | "/" means stock/capacity in the bar but metal/crystal/fuel on Overview. "Queue level N" covers both "something is building" and "cannot afford yet". Overview says "Colonies 4/7" and lists five planets. Dashboard shows energy at 100% while the bar shows -206. Consignments mix "18.7M" and "9,330,812". System shows "±0%", Galaxy shows "+0%". |
| Error prevention | Poor | The Fleet form allows invalid combinations and starts in one. Nothing warns that another mine deepens the energy shortfall, or that 15 fields remain. "Raid" sits beside an unprobed yard with equal weight. |
| Recognition rather than recall | Poor | Costs and six ship statistics are icon-only. Overview's empire rows have no headers. The region strip has no legend or numbers. The "Colony" tag on Galaxy does not name the colony. |
| Flexibility and efficiency | Poor | One click per level, no bulk queue, no mission presets. Planet switching goes through a dropdown. Trade has no Max and defaults to 1,000 with 4.1M in stock. |
| Aesthetic and minimalist design | Fair | The style is coherent. Every card and every report line has equal weight, so nothing stands out. Dashboard charts are flat lines in this save. |
| Help with errors | Good | The disabled Launch explains itself. The energy note quantifies the loss and names the fix. Both lack a button that leads to the fix. |
| Help and documentation | Fair | Nothing explains heat statistics, yard tiers or the deterrence line in place. The briefing can be replayed, but only from Settings. |

## Question 1: direct manipulation and visual alternatives

Seven of the nine ideas below are worth building now; the planet picture with placed buildings is the one I would drop.

| Idea | Verdict | Notes |
| --- | --- | --- |
| Start missions from the map | Yes, highest value | Select a source, select a target, and a compact mission sheet opens with live time and fuel. Dragging is a desktop shortcut for the same flow. On a phone, dragging conflicts with panning, so use two taps. |
| Drag to reorder queues | Yes | Cheap, and it matters because the queue pays in order. Add "move to top" for phones. |
| Storage gauge | Yes | The fill bars exist but are 2 px high. Make the whole resource tile the gauge. Mark the protected share on it and add time to full. |
| Planet picture with placed buildings | No | Eighteen buildings at level 30 need numbers, and a picture hides them and gives small touch targets. Use a header scene that changes with building levels for the sense of place, and keep a ranked list beneath. |
| Galaxy as a strip map | Yes | The region strip on System is already this map in embryo. Give it system numbers, a legend, yard and colony markers, and fleet lines. |
| Breaker threat as one bar | Yes | Defence against the deterrence line on a single bar, with the stock at risk marked on the storage gauges. |
| Ship comparison | Yes, as words | "Strong against Light. Loses to Strikers." Your class bonuses and matchup table already hold this. A side-by-side table is useful on desktop only. |
| Research as a tree | Later | "Required for most other fields" hints at dependencies the cards do not show. A small tree helps new players; it is not urgent at level 6 and up. |
| Trade amount slider | Yes | A slider or Max, plus the reverse entry "I need 600,000 crystal". |

## Question 2: what a returning player needs first

A returning player needs five things in this order, and the two that drive action are missing.

| Order | Need | Present today | Gap |
| --- | --- | --- | --- |
| 1 | Threats, with a countdown | Hostile banner under the resource bar (not in the stills) | Raid exposure before a raid launches is only on Overview, for one planet. |
| 2 | What is idle | No | Build, research and shipyard queues and fleet slots are each on their own screen, per planet. |
| 3 | What overflows or expires before the next visit | No | Time to full exists only as an empire total on Dashboard. Convoys and consignments have no indicator. |
| 4 | What happened | "While you were away" summary | It lists resources gained, which is the least actionable item. |
| 5 | New letters | Dot on Inbox | No count, and the story tab is not distinguished from reports. |

Turn the away summary into a persistent "needs attention" list on the home screen. Each row is one sentence with one button. For this save it would read:

- First Light: nothing building. Research idle. Shipyard idle.
- 11 of 11 fleet slots free. 50 Freighters docked at First Light.
- First Light: energy short by 206. Losing 5,108 metal an hour.
- First Light: defence at 17% of the deterrence line.
- Two consignments open: 11h 49m and 23h 49m left.

The same states should show as small marks on the planet switcher, so a player sees which planet needs a visit without opening it.

## Question 3: decisions where the numbers are not compared

Ten decisions ask the player to do arithmetic the game could do, and the building card is the most frequent one.

| Screen | Decision | What is missing | Show instead |
| --- | --- | --- | --- |
| Planet, economy cards | What to build next | Yield, payback, effect on energy and fields | "+31,000 metal/h. Pays back in 19h. Energy after: -967." Sort or mark the best payback. |
| Planet, storage cards | Whether storage is the bottleneck | Capacity before and after | "Holds 20h of output, 33h after." Compare with the player's usual time away. |
| Planet, Cold Vault | How much to protect | Protected amount before and after | "Protects 26,000 of each, 42,000 after." |
| Planet and Research | Whether a level is affordable | Only the button label changes | Colour the cost that is short and state "affordable in 11m". |
| Research | Which field helps most | Size of the effect | "+10% speed for shallow-drive hulls." |
| Shipyard | Which ship to order | What it beats, what Max is, what stock is left | "Strong against Light." "Max 205." |
| Fleet | Whether a transport is sensible | Storage room at the destination, return time | "Serac has room for 1.2M metal." Arrival as a countdown and a clock time. |
| Overview, breaker threat | Whether a raid is coming | Defence and need on one scale, the safe stock level | "925,000 of 5,581,728 needed." "Raids stop below X stock." |
| Galaxy | Where to colonise | Sites side by side, travel time, colony slots left | Sortable site list. "3 colony slots free." |
| Trade | Whether an exchange or consignment is worth it | Rate against base, stock and cargo against the amount asked | "Pays 1.6 times the exchange rate. You hold 53% of the crystal asked." |

The example figures in the last column are illustrative, except those taken from the save. Two existing comparisons mislead today. Dashboard's "Full in 8h 28m" is an empire total, but storage fills per planet. Dashboard's energy tile reads 100% while First Light runs 206 short.

## Question 4: navigation

Eleven top-level screens are too many; five carry the game, and five is also what a phone tab bar holds.

| New destination | Absorbs | Why |
| --- | --- | --- |
| Home | Overview, Dashboard, the away summary | All three answer "how is my empire". The attention list leads; the empire table and one chart follow. |
| Map | System, Galaxy | Two zoom levels of one place. The strip of 40 systems is the zoomed-out view; the orbital diagram is the zoomed-in view. Missions start here. |
| Planet | Planet, Shipyard, Research, Trade (exchange and convoy) | Everything paid for by the selected planet. Tabs: Buildings, Shipyard, Defences, Research, Trade. |
| Fleet | Fleet, Trade (consignments) | Flights in progress, the mission sheet, and consignments as ready-made Deliver missions. |
| Inbox | Inbox | Reports and Correspondence, with open offers pinned. |

Settings moves to a gear in the top bar. On desktop the same five can sit in the left rail, with the tabs of the current destination listed beneath it.

Two judgement calls:

- **Research** is empire-wide, which argues for Home. It is paid by one planet and depends on that planet's lab, which argues for Planet. I chose Planet because the cost comparison needs that planet's stock.
- **Overview against Dashboard.** Keep Overview's content and drop Dashboard as a screen. The one chart worth keeping is stock against capacity, projected forward to the next visit, per planet. Production history changes only when something is built, so a line of text covers it.

## Question 5: mobile

No phone layouts were supplied, so these eleven risks are inferred from the desktop stills and need checking at 390 px.

| Area | What breaks or becomes tedious | Fix |
| --- | --- | --- |
| Navigation | Eleven bottom tabs do not fit. | Five tabs, as in question 4. |
| Top bar | Title, planet switcher, speed switch and clock compete for one row. The switcher is out of thumb reach. | Planet switcher as a swipe on the header or a bottom sheet. Clock into the Home screen. |
| Resource bar | Four tiles with stock, capacity and rate will not fit one row. | Gauge with stock only; tap for rate and time to full. |
| Region strip | Cells are far below a 44 pt touch target. | Horizontal scroll with larger cells, snapping per region. |
| Text actions | "Colonise", "Deliver", "Raid" and "Probe for a reading" are small text links at the row edge. | Full-width row tap that opens an action sheet. |
| Number fields | System, slot, ship counts and trade amount each call up the keyboard. | Steppers, chips, sliders and "All". |
| Fleet form | A long scroll with Launch at both ends. | Sticky bottom bar with the summary and Launch. |
| Card lists | Planet becomes one column of 18 cards; Galaxy is 40 rows with nested lists. | Compact rows that expand on tap. Sort by payback or by need. |
| Dispatches | One pop-up at a time until acknowledged is slow after eight hours away. | One batched summary; open details on demand. |
| Drag and drop | Dragging conflicts with scrolling and map panning. | Two-tap selection; long-press to reorder. |
| Alerts | Browser alerts only arrive while the page is open. | Local notifications scheduled for raid arrival, queue completion and storage full. |

Small grey secondary text, such as "/ 12M" and the hourly rates, may fail contrast outdoors. I have not measured it.

## Per-screen notes

These notes answer the audit questions in SCREENS.md and add points not covered above.

### 1. System

- The diagram fills the first view; chips, detail card and region strip are below the fold. Put the detail card beside the diagram on desktop.
- Keep empty orbits as faint rings. Slot position sets the solar and fuel factors, so the rings carry meaning. Number them.
- The region strip is not readable yet. It has no system numbers and no legend. By my count the outlined cells do not match the breaker-yard systems that Galaxy lists (4, 6, 14, 16).
- "‹ Current planet ›" is ambiguous. It could step through systems or planets.

### 2. Planet

- "Nothing under construction" is the most important state on the screen and the quietest text on it.
- "Fields 215 / 230" deserves a bar and a warning near the limit. Cards do not say each level uses a field.
- Colony cards describe effects without numbers: "Detects surfacing fleets earlier." Your design gives one hour of warning per level; say so.

### 3. Overview

- The empire rows need column headers, a queue state and a threat mark per planet.
- The breaker threat panel is not understood as written; see finding 4. It also covers only the selected planet.
- The energy note is good. Add a "Build Solar Array" button.

### 4. Dashboard

- Mostly noise next to Overview. All production lines are flat in this save.
- The headline tiles are the useful part. "Full in 8h 28m" is the right idea at the wrong level; show it per planet.

### 5. Research

- "Lab levels 12" has no explanation of what it does to research time.
- The design gives research a queue of three. A "research to level N" order would save repeat visits.

### 6. Shipyard

- Six unlabelled statistics per card. Label them, or collapse them into role words plus an expandable detail row.
- "Unarmed" is styled like a link.
- A "what beats what" line helps more than a comparison view; see question 1.

### 7. Fleet

- "Stationed at First Light" repeats the ship list in the form. Merge them.
- Eight mission types appear as equal chips. Transport, Station and Deliver differ in ways the labels do not show. Show only missions the chosen target allows.
- Presets are worth building: "all Freighters, full cargo", "repeat last mission", "balance stock to the planet with the most free storage".

### 8. Galaxy

- A list of 40 rows hides distance, which is the main property of a line of stars. Use the strip map and keep the list as the detail under it.
- The warning triangle marks breaker yards as danger, yet they are also the player's raid targets. Use a neutral yard glyph with the tier.
- Introduce yards at first contact. When a probe first reveals one, send a dispatch in the instruments' voice: what a yard is, what the tier means, and that raids come when stock outgrows defence.
- "Breaker yard, tier 3" gives no strength. After a probe, show its defence against the player's available fleet.

### 9. Trade

- "100% of base" says nothing unless the base rate is shown. State the rate: "3 metal buys 2 crystal, less the 13% fee."
- The exchange moves rates as the player trades. Show the rate after the trade, not only the amount received.
- Consignment coordinates such as 26:3 should link to the map and state the travel time.

### 10. Inbox

- Triage beats a timeline. Pin items that need a decision and carry a deadline, with a countdown and a button. Collapse routine lines below them.
- "Probe fleet back at Morning Watch. Cargo: nothing." appears three times in four minutes. Drop empty returns or group them.
- Add type filters (combat, fleet, build, trade, story) and a planet filter. Mark unread rows.
- Expandable rows are signalled only by an underline.

### 11. Settings

- Saves live on one device. Suggest an export after long sessions, since a cleared browser store ends the game.
- Import and New game are destructive. I could not see their confirmations.

## Prioritised backlog

Eighteen items in three waves. The first six change existing screens and address all five High findings; item 7 completes finding 1. Effort is my estimate: S is hours, M is days, L is a week or more.

| # | Wave | Item | Effort | Finding |
| --- | --- | --- | --- | --- |
| 1 | Now | Rewrite the breaker threat panel: one sentence, one bar, the safe stock level | S | 4 |
| 2 | Now | Fleet form: valid default target, only ships and targets the mission allows, arrival as countdown and clock time | S | 5 |
| 3 | Now | Idle and countdown badges on navigation and planet switcher | S | 1, 2 |
| 4 | Now | Label icon-only figures, add headers to Overview's empire rows, one number format | S | Heuristics |
| 5 | Now | Building and research cards: short costs coloured, yield, energy after, fields | M | 3 |
| 6 | Now | Inbox triage: pin open offers and warnings, collapse routine lines, drop empty returns | M | 2 |
| 7 | Next | Home screen with the attention list; fold in Overview and Dashboard | M | 1 |
| 8 | Next | Navigation down to five destinations | M | Question 4 |
| 9 | Next | Consignment feasibility line; check contract scaling | S | 6 |
| 10 | Next | Desktop second column: queue and detail panel | M | 9 |
| 11 | Next | Mission sheet started from the map, with presets | L | Question 1 |
| 12 | Next | Colony site finder | M | 7 |
| 13 | Next | Local notifications for raids, queues and full storage | M | 10 |
| 14 | Later | Galaxy strip map with legend, yards and fleet lines | M | Question 1 |
| 15 | Later | Drag to reorder queues; "build to level N" orders | M | Heuristics |
| 16 | Later | First-contact dispatches for yards, convoys and houses; letters on Home | M | 8 |
| 17 | Later | Resource tiles as gauges with protected share and time to full | S | Question 1 |
| 18 | Later | Planet header scene that reflects building levels | L | Playtest note |

## Limits and next steps

This is an expert review of still images, so it finds problems of clarity and structure but cannot measure how real players behave.

Not assessed:

- Phone layouts. Question 5 is inferred.
- Overlays: the briefing, the away summary, dispatches and the hostile banner.
- The Defences tab, the Correspondence tab, a probe report, the loot estimate and the battle forecast.
- Anything that needs interaction: cancel, recall, undo, hover and focus states, confirmations.
- Text contrast and font sizes, which need measuring in the build.

The save distorts some impressions. At x20 the player is rich in stock and build times are short, so idle queues and oversized consignments may be less extreme in normal play.

Three things I read from the images with less certainty: the meaning of the outlined cells on the region strip, the small figures on the Dashboard tiles, and the weighting behind "Unprotected stock". The last one matches your value weights of 1, 1.5 and 3 exactly.

Suggested next steps:

- [ ] Send phone screenshots at 390 px for the five busiest screens: System, Planet, Fleet, Galaxy, Inbox.
- [ ] Send the away summary, one dispatch and a raid forecast.
- [ ] Run three tasks with two or three people who have not seen the game: "You have been away eight hours. What do you do first?", "Send all Freighters with metal to Serac.", "Are you safe from a raid tonight, and what would make you safe?"
