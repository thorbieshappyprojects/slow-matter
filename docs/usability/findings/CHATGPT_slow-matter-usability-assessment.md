# Slow Matter — Usability Assessment

**Date:** 1 December 2026  
**Method:** Screenshot-based heuristic assessment  
**Materials:** SCREENS.md and 24 distinct desktop screenshots covering all 11 game sections

## Executive assessment

Slow Matter already has a coherent visual identity and a useful foundation of controls. The biggest improvement would be to make the consequences of decisions—and the priorities between visits—much easier to understand.

The interface is good at showing **what exists, what it costs, and how long it takes**. It is less effective at showing **what needs attention, what a purchase will change, and whether a planned action is worthwhile or feasible**.

The next iteration should concentrate on five things:

1. **A persistent returning-player overview**, organised around unresolved situations.
2. **Before-and-after comparisons** for upgrades, research, ships, and missions.
3. **Clear separation between planet and empire scope**, including where resources are spent.
4. **Faster fleet workflows**, building on the existing targeting shortcuts and previews.
5. **Navigation and mobile layouts organised around player tasks.**

The visual improvements considered in SCREENS.md can support all five.

## Contents

1. [Scope and confidence](#1-scope-and-confidence)
2. [What is already working](#2-what-is-already-working)
3. [Heuristic review](#3-heuristic-review)
4. [Question 1: Direct manipulation and visual alternatives](#4-question-1-direct-manipulation-and-visual-alternatives)
5. [Question 2: The returning-player experience](#5-question-2-the-returning-player-experience)
6. [Question 3: Decision support and comparisons](#6-question-3-decision-support-and-comparisons)
7. [Question 4: Navigation and screen consolidation](#7-question-4-navigation-and-screen-consolidation)
8. [Question 5: Mobile usability](#8-question-5-mobile-usability)
9. [Strengthening the sense of place](#9-strengthening-the-sense-of-place)
10. [Recommended implementation order](#10-recommended-implementation-order)
11. [Validation plan](#11-validation-plan)
12. [Evidence inventory](#12-evidence-inventory)
13. [External references](#13-external-references)

## 1. Scope and confidence

The assessment covers **24 distinct desktop screenshots** across all 11 sections, together with SCREENS.md. Two screenshots in the second batch duplicate earlier images, giving 26 supplied screenshot files in total.

This is a **screenshot-based heuristic assessment**. Findings about visible hierarchy, labels, information placement, and comparisons have the strongest evidence. Interaction behaviour, actual mobile layouts, keyboard accessibility, and recovery from errors remain untested.

Most screenshots were reduced from a 1440 × 693 desktop window to 720 × 347. The two System images are 1440 × 693. Concerns about readability are therefore provisional; the screenshots have not been treated as measurements of CSS font sizes, contrast ratios, or touch targets. The accelerated test speed also provides insufficient evidence for judging normal game pacing.

### Evidence conventions

- **Observed:** directly visible in a supplied screenshot.
- **Documented:** described in SCREENS.md, but not necessarily demonstrated in the screenshots.
- **Inferred risk:** a likely usability consequence requiring interaction or user testing to confirm.
- **Proposed:** a design recommendation, not a claim about current behaviour.

Screen references in this report use the original filenames, grouped in the [evidence inventory](#12-evidence-inventory). The screenshots are separate source materials and are not embedded in this Markdown file.

## 2. What is already working

Several existing features are worth preserving and building on:

- **The visual language is consistent.** The palette, restrained illustrations, thin lines, and quiet typography establish a recognisable setting.
- **The persistent resource bar provides continuity.** Stocks, rates, capacity, and energy remain available while moving between activities.
- **Cards usually explain their purpose.** Descriptions such as a ship’s role or a building’s function help players interpret unfamiliar objects.
- **Useful shortcuts already exist.** All, Max, own-planet destination chips, and the documented map-to-Fleet prefilling reduce input.
- **The interface already provides meaningful feedback.** Invalid launches include a reason; the exchange shows the amount received; some queue entries estimate when they become affordable.
- **Several valuable support features are already documented.** The away summary, hostile banners, fleet recall, probe reports, loot estimates, and battle forecasts should be developed further.
- **Storage forecasting has a starting point.** The Dashboard headline cards already include small “Full in…” estimates.

**Evidence:** 07-fleet-target-ships.webp, 07-fleet-launch.webp, 09-trade-top.webp, 04-dashboard-top.webp, 05-research-list.webp, and SCREENS.md.

## 3. Heuristic review

The review uses [Nielsen’s ten usability heuristics][nielsen-heuristics] as its organising framework. The wording below is shortened; the findings and recommendations are specific to Slow Matter.

**Severity is provisional and applies to the finding, not to the entire heuristic:**

- **0:** No established usability problem.
- **1:** Cosmetic issue.
- **2:** Minor usability friction.
- **3:** Major usability concern.
- **4:** Critical usability failure.
- **Unrated:** Insufficient evidence to assess the interaction.

Ratings consider likely frequency, impact, and persistence, following [Nielsen’s severity framework][nielsen-severity]. The screenshots do not establish a severity-4 issue. No participant study or measured task-success data was available.

| Heuristic | Assessment | Severity | Recommended change |
| --- | --- | --- | --- |
| **1. Status and feedback** | Resources are persistently visible, but Overview begins with inventory while energy consequences, raid exposure, and construction status appear lower down. Away summaries and warnings are documented, but their interaction is unseen. | **3** | Put persistent, actionable exceptions above inventory. Show the affected planet, consequence, time horizon, and next action. |
| **2. Understandable concepts** | Ship roles are reasonably clear. “Deters raids above,” breaker tiers, and heat/cooling figures require more interpretation than the visible explanations provide. | **3** | Explain what each measure means for the current decision. Lead threat information with a clear state and consequence. |
| **3. Control and reversibility** | Pause explains its effects clearly. Recall and save export/import are documented. Queue cancellation, refund rules, draft preservation, and import recovery cannot be assessed. | **Unrated** | Verify these paths in the running game. Make consequences visible before changing queues, recalling fleets, or replacing saves. |
| **4. Consistency and scope** | Visual components are consistent. The meaning of the selected planet is less clear when viewing empire statistics or undertaking empire-wide research paid for locally. | **3** | Label the scope of information and the source of resources separately: for example, “Empire research · Paid by First Light.” |
| **5. Prevention of mistakes** | Disabled launches prevent an invalid action. Upgrade cards do not visibly explain the resulting planet state, such as energy balance after construction. | **3** | Preview consequential changes before commitment: remaining resources, energy, cargo, destination, and relevant capacity constraints. |
| **6. Reduced memory burden** | Players must compare costs, benefits, resources, and targets across multiple cards and screens. Several next-level benefits remain qualitative. | **3** | Show current → next values and allow relevant options to be compared together. Label resource columns explicitly. |
| **7. Efficiency for repeated use** | Existing shortcuts help, but the frequently used Fleet workflow still spans several input groups and scroll positions. Preset behaviour is not demonstrated. | **2** | Add editable mission presets and repeat actions that recalculate against current conditions. |
| **8. Focus and hierarchy** | The atmosphere is coherent, but many cards, statistics, and report rows receive similar visual weight. Large areas of desktop space could support comparison or context. | **2** | Emphasise outcomes and exceptions. Move secondary specifications into expandable detail. |
| **9. Recovery from problems** | The invalid Probe message explains the problem, but no direct route to an eligible target is visible. Other error states are unseen. | **2** | Pair explanations with a repair action, such as choosing a valid probe target, while preserving valid selections. |
| **10. Contextual help** | Purpose descriptions and briefing replay exist. Breaker discovery and combat concepts still require interpretation at the moment of use. | **2** | Introduce concepts where they first affect a decision, then retain concise, accessible explanations. |

The most consequential cluster is **status → interpretation → comparison → action**. Improving that sequence would address several heuristics together.

**Evidence:** Overview and Dashboard for status and scope; Planet and Research for outcome visibility; Shipyard and Galaxy for concepts; Fleet for prevention and recovery; Inbox for hierarchy; Settings for pause, save, and briefing support. See Sections 4–9 for the specific findings.

## 4. Question 1: Direct manipulation and visual alternatives

**Question from SCREENS.md:** Every screen is a grid of cards or a table of numbers. Where would a direct-manipulation or visual alternative work better?

**Answer:** The best candidates are fleet targeting, queue ordering, storage planning, and spatial navigation. Each has a relationship that a visual can make easier to understand.

| Area | Recommended visual or interaction | What should remain explicit |
| --- | --- | --- |
| **Fleet dispatch** | Select an origin and target on the map; optionally drag between them to start a mission draft. | Mission type, ships, cargo, fuel, timing, and a deliberate Launch action. |
| **Queues** | An ordered queue with progress, waiting states, and drag handles. | Move-up/down controls, resource consequences, and revised timing. |
| **Storage** | A labelled fill gauge plus a forecast of when capacity is reached. | Exact stock, capacity, net production, and relevant incoming or outgoing resources. |
| **System/Galaxy** | Connected views at region, system, and slot level, with a persistent selection panel. | Coordinates, survey state, ownership, and available actions. |
| **Planet development** | A planet illustration or schematic showing developed districts and their status. | A fast way to compare and upgrade buildings. |
| **Ship selection** | Compare two or three ships using role-relevant measures. | Exact specifications and the assumptions behind combat estimates. |
| **Research** | Show actual unlock relationships or effects on relevant ships and buildings. | Costs, funding planet, queue position, and quantified benefits. |

### 4.1 Fleet: make the map a useful starting point

The existing map-to-Fleet prefilling is a good foundation. Extend it into this sequence:

1. Choose a target.
2. See its identity, coordinates, known state, and available missions.
3. Choose the mission.
4. Configure ships and cargo.
5. Review the resulting operation and launch.

Dragging can initiate this sequence, but it should create a **reviewable draft**. A fully usable click/tap alternative is also necessary; [W3C’s dragging guidance][wcag-dragging] specifically calls for a simple pointer alternative where dragging is not essential.

Keep direct coordinate entry for experienced players. Someone who already knows 18:5 should retain that efficient route.

The mission header should stay visible as the form changes:

**Origin → destination · coordinates · mission**

That would bring together information currently distributed between the planet selector, stationed-ships section, target fields, and bottom summary.

**Evidence:** 07-fleet-top.webp, 07-fleet-target-ships.webp, 07-fleet-launch.webp; map-prefilled targeting is documented in SCREENS.md.

### 4.2 System: keep actions close to the selected object

The System map gives the orbital diagram most of the viewport, while selection details require scrolling.

On desktop, use the available width for a **map and adjacent selection panel**. On a phone, a selected planet could open a bottom sheet with its identity and primary actions.

For empty orbits, distinguish:

- Known empty positions.
- Unsurveyed or unknown positions.
- Known planets or other objects.
- Positions with an available action.

An empty-looking position should never silently mean “unknown.” Show otherwise uninteresting orbital positions faintly, with an “All slots” option if that helps coordinate-oriented players. An empty orbital position should not imply that colonisation is possible unless the rules support it.

**Evidence:** 01-system-map.webp and 01-system-detail.webp.

### 4.3 Galaxy: improve orientation and retain the useful list

The Galaxy list already exposes useful information: planet counts, colonies, breaker yards, and unsurveyed systems. Its weakness is the work involved in finding a relevant destination among 40 systems.

A compact regional overview would help, provided its arrangement reflects actual game geography or travel rules. For a linear Seam, a grouped or folded sequence could work. If distances and adjacency follow another model, the visual should represent that model.

Add:

- Region shortcuts.
- Current system.
- My colonies.
- Unexplored systems.
- Known hostile locations.
- Coordinate entry or search.

The 40-box strip on System currently offers little visible explanation of its colours and outlines. Add system identity on focus/tap and an understandable state legend.

**Evidence:** 08-galaxy-list.webp, 08-galaxy-region2.webp, 08-galaxy-system-open.webp, and 01-system-detail.webp.

### 4.4 Planet: a surface view would improve attachment

A planet illustration could make development more tangible, particularly if it changes as the colony grows.

Organise it around the existing **Economy, Storage, and Colony** groups. Industrial density, storage infrastructure, and orbital facilities could reflect real development. Selecting a district would reveal its buildings and upgrades.

If placement has no strategic effect, use automatic placement or a schematic. Requiring players to position buildings would add work without an established gameplay benefit.

**The first visual improvement should make colony state understandable; the artwork can then make that state memorable.**

**Evidence:** 02-planet-economy.webp, 02-planet-storage.webp, and 02-planet-colony.webp; the sense-of-place concern is also documented in SCREENS.md.

### 4.5 Which chart matters most?

**A storage forecast tied to the player’s next expected visit.**

The Dashboard already provides time-to-full estimates. Promote these into a view that answers:

> Which planet will reach capacity first, and what production could be lost before I return?

Show individual planets where local capacity matters; spare capacity elsewhere in the empire should not imply that a full planet can keep producing.

Start with a current-rate forecast. Include scheduled spending and known fleet arrivals when the simulation can calculate them reliably, and state the assumptions. Historical production and energy charts remain useful diagnostic views, especially with upgrade or outage events annotated.

**Evidence:** 04-dashboard-top.webp and 04-dashboard-charts.webp. The largely flat histories in this save do not establish that the charts are always unhelpful.

## 5. Question 2: The returning-player experience

**Question from SCREENS.md:** What does a returning player need to see first, and is it there?

**Answer:** Much of the necessary information exists, but the visible screens do not yet assemble it into a clear check-in sequence.

Overview’s upper section prioritises the selected planet’s banner and empire resource stocks. Its lower section contains more consequential information: production loss, raid exposure, and construction status.

The documented away summary is valuable. Its contents and dismissal behaviour remain unreviewed.

### 5.1 Recommended order for the returning-player overview

| Priority | What the player needs | Useful presentation |
| --- | --- | --- |
| **Immediate consequences** | Incoming attacks, imminent deadlines, or other urgent events. | Affected planet, time remaining, consequence, direct action. |
| **Preventable losses** | Storage approaching capacity, significant production constraints, exposed resources. | Magnitude of the issue and the available remedies. |
| **Blocked or idle work** | Queues waiting for resources, unused capacity, fleets ready for reassignment. | What is blocking progress and what would resolve it. |
| **Completed work** | Finished research, construction, or missions that enable a new decision. | Outcome, unlock, and relevant next action. |
| **Current direction** | The player’s chosen goal and meaningful story developments. | A concise objective or consequence with supporting detail available. |
| **Next visit** | When important thresholds or completions are expected. | A forward schedule using understandable real-world timing. |

Sort by **consequence and time**, not simply by event category. The visible energy deficit reduces mines to around 99% output; that deserves different emphasis from a large loss or an imminent attack. The table describes a proposed layout, not a claim that all these event states are present in the supplied save.

### 5.2 Make the away summary lead into persistent state

After the player dismisses “While you were away,” unresolved situations should remain on Overview.

A completed building can become history. An approaching threat or blocked queue remains actionable.

The documented sequence of battle and warning dispatches deserves a live test after a long absence. Several consecutive acknowledgements could delay access to the actual situation. A consolidated summary with expandable reports would preserve detail while giving the player control over review order.

### 5.3 Treat Inbox as history plus follow-up

Inbox gives convoy availability, consignments, research completion, probe reports, and routine fleet returns similar treatment.

Add:

- **Needs attention** and **All reports** views.
- Planet and event-type filters.
- Grouping of related mission events.
- Grouping of repetitive routine completions.
- A visible distinction between an opportunity that remains available and an expired historical offer.
- An unread indicator for Correspondence.

Grouping only by planet would still leave players responsible for finding urgency within every group. Keep unresolved priority visible across the empire.

### 5.4 The offline-alert expectation needs attention

Settings explicitly says browser alerts arrive only while the page is open. The brief describes a game that progresses while closed and is checked a few times daily.

That creates an expectation risk. Someone enabling alerts may assume important events will reach them during their absence.

Label the present capability clearly: **“Browser alerts — while this page is open.”** Make planning and returning usable under that limitation. Future native or background notifications should have separately defined behaviour.

Display arrival times and deadlines in both **relative time and the player’s local clock**, with the fictional game clock available for atmosphere and chronology.

**Evidence for this section:** 03-overview-top.webp, 03-overview-production.webp, 10-inbox.webp, 11-settings-top.webp, and the global-frame/overlay descriptions in SCREENS.md.

## 6. Question 3: Decision support and comparisons

**Question from SCREENS.md:** Where are decisions hard to make because the numbers are not compared for you, such as cost against production or fleet strength against a target?

**Answer:** This is the highest-impact improvement area. Most screens expose the ingredients of a decision, while the player must assemble the result.

The issue is especially visible across building cards, Research, Shipyard, and consignments.

| Decision | Comparison the interface should provide |
| --- | --- |
| **Upgrade a mine** | Cost and completion time against incremental **net** production, including energy effects. |
| **Build energy supply** | Solar versus Fusion: energy gained, completion time, ongoing fuel use, and resulting production. |
| **Increase storage** | Current → new capacity, time to full before/after, and relevance to the next visit. |
| **Choose research** | Quantified benefit to relevant buildings or ships, funding planet, and queue consequences. |
| **Order ships** | Total batch cost and completion time against the operational capability added. |
| **Transport resources** | Origin balance after departure, destination capacity, cargo moved, fuel, and ship reuse time. |
| **Raid a target** | Available intelligence, its age, expected losses, attainable loot, cargo limits, and total mission cost. |
| **Choose a colony** | Field capacity, production modifiers, traits, travel time, and known threats across candidates. |
| **Exchange resources** | Net received amount, fee, resulting balances, and relevant capacity effects. |
| **Deliver a consignment** | Accessible stock, required trips, completion feasibility, deadline margin, and net reward. |

### 6.1 Building cards need a prominent outcome line

The current cards communicate expenditure clearly. Their next-level benefit is often less explicit.

Each upgrade should answer:

- What changes?
- By how much?
- What will the planet look like after completion?
- What resource or constraint will become the next bottleneck?

For a mine, show current and next production, with the expected energy-limited outcome. For storage, show capacity and additional time before saturation. For a trade facility, quantify the fee change if that is its actual effect.

Avoid making a universal “best upgrade” recommendation. A player prioritising expansion may reasonably choose differently from someone preparing defence or shortening transport times. Offer comparisons appropriate to those goals.

### 6.2 Energy should be evaluated as part of the purchase

The persistent bar shows an energy deficit of **−206**, and Overview explains the production effect. This is useful feedback.

The next step is to preview **energy balance after the proposed upgrade**. A mine upgrade should make its additional pressure apparent. Solar and Fusion should be comparable by net benefit, completion time, and fuel consequences.

The interface should support deciding whether the present shortage is worth fixing now. Simply highlighting every negative energy value as equally urgent would reduce the value of the warning.

### 6.3 The breaker panel needs a clearer explanation of its measures

The panel presents defence, “Deters raids above,” and unprotected stock, followed by “Below the deterrence line.”

That leaves an important question unresolved: **what exactly is being compared?**

Lead with a mechanically accurate state, such as whether raids are currently deterred, followed by the relationship that determines it. Then show actions that change that relationship.

If the threshold represents required defence, label it accordingly. If it represents a stock threshold, express it in those terms. The screenshots do not establish that the displayed figures share a unit, so calculating a defence shortfall from them would be unjustified.

Also distinguish **exposure to a possible raid** from **a raid already approaching**.

### 6.4 Research combines global benefit with local financing

The brief states that research is shared across the empire but paid for by the planet that queued it.

That deserves persistent explanation near the action:

**Empire research · Paid by First Light**

Each queued item should retain its funding planet. Players should also understand when resources are deducted and what happens if a queued item is unaffordable.

The visible “Starts when affordable…” estimate is a good foundation. Extend that clarity to:

- Waiting behind another item.
- Waiting for resources.
- Currently progressing.
- Consequences of cancellation or reordering.

These queue interactions need live verification; the screenshots do not show a complete active queue.

### 6.5 Ship comparisons should connect to actual missions

Heat output, heat capacity, and cooling may create interesting strategy, but Shipyard currently asks players to interpret several abstract measures at once.

Prioritise the distinctions relevant to the role:

- Freight: cargo, travel time, fuel, and ship availability.
- Probes: obtainable information and mission requirements.
- Combat: expected contribution and survivability under stated conditions.
- Colonisation: requirements and the consequence of consuming the colony ship.

A “what beats what” hint could help if the combat model actually contains meaningful counters. If outcomes depend on heat, cooling, composition, and target conditions, demonstrate those interactions instead.

The existing raid forecast is documented but unseen. Evaluate whether it shows **report age, uncertainty, expected losses, cargo-limited loot, and relevant mission costs**. Its presentation should use the same terminology as Shipyard.

For ship orders, verify that changing quantity updates total cost and completion time. The screenshots show quantity controls and “Order 1,” but do not establish how the rest of the preview changes.

### 6.6 Trade already shows the received amount

The Exchange visibly states a local **13% fee** and quotes **1,000 metal for 580 crystal**. It already saves the player from calculating the received quantity.

The next improvements are clarity about whether the quote is net of fees, resulting balances, capacity effects, and the meaning of “100% of base.” The displayed quote implies an effective rate of **0.58 crystal per metal**; the underlying fee calculation should be explained from the actual rules.

Where useful, a shortage could also show how long local production would take to supply the desired amount.

### 6.7 Consignments need a feasibility assessment

This is one of the clearest gaps in the supplied screens.

One offer asks for roughly **18.7 million crystal**, while the selected planet visibly holds roughly **2.49 million**. The requested amount also exceeds its displayed local storage capacity. That does not establish that the contract is impossible: several trips, multiple sources, or partial delivery might be supported.

The interface needs to explain which of those rules applies.

Each offer should show:

- Required, delivered, and remaining quantity.
- Stock available from eligible sources.
- Whether partial deliveries count.
- Required ships or trips.
- Earliest estimated completion.
- Deadline margin.
- Fuel cost and expected reward.

The Deliver action should open a mission that reflects those requirements. A lucrative-looking contract is difficult to evaluate without knowing whether it can actually be fulfilled.

**Evidence for this section:** 02-planet-economy.webp, 02-planet-storage.webp, 02-planet-colony.webp, 03-overview-production.webp, 05-research-top.webp, 05-research-list.webp, 06-shipyard-top.webp, 06-shipyard-list.webp, 07-fleet-target-ships.webp, 08-galaxy-system-open.webp, 09-trade-top.webp, 09-trade-consignments.webp, and SCREENS.md.

## 7. Question 4: Navigation and screen consolidation

**Question from SCREENS.md:** Navigation has 11 top-level screens. Too many? What would you merge?

**Answer:** The strongest issue is overlap and unclear scope. Eleven destinations create work because players must distinguish closely related places: Overview versus Dashboard, System versus Galaxy, and Planet versus Shipyard.

Reduce the desktop structure to **six primary destinations plus two utilities**.

| Proposed destination | Existing sections | Purpose |
| --- | --- | --- |
| **Overview** | Overview + Dashboard | Default check-in: attention, empire status, production, and secondary Trends view. |
| **Planet** | Planet + Shipyard | Local development: Buildings, Ships, Defences, and their queues. |
| **Fleet** | Fleet | Active missions, stationed ships, dispatch, and presets. |
| **Map** | System + Galaxy | Region, system, and slot views within one spatial navigation structure. |
| **Research** | Research | Empire-wide development, with an explicit funding planet. |
| **Trade** | Trade | Exchange, convoy offers, and consignments. |
| **Inbox utility** | Inbox | Reports and correspondence, with persistent unread/attention indicators. |
| **Settings utility** | Settings | Pause, alerts, saves, briefing replay, and game configuration. |

### 7.1 Why these particular merges?

**Overview and Dashboard** share the job of explaining state. Status should lead; trends should be available when the player wants to investigate.

**System and Galaxy** are two scales of spatial navigation. Moving between them should preserve selection and orientation.

**Planet and Shipyard** both develop local capabilities. A secondary Ships/Defences view fits that relationship. Fleet should still provide direct “Build ships here” links when a mission lacks capacity.

Retain **Research** as a primary destination because its benefit and queue are empire-wide. Retaining **Trade** also avoids implying that every exchange requires a fleet operation.

### 7.2 Mobile navigation

A practical first version would use:

**Overview · Planet · Fleet · Map · More**

More would contain Research, Trade, and utilities. Inbox should also have a persistent, accessible attention entry.

This is a proposal to test against actual play patterns. Research or Trade could deserve a direct tab if frequent sessions repeatedly depend on it. Keeping those destinations in More adds a tap; contextual links from completion events, shortages, and consignments can reduce that cost.

### 7.3 Navigation must preserve context

The merge will only help if transitions retain:

- The active planet.
- The selected map target.
- Mission drafts.
- Relevant filters and scroll position.
- A clear way back to the originating task.

Make the difference between **active planet**, **selected target**, and **data scope** explicit. Selecting an enemy location on the map should not leave the player uncertain about which colony supplies the eventual mission.

**Evidence:** The navigation appears throughout the screenshot set. Functional overlap and research scope are described in SCREENS.md and demonstrated in the corresponding screen groups.

## 8. Question 5: Mobile usability

**Question from SCREENS.md:** What breaks or becomes tedious on a phone?

**Answer:** No phone screenshots were supplied, so these are risks to address and test. They follow from the information density and interaction structure visible on desktop.

| Mobile risk | Likely friction | Recommended treatment |
| --- | --- | --- |
| **Global header density** | Planet, clock, resources, capacity, rates, and warnings compete for limited height. | A compact persistent summary with expandable resource detail and prominent exceptions. |
| **Long building/research catalogues** | A single-column version of all cards requires substantial scanning and scrolling. | Clear sections, relevant filters, compact rows, and expandable detail. |
| **Mission-form length** | Target, ships, cargo, speed, and review become separated by several screens. | A clear staged flow or anchored sections, with an editable mission summary. |
| **Repeated quantity entry** | Large numbers and the software keyboard interrupt the workflow. | Numeric input, All/Max/reserve shortcuts, presets, and clearly labelled availability. |
| **Forty-system navigation** | A full strip becomes difficult to select; a long list requires repeated scrolling. | Region selection, current-system jump, filters, and focused system views. |
| **Dense comparisons** | Users must remember values while scrolling between cards. | Compare selected options together; use labelled summaries for individual objects. |
| **Dragging and sliders** | Gestures can conflict with scrolling or require precision. | Tap-based alternatives, explicit queue movement controls, and editable numeric values. |
| **Persistent controls and overlays** | The keyboard, bottom tabs, and action bar can cover each other. | Test safe areas, keyboard-open states, focus, and access to validation messages. |

### 8.1 Fleet deserves the most mobile attention

The brief identifies Fleet as the most-used screen. It should therefore receive the strongest efficiency work.

Useful presets include:

- A standard probe mission.
- A resource transfer to a recurring destination.
- Fill selected freighters while leaving a chosen reserve.
- Repeat a previous transport.
- Prepare the next delivery for a consignment.

A preset should populate a reviewable mission and recalculate current stock, ship availability, fuel, destination validity, and deadlines. Show any changed assumptions.

For missions where ships return, show when they become available again. One-way arrival is useful, but it does not fully express the opportunity cost of committing the fleet.

### 8.2 Readability needs verification in the running interface

The restrained dark palette can be preserved while making decision-critical text stronger.

Use the actual styles and rendered controls to check:

- **Text contrast:** generally 4.5:1 for normal text and 3:1 for qualifying large text under [WCAG’s minimum criterion][wcag-text-contrast].
- **Meaningful controls and graphics:** relevant boundaries, states, and graphical information generally need 3:1 against adjacent colours, with the exceptions in [the non-text contrast criterion][wcag-nontext-contrast].
- **Touch targets:** [WCAG 2.2’s AA minimum][wcag-target-size] is 24 × 24 CSS px, subject to exceptions. For frequent phone controls, target roughly 44–48 CSS px for comfort. This larger target is a design recommendation, not the AA minimum.
- **Reflow and enlargement:** ordinary interface content should remain usable at narrow widths and enlarged text. Maps and genuinely two-dimensional tables have specific allowances; the surrounding controls still need a workable layout. See [W3C’s reflow guidance][wcag-reflow].

Resource symbols, selection, and warnings should also have understandable labels or shapes. Colour alone is a fragile way to communicate meaning.

These are verification criteria. The supplied screenshots do not establish a formal accessibility pass or failure.

### 8.3 Browser-to-phone continuity must be clear

The Saves section says the game saves on this device after each order and supports export/import.

That is useful disclosure. A browser-and-phone product should make this state visible where players expect continuity:

**Saved on this device**, with a meaningful status or timestamp.

Verify the transfer flow, replacement warnings, save-failure messages, and recovery options. These behaviours are untested; the screenshots do not establish that they are missing.

**Evidence:** Desktop screen groups throughout the attachment set; Fleet usage and phone intent in SCREENS.md; local-save disclosure in 11-settings-saves.webp. No mobile layout was supplied.

## 9. Strengthening the sense of place

The visual identity is already a useful asset. It will contribute most when it expresses the state of the player’s world.

### 9.1 Let development leave a visible trace

A colony can become more industrial, more defended, or more connected as its actual capabilities change. Planet surfaces, orbital infrastructure, and fleet activity can make that progression visible without adding substantial interaction.

### 9.2 Introduce threats through discovery

The expanded Galaxy screen introduces a “Breaker yard, tier 3” with Probe and Raid actions. The contextual Probe action is useful.

At the first encounter, add a short explanation of:

- What this object does in the game.
- What the tier communicates.
- What is still unknown.
- What a probe would reveal.

Keep subsequent explanations brief and available on demand. The language can remain restrained and factual.

### 9.3 Connect the founder’s situation to current play

The debt-to-a-house premise is central in the brief, but it is barely visible in the operational screenshots.

If debt, obligations, or house standing affect decisions, give their current consequences a place on Overview. If they are primarily narrative, surface meaningful correspondence at relevant milestones.

The aim is to make actions feel connected to an unfolding situation. A research completion, first colony, or successful expedition can carry a small amount of narrative significance alongside its mechanical result.

**Evidence:** SCREENS.md’s premise and known pain points; 08-galaxy-system-open.webp; 10-inbox.webp; 11-settings-saves.webp’s briefing replay. Correspondence content and the opening briefing were not shown.

## 10. Recommended implementation order

Approach the work in three passes, with mobile interaction and accessibility considered throughout.

### 10.1 First pass: make decisions legible

Prioritise:

1. A persistent Needs attention section on Overview.
2. Explicit planet/empire scope and funding-source labels.
3. Current → next benefits on upgrades and research.
4. Post-action energy and resource consequences.
5. Clear deterrence terminology and consignment feasibility.

These changes address the strongest decision risks and can largely use the existing visual system.

### 10.2 Second pass: shorten repeated work

Then improve:

1. Fleet target selection and repair of invalid missions.
2. Presets and repeat missions.
3. Navigation merges with preserved context.
4. Inbox grouping and unresolved-event states.
5. Queue manipulation with clear payment and timing consequences.

The existing All/Max controls, prefilling, forecasts, and validation are useful foundations.

### 10.3 Third pass: make the world easier to perceive

Develop:

1. The integrated regional/system map.
2. Visible colony development.
3. Contextual first encounters and story consequences.
4. Storage forecasts and event-annotated diagnostic charts.

This sequence gives the visual work clear responsibilities in the player experience.

## 11. Validation plan

The next evaluation should use realistic tasks with both new and returning players, on desktop and phones.

| Test task | What it should establish |
| --- | --- |
| Return after a simulated absence and decide what to do first. | Players identify the most consequential unresolved situation and the affected planet. |
| Choose an upgrade while energy is constrained. | Players can explain the expected outcome and trade-off before committing. |
| Send a routine transport, then repeat it. | The second operation requires less effort while preserving correct origin, cargo, and destination. |
| Encounter a breaker yard and prepare an appropriate next action. | Players understand what is known, what remains uncertain, and what probing accomplishes. |
| Evaluate a large consignment. | Players can determine whether and how it can be completed before the deadline. |
| Change a queue containing an unaffordable item. | Players understand what waits, where payment comes from, and how timing changes. |
| Dismiss the away summary and find an unresolved issue again. | Important state remains discoverable after the initial report. |
| Complete a mission on a phone with the keyboard open and larger text. | Inputs, validation, review information, and the final action remain usable. |

Measure completion, mistakes, backtracking, and the player’s explanation of what will happen. Run pacing and return-planning checks at the intended normal speed.

**The first prototype to test should combine a revised Overview, improved upgrade cards, and a reusable Fleet mission.** Together, those three areas would show whether Slow Matter can make a short visit feel informed, purposeful, and complete.

## 12. Evidence inventory

### 12.1 Primary brief

**SCREENS.md** — “Slow Matter: screens for a usability audit,” prepared 1 December 2026 from a day-5 playtest save with five planets at ×20 speed. Defines the game, screen functions, five audit questions, overlays, and known playtest concerns.

### 12.2 Screenshots reviewed

| Section | Supplied evidence | Main areas assessed |
| --- | --- | --- |
| System | 01-system-map.webp; 01-system-detail.webp | Spatial selection, separation of map and actions, region strip, persistent frame. |
| Planet | 02-planet-economy.webp; 02-planet-storage.webp; 02-planet-colony.webp | Building hierarchy, cost/benefit comparisons, energy, storage, colony development. |
| Overview | 03-overview-top.webp; 03-overview-production.webp | Return priorities, empire/planet scope, production, deterrence, queue status. |
| Dashboard | 04-dashboard-top.webp; 04-dashboard-charts.webp | Headline metrics, time-to-full estimates, historical charts, scope selection. |
| Research | 05-research-top.webp; 05-research-list.webp | Benefits, costs, affordability estimates, research scope and funding. |
| Shipyard | 06-shipyard-top.webp; 06-shipyard-list.webp | Role descriptions, abstract combat statistics, quantities, order actions. |
| Fleet | 07-fleet-top.webp; 07-fleet-target-ships.webp; 07-fleet-launch.webp | Mission types, targeting, ship quantities, timing/fuel/capacity preview, disabled reason. |
| Galaxy | 08-galaxy-list.webp; 08-galaxy-region2.webp; 08-galaxy-system-open.webp | Region navigation, survey state, colony candidates, breaker discovery. |
| Trade | 09-trade-top.webp; 09-trade-consignments.webp | Exchange quote, fee disclosure, contracts, deadlines and feasibility. |
| Inbox | 10-inbox.webp | Event hierarchy, routine reports, opportunities and correspondence entry. |
| Settings | 11-settings-top.webp; 11-settings-saves.webp | Pause, browser alerts, local saves, transfer and briefing replay. |

The additional files 07-fleet-launch(1).webp and 07-fleet-target-ships(1).webp are byte-identical duplicates of their unnumbered counterparts and were not counted as separate evidence.

### 12.3 Behaviours requiring further verification

- Actual phone layouts and software-keyboard behaviour.
- Away-summary content, dismissal and persistent follow-up.
- Hostile-warning and battle-dispatch sequences.
- Active construction, research and shipyard queues.
- Queue cancellation, reordering, payment and refund behaviour.
- Recall constraints, mission draft retention and repeated-mission behaviour.
- Raid forecast, intelligence age and uncertainty presentation.
- Consignment rules for partial deliveries, multiple trips and deadlines.
- Save import, replacement, recovery and error handling.
- Keyboard navigation, focus, assistive-technology output and actual CSS contrast/target dimensions.
- Normal-speed pacing and offline return behaviour.

These are unverified areas, not established missing features.

## 13. External references

The external sources provide the evaluation framework and accessibility criteria. Findings about Slow Matter derive from the supplied screenshots and brief.

1. Nielsen Norman Group. [10 Usability Heuristics for User Interface Design][nielsen-heuristics].
2. Nielsen Norman Group. [Severity Ratings for Usability Problems][nielsen-severity].
3. W3C WAI. [Understanding WCAG 2.2 SC 2.5.7: Dragging Movements][wcag-dragging].
4. W3C WAI. [Understanding WCAG 2.2 SC 1.4.3: Contrast (Minimum)][wcag-text-contrast].
5. W3C WAI. [Understanding WCAG 2.2 SC 1.4.11: Non-text Contrast][wcag-nontext-contrast].
6. W3C WAI. [Understanding WCAG 2.2 SC 2.5.8: Target Size (Minimum)][wcag-target-size].
7. W3C WAI. [Understanding WCAG 2.2 SC 1.4.10: Reflow][wcag-reflow].

[nielsen-heuristics]: https://www.nngroup.com/articles/ten-usability-heuristics/
[nielsen-severity]: https://www.nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/
[wcag-dragging]: https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html
[wcag-text-contrast]: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
[wcag-nontext-contrast]: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
[wcag-target-size]: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
[wcag-reflow]: https://www.w3.org/WAI/WCAG22/Understanding/reflow.html
