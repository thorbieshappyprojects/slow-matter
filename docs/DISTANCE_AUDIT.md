# Distance audit: Slow Matter and OGame

Written 2026-12-12, before a public release, to find where Slow Matter's numbers and rules follow
OGame (Gameforge, 2002) closely enough to matter. Genre and mechanics are not protected; the
question is whether any **expression** (names, text, art, tables, formulas copied as a whole) was
taken. This is an engineering inventory, not legal advice: it is meant for the owner and for a
lawyer's review.

**Source of the OGame values:** written from knowledge of OGame's public documentation (game help
and community wiki), not looked up for this audit. **Check them against the OGame wiki before the
document goes to a lawyer.** Slow Matter values are from `packages/content/data` as of commit
`b27722d`.

## Ratings

| Rating | Meaning |
|---|---|
| **Identical** | same numbers (or same formula with the same constants) |
| **Scaled** | OGame's numbers multiplied by one factor (for example ×0.8 or ×4/3), or within about 10% on every value |
| **Same shape** | same formula or structure, own constants |
| **Genre** | a common mechanic of the genre, own numbers |
| **Own** | no OGame counterpart, or clearly different |

## Summary

| Area | Finding | Risk |
|---|---|---|
| Names, text, story, art, UI | all own | low |
| Research: weapons, armour, shields | **Identical** costs and +10% per level | **high** |
| Research: energy, computer (fleet slots), astrophysics (outposts) | Scaled or near-identical; astrophysics growth 1.75 identical | **high** |
| Buildings: shipyard, research lab, nanite factory, storage | Scaled or near-identical | **high** |
| Mines, solar, fusion | Scaled base costs; production `c × level × 1.1^level` is OGame's formula | **high** |
| Ships | roster maps one-to-one; probe, both cargo ships and the recycler have **identical** costs; nearly all cargo capacities **identical** | **high** |
| Defences | roster maps one-to-one; most costs Scaled ×0.8 | medium to high |
| Build and research time | same formula `(metal + crystal) / rate` | medium |
| Travel | per-slot 5 and per-system 95 **identical**; base and time formula own | medium |
| Combat | 6 rounds, 30% debris, 50% loot **identical**; heat model, stacks, classes and bonuses own | medium |
| Value weights | 1 : 1.5 : 3 is OGame's 3 : 2 : 1 trade ratio | low to medium |
| Map | 40 systems, 9 slots, regions; sun and cold factors by slot | low (genre) |
| Charter, debt, collections, Houses, takeovers, wars, exports, events, investigation, Kit | no counterpart | own |

## Research

| Slow Matter | Cost (metal/crystal/fuel), growth | Effect | OGame counterpart | OGame | Rating |
|---|---|---|---|---|---|
| Weapons Engineering (`heatProjection`) | 800/200/0, ×2 | +10% damage | Weapons Technology | 800/200/0, ×2, +10% | **Identical** |
| Shield Systems (`coolingSystems`) | 200/600/0, ×2 | +10% shields | Shielding Technology | 200/600/0, ×2, +10% | **Identical** |
| Structural Engineering (`hullCapacity`) | 1000/0/0, ×2 | +10% hull | Armour Technology | 1000/0/0, ×2, +10% | **Identical** |
| Energy Systems (`energySystems`) | 0/800/200, ×2 | fusion and solar bonus | Energy Technology | 0/800/400, ×2 | Scaled (fuel halved) |
| Fleet logistics (`logistics`) | 0/400/300, ×2 | +1 fleet slot | Computer Technology | 0/400/600, ×2, +1 slot | Scaled |
| Outpost Logistics (`anchorTheory`) | 2000/4000/1000, ×1.75 | +1 outpost | Astrophysics | 4000/8000/4000, ×1.75, +1 colony per 2 levels | Scaled; growth **Identical** |
| Sensors (`sensors`) | 400/2000/200, ×2 | probe readings | Espionage Technology | 200/1000/200, ×2 | Scaled |
| Transit Control (`depth`) | 1000/2000/500, ×2 | +25% speed | the drive technologies | 400/0/600 (+10%), 2000/4000/600 (+20%), 10000/20000/6000 (+30%) | Genre |
| Research Network (`researchNetwork`) | 10000/20000/5000, ×2.5 | labs work together | Intergalactic Research Network | 240000/400000/160000, ×2 | Same shape |
| Drive Manufacturing (`keelCutting`), Ship Efficiency (`trim`), Salvage Engineering, Fortification, Extraction | own costs | own effects | (none direct) | | Own |

## Buildings

| Slow Matter | Cost, growth | Effect | OGame counterpart | OGame | Rating |
|---|---|---|---|---|---|
| Metal Mine | 80/20/0, ×1.35 | 60 × L × 1.1^L metal; 12 × L × 1.1^L energy | Metal Mine | 60/15/0, ×1.5; 30 × L × 1.1^L; 10 × L × 1.1^L | cost Scaled ×4/3; production **Same shape** |
| Crystal Mine | 60/35/0, ×1.4 | 38 × L × 1.1^L | Crystal Mine | 48/24/0, ×1.6; 20 × L × 1.1^L | Same shape |
| Fuel Refinery | 250/90/0, ×1.35 | 22 × L × 1.1^L, cold factor | Deuterium Synthesizer | 225/75/0, ×1.5; 10 × L × 1.1^L × temperature | Scaled; Same shape |
| Solar Array | 90/40/0, ×1.35 | 28 × L × 1.1^L, sun factor | Solar Plant | 75/30/0, ×1.5; 20 × L × 1.1^L | Scaled; Same shape |
| Fusion Plant | 1000/450/200, ×1.4 | burns fuel for energy | Fusion Reactor | 900/360/180, ×1.8 | Scaled |
| Metal / Crystal Depot, Fuel Tank | 800/0, 800/400, 800/800; ×1.75 | 10000 × 1.8^L | Metal / Crystal Storage, Deuterium Tank | 1000/0, 1000/500, 1000/1000; ×2 | cost Scaled ×0.8; capacity own |
| Shipyard | 400/200/50, ×2 | | Shipyard | 400/200/100, ×2 | **near Identical** |
| Research Lab | 200/400/100, ×2 | | Research Lab | 200/400/200, ×2 | **near Identical** |
| Automated Works (`nanoforge`) | 600000/300000/60000, ×2 | doubles build speed | Nanite Factory | 1000000/500000/100000, ×2, doubles | Scaled ×0.6; effect **Identical** |
| Assembly Works | 350/100/50, ×2 | build speed | Robotics Factory | 400/120/200, ×2 | Scaled |
| Terraformer | 30000/60000/30000, ×1.9 | +6 fields | Terraformer | 0/50000/100000, ×2, +5 fields | Same shape |
| Bonded Warehouse, Operations Centre, Sensor Array, Trade Port, Recovery Dock | own | own | (Sensor Phalanx is related) | | Own |

Build time: `(metal + crystal) / rate`, with Assembly Works and Automated Works dividing it, is
OGame's formula with an own rate (5000 an hour against OGame's 2500). **Same shape.**

## Ships

Hull is `(metal + crystal) / 10` for many ships, which is OGame's structural-integrity rule.

| Slow Matter | Cost | Cargo | OGame counterpart | OGame cost | OGame cargo | Rating |
|---|---|---|---|---|---|---|
| Survey Probe | 0/1000/0, fuel use 1 | 5 | Espionage Probe | 0/1000/0, fuel 1 | 5 | **Identical** |
| Courier | 2000/2000/0 | 6000 | Small Cargo | 2000/2000/0 | 5000 | cost **Identical** |
| Freighter | 6000/6000/0 | 30000 | Large Cargo | 6000/6000/0 | 25000 | cost **Identical** |
| Salvager | 10000/6000/2000 | 20000 | Recycler | 10000/6000/2000 | 20000 | **Identical** |
| Outpost Ship | 8000/12000/3000 | 8000 | Colony Ship | 10000/20000/10000 | 7500 | Genre |
| Interceptor | 2400/800/0 | 50 | Light Fighter | 3000/1000/0 | 50 | Scaled ×0.8; cargo **Identical** |
| Striker | 6500/3500/0 | 100 | Heavy Fighter | 6000/4000/0 | 100 | Scaled; cargo **Identical** |
| Cruiser | 18000/8000/1500 | 800 | Cruiser | 20000/7000/2000 | 800 | Scaled; cargo **Identical**; same name |
| Battleship | 42000/16000/0 | 1500 | Battleship | 45000/15000/0 | 1500 | Scaled; cargo **Identical**; same name |
| Lancer | 32000/36000/12000 | 750 | Battlecruiser | 30000/40000/15000 | 750 | Scaled; cargo **Identical** |
| Siege Ship | 48000/26000/14000 | 500 | Bomber | 50000/25000/15000 | 500 | Scaled; cargo **Identical**; role (against structures) same |
| Dreadnought | 70000/55000/18000 | 2000 | Destroyer | 60000/50000/15000 | 2000 | Scaled; cargo **Identical** |
| Flagship | 1200000/900000/300000, one per empire | 50000 | Deathstar | 5000000/4000000/1000000 | 1000000 | Same shape |
| Garrison Ship | 25000/15000/10000 | 2000 | (none) | | | Own |

The class bonuses (`bonus`) play the part of OGame's rapid fire with own numbers and targets.

## Defences

| Slow Matter | Cost | OGame counterpart | OGame cost | Rating |
|---|---|---|---|---|
| Flak Battery | 1500/0/0 | Rocket Launcher | 2000/0/0 | Scaled |
| Lance Turret | 1200/400/0 | Light Laser | 1500/500/0 | Scaled ×0.8 |
| Heavy Lance | 5000/2000/0 | Heavy Laser | 6000/2000/0 | Scaled |
| Armoured Bunker | 4000/5000/0, high shields | Ion Cannon | 5000/3000/0, high shields | Same shape |
| Rail Battery | 16000/12000/1500 | Gauss Cannon | 20000/15000/2000 | Scaled ×0.8 |
| Plasma Battery | 40000/40000/20000 | Plasma Turret | 50000/50000/30000 | Scaled ×0.8; name close |
| Planetary Shield / Heavy Planetary Shield | 8000/16000, 40000/80000; one per planet | Small / Large Shield Dome | 10000/10000, 50000/50000; one per planet | Same shape |

## Combat, raids, travel, map, trade

| Rule | Slow Matter | OGame | Rating |
|---|---|---|---|
| Rounds | 6 | 6 | **Identical** |
| Resolution | heat model: stacks deal heat, cooling absorbs, spread 0.9 to 1.1, class bonuses | per unit random targets, shields absorb, 1% rule, explosion chance below 70% hull, rapid fire | Own |
| Debris | 30% of metal and crystal of destroyed ships (Standard; 40% Calm); defences none | 30% of ships; defences none (classic) | **Identical** at Standard |
| Raid loot | 50% | 50% | **Identical** |
| Defence rebuild | up to 85% | 70% | Same shape |
| Distance | same system 20 + 5 per slot; other system 200 + 95 per system | 1000 + 5 per slot; 2700 + 95 per system | per-slot and per-system **Identical**, bases own |
| Flight time | 900 + 3600 × sqrt(distance / (speed × throttle)) | 10 + 3500 / throttle × sqrt(10 × distance / speed) | Same shape |
| Fuel | own divisor (400) | consumption × distance / 35000 × (throttle + 1)² | Same shape |
| Fleet slots | 3 + research | 1 + Computer Technology | Same shape |
| Map | 40 systems, 9 slots, 5 regions; sun and cold factors by slot; fields by slot | 9 galaxies × 499 systems × 15 positions; temperature and fields by position | Genre |
| Value weights | metal 1, crystal 1.5, fuel 3 | merchant ratio 3 : 2 : 1 | **Identical** ratio |

## Recommendations

In order of weight. Each changes how the game plays and needs testing: see the backlog entry
"Own economy curves (needs testing)".

1. **The three combat research items:** new costs and effects, for example one combined research
   line per stat with an own curve, or effects that are not +10% per level.
2. **Ships:**
   - a roster that does not map one-to-one: fewer combat classes, roles set by the setting;
   - own costs from own targets; own cargo capacities;
   - rename Cruiser and Battleship;
   - drop the `(metal + crystal) / 10` hull rule.
3. **Economy:**
   - a production curve of its own instead of `c × L × 1.1^L`;
   - own base costs and growth for every building;
   - shipyard, lab and nanite values recalculated from own targets.
4. **Defences:** own costs; rename Plasma Battery.
5. **Rules with OGame's constants:**
   - debris share other than 30%;
   - raid loot other than 50%;
   - travel constants other than 5 and 95;
   - value weights other than 3 : 2 : 1;
   - build-time and fuel formulas of an own shape.
6. **Keep a record:** `docs/DESIGN_ORIGINS.md` with each new formula and table, the target it was
   set from, and the date.
7. **Verify** the OGame values in this document, then have the result reviewed by a lawyer before
   a paid or public release.

Not to change: the setting, story, names, Houses, charter and debt, takeovers and wars, exports,
events, investigation, Kit, art and UI. They are Slow Matter's own and carry the game.
