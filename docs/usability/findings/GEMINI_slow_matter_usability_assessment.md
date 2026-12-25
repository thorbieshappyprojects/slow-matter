# Slow Matter — Usability Assessment & Heuristic Review

**Prepared:** 2026-12-01  
**Source Material:** `SCREENS.md` and full playtest screenshot set (`01-system` through `11-settings`, Day 5, 5 colonies, speed `x20`)  
**Target Platforms:** Desktop browser and mobile (upcoming iOS build)

---

## Executive Summary

*Slow Matter* establishes a clear, low-glare aesthetic and a cohesive "corporate noir" tone that fits an asynchronous, check-in space strategy game. Its strongest usability asset is **transparent inline feedback**—particularly around disabled actions (such as explaining exactly why a fleet cannot launch), energy shortfalls, and queue start estimates.

Its main usability challenges stem from **structural repetition, uncompared numeric trade-offs, and limited spatial affordances**:
1. **Navigation & Layout Redundancy:** 11 top-level screens create heavy chrome—especially on mobile—while `Overview` and `Dashboard` duplicate resource and production views, and `System` and `Galaxy` split spatial navigation into separate screens.
2. **Dense Numeric Cards Without Decision Framing:** Building cards, shipyard stats, breaker threat numbers, and trade consignments present raw values without showing payback, combat durability, deterrence gaps, or fulfillment readiness.
3. **Directory-Like Exploration & High-Friction Forms:** Exploring *The Seam* via 40 stacked rows and launching missions via multi-field forms feels mechanical compared to direct map interactions and smart presets.

---

## Heuristic Review

### 1. Visibility of System Status
* **Strengths:**
  * Global resource bars consistently display current stock, storage capacity, hourly rate, and energy deficits (`-206`, `"Short: mines at 99%"`).
  * `Fleet` explains disabled states inline (*"Nothing there for a probe to read. The system is surveyed and the slot holds no yard, holding, or occupied colony"*), and `Research` surfaces queue wait estimates (*"Starts when affordable, in 11m 16s"*).
  * `Settings` clearly states the exact effect of pausing (*"Nothing is produced, built, or attacked, and every countdown holds. While paused, no orders can be given"*).
* **Issues:**
  * **Scope Ambiguity Across Screens:** On `Dashboard` (`04-dashboard-top.jpg`), switching scope to `Empire` shows `100%` energy (`"3,600 to spare"`), while the persistent top bar still displays `-206` (`"Short: mines at 99%"`) for the selected planet (`First Light`). Without clearer visual separation between **Selected Planet** and **Empire-Wide** metrics, numbers appear contradictory at a glance.
  * **No Cross-Planet Attention Cues:** Idle build/research queues, full storage, or raid exposure on other colonies are not surfaced in the planet switcher dropdown.

### 2. Match Between System and the Real World
* **Strengths:**
  * Understated, clinical prose (*"No convoy in orbit. The Assay sends one about every 18 hours"*, *"How you came to be here, and why one world will not be enough"*) reinforces the debt-and-syndicate fiction without clutter.
* **Issues:**
  * **Abstract Combat & Thermal Metrics:** `Shipyard` cards list 6–7 small icons for heat output, heat capacity, cooling, speed, and cargo without labels. Players cannot intuitively judge how long a ship lasts in combat before overheating or what role it counters.
  * **List-Driven Space:** *The Seam* (`Galaxy`) is rendered as 40 uniform accordion bars, stripping out relative distance, travel time, and sense of frontier geography.
  * **Unexplained World Elements:** `Breaker yard, tier 3` appears in `Galaxy` with a warning icon, yet lacks an in-world introduction explaining what breaker yards do or how their threat scales.

### 3. User Control and Freedom
* **Strengths:**
  * Dual `LAUNCH` buttons (top and bottom of the `NEW MISSION` panel), fleet recall, quick colony chips, and save export/import provide solid control.
* **Issues:**
  * **Unhelpful Form Defaults:** `Fleet` defaults target coordinates to the current system's Slot 1 (`System 18, Slot 1`), immediately placing `Probe` in an invalid/disabled state rather than defaulting to a valid unsurveyed target.
  * **Queue & Trade Friction:** Build/research queues lack drag-to-reorder or quick priority toggles, and `Trade` exchange defaults to `1000` without quick-fill chips (`100k`, `1M`, `Max`) suited to mid-game resource volumes.

### 4. Consistency and Standards
* **Strengths:**
  * Typography, dark slate card surfaces, and iconography remain cohesive across all 11 views.
* **Issues:**
  * **Container Width & Alignment:** `Planet`, `Research`, `Shipyard`, and `Galaxy` span full content width, whereas `Fleet`, `Trade`, `Inbox`, and `Settings` sit in narrower left-aligned columns (~55% width) on desktop, leaving unbalanced dead space.
  * **Number Formatting & Minor Copy Quirks:** Exact integers (`4,106,684`) mix with rounded abbreviations (`11.6M`) within the same table (`Overview`), and `Galaxy` slot modifiers show minor sign inconsistencies (`Fuel Refineries 10%` vs. `-20%`).

### 5. Error Prevention
* **Strengths:**
  * Explaining *why* `LAUNCH` is disabled prevents guesswork and failed orders.
* **Issues:**
  * `Trade` consignments (`18.7M crystal to 15:5, for 14.9M fuel`) offer a `Deliver` link without indicating upfront whether the active planet holds enough stock or freighters to complete the run before the deadline.

### 6. Recognition Rather Than Recall
* **Issues:**
  * Players must remember or cross-check coordinates (`15:5`, `26:3`, `5:3`) across `Trade`, `Inbox`, `Fleet`, and `Galaxy` rather than seeing resolved planet/system names alongside coordinates.
  * Ship stat icons on `Shipyard` cards rely on icon memorization rather than scannable labels or comparative bars.

### 7. Flexibility and Efficiency of Use
* **Strengths:**
  * `All` and `Max` shortcuts on `Fleet` and `Shipyard` speed up batch actions.
* **Issues:**
  * Frequent mission loops (probing unsurveyed systems, hauling surplus resources, fulfilling consignments) require repetitive multi-step form entry rather than one-tap presets or map-initiated launches.

### 8. Aesthetic and Minimalist Design
* **Strengths:**
  * Restrained palette, clean hierarchy, and zero visual bloat fit a long-horizon strategy game.
* **Issues:**
  * `Inbox` mixes high-priority notifications (new consignments, convoys, battles) with repetitive low-signal logs (`"Probe fleet back at Morning Watch. Cargo: nothing."`), burying actionable items.

---

## Answers to the 5 Audit Questions

### 1. Where Would Direct-Manipulation or Visual Alternatives Work Better?
* **System & Fleet (Drag-and-Drop / Contextual Launch):**
  * Allow players to drag from an owned planet to a target orbit/slot on the `System` diagram—or tap any slot to open a compact mission drawer pre-filled with target coordinates and valid mission types (`Probe`, `Colonise`, `Raid`, `Transport`).
  * Display faint/dashed empty orbital rings on `System` so orbital slots and solar distance modifiers read immediately, and make the 40-system region strip slightly taller with clear markers for owned colonies, unsurveyed stars, and breaker yards.
* **Galaxy (`The Seam` Visual Map):**
  * Replace or top the 40-row accordion list with a visual 5-region, 40-star chain map showing jump distance from the selected planet, survey status, colonies, and breaker yard tiers. Clicking a star opens its slot breakdown.
* **Overview & Dashboard (Visual Gauges):**
  * Replace multi-column stock/protection tables and flat 24-hour line charts with **segmented storage gauges** showing current stock, capacity, and the **Cold Vault protected threshold** on a single bar, paired with a visual **Breaker Deterrence bar**.
* **Planet Queues & Shipyard:**
  * Support drag-to-reorder (with accessible up/down buttons for touch) on construction and research queues.
  * Replace unlabeled `Shipyard` stat icons with a compact 3-bar profile (*Firepower*, *Thermal Endurance*, *Speed / Cargo*) and a plain-language role/counter tag.

---

### 2. What Does a Returning Player Need to See First, and Is It There?
After several hours away, a returning player needs a **10-second triage summary** covering four questions:
1. **What changed while I was away?** (Raids, battles, completed research/buildings, newly arrived convoys, or expiring consignments.)
2. **Is any colony leaking efficiency?** (Energy deficits below 100% or storage nearing capacity.)
3. **Is any colony exposed to a breaker raid?** (Unprotected stock exceeding the deterrence line.)
4. **Which queues are idle and ready for orders?**

**Current Coverage & Gaps:**
* The planned **"While you were away"** overlay and dispatch pop-ups address #1, provided multiple events at high speed (`x100` / `x1000`) are grouped cleanly rather than stacked into repetitive blocking modals.
* On the main UI, #2–#4 are split across the top bar, `Overview`, `Planet`, and `Research`. Adding **status indicators to the planet switcher dropdown** (e.g., warning dots for energy deficit, storage >85%, raid risk, or idle queue) lets a returning player triage their entire empire from any screen.

---

### 3. Where Are Decisions Hard Because Numbers Are Not Compared?
* **Planet Building ROI (`02-planet-*`):** Cards list upgrade cost, energy draw, and build time, but omit **projected output gain (`+X/h`)**, **percentage increase**, or **payback duration**, forcing players to guess which upgrade yields the best return.
* **Breaker Threat (`03-overview-production.jpg`):** `DEFENCE` (`925,000`), `DETERS RAIDS ABOVE` (`5,581,728`), and `UNPROTECTED STOCK` (`9,034,571`) are displayed side by side, but the UI does not state **how much additional defence is needed to deter current stock** or **how much excess stock must be spent/shipped to drop below the threat line**.
* **Shipyard Combat & Thermal Math (`06-shipyard-*`):** Raw `heat output`, `heat capacity`, and `cooling` numbers do not communicate **rounds before overheating** or unit matchups.
* **Trade Consignments (`09-trade-consignments.jpg`):** Consignments show required goods and payout, but do not compare the request against **current planet stock**, **available freighter capacity**, or **standard Exchange market value**.
* **Galaxy Expansion (`08-galaxy-system-open.jpg`):** Candidate planets show field counts and resource modifiers, but omit **transit time/fuel cost** and current **empire colony cap** (`Colonies 4 / 7`).

---

### 4. Navigation: Are 11 Top-Level Screens Too Many? What Should Merge?
Yes. **11 top-level items** is excessive for an asynchronous management game and creates severe crowding on mobile bottom tab bars.

**Recommended Consolidation (11 → 8 screens, or 5 primary mobile tabs + More):**
1. **Merge `Overview` + `Dashboard` → `Empire`:** Unifies colony stock lists, production/vault protection, breaker threat, and key charts (prioritizing *Stock vs. Capacity / Time-to-Full* and *Energy Balance*) into a single status hub.
2. **Merge `System` + `Galaxy` → `Map` (with a `System | Seam` toggle):** Mirrors standard zoom-in / zoom-out spatial navigation and keeps all target selection in one place.
3. **Move `Settings` to a Top-Bar Utility Icon:** Removes administrative controls from primary gameplay navigation.

*Resulting Primary Navigation (8 items):* `Empire`, `Planet`, `Map`, `Fleet`, `Research`, `Shipyard`, `Trade`, `Inbox`.  
*Mobile Bottom Bar (5 items):* `Empire`, `Planet`, `Map`, `Fleet`, and `More` (`Research`, `Shipyard`, `Trade`, `Inbox`, `Settings`—with unread/alert badges surfaced on `More` and `Inbox`).

---

### 5. What Breaks or Becomes Tedious on a Phone?
* **11-Item Bottom Tab Bar:** Cannot fit comfortably on a 375–430 px mobile viewport without tiny hit targets, truncated labels, or awkward horizontal scrolling.
* **Multi-Field `Fleet` Form (`07-fleet-*`):** Selecting mission pills, typing numeric `System` and `Slot` coordinates, entering ship counts, adjusting cargo, and dragging speed sliders requires excessive scrolling and repeated on-screen keyboard toggles. **Map-initiated launches** and **one-tap mission presets** (*Send 1 Probe*, *Max Freighters + Fill Cargo*, *Colony Ship + Escort*) are essential for mobile ergonomics.
* **Unlabeled `Shipyard` Stat Icons (`06-shipyard-*`):** Two rows of 6–7 tiny icons per card are hard to read on mobile and cannot rely on hover tooltips.
* **40-Row `Galaxy` Accordions (`08-galaxy-*`):** Expanding systems with 6–8 multi-line slot rows and right-aligned action buttons (`Colonise`, `Probe for a reading`, `Raid`) causes text wrapping and long vertical scroll fatigue on portrait screens.
* **Unfiltered `Inbox` Log (`10-inbox.jpg`):** Scrolling past repetitive routine probe returns on a small screen buries battle reports, correspondence, and trade alerts. Adding simple filter chips (`All`, `Combat & Probes`, `Trade & Orders`) solves this cleanly.

---

## Prioritized Recommendations

| Priority | Area | Recommended Change |
| :--- | :--- | :--- |
| **High** | **Navigation** | Merge `Overview` + `Dashboard` into `Empire`, merge `System` + `Galaxy` into `Map`, and move `Settings` to a top-bar icon. |
| **High** | **Fleet & Map Flow** | Enable direct mission launch from `System` and `Galaxy` targets, fix invalid `Probe` defaults, and add 1-tap fleet presets. |
| **High** | **Decision Clarity** | Add `+output/h` / payback to `Planet` cards, show exact defence/stock gap in `Breaker Threat`, and display readiness/stock checks on `Trade` consignments. |
| **Medium** | **Shipyard & Combat** | Replace unlabeled stat icons with labeled/visual thermal & role indicators and a unit comparison view. |
| **Medium** | **Inbox & Returning Flow** | Add category filters to `Inbox`, group routine probe returns, and add planet-status dots to the top planet switcher. |
| **Low** | **World & Narrative Polish** | Introduce breaker yards via a first-contact instrument log in `Correspondence`, and standardize desktop container widths across screens. |