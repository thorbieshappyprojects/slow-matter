# Slow Matter: Game Design

Status: draft 1, 2026-11-28, for iteration. Written for Claude Code. It sits beside [the story](story/STORY.md) (lore, naming, tone) and `ARCHITECTURE.md` (code structure, rules already decided).

Use `packages/content` for current values and `packages/core` for calculations. Some sections preserve early proposals and historical examples. The [18 December 2026 audit](GAME_AUDIT_BACKLOG.md) distinguishes those from measurements of the revised game. Final tuning requires human playtests alongside the bot runs.

## 1. Conventions

- `L` is a level. The cost of level `L` is `base x growth^(L-1)`, rounded down, for each resource.
- Mines, the refinery and power plants follow the output curve `c x L x (7 + L) / 7`: close to straight at low levels, then about quadratic. Late mine levels pay back slowly; a new outpost or a captured planet pays back fast. Before 2026-12-12 it was `c x L x 1.1^L`. Since 2026-12-15 the mines, the refinery and the Solar Array grow in cost by 1.2 a level from a higher base (section 5), so the slowdown comes later and stays within days.
- All quantities are integers. Where a formula produces a fraction, round down unless stated.
- Costs are written metal / crystal / fuel.
- **Value** means metal-equivalent value: 1 metal = 1, 1 crystal = 1.5, 1 fuel = 3. It is used to compare fleets, defences, stock, and production. It is never shown to the player as a currency.
- **A day of production** is 24 times the hourly production of a planet or of the whole empire, expressed as value.
- Tables are content data. Formulas are code. See sections 13 and 9 of `ARCHITECTURE.md`.

## 2. Pace

Target: the story arc takes about four weeks at Standard difficulty for someone who opens the game a few times a day.

| Days | Phase | What the player is doing |
|---|---|---|
| 0 to 3 | Founding | Mines, first research, shipyard. No hostile fleets. |
| 3 to 7 | First colonies | First colony around day 4 or 5. First small pirate raids. |
| 7 to 14 | Expansion | Four to six planets. Cruisers and battleships. Raiding pirate bases. |
| 14 to 21 | The houses | Conquest raids begin. Defence has to keep up with growth. |
| 21 to 28 | Endgame | Ten or more planets, many of them outposts and captured annexes, heavy ships, the strongest pirate bases and house colonies. The flagship comes within reach around day 28 to 36. |

### Model player

A simulated player with four sessions a day (07:00, 12:00, 17:30, 22:00), a five-slot build queue, sensible priorities, and resources shared freely between planets. It is more efficient than a real person. Expect real players to reach roughly 60 to 70 percent of these figures.

| Day | Planets | Home metal mine | Metal / h | Crystal / h | Fuel / h | Production per day (value) | Spent on military (value) |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 1 | 8 | 1,260 | 415 | 229 | 62k | 0 |
| 2 | 1 | 11 | 2,040 | 801 | 365 | 104k | 4k |
| 3 | 1 | 14 | 3,000 | 1,366 | 372 | 148k | 4k |
| 5 | 2.3 | 18 | 5,374 | 2,551 | 885 | 285k | 22k |
| 7 | 3.3 | 21 | 8,581 | 3,949 | 1,689 | 470k | 72k |
| 10 | 5.3 | 25 | 23,750 | 12,318 | 4,275 | 1.3M | 317k |
| 14 | 6.3 | 27 | 44,205 | 24,865 | 8,877 | 2.6M | 1.1M |
| 21 | 7.7 | 27 | 70,786 | 40,443 | 14,649 | 4.2M | 6.3M |
| 28 | 9.7 | 27 | 87,701 | 49,860 | 18,123 | 5.2M | 11.5M |

Average of three seeds (balance bot, 2026-12-15, after the mine cost change, three times the start stock, the smaller planets and the stronger traits). The home mine stops near level 27, where a level takes more than three days to pay for itself; from then on surplus goes into outposts and captures. Before the change (same bot) it stopped at 23, with 9.7 planets and 3.5M a day on day 28. Seeds differ widely after day 14 because House wars take planets back. Since 2026-12-15 the bot keeps at most two mine levels waiting in a queue, so cheap levels do not crowd out the lab, works and yard, and it picks colony sites by value (mine output at the slot's factors and the trait, a little for sun and a find, fields up to 140) instead of by fields alone.

First colony for the model player: day 4.2 (4.0 to 4.5 across the seeds).

## 3. Resources

Fuel powers reactors and every transit: a fleet order includes the fuel it needs to brake. Player-facing names follow `docs/story/STORY.md`. Combat stats are `heatOutput`, `heatCapacity` and `cooling` in data and show as Damage, Hull (Structure on defences) and Shields. Since 2026-12-15 the ship, defence, research and combat sections use the player names, with the code name in brackets where it differs. Elsewhere this file may still use data names: `Hull Capacity` is Structural Engineering, `Cryogenics` belonged to Ship Efficiency, and the Cryogenic trait shows as Icy.

| Resource | Used for | Base income per planet | Start stock | Value weight |
|---|---|---:|---:|---:|
| Metal | Structures, hulls | 60 / h | 7,500 | 1 |
| Crystal | Electronics, research, anchors | 30 / h | 4,500 | 1.5 |
| Fuel | Drive and braking reserve for fleets, advanced builds | 15 / h | 1,500 | 3 |
| Energy | Runs mines and refineries | 0 | 0 | stored only in an Accumulator |

The 150,000-note loan includes 147,000 for the kit and starting supplies and 3,000 spendable notes in the shared Assay account (`charter.json`). The advance is credited once at signing with a separate receipt. It earns no Fortune and counts as no sale. Unspent cash follows the same billing choice as later earnings.

### Assay account and House standing in 2.1

**Account.** Add Notes to the resource bar. Opening it shows available notes, reserved notes, lifetime eligible earnings and dated receipts. One Assay account serves the founder across all worlds. It survives raids, occupation and the break with Lambda. Ore, ships and imports remain exposed in transit. Each delivery, fee, payout or reserve release settles once, including after a reload.

**Earning notes.** At the exit, a Lambda-approved sale pays notes to the account when the buyer accepts the cargo. Independent tenders pay more and retain their impound risk. Quote buyer, fees, net proceeds and risk at dispatch. A lost shipment pays nothing. The returning ship carries no sale proceeds. Delivery contracts can pay freight fees. Recovered goods can be exported. A later scrap sale may retire a hull for notes. Lot eighteen has two beneficiaries: Mara’s crew owns the ore and the founder earns only the freight fee. Record both on one receipt.

**Buying research.** A friendly House sells a licence for one named research level. Lambda covers mining and charter operations, Quench hulls and drive grades, Vale fuel and refining, and Orrel logistics and fleet command. Show price, courier ETA from Registry and research finish time before purchase. On arrival, use the licence once to halve that level’s normal research duration. Existing prerequisites, lab, material costs and queue still apply. The offer is for an unstarted level and cannot stack. Higher levels cost more. Hostility closes new sales. Delivered designs stay usable.

**Weekly bill.** Keep the existing eligible production base and weekly collection cadence. At signing, state the total principal and the cash included in it and how new output is valued for billing. The consolidated manifest itemizes royalty, loan instalment, prior shortfall and ore pledged per pad. Quote Lambda’s discounted ore credit beside the comparable net export price. Allow notes, ore, or a mixture. Reserve only the notes or ore actually pledged. Apply their combined settled value once, royalty first, then principal up to the amount owed. A raided pad earns credit only for ore delivered. Carry the remaining debt once and permit make-up payments. At the break, release unsettled pledges and issue the closing statement. Charging royalty on production leaves the sale proceeds free of a second royalty.

**Paid services and imports.** Quote takeover delays, Orrel passage and mercenary hires in notes. Friendly Quench offers expensive ships for physical collection at Forge. Bought imports are collected at Registry and need cargo capacity for the return. The landed cost of buying a lot exceeds what immediate resale would pay after fees. The general on-demand Exchange is retired. A guaranteed delivery can still requisition exactly its missing fuel.

**Fortune.** Credit eligible export proceeds, freight fees and note-paying contracts. Subtract the cost of imports when purchased, down to zero. Using, losing or transferring that stock makes no second deduction. A resale adds the actual proceeds. Equipment, services and licences leave this measure unchanged. The account shows current net earnings. Records keeps the highest value observed from independence onward.

**Qualification.** An independent founder with three completed independent exports can receive a request. Signing requires both the fee and the full reserve. An unanswered request expires. The next qualifying delivery after expiry or default enables a fresh request when a site is available.

**Issuer’s duty.** A House needs an Earth route. Check ownership of the completed Flagship at offer and again at acceptance, including a ship temporarily away. Losing it before registration returns the advance, fee and passage reserve. The founder can offer again after replacing the ship.

**How the player sees notes (proposed 2026-12-14).** Notes are an account, not a resource: no planet stores, produces or loses them, so storage, production and raids stay as they are. They still look like one. The resource bar shows Notes as a fourth entry after Metal, Crystal and Fuel, with its own icon and the same type, but with no capacity and no rate per hour, and with the same figure on every planet. Tapping it opens the Account sheet: available, reserved, lifetime earnings (Fortune, shown from independence on) and the dated receipts. Costs in notes use the same cost line as resources, with the notes icon; a price the account cannot cover is marked short like any other.

**Markets for notes (built 2.1, wave 3).** Imports are bought on the Trade screen and wait at the exit at Registry; ships bought from the Quench yards wait at Forge. A **Collect** mission flies there and back: at the exit it loads what waits into its free hold, at Forge the bought ships join it (only while Quench sells). Tribute to call off a takeover, mercenaries and convoy ship batches can be paid in notes at their value instead of resources. Every second contract offered pays notes instead of a resource: the goods' value at the Assay quote less the fee, times the contract's premium, paid to the account on delivery and counted toward the Fortune.

**The Assay guarantee and the first charter (built 2026-12-14, `core/src/founding.ts`, `notes.json`, `founding`).** After the Independent Charter and 3 independent exports, a crew asks for a guaranteed supply run: fuel worth half a day of empire production, to its site within 48 hours. Signing costs a 5% fee; the covered value is held in reserve (shown on the account, not spendable). Delivered on time by a Deliver mission, the reserve comes back and the crew asks for a charter; missed, the Assay pays the crew from the reserve, and the crew asks again after the next independent export. The charter costs an advance of 50,000 notes and a 1,000 note fee, and holds 20,000 notes for the crew's passage home; the founder names the House. The crew signs 24 hours later: the House is registered (House Founded, a full-screen card), and the crew pays 2,500 notes a week while the shaft operates. The aim line shows "Back a crew's charter and found your House" until then.

Before signing, one world must have enough space and fuel for the whole shipment and its flight. Source fuel from production, transfers, a visiting convoy, a completed Assay pickup or collected imports. The ship must arrive strictly before the deadline. The supply reserve and the later passage reserve are separate.

**Crew rescue.** Fourteen days after registration the mine fails. Stop royalties. The crew has air for 96 hours. Both rescue options take 12 hours to reach the site. Sending the Flagship costs 3,200 fuel. Boarding releases the passage reserve and the ship spends another 72 hours on the Earth route. Hiring the Assay spends the 20,000 already held. At the last safe departure the clerk calls the reserve automatically if the player has not acted. Only one ship can be sent.

**Starting numbers (approved 2026-12-14).** First guesses for the playtest, all in a new `notes.json` unless noted. Every one is balance-pass data.

| Item | Proposal | Reasoning |
|---|---|---|
| The note | 1 note = value 1 at the signing prices: 1 metal, 2/3 crystal, 1/3 fuel (`economy.json`, `valueWeights`) | Every existing value in the game converts without a new table. |
| Export to a Lambda buyer | Cargo value × (100 − Assay fee)% notes: 90, 85, 80, 75 per 100 value from Calm to Brutal | The current formula, paid in notes. The fleet returns empty. |
| Independent tender | Lambda price × 1.1 (`exports.json`, `independentPremium`) | Unchanged. |
| Royalty and loan | 10% and 10% of new metal and crystal value, billed in notes; principal 150,000 notes including 3,000 cash (`charter.json`) | Unchanged shares, so the weekly weight stays the same. |
| Lambda's ore credit | Ore on the pad is credited at 85% of the Lambda export quote (Steady: 0.72 notes per metal) | Paying in ore stays possible from day 1, but costs about 18% more than exporting the same ore, before flight costs. |
| Mara's lot | Her crew is paid the ore; the founder earns a freight fee of 10% of the lot's value (1,800 notes) | Story: two entries on one receipt. |
| Research licence | 75% of the value of that level's research cost, in notes; materials are still paid; halves that level's research time once | Worth it when time matters, never a full replacement of the lab. |
| Licence delivery | 12 hours after purchase, timed, cannot be intercepted | Decision 2026-12-14. |
| Who sells what | Lambda: Seam Studies, Energy Systems, Outpost Logistics, Research Network. Quench: Drive Manufacturing, Structural Engineering, Weapons Engineering, Shield Systems, Fortification. Vale: Transit Control, Ship Efficiency, Salvage Engineering. Orrel: Standing Orders, Sensors | Matches each House's trade. A House at war, or Lambda after the break, sells nothing new. |
| Orrel passage | 10% of the cargo's value in notes, instead of 10% of the cargo | Same weight, no longer taken from the hold. |
| Pay for a delay (tribute) | The same value as now (days of the planet's production), in notes | Unchanged weight; the stores stay untouched. |
| Mercenaries | 30% of their cost value, in notes (`traders.json`, `mercenaryPrice`) | Unchanged weight. |
| Imports at Registry | 125% of the value per unit, before the Assay fee; collected at Registry in your own hold | Landed cost is well above what a sale pays (85% at Steady), so a round trip always loses. |
| Quench ships | 150% of the ship's cost value, while not at war with Quench; collected at Forge | Expensive, but no shipyard time. |
| Fortune | Export income + freight fees + note-paying contracts, minus notes spent on imports; licences, services and ships do not count against it | Decision 2026-12-14: stock cannot be traced to its source, so imports are netted. |
| Assay guarantee | Fee 5% of the covered amount; the full covered amount is reserved until fulfilment or claim | Simple and visible. |
| Qualifying for a guarantee | Independence and 3 completed independent exports | A further independent delivery can reopen an expired or defaulted request. |
| First charter | 50,000 notes advanced, 20,000 reserved for passage and 1,000 in fees | Fixed terms in `notes.json`. |

Rates, prices, reserves, standing thresholds and rewards are balance-pass data. The following descriptions of current collection, export, trade and scoring behaviour document the shipped baseline until their respective waves land.

### Energy

Energy is a capacity, not a stockpile. If a planet's mines and refinery need more energy than its plants supply, all three produce at `supply / demand` of their normal rate. Base income is never reduced.

**Emergency power (2026-12-22).** Shipyards and Research Labs add no demand. Their local speed is `1 − 0.20 × (1 − coverage)`, rounded to the nearest thousandth. The cap comes from `economy.json` (`maxPowerPenaltyPercent`). Full coverage includes a charged Accumulator covering the shortage. With no generation or stored energy, even a world without mines runs its yard and lab at 80%. Half coverage gives 90% speed. Building construction always keeps its normal speed.

The rule covers ships, fixed defences and research on the affected planet. A change in power adjusts the remaining work immediately. The game keeps fractional progress across power changes and across units in an order. One hour of work at full power takes 75 minutes in a blackout. Kit explains the first slowdown when a job is affected.

**Accumulator (2026-12-14).** A planet with an Accumulator stores its surplus energy, in energy-hours, up to the building's capacity. While supply falls short (a solar flare, a new mine before its arrays), the charge makes up the whole shortfall and production stays at full rate; the moment it runs empty, the shortfall applies as above. It charges at the surplus rate whenever supply exceeds demand. Capacity = 1,000 x 1.3^L energy-hours (level 1: 1,300; level 5: 3,712; level 10: 13,785; level 20: 190,049). First guesses, to playtest.

### Storage and protection

- Capacity per resource per planet: `10,000 x 1.8^L` for the matching depot or tank.
- Production stops at the matching depot or tank capacity D. Shipyard level L adds a cargo area for 10,000 × L of **each** resource. This raises the trade route limit to D + 10,000 × L. It adds no mining capacity, raid protection, or extra field cost.
- Manual deliveries, recovered cargo and loot can still exceed that limit. A further 50% of D can sit on the loading apron without loss. Above that line, a 12-hour grace period starts separately for each resource. Spend or move the stock, or expand the depot or Shipyard, to bring it back under the line. Further deliveries do not restart the clock.
- At the end of the grace period and every 24 game hours thereafter, lose 5% of the portion between 1.5 × D and 2 × D after subtracting the Shipyard area, plus 10% of the portion above 2 × D. Round the combined loss down. A planet with a basic depot and Shipyard 2 can receive 30,000 metal by route and keep 35,000 without loss. At 50,000 it loses 250 + 1,000 on the first check. The original loss deadline persists when the player resumes.
- Protected from raids, per resource: Cold Vault amount plus a share of depot capacity set by difficulty (10% at Standard).

| Level | 0 | 2 | 4 | 6 | 8 | 10 | 12 | 14 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Depot capacity | 10k | 32k | 105k | 340k | 1.1M | 3.6M | 11.6M | 37.5M |
| Cold Vault protects | 0 | 10k | 26k | 67k | 172k | 440k | 1.1M | 2.9M |

## 4. The Seam: map and planets

- The Seam is a line of 40 star systems, numbered 1 to 40. Each has 9 orbital slots. About half the slots hold a planet.
- The line is divided into 5 regions of 8 systems, which keep their geographical names. Pirate bases are found in every region.
- The map starts hidden beyond the home system. Probes reveal systems. The sector chart below is known from the start.

### Sector chart (2.0, wave 3)

The charter world is always in system 20, in the Gallery. The homeward exit is at system 1, at Registry. Claim boundaries cut across the regions. Each disputed system has one named rival besides Lambda's paper claim (`houses.json`, `territory`).

| Systems | Claim | House places (system, level) |
|---|---|---|
| 1 to 5 | Recognized, Lambda | Registry (1, 9), Tally (2, 1), Proof (3, 3), Seal (4, 5), Standard (5, 7) |
| 6 to 16 | Disputed, Orrel | Mailstop (7, 8), Junction (10, 6), Long Haul (13, 4), Terminus (16, 2) |
| 17 to 21 | Recognized, Lambda | The charter world (20) |
| 22 to 30 | Disputed, Vale | Reserve (22, 1), Tank Farm (25, 3), Pump Station (27, 5), Last Stop (30, 7) |
| 31 to 40 | Disputed, Quench | Scale (32, 2), Brine (34, 4), Temper (36, 6), Anneal (38, 8), Forge (40, 10) |

A House place sits on a free planet of its system, drawn by seed, or of the nearest system that has one. The levels of the Orrel and Vale places rise with distance from the charter world (proposal, to playtest). The Seam strip marks each system's claimant with a coloured band, and the system view names it.

### Slots

Slot 1 is closest to the star. Hot planets favour solar power, cold planets favour fuel.

| Slot | Sun factor (Solar Array) | Cold factor (Fuel Refinery) | Building fields |
|---:|---:|---:|---|
| 1 | 1.40 | 0.60 | 89 to 121 |
| 2 | 1.30 | 0.70 | 105 to 131 |
| 3 | 1.20 | 0.80 | 121 to 152 |
| 4 | 1.10 | 0.90 | 142 to 173 |
| 5 | 1.00 | 1.00 | 147 to 184 |
| 6 | 0.90 | 1.10 | 142 to 173 |
| 7 | 0.80 | 1.20 | 121 to 152 |
| 8 | 0.70 | 1.30 | 105 to 131 |
| 9 | 0.60 | 1.40 | 89 to 121 |

The homeworld is always slot 5 with 163 fields and both factors at 1.00. Every building level uses one field.

To make room for depots and fuel tanks, add 5% to each planet’s original field count, rounded to the nearest whole field with halves rounded up. The table shows the resulting ranges. The homeworld gains 8 fields on its original 155. Apply traits, reopened veins and Terraformers separately. The original slot rolls stay the same so surveyed sites keep their relative sizes.

### Traits

A colony planet has at most one trait. Half of all planets have none. Since 2026-12-15 the production traits are +35% (before +15%), Barren -20 fields and +40% metal (before -30 and +20%), Dense +20 fields (before +30).

| Trait | Effect |
|---|---|
| Ore-rich | +35% metal |
| Crystalline | +35% crystal |
| Cryogenic | +35% fuel |
| Dense | +20 fields |
| Barren | -20 fields, +40% metal |
| Ruins | The old mining camp holds half a day of empire production, split 50% metal, 30% crystal and 20% fuel by value. Reopening the vein adds 20 fields. |
| Abandoned Mine | The previous crew worked out the shallow seam. A new cut can still pay. At survey, unclaimed mines without yards have 60,000 metal and 20,000 crystal of orbital salvage. Every 48 hours an available Breaker crew can attempt a trip until settlement or depletion. The separate ground find is worth 0.15 days of empire production. Keeping the pump powered doubles this find. Diverting power halves it. |

Kit comments on the first survey of each kind of free site. The system chart also carries field notes about the site, travel and the local House. The balance bot answers surveys at probe arrival. It compares each estimated find with 14 days of production from a common mine plan, allowing for available fields and sunlight. The final find uses empire production on arrival. The bot keeps a working pump powered and reopens a vein when the extra room is worth more than a survey sale on an eligible site.

### Distance and travel time

- Same system: `distance = 20 + 5 x slots apart`.
- Different systems: `distance = 200 + 95 x systems apart`.
- `travel seconds = 900 + floor(3600 x sqrt(distance / speed))`. Implement with an integer square root.
- A fleet moves at the speed of its slowest ship. Speed includes drive research (section 6).
- A fleet can be throttled to between 50% and 100% of its speed. Fuel use scales with the square of the throttle.
- `fuel = ceil(fuel use x ships x (1 + distance / 400) x run²)` per ship type, one way, reduced by Ship Efficiency. `run` is the throttle for the fleet's slowest ships; a faster ship held back runs at `throttle x fleet speed / its own speed`, never below 50% (since 2026-12-15: escorts are cheaper to take along).

| Ship (no drive research) | Speed | Same system, 4 slots apart | Next system | 10 systems | End to end, 39 systems |
|---|---:|---:|---:|---:|---:|
| Probe | 2,500 | 23 min | 36 min | 56 min | 90 min |
| Interceptor | 420 | 34 min | 65 min | 1.9 h | 3.3 h |
| Battleship | 280 | 38 min | 77 min | 2.3 h | 4.0 h |
| Freighter | 160 | 45 min | 1.6 h | 2.9 h | 5.2 h |
| Dreadnought | 180 | 43 min | 1.5 h | 2.8 h | 4.9 h |
| Flagship | 120 | 50 min | 1.8 h | 3.3 h | 6.0 h |

A trip across the Seam can take about six hours. Crews with limited Sensors may have to rely on ships already in orbit.

## 5. Buildings

### Rules

- `build seconds = 3600 x (metal + crystal) / (hourly rate x 2^Automated Works level)`, scaled by difficulty and game speed, rounded down with a 5 second minimum. Outposts use 5,000 × (1 + Assembly Works level).
- **Quick Start.** On the charter world, Assembly Works levels 0–7 process 1,000, 1,600, 2,600, 4,200, 7,000, 11,500, 18,500 and 30,000 units per hour. Level 8 and above use the outpost formula. Starter parts raise the rate to at least 20,000 once each for Solar Array 1, Metal Mine 1 and Crystal Mine 1. The first of those three to reach level 2 gets at least 2,500. Completion consumes the parts permanently. Reordering or cancelling before completion preserves them. Ordinary prices, mine output, research and Shipyard speeds apply.
- Each planet builds one thing at a time and has a queue of `9 + Operations Centre level` slots, so 10 at the start. The x10 and x20 test speeds use a base of 19, so 20 at the start.
- Resources are taken when an item is queued, if the stock covers them. Otherwise the item is queued unpaid: it is paid and started as soon as it reaches the head of the queue and the stock covers it. The queue works in order, so an unpaid head holds the items behind it. Cancelling refunds 100% if work has not started and 50% if it has. An unpaid item refunds nothing, since nothing was paid.
- A find or shipment above capacity can pay a build, research or ship order in full. Skip an unpaid item only if some required resource exceeds both available stock and storage capacity. A depot can then go first. Levels of the same building or research keep their order.
- Only the highest queued level of a building can be cancelled on its own; a lower level is cancelled together with the levels queued after it.
- **One payment order per planet.** The build queue, the research a planet pays for, and its shipyard run side by side, but a planet pays its unpaid items in the order they were queued, across all three. An item can only be paid at the head of its own queue; among the items that are, the one queued first is paid first, and the others wait for it even if the stock would cover them. A new item is paid at once only if the stock covers it and nothing on the planet is waiting.
- **Moving items.** A waiting item can move up, down, or to the top of its queue, behind the item under way. Levels of one building or research keep their order. A paid item keeps its payment. The queue's unpaid items keep the places in the payment order that the queue held, and take them in their new order: an unpaid item moved to the top pays where the top item would have.
- **Pay first.** Any unpaid item with completed prerequisites, in any of the three queues, can be put first in its planet's payment line: it moves to the top of its own queue (behind the item under way; levels keep their order) and is paid before everything else the planet waits on, as soon as the stock covers it. It does not start sooner than its own queue allows: a building still waits for the one under construction, and research for a free stream. Free. (Added 2026-12-04, QUESTIONS.md point 126.)
- **Disassembly.** Confirm on Planet to remove the highest completed level immediately. Pay 5% of that level’s construction cost up front, in each original resource, rounded down. Use the current level price for existing saves. Without Salvage Engineering nothing comes back. Each completed research level recovers 5% of the same construction cost, capped at 25%, rounded down separately. The fee is never recovered. For example, removing Fuel Tank 1 costs 35 metal, 25 crystal and 7 fuel. At Salvage Engineering 5 it returns 175 metal, 125 crystal and 37 fuel.
- Keep the starting Operations Centre for the Collection Reserve. Protect queued upgrades, prerequisites of buildings and pending orders, occupied queue slots and fields in use. Recalculate production, storage and power immediately. Excess stock stays available, excess Accumulator charge is lost and recovered stock may pay waiting orders.
- A new game starts with Operations Centre 1 on the homeworld, the start stock, and nothing else.
- The queue limit counts the item under construction.
- An item's build time is fixed when construction starts, not when it is queued. A higher Assembly Works level speeds up items still waiting.
- **Local prerequisites.** A building or research order may rely on earlier building and research orders at that planet. Completed research counts everywhere. Shipyard orders still require completed levels. A dependent order takes a slot immediately and waits unpaid. Payment and work require actual completed prerequisites. Independent work may proceed while it waits. Moves cannot invert dependencies or form a cycle across queues. Cancel dependent orders first. Pay first cannot override a missing prerequisite.
- The payment line numbers only orders eligible at that moment. An older order can regain priority when its queue frees up. An order waiting on a prerequisite names it instead of competing for resources.
- A queued item takes its building field at once.
- Only the highest queued level of a building can be cancelled, so the cost of later levels stays correct.

### Economy

| Building | Base cost | Growth | Max level | Requires | Effect |
|---|---:|---:|---:|---|---|
| Metal Mine | 225 / 75 / 0 | 1.2 | - | - | Metal per hour = 70 x L x (7 + L) / 7. Uses energy 14 x L x (7 + L) / 7. |
| Crystal Mine | 165 / 120 / 0 | 1.22 | - | - | Crystal per hour = 45 x L x (7 + L) / 7. Uses energy 14 x L x (7 + L) / 7. |
| Fuel Refinery | 600 / 360 / 0 | 1.2 | - | - | Fuel per hour = 25 x L x (7 + L) / 7 x cold factor. Uses energy 28 x L x (7 + L) / 7. |
| Solar Array | 300 / 105 / 0 | 1.2 | - | - | Energy = 33 x L x (7 + L) / 7 x sun factor x (1 + 1% x Energy Systems). |
| Fusion Plant | 1,200 / 600 / 150 | 1.45 | - | Fuel Refinery 5, Energy Systems 3 | Energy = 52 x L x (7 + L) / 7 x (1 + 3% x Energy Systems). Burns fuel 6 x L x (7 + L) / 7 per hour. |
| Accumulator | 600 / 900 / 0 | 1.5 | - | Solar Array 4, Energy Systems 2 | Stores 1,000 x 1.3^L energy-hours of surplus and covers a shortfall in full until empty (since 2026-12-14). |
| Metal Depot | 900 / 150 / 0 | 1.7 | - | - | Metal capacity = 10,000 x 1.8^L. |
| Crystal Depot | 700 / 500 / 0 | 1.7 | - | - | Crystal capacity = 10,000 x 1.8^L. |
| Fuel Tank | 700 / 500 / 150 | 1.7 | - | - | Fuel capacity = 10,000 x 1.8^L. |
| Cold Vault | 1,500 / 1,000 / 0 | 1.9 | - | Metal Depot 2 | Protects 4,000 x 1.6^L of each resource from raids. |

### Industry

| Building | Base cost | Growth | Max level | Requires | Effect |
|---|---:|---:|---:|---|---|
| Assembly Works | 300 / 150 / 80 | 1.9 | - | - | Increases regular construction throughput. See Quick Start above. |
| Shipyard | 500 / 150 / 120 | 1.6 | - | Assembly Works 2 | Builds ships and defences. Speed x (1 + L). Growth 1.9 until 2026-12-12: Shipyard 12 for the flagship cost about 1.9M in all; now about 360k. |
| Research Lab | 150 / 500 / 150 | 1.9 | - | - | Enables research. Speed x (1 + L). |
| Automated Works (`nanoforge`) | 450,000 / 450,000 / 90,000 | 2.2 | - | Assembly Works 10, Energy Systems 8 | Halves building, ship and defence build times per level. |

### Colony

| Building | Base cost | Growth | Max level | Requires | Effect |
|---|---:|---:|---:|---|---|
| Operations Centre | 4,000 / 8,000 / 2,000 | 2.5 | 5 | - | Level 1 comes with every planet. Build queue slots = 9 + L. |
| Sensor Array | 15,000 / 30,000 / 5,000 | 2.0 | 4 | Sensors 3 | Reads incoming fleets at the target. Each level also adds an hour of warning for House takeovers. See 11.1. |
| Trade Port | 10,000 / 5,000 / 0 | 1.8 | 9 on Calm, 10 otherwise | - | Trader fee falls one point per level down to 5%. Extra convoy offers at levels 3, 6 and 9. |
| Salvage Yard | 20,000 / 10,000 / 5,000 | 1.9 | 10 | Shipyard 4 | Defence rebuild +3 points per level. Recovers 3% per level of own ships lost in orbit. |
| Terraformer | 40,000 / 40,000 / 40,000 | 1.8 | - | Energy Systems 6 | +6 building fields per level (uses 1). Can be queued when every field is taken. |

### Reference curve: mines

| Level | Metal Mine cost (M / C) | Metal / h | Crystal Mine cost | Crystal / h | Refinery cost | Fuel / h | Solar output | Typical Assembly Works | Metal Mine build time |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 225 / 75 | 80 | 165 / 120 | 51 | 600 / 360 | 28 | 37 | 0 | 54 s |
| 5 | 466 / 155 | 600 | 365 / 265 | 385 | 1,244 / 746 | 214 | 282 | 0 | 37 min |
| 10 | 1,160 / 386 | 1,700 | 987 / 718 | 1,092 | 3,095 / 1,857 | 607 | 801 | 3 | 22 min |
| 15 | 2,888 / 962 | 3,300 | 2,670 / 1,941 | 2,121 | 7,703 / 4,622 | 1,178 | 1,555 | 5 | 20 min |
| 20 | 7,188 / 2,396 | 5,400 | 7,216 / 5,248 | 3,471 | 19k / 12k | 1,928 | 2,545 | 8 | 13 min |
| 25 | 18k / 5,962 | 8,000 | 20k / 14k | 5,142 | 48k / 29k | 2,857 | 3,771 | 10 | 26 min |
| 30 | 45k / 15k | 11,100 | 53k / 38k | 7,135 | 119k / 71k | 3,964 | 5,232 | 10 | 1.1 h |

Build times use the charter world on Steady at ×1. Production figures are before planet factors, traits, Seam Studies research, and difficulty. Since 2026-12-15 the mines, the refinery and the Solar Array cost three times as much at level 1 and grow by 1.2 a level (Crystal Mine 1.22), so a level 25 Metal Mine pays for itself in about 47.91 hours and level 30 in about 101.15 at neutral output. Before, the base was a third and the growth 1.3 (1.33): level 25 took 73 hours and level 30 nine and a half days.

## 6. Research

### Rules

- `research seconds = 3600 x (metal + crystal) / (5,000 x (1 + lab level))`, times the difficulty factor. The lab level is that of the planet where the research is queued.
- Every planet with a lab keeps its own research queue of 3. Each runs one item at a time. Across the empire, 1 + Research Network level items run at the same time; a paid item waits for a free one, oldest order first. A field queued or under way at one lab cannot be queued at another. (Changed 2026-12-03: before, one research ran at a time for the whole empire and Research Network pooled the labs' levels. QUESTIONS.md point 95.)
- The planet where research is queued pays for it, by the same rule as the build queue, in the planet's payment order (section 5): at once if its stock covers the cost and nothing waits, otherwise unpaid until it reaches the head of the queue, its turn comes, and the stock covers it. Unpaid research refunds nothing when cancelled.
- Research applies everywhere at once.

Drive Manufacturing grades (STORY_PLAN.md 7.2):

| Grade | Needs | Cost (M / C / F) |
|---:|---|---|
| 1 | The kit | none |
| 2 | Lab 1 | 1,200 / 0 / 900 |
| 3 | Lab 1 | 1,600 / 0 / 1,200 |
| 4 | Lab 2 | 6,000 / 12,000 / 1,500 |
| 5 | Lab 2 | 24,000 / 48,000 / 6,000 |
| 6 | Lab 2 | 12,000 / 24,000 / 3,000 |
| 7 | Lab 7, Energy Systems 5, Shield Systems 5 | 20,000 / 40,000 / 10,000 |
| 8 | as 7 | 70,000 / 140,000 / 35,000 |
| 9 | as 7 | 180,000 / 360,000 / 90,000 |

Seam Studies writes one finding to the log per completed level, levels 1 to 8.

| Research | Base cost | Growth | Requires | Effect |
|---|---:|---:|---|---|
| Energy Systems | 0 / 800 / 200 | 2.0 | Lab 1 | +3% Fusion Plant output and +1% Solar Array output per level. Gate for other research. |
| Drive Manufacturing | per grade (above) | per grade | Grade 1 with the starting equipment | Which drives the Shipyard can fit. Each grade opens hulls (section 7). Maximum grade 9. |
| Transit Control | 1,000 / 2,000 / 500 | 2.0 | Lab 1 | +25% speed for every ship per level. Gate for the Lancer (6). |
| Weapons Engineering | 800 / 200 / 0 | 2.0 | Lab 4 | +10% damage per level, ships and defences. |
| Shield Systems | 200 / 600 / 0 | 2.0 | Lab 6, Energy Systems 3 | +10% shields per level, ships and defences. |
| Structural Engineering (`hullCapacity`) | 1,000 / 0 / 0 | 2.0 | Lab 2 | +10% hull and structure per level, ships and defences. |
| Sensors | 400 / 2,000 / 200 | 2.0 | Lab 1 | Earlier Breaker detection and deeper probe readings. Opens the Survey Probe at 1. Level 11 gives a single probe full detail against the strongest yard and caps the warning window. |
| Standing Orders (`logistics`) | 0 / 400 / 300 | 2.0 | Lab 1 | Fleet slots = 3 + L. |
| Ship Efficiency | 3,000 / 4,500 / 1,500 | 2.0 | Lab 3, Energy Systems 2 | +5% cargo capacity and -3% fleet fuel use per level, to a floor of -45%. |
| Outpost Logistics | 800 / 1,600 / 300 | 1.3 | Lab 3, Sensors 2, Drive Manufacturing 4 | Colonies allowed = L. Maximum level 14. Growth 2.5 until 2026-12-11, then 1.75 with maximum 8; since 2026-12-12 cheap, so outposts are the way to grow once mines slow down. |
| Salvage Engineering (`salvageTechniques`) | 3,000 / 1,500 / 500 | 2.0 | Lab 4, Drive Manufacturing 3 | +5% wreckage left by battles in your favour per level. Unlocks the Salvager. Recover 5% of construction cost per level on disassembly, capped at 25%. |
| Seam Studies (`extraction`) | 3,000 / 6,000 / 1,500 | 2.0 | Lab 5, Energy Systems 4 | +2% metal, crystal and fuel production per level. |
| Research Network | 10,000 / 20,000 / 5,000 | 2.5 | Lab 4, Outpost Logistics 3 | One more research at the same time per level. Maximum level 8. Reached with the third or fourth colony. |
| Fortification | 1,500 / 1,000 / 0 | 2.0 | Lab 4, Structural Engineering 2 | Each level adds 5% to fixed defence durability and deterrence, plus 2 points to rebuilding up to its ceiling. Risk information reaches full detail at level 6. |

## 7. Ships

### Rules

- `build seconds = 3600 x (metal + crystal) / (20,000 x (1 + Shipyard level) x 2^Automated Works level)` per unit, times the difficulty factor. The same formula applies to defences.
- A shipyard works through its orders in sequence. Orders can be for any number of units.
- An order is paid in full when placed if the stock covers it. Otherwise it waits unpaid, by the payment order in section 5, and is paid when it reaches the head of the shipyard queue and the stock covers it. Cancelling an unpaid order refunds nothing.
- Speed: base speed x (1 + Transit Control bonus), the same bonus for every ship (Transit Control, +25% per level). Hulls are gated by Drive Manufacturing grade (section 6).
- Fleets in flight are limited by fleet slots: `3 + Standing Orders level`. A trade route holds one slot until Standing Orders level 6 automates civilian routes.
- Unarmed ships can be destroyed in battle but cannot hold the field (section 9).

### Cost and movement

| Ship | Class | Metal | Crystal | Fuel | Drive grade | Speed | Cargo | Fuel use |
|---|---|---:|---:|---:|---|---:|---:|---:|
| Survey Probe (`probe`) | Light, unarmed | 0 | 1,000 | 0 | 1 | 2,500 | 5 | 1 |
| Courier | Light, unarmed | 2,000 | 2,000 | 0 | 2 | 300 | 6,000 | 8 |
| Freighter | Medium, unarmed | 6,000 | 6,000 | 0 | 3 | 160 | 30,000 | 30 |
| Outpost Ship (`colonyShip`) | Medium, unarmed | 8,000 | 12,000 | 3,000 | 4 | 110 | 8,000 | 60 |
| Salvager | Medium, unarmed | 10,000 | 6,000 | 2,000 | 4 | 100 | 20,000 | 25 |
| Garrison Ship | Heavy | 25,000 | 15,000 | 10,000 | 6 | 120 | 2,000 | 50 |
| Interceptor | Light | 2,400 | 800 | 0 | 1 | 420 | 50 | 2 |
| Striker | Medium | 6,500 | 3,500 | 0 | 4 | 380 | 100 | 6 |
| Cruiser | Medium | 18,000 | 8,000 | 1,500 | 5 | 360 | 800 | 25 |
| Battleship | Heavy | 42,000 | 16,000 | 0 | 7 | 280 | 1,500 | 45 |
| Lancer | Medium | 32,000 | 36,000 | 12,000 | 7 | 400 | 750 | 30 |
| Siege Ship | Heavy | 48,000 | 26,000 | 14,000 | 7 | 150 | 500 | 70 |
| Dreadnought | Heavy | 70,000 | 55,000 | 18,000 | 8 | 180 | 2,000 | 100 |
| Flagship | Capital | 1,200,000 | 900,000 | 300,000 | 9 | 120 | 50,000 | 800 |
| Bulk Carrier | Capital | 450,000 | 250,000 | 60,000 | 9 | 90 | 350,000 | 600 |
| Deep Space Carrier | House only | 450,000 | 300,000 | 100,000 | — | 120 | 100,000 | 850 |

### Combat values and requirements

| Ship | Damage | Hull | Shields | Bonus | Requires | Role |
|---|---:|---:|---:|---|---|---|
| Survey Probe (`probe`) | 0 | 15 | 0 | - | Shipyard 1, Drive Manufacturing 1, Sensors 1 | Gathers reports. Does not fight. |
| Courier | 0 | 400 | 20 | - | Shipyard 2, Drive Manufacturing 2 | Small, fast cargo. |
| Freighter | 0 | 1,200 | 60 | - | Shipyard 3, Drive Manufacturing 3 | Bulk cargo. |
| Outpost Ship (`colonyShip`) | 0 | 2,100 | 100 | - | Shipyard 4, Drive Manufacturing 4, Outpost Logistics 1 | Carries an anchor. Consumed on arrival. |
| Salvager | 0 | 2,000 | 100 | - | Shipyard 4, Drive Manufacturing 4, Salvage Engineering 1 | Harvests wreck fields. |
| Garrison Ship | 190 | 7,800 | 390 | - | Shipyard 6, Drive Manufacturing 6, Structural Engineering 4 | Occupies or retakes a planet after a won battle. |
| Interceptor | 90 | 360 | 18 | - | Shipyard 1, Drive Manufacturing 1 (the kit) | Cheap swarm ship. |
| Striker | 340 | 1,100 | 53 | x1.6 vs Medium | Shipyard 3, Drive Manufacturing 4, Structural Engineering 2 | Hunts cruisers and lancers. |
| Cruiser | 730 | 3,400 | 170 | x2.5 vs Light | Shipyard 5, Drive Manufacturing 5, Weapons Engineering 2 | Clears light ships. |
| Battleship | 1,600 | 7,600 | 460 | - | Shipyard 7, Drive Manufacturing 7 | Line ship. No weakness to light ships. |
| Lancer | 2,900 | 11,000 | 550 | x2 vs Heavy, x2 vs Capital | Shipyard 8, Drive Manufacturing 7, Weapons Engineering 6, Transit Control 6 | Fast hunter of heavy ships. |
| Siege Ship | 1,900 | 13,000 | 970 | x3.5 vs Structure | Shipyard 8, Drive Manufacturing 7, Weapons Engineering 5 | Breaks planetary defences. |
| Dreadnought | 5,400 | 25,000 | 1,600 | x1.5 vs Light | Shipyard 9, Drive Manufacturing 8, Structural Engineering 6 | Heaviest line ship. Shrugs off swarms. |
| Flagship | 86,000 | 520,000 | 39,000 | - | Shipyard 12, Automated Works 1, Drive Manufacturing 9 | One per empire. Anchor of a main fleet. |
| Bulk Carrier | 0 | 48,000 | 1,200 | - | Flagship prerequisites and a registered House | One per empire. Crosses only alongside the Flagship. |
| Deep Space Carrier | 34,500 | 225,000 | 14,500 | - | Established Houses only | Fights on arrival. Wreckage yields materials. |

Transit Control raises the speed of every ship by 25% per level (story wave 3; before it, three drive fields raised the speed of their own ships).

Lore check: heavier is slower. Interceptors and Lancers are the fast hulls. Siege Ships, Dreadnoughts, and the Flagship are the slow ones.

## 8. Defences

- Built in the shipyard, fixed to the planet, never move.
- After a battle, a share of destroyed defences is rebuilt for free: 50% at Standard, plus Salvage Yard and Fortification bonuses, to a ceiling of 85%.
- Planetary Shields have no weapons. They take fire for the whole defence line.

| Defence | Cost | Damage | Structure | Shields | Bonus | Limit | Requires | Role |
|---|---:|---:|---:|---:|---|---|---|---|
| Scatter Battery (`flakBattery`) | 1,500 / 0 / 0 | 40 | 190 | 7 | x2 vs Light | - | Shipyard 1 | Cheap screen against light ships. |
| Lance Turret | 1,200 / 400 / 0 | 54 | 220 | 11 | - | - | Shipyard 2, Energy Systems 2 | General-purpose light defence. |
| Heavy Lance | 5,000 / 2,000 / 0 | 260 | 1,000 | 48 | - | - | Shipyard 4, Weapons Engineering 3 | General-purpose medium defence. |
| Armoured Bunker (`thermalSink`) | 4,000 / 5,000 / 0 | 120 | 1,900 | 220 | - | - | Shipyard 4, Shield Systems 2 | Draws and survives heavy fire. Light weapons. |
| Arc Battery (`railBattery`) | 16,000 / 12,000 / 1,500 | 1,200 | 4,800 | 230 | x1.8 vs Medium | - | Shipyard 6, Weapons Engineering 4, Structural Engineering 3 | Answers cruisers and lancers. |
| Plasma Battery | 40,000 / 40,000 / 20,000 | 4,800 | 20,000 | 960 | x2 vs Heavy, x2 vs Capital | - | Shipyard 8, Weapons Engineering 8 | Answers heavy ships. |
| Planetary Shield | 8,000 / 16,000 / 0 | 0 | 4,800 | 1,800 | - | 1 per planet | Shipyard 2, Shield Systems 2 | A shield covering the planet. One per planet. |
| Heavy Planetary Shield (`deepScreen`) | 40,000 / 80,000 / 0 | 0 | 24,000 | 9,200 | - | 1 per planet | Shipyard 6, Shield Systems 6 | Stronger field. One per planet. |

Per unit of value, defences have about 20% more damage and 25% more structure than ships. An attacker needs roughly 1.2 times the defender's value to break even against pure defences, before Siege Ships are counted.

## 9. Combat

Every unit has three values (code names `heatOutput`, `cooling`, `heatCapacity`):

- **Damage**: what it deals each round.
- **Shields**: damage it turns away each round at no cost.
- **Hull** (Structure on defences): damage it can take before it is destroyed.

### Resolution

A battle lasts at most 6 rounds. Units of the same type on one side form a stack. In each round, both sides fire at the same time, using the counts from the start of the round:

1. Each side draws one spread factor between 90% and 110% from the `combat` random stream.
2. A side's fire is divided among enemy stacks in proportion to each stack's total hull (count times hull).
3. Damage from an attacking stack onto a target stack is `count x damage x spread x target share x class bonus`.
4. The target stack's shields turn away `count x shields`. The remainder is added to the stack's accumulated damage.
5. Units lost so far are `floor(accumulated damage / hull)`.
6. The battle ends early when one side has no armed units left.

Research adds 10% per level to damage (Weapons Engineering), shields (Shield Systems), and hull (Structural Engineering).

### Outcome

- **Attacker wins** if the defender has no armed units left. The attacker loots and, with a Garrison Ship, can occupy.
- **Defender wins** if the attacker has no armed units left.
- **Draw** otherwise. The attacker withdraws with no loot.
- Loot is a share of each resource above the protected amount, limited by the attacker's free cargo space. The player's raids take 50%. Raids on the player take the share set by difficulty (50% at Standard).
- 30% of the metal and crystal cost of destroyed ships becomes a wreck field at the planet (Standard). Defences leave no wreck.
- **Breakers strip wrecks (2026-12-15, `breakerSalvage.ts`).** Every breaker yard keeps Salvagers: 1 at tiers 1 and 2, 2 at tiers 3 and 4, 3 from tier 5 (`pirates.json`, `salvagers`). They show in probe reports with the yard's ships and can be destroyed when the founder raids the yard; the yard has its full count again a day later. After a breaker raid on one of the founder's planets, won or lost, that leaves a wreck field, the nearest live yard of the raid's region with Salvagers at home sends them, at a Salvager's speed (usually 2 to 4 hours). Like the founder's own Salvagers they are not stopped by defences or ships in orbit: they load what their holds carry (20,000 each) and fly home. A Sensor Array (level 1) on the planet sees them leave and reports their arrival. The founder's Salvagers that reach the field first take it first; the breakers then report finding the wrecks already worked. One run per field at a time. House attacks leave their wrecks alone.
- Destroyed defences are partly rebuilt (section 8).

### Battle forecast

Before sending a fleet, the player can run the same resolution with the spread fixed at 100% against the latest probe report. This is the "mostly predictable" promise: the forecast is the expected result, and the real one varies by about a tenth.

### Classes and bonuses

Every unit has a class: Light, Medium, Heavy, Capital, or Structure. A bonus multiplies damage dealt to that class.

### Equal-value matchups

Row attacks column, with fleets of equal value and no research. Checked with the balance model.

| Attacker | Interceptor | Striker | Cruiser | Battleship | Lancer | Siege Ship | Dreadnought |
|---|---|---|---|---|---|---|---|
| Interceptor | Even | Behind | Lose | Lose | Win | Win | Lose |
| Striker | Edge | Even | Win | Behind | Win | Win | Lose |
| Cruiser | Win | Lose | Even | Lose | Even | Win | Lose |
| Battleship | Win | Edge | Win | Even | Lose | Win | Lose |
| Lancer | Lose | Lose | Even | Win | Even | Win | Win |
| Siege Ship | Lose | Lose | Lose | Lose | Lose | Even | Lose |
| Dreadnought | Win | Win | Win | Win | Lose | Win | Even |

What this gives:

- Interceptors beat Lancers and lose to Cruisers and Dreadnoughts.
- Strikers beat Cruisers and Lancers and lose to the heavy line.
- Cruisers clear Interceptors and lose to Strikers and heavy ships.
- Battleships beat everything lighter and lose to Lancers.
- Lancers are the answer to Battleships and Dreadnoughts and die to swarms.
- Dreadnoughts are the strongest ship per value and have one hard counter.
- Siege Ships lose every fleet battle and exist to break defences.

Ships attacking a single defence type of equal value:

| Attacker | Scatter Battery | Lance Turret | Heavy Lance | Armoured Bunker | Arc Battery | Plasma Battery |
|---|---|---|---|---|---|---|
| Interceptor | Lose | Lose | Lose | Behind | Lose | Lose |
| Striker | Lose | Lose | Lose | Even | Lose | Lose |
| Cruiser | Lose | Lose | Lose | Lose | Lose | Lose |
| Battleship | Behind | Lose | Lose | Even | Lose | Lose |
| Lancer | Lose | Lose | Lose | Lose | Lose | Lose |
| Siege Ship | Win | Win | Win | Win | Win | Lose |
| Dreadnought | Even | Behind | Lose | Edge | Lose | Lose |

**Reading a battle.** Every battle report the player fought in carries a verdict, from the share of value (ships and defences) each side lost (`combat.json` `verdict`, `core/src/verdict.ts`). A win is flawless with no loss, easy below 15 % lost, hard-won below 50 %, and narrow above that. A draw is a stalemate. A loss is close when it took at least 50 % of the enemy's value, outmatched when it took some, and crushed when it took none. The report lists every unit type on both sides with the count engaged and the count left, the rounds, each side's combat tech, the loot, and the debris. A fleet lost to the last ship still gets no report (section 10).

## 10. Missions

| Mission | Needs | Result |
|---|---|---|
| Transport | Any cargo ship | Delivers resources to one of your planets and returns. |
| Station | Any ship | Moves ships, and any cargo, to one of your planets. The cargo is unloaded; the ships stay and count toward its defence. |
| Probe | Survey Probe | Reveals a system, or reports on a target. Detail depends on Sensors against the target's Sensors. |
| Colonise | Outpost Ship | Founds a colony on a free planet if the colony limit allows. The ship is broken down on landing: 25% of its cost (2,000 / 3,000 / 750) becomes the colony's first stock, together with the cargo. |
| Raid | Armed ships | Battle at the target. On a win, loot is carried home. |
| Occupy | Armed ships and a Garrison Ship | Battle, then the planet is taken or retaken. The Garrison Ship is consumed. |
| Salvage | Salvager | Collects a wreck field, also the one over the planet it starts from (same-system distance). |
| Deliver | Any cargo ship | Fulfils a trader contract. |

### Trade routes

A trade route keeps ships shuttling between two of the player's planets until it is ended.

- The player picks the destination, the ships (unarmed ships offered, biggest holds first), the resources to carry, a reserve per resource that the origin keeps, and the speed.
- Edit route changes the carried resources, reserves at the origin and speed from the next departure. A shuttle already in flight finishes its round trip as booked. A docked shuttle keeps its next loading check. The same ships, endpoints, fleet slot, start time and totals carry on.
- Each trip is a transport round trip. At departure the shuttle loads what is above the reserve, up to the cargo space, shared in proportion to the surplus, and pays the round-trip fuel from the origin. The trip's own fuel is never cargo.
- When loading, reserve room for staged offers, inbound transports, known returning cargo, accepted pickups and stationed cargo. Load only what fits in the destination’s depots and Shipyard cargo area, by resource. If nothing fits, use the normal docked retry without burning fuel. On arrival unload the booked cargo in full, even if stock or capacity changed en route. Then return and check again.
- With nothing above the reserve, or not enough fuel for the trip, the shuttle waits at the origin and looks again every 30 minutes. Fuel burns only when goods move.
- The resource bar and Buildings show estimated net fuel per hour after Fusion Plants and the average fuel cost of routes flying from this planet. The route deduction appears below the gauge. Docked shuttles and routes winding down add no ongoing cost. Fuel still changes hands at departure. The estimate excludes cargo transfers.
- The ore tiles show the spendable rate after pickup savings and storage limits. The percentage below each gauge is the share of new output going to the pickup pad while it fills. Tapping the tile shows exact amounts and lets the player hide or restore both pickup labels without changing the reserve.
- Single trips make no reports. Ending a route, or a recall, brings the ships home after the current trip, and the inbox reports the trips, goods moved and fuel burned. A route also ends if either planet is lost.
- An automated route needs no slot. Other routes use one fleet slot. Base fleet slots are 3 so that routes do not lock out missions early.

Probe report detail: `own Sensors - target Sensors`, plus 1 for every 2 probes sent. At 0 or more the report shows resources, at 1 fleets, at 2 defences, at 3 the yard's tier or the outpost's level, at 4 research. The report states its depth and what one step deeper would add.

### Rules

- Fuel for the whole round trip is paid at departure. Recalling a fleet refunds nothing, and it takes as long to come back as it has flown.
- Probe missions take probes only.
- Salvage counts only the Salvagers' cargo. When it is short, metal and crystal are taken in proportion.
- Unarmed ships that survive a lost raid come home.
- Colonise pays fuel one way. A fleet that cannot found its colony turns back at no extra cost and keeps its Outpost Ship.
- A new colony starts with Operations Centre 1 and the stock its fleet carried. Colonies are numbered in founding order.

## 11. Opponents

All opponents use the ships and defences from sections 7 and 8 and the combat rules from section 9. Their fleets are generated from a value budget and a composition, as described in section 12 of `ARCHITECTURE.md`.

### 11.1 Breakers (pirates)

**Strength.** `pirate strength = strength factor x empire production per day x ramp`. The ramp rises from 0 at the end of the raid-free days to 1 at the full-strength day. At Standard the factor is 0.35, so a full-strength raid fleet is worth about a third of a day of the whole empire's production. Each pirate base the player has destroyed in a region in the last 5 days lowers strength in that region by 25%, to a floor of 25%.

**When they raid.** Check each region every 4 hours. Wait until the previous raid has ended and the regional pause has passed (20 hours on Steady).

1. A planet is a candidate if its unprotected stock is worth at least the greed threshold (25% of what the planet's depots and tanks can hold, as value, at Standard) and at least 20,000. Storage, not production, so the rule reads the same at every game speed.
2. Count the cost of fixed defences with their Fortification durability bonus, rounded down, plus the value of stationed armed ships at face value. Use the same total at launch, at review and in the forecast.
3. Pirates only come if their strength is at least 1.5 times the defence value. The first integer above `pirate strength / 1.5` is the minimum that deters them.
4. They pick the candidate with the most unprotected stock.
5. The raid fleet is worth `min(pirate strength, max(2 x defence value, 10,000))`, plus enough Freighters to carry the loot. Freighters do not count toward the fleet's value.
6. Set arrival at launch. Any detection, including one caused by finishing research during the flight, leaves arrival unchanged.

**Detection and readings.** Sensors research gives the warning times in section 12 for Breakers, including those operating under a House bond. Before detection the player sees no marker, timer, dispatch, alert or recall. House fleet sightings and takeover stages retain their own announcements. The local Sensor Array reads the incoming fleet once assembled. At level 0 its composition is unknown. Level 1 distinguishes small (1–5 hulls), medium (6–20) and large (21+). Level 2 counts hulls including transports, level 3 identifies types and level 4 counts each type. The original report preserves the reading at detection. The live view uses the current array.

**Fortification and risk.** Level 0 hides both assessments. Level 1 rates stock exposure and level 2 adds deterrence. Below one third is low, above two thirds high, otherwise medium. Levels 3, 4 and 5 give percentages using 4, 10 and 20 evenly spaced observations over the next 24 hours. Hold current production and defences steady. Stock exposure is the share of observations at or above the greed threshold. Deterrence is the share of observations with positive Breaker strength at which the guns deter them. Neither predicts a specific attack, which also depends on regional pauses and other targets. From level 6 the Shipyard gives exact current values, thresholds and status. Further levels continue to strengthen fixed defences. The Research Lab likewise keeps reducing research time.

**Civilian damage.** On Hard and Brutal only, a House or Breaker victory at a planet can cost one level of one randomly chosen economy building. A level 1 building is destroyed. Exclude buildings with queued work. For N attacking armed ships the percentage is the floor of `ceiling × N / (N + 20)`, using the difficulty table. Recompute the planet immediately and name the damage in the battle report.

**Calling it off.** One hour before arrival the pirates look again. They turn back if the unprotected stock has fallen below a quarter of what it was at launch, or if the defence value now exceeds their fleet's value. Spending the stock, moving it, or reinforcing in time all work.

**Fleet composition** by game day, as shares of fleet value:

| Tier | Game days | Composition |
|---:|---|---|
| 1 | 0 to 6 | Interceptor 70%, Striker 30% |
| 2 | 7 to 11 | Interceptor 40%, Striker 30%, Cruiser 30% |
| 3 | 12 to 17 | Striker 25%, Cruiser 40%, Battleship 35% |
| 4 | 18 to 23 | Cruiser 30%, Battleship 40%, Lancer 30% |
| 5 | 24 onward | Battleship 40%, Lancer 25%, Dreadnought 25%, Siege Ship 10% |

**Pirate bases** are targets for the player. Two thirds of a base's value is defences, one third is ships.

| Tier | Total value of defences and ships | Stock to loot (value) |
|---:|---:|---:|
| 1 | 20k | 12k |
| 2 | 50k | 30k |
| 3 | 120k | 72k |
| 4 | 310k | 186k |
| 5 | 780k | 468k |
| 6 | 2M | 1.2M |
| 7 | 4.9M | 2.9M |
| 8 | 12M | 7.2M |

Destroying a base lowers pirate strength in its region as described above. A destroyed base returns after 5 days, one tier higher, up to tier 8. Bases near the homeworld start at tier 1. Tier rises by one for every region further away.

- Two bases per region, on empty slots, never in the homeworld's system.
- Each tier has a fixed defence mix and ship mix (`data/pirates.json`). A base's Sensors level is its tier minus 1. Its stock value is the tier stock in the table, or 4 hours of empire production as value if that is more, read when the base is probed or raided. It is split 50% metal, 30% crystal, 20% fuel.
- A won raid on a base destroys it. The player's old probe report on it is cleared when it returns.
- The pause between raids in a region counts from the end of the last raid.

**Answers to an attack.** An attack on a House outpost draws an answer from every House but Lambda: 12 hours later a stock raid by the breaker rules, under its bond, at the outpost the attack came from, or, if that was the charter world, at the outpost with the most unprotected stock.

**Map version 2 (new games).** Half of all planets carry a trait, by weight: Ruins 10, Abandoned Mine 15, the five others 7 each, out of 60. So about 1 planet in 12 has ruins and 1 in 8 an abandoned mine, a former charter's site with a find of 0.15 days of empire production. Breaker yards start at their region's tier plus or minus one, by seed, instead of one more per region away.

### 11.2 The Houses

Four Houses: Lambda, Orrel, Vale and Quench, with places on the sector chart (section 4).

**Strength.** `house strength = house factor x empire production per day` (0.6 at Standard). It is the ceiling on any single conquest fleet.

**When a House acts (2.0, wave 5).** A House acts only inside the systems it disputes (section 4, sector chart), and only from the conquest start day of the difficulty. Lambda's recognized systems are safe from rivals. Activity draws a House; fixed defences deter the fleet it sends.

| House | Activity it objects to | What ends it |
|---|---|---|
| Quench | Armed ships based at an outpost within 1 system of a Quench place, checked every 12 hours | Move the ships away before the terms, defend the outpost to the Required Defence, or pay for a delay |
| Vale | Fuel sold through Assay pickups or visiting convoys from an outpost with a Trade Port and a Fuel Refinery | Defend the outpost or pay for a delay. Each later sale starts it again |
| Orrel | Exports through its systems (wave 6) | |
| Lambda | Nothing until the break (wave 6) | |

A settled demand comes back only if the activity stops and starts again, or grows by half (`houses.json`, `demands`). The Required Defence is the takeover threshold: half a day of the outpost's own production at Standard.

**Fleet Sighting (wave 5).** Every 12 hours each rival House counts the armed ships at the outposts in its zone. A port holding more than the line (half a day of empire production, at least 60,000) draws a strike: a dated sighting report, then a House fleet worth 80% of what was counted (capped by house strength), with at least the breaker warning floor. If the ships have dispersed below the line by the review an hour before arrival, the strike is called off. A House strikes at most once every 3 days (`houses.json`, `sighting`; proposal, to playtest).

**Takeover.** A takeover of an outpost runs on a total warning period `W` (48 hours at Standard, never less than 24):

| Time | Stage | What the player can do |
|---|---|---|
| 0 | Scouts sighted | Build defences, station ships. If the outpost's defence has reached the threshold (half a day of its own production at Standard) by the next stage, the House stands down. |
| 0.25 W | Ultimatum | Pay tribute (one day of the colony's production at Standard) to end it. The colony is then safe from that house for 5 days. |
| 0.5 W | Fleet launched | Tribute now costs double. Standing down is no longer automatic. |
| W | Arrival | Battle. |

The conquest fleet is worth `min(house strength, max(2.5 x defence value, one day of the colony's production))` and includes Garrison Ships. Composition: Cruiser 20%, Battleship 35%, Lancer 15%, Siege Ship 15%, Dreadnought 15%.

**Occupation.** If the house wins, the colony is occupied. The surviving fleet becomes its garrison and grows by 5% of its original value per day, up to double. Buildings keep their levels. Defences are lost. The colony still counts against the player's colony limit.

**Retaking.** Win a battle against the garrison with an Occupy mission. The colony returns with its buildings and an empty stock.

**House colonies** are targets for the player. Conquering one with an Occupy mission adds a developed planet. Its mines and refinery start at level `10 + 2 x colony level`. Its Solar Array is sized for its slot's sun: the lowest level that runs those mines at full rate (`houses.json`, `capturedPower`; since 2026-12-12, before which the array had the mines' level and a holding could run thousands of energy short). Since 2026-12-11 it is kept as a **holding** (shown to the player as an **annex** since 2026-12-14): it needs no outpost place, so all 18 House planets can be held, but nothing is built there (no buildings, research, ships or defences), its mines and arrays run as taken, and it keeps the House's stores: Metal Depot, Crystal Depot and Fuel Tank at level 2, or level 3 when the House place was level 6 or higher (`houses.json`, `capturedStorage`; since 2026-12-12), enough to refuel a fleet. Its output still has to be carried away. Ships stationed there are its only defence. The founder can make a holding an outpost when a place under the Outpost Logistics limit is free; from then on it counts and builds like any outpost. The seats (Forge, Registry) are kept as outposts that need no place, as before. Planets captured before this change stay outposts.

| Colony level | Defence value |
|---:|---:|
| 1 | 150k |
| 2 | 270k |
| 3 | 490k |
| 4 | 870k |
| 5 | 1.4M |
| 6 | 2.2M |
| 7 | 3.4M |
| 8 | 5.2M |
| 9 | 8.5M |
| 10 | 13M |

Raiding or taking a house colony makes that house hostile for 5 days: its conquest checks ignore the 4-day pause.

**A capture is war (2026-12-25).** A successful occupation of Orrel, Vale or Quench territory starts a war. The first loss starts the three-day response timer. Further captures increase the fleet budget by 50% of House strength apiece and leave the timer intact. The commitment lasts through scouts, terms and launch regardless of the defence reading. Paying a delay still protects that planet for five days. Ordinary commercial demands keep their deterrence rules. A raid or failed occupation instead schedules contracted Breakers after 12 hours. They stay committed even when loot disappears.

Each rival pursues two worlds per loss. From its third loss it fights indefinitely, with the charter world eligible last. It chooses the weakest eligible former port first, then other worlds, with distance and planet ID breaking ties. It runs one war takeover at a time and waits three days after an attempt ends. Lambda keeps its charter and impound rules.

**Last offensive.** At the next 12-hour House check after expulsion, each of Orrel, Vale, Quench and Lambda can commit one expedition already on the Earth route. Rivals require a war. Lambda must have lost its last local holding after the break. No colony, garrison or active takeover may remain. An armed Deep Space Carrier costs 1.2 million of the greater of 2.4 million or three times House strength. The rest funds troops and escorts. Local detection starts the warning at the weakest eligible former port. No delay payment is available. If another House takes that port, redirect the same expedition. A ceasefire recalls it. Losing or drawing the battle, failing to land troops or running out of targets ends the war in exile. A successful landing restores a garrison. The commitment survives later declarations. Exile ends patrols, trade licences and pacts.

**The charter world lost (2026-12-12).** When Orrel, Vale or Quench holds the charter world (possible only in a war without end), the game is lost at once: the ending `charterWorldLost`, and from then on every command but pause is refused, as after the forced sale. Lambda holding it goes through the forced sale as before, with its 24-hour relief window.

### Sector mail and faction positions

The founder signs the operating charter with the Assay. Lambda sponsors the concession and attaches the equipment loan, royalty and approved-buyer terms. Breaking with Lambda ends that sponsorship. The Assay keeps the file and accepts an independent delivery under the existing victory conditions.

Fourteen editions of sector mail cover charter days 1–28. Each has a two-day delivery window, goes out once and respects the existing sender interval. Urgent correspondence takes precedence. A founder joining the sequence late gets the current edition. Active House wars replace ordinary mail from that House with its position on the dispute. Lambda’s captain changes her letter after the break. The story document lists the editions by week.

Diplomatic positions are expressed through existing actions. Orrel sells passage for a single cargo. Vale challenges competing fuel sales. Quench challenges military pressure near its yards and answers the capture of Forge. Lambda orders impound. No general alliance is implied by one paid passage. The Assay can offer a tender and later guarantee a contract. It neither commands fleets nor requires a declaration of war to keep an account open.

### House pacts after the sponsor break (built 2026-12-14, 3.0)

The end of sponsorship starts one courier run, including when Flagship construction triggers the break. After 12 hours Quench, Vale and Orrel each send an offer, open for 3 days. The Inbox links each open letter to its entry in House offers on Home. Offers can be combined or declined. See `core/src/pacts.ts` and `houses.json`.

A House at war offers a ceasefire. Accepting immediately pays one day of empire production in notes and ends the war and its takeovers. Otherwise a House cites recorded dealings such as passage paid, a demand met, evacuation aid or an export delivered. A stranger must first accept a qualifying job, launch an independent export and deliver it to Registry. A shipment already in flight cannot qualify. Completing the job brings another courier.

| House | Offer | Obligation and operational effect |
| --- | --- | --- |
| Quench | Escort for one independent export and access to Forge for the treaty’s duration | Quench takes 15% of the notes from three independent deliveries. Basing armed ships at your ports in Forge’s system breaks the treaty. |
| Vale | Replaces the next independent export’s flight fuel at departure | Supply the full launch fuel first. Vale takes 5% of the notes from three independent deliveries. A completed fuel sale from an outpost in Vale space with a Trade Port and Fuel Refinery breaks the pact. |
| Orrel | Convoy berth, patrol clearance and armed escort for one independent export | Launch within 48 hours after acceptance. The loading plan reserves 20% of the hold automatically. Ordinary paid passage clears only Orrel’s patrol. |

Each escort is worth 25% of House strength and fights at Lambda’s interception. Allied ships take losses first and go home after the engagement. The Assay deducts shares on delivery. The earlier [House pacts proposal](story/HOUSE_PACTS.md) describes alternatives considered during design.

### 11.2b The charter and collections (2.0, wave 4)

The charter world starts with a Courier besides its Operations Centre. The fixed loan covers the fitted kit, supplies and the cash advance described in section 3. Metal counts as 1 and crystal as 1.5 at the signing prices.

**Return to Earth.** The founder came alone from Earth. Full repayment of the loan earns one personal fare. Only credited payments count. The clerk issues a receipt at the final pickup or make-up payment. The royalty continues during sponsorship. Breaking early forfeits the fare. An earned fare survives the break. Returning is a separate, confirmed ending available from the Charter. The founder can keep playing indefinitely before using it. Returning stops the simulation and preserves any independence record. Neither defeat arranges a sailing.

**Flagship crossing.** The Fleet screen offers permanent departure or direct sale after sponsorship ends. Direct freight reaches Earth in 36 hours, earns 105% of metal and crystal signing value at handover and returns 36 hours later. It skips Registry and Orrel and earns no local delivery credit. The Flagship can carry 50,000 alone for 3,200 fuel. Adding a civilian Bulk Carrier at the same port raises capacity to 400,000 for 16,000 fuel. The ships remain unique and unavailable for local duty. If the origin falls, redirect to a free port, otherwise wait and retry hourly. Personal departure uses the Flagship alone and ends play on arrival.

**Evidence.** A sponsored grade nine drive test gives a Lambda scout 12 hours to reach the paying lab. The source and lab must still exist. A test alone is legal. Quench reacts to a visible armed hull near Forge. Orrel learns of a direct freight sale at settlement. Vale responds to commercial fuel sales at eligible outposts.

- Each world counts the metal and crystal its mines add. Fuel, salvage, purchases, transfers and starting stock do not count.
- **Since 2.1 (wave 2): billed in notes.** The dues below are counted as before, at the signing value, and billed in notes. Notes on the Assay account pay first at face value, royalty before loan, and leave the account at the manifest (choose Notes first or Ore only in Charter on Home). What notes leave unpaid is packed on the pads as ore, credited at Lambda's ore price: 85% of its own export price (`notes.json`, `oreCreditShare`; 72.25% of value at Steady), so ore covers less than before. Arrears can also be paid in notes at face value. Notes set aside for a pickup go back to the account if the charter breaks first.
- Every 7 days Lambda collects. A day before, the manifest sets aside 10% of what each world mined since the last manifest as royalty, and another 10% against the loan, capped at what is still owed. The bill combines all worlds at one pickup planet, initially the charter world. The player may change it until billing. Transport the required ore there. Existing open manifests retain their original pads until pickup. Fractions carry to the next period.
- At pickup the pads go. The load pays the royalty first, then the loan; principal falls only by what was delivered. Since 2.1 notes set aside at the manifest pay first. The receipt shows royalty, loan paid, principal left, what is carried and arrears.
- **Collection Reserve** is part of the starting Operations Centre and takes no field. Only the pickup planet sets aside local production. If it falls before billing, the charter world takes over. Auto rounds the royalty plus the active loan share divided by Lambda's ore credit up to a whole percent. On Steady that means 28% while repaying the loan and 14% afterwards. A manual share can range from zero to 100%. The split carries fractional units and stops at the local target. Fuel, imports and existing stores are excluded from the split.
- Before billing, Home estimates the pickup target from mining, remaining room, available notes and the carried bill. Orders and freight cannot use saved ore. Switching off releases unbilled savings. The manifest draws from the reserve and then local stores, releasing any surplus. Later deposits top up the pad. **Use stock and save 100%** commits available stock immediately and prioritizes this pickup until funded. The usual share resumes at pickup. Breaking the charter releases the balance.
- Kit checks the limiting commodity at the pickup planet at current production. If the selected share falls short, Kit sends a letter six game hours before the latest time to divert all new production, with separate advice if the crew must use existing stores or bring in supplies. A live alert shows the remaining time at current output when the expected payment is short. A deliberate refusal skips automatic payment for one pickup. The player can undo it before billing or load ore before pickup.
- The clerk reports the first partial payment. A shortfall rolls forward once, due at the next pickup planet. What is still short then becomes arrears. Make-up deliveries and notes can clear arrears.
- **Under half paid** on any positive bill, including the first, launches Lambda's fleet immediately. Compare actual notes plus discounted ore credit against all royalty and loan charges on that manifest before rounding the percentage. Exactly half stays on the arrears track. The fleet budget is the largest of 180,000, the bill, and four times House strength. It arrives after the 24 game hour warning minimum. No delay payment is available. The normal battle decides the outcome. Loss of the charter world to this fleet ends the game.
- Two short pickups in a row bring the clerk's demand for a repayment plan, and Lambda stops guarding the pads: until the arrears are paid, a breaker raid that wins takes a share of a pad too. The arrears balance alone never ends the game.
- A short pad can be topped up from its world's stock at any time before pickup.

**Kit’s guidance.** High is the first campaign default. Remember the most recent selection for the next campaign. Each save keeps its own level and lesson history. Low preserves evidence, alerts, legal terms and answers on request. Medium adds first encounters. High follows local stock, orders, prerequisites and flights one task at a time. Skip or reset lessons without spending time or changing correspondence.

**Collection advice.** Home and Charter distinguish a pad that is still filling on schedule from a projected shortfall. Low keeps risk warnings and answers on request. Medium teaches each new situation once. High revisits the next action for each pickup, from protecting production and choosing a planet to supplying a short pad and reading the receipt. Kit explains the combined bill after expansion, when notes are committed, and the difference between a carried balance and arrears. Decisions, threats and deliberate refusal take precedence over routine reminders.

**View collection** opens Charter on Home. Compare working planets before billing. A change requires confirmation and leaves the old reserve at its original planet. Charter distinguishes the amount already covered, the expected automatic payment, and the potential payment with local stock, full production and inbound ore. The forecast assumes current production and no further spending or losses. Only outbound transports and stationing flights arriving strictly before pickup count. A delivery after billing may still need **Load from stock**. Kit shows the discounted credit needed to avoid the fleet and, when even full local effort falls short of that threshold, one example of a sufficient extra shipment.

Before spending ore or notes, the interface can warn about a threatened payment. A proposed supply flight opens as an editable Fleet draft, subject to normal launch checks. These previews never change the reserve, move cargo, place orders or settle the bill. Surveying a system and building power plants are independent of collection.

### 11.2c Exports and the break with Lambda (2.0, wave 6)

- **Export** is a mission: Freighters or Couriers carry metal and crystal to the homeward exit at system 1. Since 2.1 the buyer pays the founder's Assay account in notes on delivery, and the ship comes home empty, in half the outbound time and on half the outbound fuel (`exports.json`, `returnShare`, `returnFuelShare`; balance decision 2026-12-14) (before 2.1: fuel, metal or crystal, carried home).
- **Price.** The ore's value at the signing prices, less the Assay fee of the difficulty, in notes. A Lambda buyer pays that; an independent tender pays 10% more (`exports.json`). Orrel's passage costs 10% of the cargo's value in notes (`notes.json`, `passageShare`), no longer taken from the hold. Mara's lot is paid to her crew; the founder earns a freight fee of 10% of its value (`freightFeeShare`).
- **Flagship construction.** The second set of drive rings lets the Flagship cross the gap beyond Registry while one set cools. Local ships would overheat even with extra fuel. Kit explains the limit halfway through Drive Manufacturing and Research retains it at the final grade. Lambda allows research. A sponsored order needs explicit confirmation. Sponsorship ends the moment the yard starts work, including during offline catch-up. Paying for a waiting order leaves the charter in force. Cancelling after work starts cannot restore it.
- **The break.** Dispatching to an independent buyer, or attacking a Lambda place, needs a confirmation that shows the Chair's impound order. Confirmed, it breaks the charter once: collections stop, packed loads go back to stock, and the clerk sends the closing statement. From then on Lambda buyers are gone, and Lambda can move against the founder's worlds in the recognized systems, the charter world included, and counts ships there like any rival.
- **Interception.** An independent export meets Orrel where it enters Orrel's systems, unless Orrel's passage (in notes, reduced by Anik’s evidence) was paid at dispatch or in flight. After the break, Lambda's collection captain meets it on the approach to the exit. The House force is the larger of half the cargo's value and 1.5 times the escort, capped by house strength. If it wins, the cargo is taken and the survivors turn home. The House writes when contact will come; the export desk shows the risk before dispatch.

### 11.2d Aims and endings (2.0, wave 7)

**Aims.** One aim at a time, in this order, skipping what is done:

| Aim | Done when |
|---|---|
| Bring the mine online | Metal Mine level 2 on the charter world |
| Prepare the first collection | The first pickup, or the charter is broken |
| Establish a second outpost | Two worlds |
| Carry a load in your own Freighter | A Freighter delivers cargo by Transport, Station or Export |
| The independent tender | An independent export, or the charter is broken |
| Secure a yard and an exit | Control Registry and either hold Forge or have active Quench yard rights. |
| Deliver the independent shipment | The Independent Charter |

**Aim letters (2026-12-13, revised 2026-12-14).** When an aim first shows, one letter explains it, sent at once whatever the letter interval (`correspondence.json`, business); an aim passed without being shown (a second world before the first collection) still gets its letter, in order. Second outpost: Lambda on its approved buyers and the export paid in notes. Own Freighter: Kit on why a mine that carries its own ore is a business. Tender: the Assay's notice of tender, and that a dispatch to it ends the charter. Yard and exit: Kit on Forge building the ships and Registry clearing the cargo, and on trading under one's own registration. Shipment: the Assay's word that a delivery now is entered as an independent charter. The last three aims open a short line on how to reach them, and the export aims link to the export form. The first Fleet Sighting brings Kit's warning that ships massed in a House zone now draw a strike. After the Independent Charter, one letter every two days from the Assay, Orrel, Vale, Quench and Lambda's captain shows what changed. **Letters that follow the run (2026-12-14, from `docs/STORY_AND_DESIGN_AUDIT_RESULT.md`):** Lambda's buyers letter only while it sponsors and after a first pickup; after the break the tender letter and the Assay's open-market edition acknowledge independent standing, and Lambda's editions become the captain's orders (without shared receipts if no pickup came). The captain signs a note at the first pickup. Orrel's day-13 and Vale's day-15 editions send a clue before the Junction or Tank Farm survey and testimony after it. The first export carried by the founder's own Freighter brings a note home. After independence Quench writes to the holder of Forge, and the captain's farewell follows the loan record.

**Independent Charter.** Control Registry and have yard access at dispatch and delivery. Owning Forge or an active Quench pact supplies that access. The final load owed to Quench is checked before the treaty closes. A paying independent freight load carried by a Courier or Freighter counts, including a local sailing from Registry to a different berth in the exit system. A Probe alone or a zero-note sale cannot qualify. Independence ends forced sales and unlocks the optional House objective. Raids, House wars, trade and Assay pickups continue.

**Forced sale.** Once a Shipyard has stood on one of the founder's worlds: when no Shipyard works (every world with one is occupied) and no world is free of a House (each is occupied or under a takeover), the sale is announced with a relief window of 24 hours (`charter.json`, `reliefHours`). Retaking a yard or freeing a world calls it off. Otherwise the charter is sold: the save stays readable, and no order but pause is accepted.

Total destruction is not built (decision O4).

### 11.2f Records, achievements and the Scores page (2026-12-13)

Every game keeps records and achievements (`core/src/records.ts`), shown in Settings under Records. Off by default, the player may publish them under a chosen name (3 to 24 letters, digits, spaces and . ' - _) to `playslowmatter.com/scores` (`settings.json`, `scoresUrl`). The game posts when something changes, at most every 5 minutes, with a random player number made on the device. Test builds, unsupported speeds, and games marked assisted stay local. Once the player uses instant construction, skips time, changes speed mid-game, plays with custom queue limits or accelerates the game clock, returning to normal settings leaves that save marked assisted. Boards are kept per difficulty and game speed; days are game days.

| Board | Value |
|---|---|
| Independent Charter | Day it was won (lower is better) |
| First flagship | Day the first flagship stood (lower is better) |
| Highest Metal Mine, Crystal Mine, Fuel Refinery, Shipyard | Highest level on a held world |
| Seam Studies | Level |
| Most worlds at once | Running maximum |
| Highest output per day | Metal, crystal and fuel together, running maximum |
| Largest export delivered | Metal and crystal sold in one export |
| Fortune | Highest net earnings observed from independence onward. Imports are deducted at purchase. |

| Achievement | Earned when |
|---|---|
| House Founded | A crew accepts the founder's first Assay-backed charter (wave F; not reachable before) |
| Paid in Full | The loan is cleared, charter intact |
| Never Short | The first four collections paid in full |
| Own Bottom | A load carried in your own Freighter |
| Lot Eighteen | The stranded load delivered |
| Passage Paid | An independent export delivered on Orrel's paid passage |
| Long Haul | One trade route running 7 days |
| The Yard and the Exit | Forge and Registry held |
| No Quarter Given | 10 breaker raids beaten off |
| Held | A House takeover beaten off |
| Three Houses | Planets taken from Orrel, Vale and Quench held at once |
| Brutal Charter | The Independent Charter on Brutal |
| Wide | 20 worlds held at once |
| Flagship, Flagship by Day 30 | A flagship built, before day 30 for the second |
| The Records | Every step of every former charter's record found |

The server side (`packages/feedback/src/scores.ts`) and its storage are described in `docs/WEBSITE.md`.

### 11.2e The investigation (2.0, wave 8)

The former charters' records come in any order, each once, as an inbox entry from whoever could know it. The Leads tab lists what is known. Nothing gates play.

| Lead | Step | Found when |
|---|---|---|
| Mara's crew (system 20) | Scale ticket, lot eighteen | The first Metal Mine level on the charter world finishes |
| | The pad's pipe and Mara's log | The next building on the charter world finishes |
| | The Assay's ticket copy and the carrier's late reply | The first collection pickup |
| | The tug's log | A probe reads any Breaker yard |
| | Mara's own account | The next convoy after the tug's log |
| | Lot eighteen delivered | An export that carries the lot (18,000 metal of hold space) arrives |
| South Cut (system 18) | The launch panel | System 18 is surveyed |
| Neri (Tank Farm) | Sale receipt and wage roll | A probe reads Tank Farm |
| Anik (near Junction) | Harbour orders and her letter | A probe reads Junction |
| Seam Studies | One finding per level, 1 to 8 | The level completes |
| Lambda's empty places (2026-12-14) | Tally's register of claim 20 (charts Lambda's other places) | A probe or raid reads Tally |
| | Proof's own assay (a delivered licence for the next Seam Studies level) | A probe or raid reads Proof |
| | Seal's standing orders (tribute to Lambda halved from then on) | A probe or raid reads Seal |
| | Standard's buyer list (the Exports desk shows Lambda's margin) | A probe or raid reads Standard |

**Mara’s account.** On day 19 a storm breached the last habitable site and two of the eleven crew suffered burns. The shelter pump needed the pad’s coolant pipe. The scheduled ore carrier could no longer refuel its cooling system on site. On day 23 local shuttles reached the Breaker tug, which took the crew to a transfer ship. On day 24 the two patients needed to board by dawn. Eleven fares at 2,500 notes cost 27,500. With 1,800 notes available the crew lacked 25,700. The ships were pledged and the Assay declined credit against unsigned cargo. Even selling the 18,000 Metal immediately would have left them short on every difficulty. Lambda bought the works in exchange for all eleven passages. The crew retained title to the ore. These historical figures live in `leads.json` and set no price for the founder’s personal fare.

**Leads that pay (2026-12-14, `leads.json`, `rewards`).** After Neri's receipt Vale's licences cost 75%; after Anik's orders Orrel's passage costs half; after Seal's orders a Lambda takeover asks half the tribute. Mara writes once more at the break if the founder has met her; Lambda's captain writes after each interception she carries out; Kit guesses lot eighteen is Lambda's and corrects itself at the Assay's ticket; the collection manifest shows the pads' ore at the Assay's value and at Lambda's credit.

### 11.3 Traders

- **Offer goods.** From Shipyard 1, post local stock for notes or one other resource. The sale manifest removes it from spendable stock instantly. Each resource uses staged quantity plus the excess of free and committed inbound stock above depot capacity. The limit is 10,000 per Shipyard level. Count physical stock once for raids and overflow. Staging preserves the grace deadline. Loss voids the quote and the surviving load needs fresh approval.
- **Assay pickup.** Look for a match after one hour. Three dedicated captains have 150,000 spaces each and six hours to travel. Compatible convoys already in port can handle a visit after one hour. The captain quotes a binding price and time. The owner can cancel before acceptance. A missed visit, closure or changed sponsorship releases the commitment for a fresh match. Return surviving cargo on cancellation or after 48 hours. Occupation forfeits it. Sign once at handover and transfer notes or unload the captain’s cargo in the same visit.
- **Price.** Base rates are 3 Metal = 2 Crystal = 1 Fuel. Deduct the local fee (15% on Steady, reduced by one point per Trade Port level to a 5% floor) and 10 points for handling. Cap swap receipts at signing value after fees. Approved buyers apply during sponsorship. Pickups earn no Registry, Mara or crew delivery credit.
- **Moving rates.** Selling a resource makes it cheaper and the one bought dearer. The shift is `value traded / (2 days of empire production)`, capped at 30%, and it decays by 5 points per hour.
- **Convoys.** About every 18 hours a convoy visits one of the player's planets for 6 hours with 3 offers (more with a Trade Port): a resource swap without the fee, a batch of ships at 80% of cost, or mercenary ships that stay for 48 hours. A ship batch is one type the player can already build, worth a quarter of a day of empire production. Mercenaries are armed ships worth 0.15 days of empire production, hired for 30% of their cost. They guard that planet only and cannot be sent on missions.
- **Contracts.** Deliver a stated amount of one resource to a stated planet within 24 hours. The reward is 130% to 160% of its value in another resource.
- **Raiding a convoy** is possible. It doubles the fee for 5 days and stops convoys for 3.

Rules:

- A convoy arrives every 15 to 21 hours and picks one of the player's planets. Each offer is drawn at random from the three kinds, so duplicates are possible.
- After a route closure, a convoy can bring one extra offer for the oldest uncharted war wreck (section 11.4). The captain quotes the metal and crystal and charges 10% of their value in Assay notes, rounded down to at least one note (`traders.json`, `wreckChartPrice`). The chart surveys the system and marks the field. A probe can find it for free. Either way the offer is withdrawn and the founder must send Salvagers to recover the goods. An unsold chart can come back with the next convoy.
- A convoy swap is worth up to a quarter of a day of empire production, at base rates, and does not move exchange rates.
- A convoy's escort is worth 0.2 days of empire production, composed like the pirate fleet of the same game day. It carries goods worth half a day of empire production. A won raid takes 50% of them straight into the planet's stock.
- Only armed ships stationed at the convoy's planet can raid it. The battle is immediate, not a fleet mission.
- Mercenaries take battle losses before the player's own ships, and count toward defence value and deterrence.
- A contract's trader waits at a free planet in a surveyed system. A contract asks for 6 hours of the empire's production of its resource, but no more than 80% of what the player's freight ships carry in one trip, and never less than one Courier holds. One is posted every 12 hours, at most two at a time. An expired contract disappears without a report.
- A contract's reward is loaded into the delivering fleet, beyond its cargo space, and comes home with it.

### 11.4 Events (2.0, wave 9)

Every event is a decision: the inbox and Home say what happened, the choices and their consequences, and when the default (the first choice) applies, 6 hours later unless stated. Recurring events come every 18 hours from day 2, drawn by weight among those that can happen (`events.json`; proposals, to playtest).

| Event | When | Choices (default first) |
|---|---|---|
| Stellar flare | Its own schedule, every 3 to 6 days; 2 hours' warning | Shelter the crews: arrays offline for 6 hours. Work through: arrays at half, and one Solar Array level is lost |
| Debris crossing | A fleet in flight; answer before it arrives | Longer approach: a quarter longer. Wait: 6 hours. Go through: a tenth of every stack lost |
| Distress call | A known Breaker yard reachable by a docked Salvager | Pass on: a fee of 0.03 days of production. Investigate marks a field of 0.2 days at the yard and opens Fleet for a separate launch |
| War closes a route | Convoys are coming | The harbour marks wrecks immediately. Both choices stop convoys for a day. Keep the metal for later or sell a fifth of one world's metal locally for fuel at 70%. |
| Pumping mine | Once: a survey shows an abandoned mine | Divert: its find on settling is halved. Keep powered: its find is doubled |
| Dead courier | Once: the first salvage that finds anything | Via the Assay: a fee of 0.03 days. Follow the survivor: 0.1 days |
| Exposed vein | Once: a survey shows ruins | Sell the survey: 0.2 days now. Reopen: 20 more fields when settled |
| Derelict ship | An orbit reachable by a docked Salvager | A wreck field of 0.1 days in its orbit; nothing to decide |
| Discounted cargo | Enough local metal to receive crystal | Decline. Take it: up to 20,000 metal for crystal at the plain value weights, no fee |
| Coolant leak | A world with a Fuel Refinery | Divert: its fuel output at half for 8 hours. Repair: metal worth 0.1 days |
| Evacuation convoy | A world with enough fuel for the convoy | Decline. Carry: fuel worth 0.05 days, and that world's output +5% for 3 days |
| Cargo audit | Charter in good standing, after the first collection | Let it stand: 0.05 days of metal added to what is carried to the next collection. Present the receipt: closed |

Check for a free fleet slot and enough round-trip fuel at an available port before offering a salvage event. Recheck at reply, including when a ship has left since the notice. Ordinary route closures can still happen without a Salvager. Home shows why an unavailable action must wait. Repairs and evacuation require the full displayed cost. Exchanges must yield a positive return.

Rock showers are merged into debris crossings. Version 1's distress-call ambush and house audit are replaced by the rows above.

**War wrecks.** The notice gives the coordinates of a field in the affected world's system. Its metal and crystal come from the normal event find split applied to 0.1 days of empire production. Further along the route, a second field uses 0.25 days (`events.json`, `routeWreckDays` and `remoteWreckDays`). Only place this second field if it fills at least one standard Salvager and there is an unsurveyed system without a field awaiting discovery. Neither field yields fuel. Answering the notice or letting it expire leaves the wrecks where they are. A survey or Tally's register reveals any uncharted field in a system it adds to the map.

### 11.5 Scaling check

Historical opponent examples from an earlier economy. For the 18 December 2026 paired growth runs and policy definitions see [the audit](GAME_AUDIT_BACKLOG.md). The following tables illustrate the scaling formulas and should not be used as current production targets.

**Standard** (model player's first colony: day 4.6)

| Day | Planets | Empire production / day | Pirate strength | Defence that deters pirates | Conquest threshold per colony | House strength |
|---:|---:|---:|---:|---:|---:|---:|
| 5 | 2 | 189k | 12k | 8,006 | - | - |
| 7 | 4 | 443k | 56k | 38k | - | - |
| 10 | 5 | 1.2M | 261k | 174k | - | - |
| 14 | 6 | 2.5M | 885k | 590k | 211k | 1.5M |
| 21 | 7 | 5.5M | 1.9M | 1.3M | 395k | 3.3M |
| 28 | 8 | 8.6M | 3M | 2M | 537k | 5.2M |

**Calm** (model player's first colony: day 4.1)

| Day | Planets | Empire production / day | Pirate strength | Defence that deters pirates | Conquest threshold per colony | House strength |
|---:|---:|---:|---:|---:|---:|---:|
| 5 | 3 | 264k | - | - | - | - |
| 7 | 5 | 646k | - | - | - | - |
| 10 | 6 | 1.7M | 74k | 49k | - | - |
| 14 | 7 | 3.7M | 370k | 247k | - | - |
| 21 | 7 | 8.5M | 1.7M | 1.1M | 302k | 3.4M |
| 28 | 8 | 14M | 2.8M | 1.9M | 438k | 5.6M |

**Hard** (model player's first colony: day 4.8)

| Day | Planets | Empire production / day | Pirate strength | Defence that deters pirates | Conquest threshold per colony | House strength |
|---:|---:|---:|---:|---:|---:|---:|
| 5 | 2 | 166k | 31k | 21k | - | - |
| 7 | 4 | 325k | 102k | 68k | - | - |
| 10 | 5 | 790k | 395k | 263k | 119k | 711k |
| 14 | 6 | 2M | 992k | 661k | 248k | 1.8M |
| 21 | 7 | 4.3M | 2.1M | 1.4M | 460k | 3.9M |
| 28 | 8 | 6.9M | 3.4M | 2.3M | 645k | 6.2M |

**Brutal** (model player's first colony: day 5.3)

| Day | Planets | Empire production / day | Pirate strength | Defence that deters pirates | Conquest threshold per colony | House strength |
|---:|---:|---:|---:|---:|---:|---:|
| 5 | 1 | 146k | 73k | 49k | - | - |
| 7 | 3 | 238k | 179k | 119k | 79k | 310k |
| 10 | 5 | 573k | 430k | 287k | 115k | 745k |
| 14 | 6 | 1.2M | 929k | 619k | 206k | 1.6M |
| 21 | 7 | 3.2M | 2.4M | 1.6M | 458k | 4.2M |
| 28 | 7 | 5.5M | 4.1M | 2.8M | 786k | 7.2M |

Reading the Standard table: around day 14 one planet can be made pirate-proof for about a quarter of a day of empire production, but not all planets at once. The intended play is to keep stock low, defend the planets that hold stock, and move the fleet inside the warning period. A pirate fleet at twice a planet's defence value wins in five or six rounds and keeps 80% to 95% of its own value, so a half-defended planet loses its defences as well as its stock.

## 12. Difficulty

Difficulty is chosen when a game is created and cannot be changed afterwards. There are four presets. Every line below is also a slider the player can set individually, which makes the game Custom.

| Setting | Unit | Calm | Standard | Hard | Brutal | Notes |
|---|---|---:|---:|---:|---:|---|
| Player production |  | x1.25 | x1 | x0.9 | x0.8 | Mines and refineries. |
| Build and research time |  | x0.8 | x1 | x1 | x1.15 | Buildings, research, ships, defences. |
| Raid-free days at start | days | 7 | 3 | 2 | 1 | No hostile fleets before this. |
| Pirate strength | days of empire production | 0.2 | 0.35 | 0.5 | 0.75 | Value of the strongest raid fleet. |
| Pirates at full strength from | day | 21 | 14 | 10 | 7 | Strength rises linearly from the end of the raid-free days. |
| Stock that attracts pirates | share of planet storage, as value | 50% | 25% | 17.5% | 12.5% | Unprotected stock above this makes a planet a target. |
| Pause between raids per region | hours | 36 | 20 | 12 | 8 | Measured from the end or recall of a raid. |
| Extra recovery before first outpost | hours | 0 | 0 | 0 | 8 | After two consecutive defeats against ordinary Breaker raids, the next regional launch must wait 16 hours on Brutal. Each further defeat restarts the same pause. A win or draw resets the streak. A recall counts as neither. Founding ends the bonus immediately. House attacks, reprisals and flights already under way are unaffected. |
| Loot share of unprotected stock |  | 30% | 50% | 60% | 75% | For raids on the player. The player's own raids always take 50%. |
| Depot share that is always protected |  | 20% | 10% | 10% | 5% | Added to Cold Vault protection. |
| Breaker flight | hours | 16 | 12 | 10 | 10 | Set when the fleet leaves. |
| Breaker warning per Sensors level | minutes | 80 | 60 | 50 | 40 | No advance notice at level 0. |
| Civilian damage chance ceiling | | 0% | 0% | 25% | 40% | Scales with armed hulls in a victorious enemy fleet. |
| Conquest raids start | day | 21 | 14 | 10 | 7 |  |
| Defence a colony needs to stay safe | days of planet production | 0.25 | 0.5 | 0.75 | 1 | A takeover stands down at the terms if the outpost's defence reaches it. |
| House strength | days of empire production | 0.4 | 0.6 | 0.9 | 1.3 | Cap on a conquest fleet's value. |
| Conquest warning | hours | 72 | 48 | 36 | 24 | Never below 24. |
| Tribute to call off a conquest | days of planet production | 0.5 | 1 | 1.5 | 2 | Doubles after the fleet has launched. |
| Defences rebuilt after a battle |  | 70% | 50% | 40% | 30% | Before Salvage Yard and Fortification bonuses. |
| Destroyed ship value left as wrecks |  | 40% | 30% | 30% | 20% | Metal and crystal only. |
| Trader fee |  | 10% | 15% | 20% | 25% | Before Trade Port reduction. Floor 5. |
| Hazard event frequency |  | x0.5 | x1 | x1.5 | x2 |  |
| Enemy combat research | levels vs player | -2 | -1 | 0 | 1 | Relative to the player's average of the three combat fields. |
| Homeworld can be conquered |  | no | no | no | no | The charter world is inviolable ([the story](story/STORY.md)). |

Fixed for every preset and every custom game:

- Breaker flights last at least 10 hours. House conquests give at least 24 hours of notice.
- Combat spread is 90% to 110%.
- An attacker can damage at most one civilian building level in a victory. See section 11.1.

### Game speed

Separate from difficulty: x0.5, x1, x2, or x4, chosen at game creation. It multiplies production, including base income, and divides build, research, and travel times. Warning periods are real hours and do not shrink. Fusion Plant fuel burn scales with game speed, like production. Pirate threat checks run on real hours, like warnings.

## 13. Later tier

Not in version 1. Listed so that names and data structures leave room.

| Item | Kind | Purpose |
|---|---|---|
| Slow-Metal Foundry, Slow-Crystal Foundry, Slow-Fuel Foundry | Buildings | Flip resources into slow forms. Replaces moons as the late-game layer. |
| Slow metal, slow crystal, slow fuel | Resources | Needed for capital ships, advanced anchors, and deep drives. |
| Officer Academy | Building | Trains admirals and governors, who can be recovered from wrecks. |
| Cast Operations Centre | Building | Covert operatives cast into enemy anchors: espionage and sabotage with no travel time. |
| Relics | Resource | Found only in ruins and wrecks. Tied to the open question about the Seam. |
| Campaign threat and endings | Content | Replaced by the 2.0 campaign in `docs/story/`. |
| New sectors | Mode | A fresh Seam with modifiers and a few legacy perks. |

## 14. Open points

Ask before deciding these.

- Whether Standard pirate strength (0.35 days of empire production) is the right pressure. It is the single most sensitive number in this file.
- Whether the Dreadnought should stay the most efficient ship per value, or be brought level with the Battleship.
- Whether the first colony should come earlier than day 4 or 5 for an efficient player.
- Whether the homeworld should start with an Assembly Works and a Research Lab at level 1 to shorten the first session.

