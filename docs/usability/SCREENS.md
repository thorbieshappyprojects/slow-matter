# Slow Matter: screens for a usability audit

Prepared 2026-12-01 from a playtest save (day 5, five planets, speed x20). Screenshots are in `screens/`, 720 px wide, desktop layout (1440 x 693 window). The app is also meant for phones (iOS build later), so mobile layout matters too.

## The game in one paragraph

A slow, real-time space strategy game for the browser and phone, in a cold "corporate noir" tone. The player is a founder in debt to a powerful house. They grow one world into several: build mines and energy, research, build ships, send fleets (probe, transport, colonise, raid), and defend against breaker raids and house conquest. Time runs while the app is closed; players check in a few times a day. Tone rules: understated, no exclamation marks, numbers and coordinates.

## What we want from the audit

1. Every screen is a grid of cards or a table of numbers. Where would a direct-manipulation or visual alternative work better? Examples we are considering: drag a fleet from a planet to a target on the system map; drag to reorder queues; a visual storage gauge instead of numbers.
2. What does a returning player need to see first, and is it there?
3. Where are decisions hard to make because the numbers are not compared for you (cost against production, fleet strength against a target)?
4. Navigation: 11 top-level screens. Too many? What would you merge?
5. Mobile: what breaks or becomes tedious on a phone?

## Global frame (every screen)

- **Top bar:** game title, planet switcher (dropdown), test speed switch (x20 / x100 / x1000, test builds only), game clock.
- **Resource bar:** metal, crystal, fuel (stock / capacity, rate per hour, fill bar), energy balance with a hint when short.
- **Banners:** hostile warnings and the pause banner appear under the resource bar.
- **Left navigation (desktop) / bottom tabs (phone):** System, Planet, Overview, Dashboard, Research, Shipyard, Fleet, Galaxy, Trade, Inbox, Settings.
- **Overlays (not in the screenshots):** a four-page story briefing at a new game; "While you were away" summary after 10 minutes or more away (per planet: resources gained and events); dispatch pop-ups for battles and raid warnings, one at a time, until acknowledged.

## Screens

### 1. System (`01-system-*`)
The selected planet's star system as an orbital diagram: the sun, orbits, owned planets labelled, own fleets drawn as moving trajectories. Below: chips for each planet in the system, a detail card for the chosen slot (site effects such as "Solar Arrays +20%", actions such as Open planet, Colonise, Probe, Raid), and a strip of all 40 systems in 5 regions for jumping between systems.
- Interactions: click a planet or chip to select; buttons lead to the Fleet form with the target filled in.
- Audit questions: this is the most visual screen and the natural place for drag and drop (planet to target to start a mission). Is the region strip readable? Should empty orbits show?

### 2. Planet (`02-planet-*`)
The build screen for one planet: name (renamable), fields used, queue length, the current build queue, then building cards in three groups (Economy, Storage, Colony). Each card: picture, name, level, one-line purpose, cost (metal, crystal, fuel), energy drawn or supplied, build time, and one button ("Build level N", or "Queue level N" when something is already building).
- The queue pays items in order; unaffordable items wait and show when they will start.
- Audit questions: 18 cards with 4 to 6 numbers each. How could a player see at a glance what is worth building next? Would a planet picture with buildings placed on it work better than cards?

### 3. Overview (`03-overview-*`)
A planet header picture, then the empire (colony count, every planet with its three stocks), then the selected planet's production table (stock, per hour, capacity, protected from raids), energy notes, a "breaker threat" panel (defence value, the deterrence line, unprotected stock) and the construction queue.
- Audit questions: overlaps with Dashboard and Planet. Is the breaker threat panel understood? It decides whether raids come.

### 4. Dashboard (`04-dashboard-*`)
Charts: production per hour over 24 hours or 7 days, for the empire or one planet; stock against capacity per resource; energy supply against demand. Four headline tiles on top.
- Audit questions: useful, or noise next to Overview? Which one chart matters most?

### 5. Research (`05-research-*`)
Lab level, the research queue (shared by the whole empire, paid by the planet that queued it), then cards like Planet: icon, name, level, effect, cost, time, button.

### 6. Shipyard (`06-shipyard-*`)
Tabs for Ships and Defences. Orders queue on top. Each unit card: picture, name, count here, role, combat figures (heat output, heat capacity, cooling), speed, cargo, drive, cost, build time, a quantity field, Max, and Order.
- Audit questions: combat figures are abstract. Would a comparison view, or a "what beats what" hint, help?

### 7. Fleet (`07-fleet-*`)
Fleets in flight (with recall), ships stationed here, then the New mission form: mission type (Transport, Station, Colonise, Probe, Raid, Salvage, Deliver, Occupy), target system and slot (number fields plus chips for own planets), ships per type (number field plus All), cargo (for missions that carry it, with a space bar and Fill buttons), speed slider, and a summary (one-way time, arrival, fuel, capacity). For raids: the latest probe report on the target, a loot estimate and a battle forecast. The Launch button sits at the top and bottom right; a line explains why it is disabled.
- Audit questions: the most form-like screen and the most used. A drag-and-drop or map-first flow? Presets ("send all freighters with full cargo")?

### 8. Galaxy (`08-galaxy-*`)
The whole Seam as a list: 5 regions, 8 systems each. A row shows planet count, breaker yards, own colonies; unsurveyed systems say so. Opening a row lists its slots (planets with fields, traits and site effects, breaker yards with tier, probe reports, debris) and actions (Colonise, Probe, Raid, Salvage, Deliver).
- Audit questions: a list of 40 rows for a map. A visual map (the 40 stars in a line) instead? How should breaker yards be introduced when first seen?

### 9. Trade (`09-trade-*`)
Exchange (sell one resource for another at current rates, Assay fee), the convoy when one is in orbit (offers: swaps, ship batches, mercenaries), and consignments (deliver goods to a coordinate before a deadline for a payment).

### 10. Inbox (`10-inbox`)
Reports (one log line each, newest first; battles and probe reports expand) and Correspondence (letters from the houses and the Assay, and log entries from the player's instruments that carry the story).
- Audit questions: important events drown among routine ones (builds done, fleets back). Filtering, grouping by planet, or a timeline?

### 11. Settings (`11-settings-*`)
Pause, browser alerts, this game (difficulty, speed, game time, seed), saves (export, import), briefing replay, new game.

## Known pain points from the playtest

- Screens feel mechanical: tables, numbers, cards. Little sense of place.
- The story barely shows during play; breaker yards appear without explanation.
- Few events at fast test speeds.
- Storage was a bottleneck (since rebalanced).
