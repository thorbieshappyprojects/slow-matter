# Slow Matter: Story Review

> **Spoiler note:** this document contains the sealed parts of the story (`STORY.md` Part 2, `CAMPAIGN.md`, `STORY_VISUALS.md` Part B). Read it only if you want the whole story now.

Status: written 2026-12-03 for an author audit. It collects the story and the world in one place, says what the code actually does and when, and lists the contradictions and open questions. It decides nothing. Where it suggests something, the text says **Proposal**.

Sources: `docs/STORY.md`, `docs/CAMPAIGN.md`, `docs/STORY_VISUALS.md`, `docs/GAME_DESIGN.md`, `docs/ARCHITECTURE.md`, `docs/QUESTIONS.md`, `packages/content/data/*.json`, `packages/content/locales/en.json`, and `packages/core/src/` (`story.ts`, `letters.ts`, `houses.ts`, `vigil.ts`, `colonies.ts`, `pirates.ts`, `traders.ts`, `finale.ts`, `fleets.ts`, `history.ts`, `views.ts`, `save.ts`), plus the app components that show story text (`ChapterCard.tsx`, `Inbox.tsx`, `AwaySummary.tsx`, `slotLabel.ts`).

Citation style: `file:line` for docs and code. For `en.json` the key name is given instead of a line, because the file is edited often and its line numbers move.

## Contents

1. The universe in brief
2. Factions
3. Technology and pseudo-science
4. How the game works
5. The research tree
6. Timeline of a game
7. Consistency findings
8. Open story questions
9. Glossary

---

## 1. The universe in brief

### 1.1 The premise (public)

- **Slow matter** is any element flipped into a state below absolute zero. In that state light speed is a floor, not a ceiling (`STORY.md:24`, `:59`).
- It made starships possible. It made a few houses rich and in effect immortal.
- **The Seam** is a line of forty star systems where slow matter is found already flipped and stays flipped with no cooling. Nobody can explain this. Keels can be cut straight from the ore, with no foundry (`STORY.md:92`).
- **The player is a founder**: one world, one charter, one debt (`STORY.md:26`).

### 1.2 History (public, `STORY.md:85-93`)

1. **The cold race.** Labs race toward absolute zero. A mistuned pulse flips a sample, which leaves through the wall. That is the first Flip.
2. **The keel era.** Ships are built around slow-metal keels. Star travel drops from centuries to hours. The old settled worlds become the Hearth.
3. **The cast.** Minds are digitised and sent between anchors. Death becomes a matter of backups and money.
4. **The Tenured.** Foundries that flip matter cost more than planets. A few houses own them. Each is a Chair, named for the seat its leader has held for centuries. They license every keel and every anchor.
5. **The Charter Statute.** The Chairs do not settle worlds. They lend: a charter, a kit, and a debt.
6. **The Seam** is found. Chairs, founders, breakers and the Assay follow.
7. **Now.** The player wakes in the Seam.

### 1.3 Geography

| Region | Name | Systems | Who |
|---|---|---|---|
| 1 | The Outcrop | 1 to 8 | Lambda Chair |
| 2 | The Drift | 9 to 16 | Few lights. The previous holder lives here (sealed). |
| 3 | The Gallery | 17 to 24 | Founders' country. The player starts here. |
| 4 | The Dip | 25 to 32 | Colder, emptier |
| 5 | The Face | 33 to 40 | Quench Chair. Beyond: the Unsurveyed. |

Behind system 1 lies the Hearth. Past system 40 lies the Unsurveyed, and (sealed) the Floor, the Vigil's root.

### 1.4 The founder and the charter

- The player wakes in a new body on a small world in the Gallery, holding a charter in their own name that they do not remember signing, and a debt to the Lambda Chair (`STORY.md:142`).
- **The Charter Statute**, three clauses (`STORY.md:144-150`):
  1. The kit is the loan.
  2. The charter world is inviolable. No Chair may seize it.
  3. Holdings must be secured. A holding its founder cannot protect is deemed abandoned, and any Chair may take it.
- Breakers answer to no statute, so they raid the charter world too.

### 1.5 The debt and the return

- The debt is called **the return**. The Lambda Chair's weekly statement gives it a figure: 30 days of the empire's production as value (`CAMPAIGN.md:75-81`, `correspondence.json` `returnDays`).
- It has no effect on play and cannot be paid. There is no "pay the return" command.
- **Sealed truth:** the return is a debt owed to oneself. It is struck at the Registry record (`STORY.md:398`, `:648`).

### 1.6 The anchor and the cast

- A **cast** sends a digitised mind as a pulse, almost instantly (canon rule 6).
- A cast needs an **anchor**, a physical receiving station delivered by ship (rule 7).
- In play: every planet has an Anchor Station. A new colony needs a ship that carries an anchor (today the Colony Ship). A conquered colony "loses its anchor" and goes dark (`STORY.md:287`).
- **Sealed truth:** every anchor in the Seam stands on a keel cut from occupied ore. A mind received through it arrives blank. Every founder in the Seam woke blank (`STORY.md:352`).

### 1.7 Slow matter, heat and cold (canon, `STORY.md:63-73`)

1. Any element can be flipped. Each has its own flip point.
2. **Shallow** (just below zero) behaves like ordinary matter and can sit in a dock. **Deep** crosses the light barrier and cannot go slower than light.
3. Sinking (shallow to deep) costs coolant. Surfacing (deep to shallow) costs energy. Travel between costs nothing.
4. Heavier is slower: more mass, closer to light speed.
5. Every starship is built around a slow-matter **keel**.
6. A mind weighs nothing (cast).
7. A cast needs an anchor.
8. Heat reverts it: uncontrolled heat **thaws** slow matter, which releases its stored energy as coherent light.
9. Weapons are heat. Combat is heating the enemy keel faster than it can cool.
10. (Sealed) **Occupied slow matter keeps itself cold**, by sorting heat like Maxwell's demon, and pays for it in memory (`STORY.md:349-351`).

### 1.8 What came before (sealed)

- **The Absent.** A civilisation that reached the slow state long before humanity. They cast themselves into the ore of the forty systems to wait for a colder universe, where thought is cheaper. The ore is occupied (`STORY.md:348`, `:356-364`).
- Holding still below zero costs memory. Their sums were wrong. They will forget themselves long before the wait ends.
- **Proximity costs.** Records near occupied matter lose entries: clocks, logs, people (`STORY.md:351`). This is why the log skips numbers (`CAMPAIGN.md:246-253`).
- **Every keel was someone.** A thaw ends whoever was in it (`STORY.md:353`).
- **The Vigil** is what the Absent left to keep them undisturbed. It answers mass, not heat (`STORY.md:366-374`).
- **The previous charters.** The player is issue 4 of a pattern taken from the Lambda Chair's own mind (`STORY.md:393-398`):
  - Issue 1: closed day 6, lost to breakers.
  - Issue 2: closed day 9, lost to breakers.
  - Issue 3: worked the charter world for 41 days, **never took a second world**, found the tenth rule in the lab, capped the bore, and was closed for "holding not worked". Now a breaker master in the Drift (`STORY.md:394`, `:400-408`).
- **Ruins.** The "Ruins" trait marks places where the Absent went in: flip works with bores capped from the inside (`STORY.md:410-412`). In play they are found only when colonising a Ruins planet (`colonies.ts:189`, `letter.log.ruins`).

---

## 2. Factions

### 2.1 The founder (the player)

- **Who:** issue 4 of charter {home}. No name (QUESTIONS 62). Wakes blank.
- **Wants (public):** to make the charter "worth something" (`intro.begin.title`). Nothing more is stated. See QUESTIONS 75, 78, 91.
- **Wants (sealed):** to find out what to do with the Seam. The Chair sent itself blank to judge (`STORY.md:397`).
- **How the player learns:** the briefing (four pages), the instruments' log, letters.

### 2.2 The Lambda Chair

- **Who:** the oldest house in the Seam. Holds the Outcrop (region 1) and the player's charter and debt (`STORY.md:170-175`). Named for the lambda point of helium; it held the first helium foundries.
- **Character:** old, exact, patient, passive voice, never shouts. "Would rather be paid than fight."
- **Wants (public):** the return paid; holdings secured.
- **Wants (sealed):** the office wants holders small, numerous and replaceable, because the Vigil answers gathered mass (the Standard). The Chair in person sent itself blank to decide what should be done (`STORY.md:380-381`, `:397`).
- **How it acts in play:**
  - Letters: charter (day 0), statements every 7 days, first colony, first raid survived, conquest notices, conquest stages, reactions to raids on its holdings (`letters.ts`, `houses.ts`, `pirates.ts:535`).
  - Conquest of exposed colonies from the conquest start day (day 14 at Standard), in parallel with Quench (`houses.ts:220-276`).
  - Five holdings, levels 1, 3, 5, 7, 9: Tally, Proof, Seal, Standard, Registry (`houses.json`). Each holds a record.
  - After Seal: Lambda tribute costs half (`houses.ts:335-341`). After Registry: no more Lambda conquests (`houses.ts:230`).
- **How the player learns:** briefing pages 1, 2, 4; the charter letter; statements.

### 2.3 The Quench Chair

- **Who:** a younger house, holds the Face (region 5). Its founder survived a quench that destroyed a rival's foundry and bought the ruins (`STORY.md:177-182`).
- **Character:** quick, acquisitive, friendly, short sentences. Makes offers and thanks you after.
- **Wants (public):** every world the founder cannot hold.
- **Wants (sealed):** it knows the ore is occupied and rejects the limit. It buys every keel in the Seam, breakers' too, and hoards them at Forge for one sailing to the Hearth (`STORY.md:382`).
- **How it acts in play:** the same conquest rules as Lambda. Five holdings, levels 2, 4, 6, 8, 10: Scale, Brine, Temper, Anneal, Forge. Letters: `quenchHello` (day 6 or second colony), `reviewsAhead` (a week before conquest start), conquest stages, raid reactions, `quenchWeather`, commitment, epilogues.
- **How the player learns:** briefing page 2 names it; `quenchHello` introduces it.

### 2.4 The breakers (pirates)

- **Who:** crews with no charter. Many are founders who lost their holdings. They thaw ships and strip the wrecks for keels (`STORY.md:223-228`).
- **Sealed:** they are closed founders, and they sell keels to the only buyer, Quench (`STORY.md:384`, Scale record).
- **Wants:** stock and keels. They never write (the previous holder is the one exception).
- **How they act in play:**
  - Raids on any planet, the charter world included, once its unprotected stock passes a share of its storage (25% at Standard). Warning 12 hours at Standard. They turn back if the stock is gone or the guns outgrow them (`GAME_DESIGN.md` 11.1, `pirates.json`).
  - Two yards per region, on empty slots. A yard's tier rises by one per region away from home. A broken yard returns after 5 days, one tier higher (`GAME_DESIGN.md:448`).
- **How the player learns:** briefing page 2; `firstYard`, `breakers`, `raidRepelled`, `raidLost`, `yardBroken`, `yardReturned` log beats.

### 2.5 The Assay (traders)

- **Who:** one neutral body. It began in the Hearth as the office that weighs and certifies cargo. In the Seam it is the only market (`STORY.md:213-221`).
- **Wants:** its fee, from everyone.
- **Sealed:** it knows weights in the Seam never close and rotates its crews out before they forget too much (`STORY.md:383`).
- **How it acts in play:** exchange with a fee (15% at Standard); convoys every 15 to 21 hours with three offers (swap, ship batch, bonded escort); consignments (delivery contracts); a seal struck if a convoy is raided. Story letters: `assayFirst`, `carriedNote`, `convoyLost`, `commitmentAssay`, `registryAssay`, epilogues.
- **How the player learns:** briefing page 2; `assayFirst` on the first exchange or convoy.

### 2.6 The Vigil and the stills (sealed)

- **What:** what the Absent left to keep them undisturbed. No army, no voice. One instruction (`STORY.md:366-374`).
- **Acts on:** mass. A planet whose stationed ships are worth more than the Still Line can be struck. Defences do not count when it chooses, but do fight (`CAMPAIGN.md:125-144`).
- **Bodies:** stills. Lesser Still, Still, Great Still (`vigil.json`). They come without a trail and draw a keel down instead of thawing it. No flash, no debris, no loot.
- **Warning:** a falling thermal floor (`letter.log.floorDropping`).
- **How the player learns:** in order: clock drift and log gaps (day 2 and 3), `stability` (day 9), `coldContact` (a missing hour), `emptyYard`, `convoyLost`, `floorDropping`, `stillSeen`, then the Standard record names it.

### 2.7 Others

- **The previous holder** (sealed): issue 3, the founder's own pattern, now a breaker master in the Drift. Writes on paper, carried by the Assay. Three notes plus the notebook and one line per ending.
- **The Lambda Chair in person** (sealed): writes once in the Registry note and once in each epilogue, in the first person, with no letterhead (`letter.from.chair`).
- **The Lambda office** (sealed) is distinct from the Chair in person: the office applies the Standard and does not know what the founder is.
- **Field crews:** fleet commanders and station watches who write field dispatches (`STORY.md:249`). They are unnamed.
- **The Hearth:** offstage. Named in history and in the endings.

---

## 3. Technology and pseudo-science

Each item: what it is in-world, and whether it links back to slow matter.

| Thing | In-world meaning | Link to slow matter |
|---|---|---|
| Slow matter | Any element flipped below 0 K. Light speed is a floor. | Core |
| The Flip / flip point | The event, and the conditions per element | Core |
| Shallow / deep | At rest / in faster-than-light flight | Core (canon rule 2) |
| Sink / surface | Depart (costs coolant) / arrive (costs energy) | Core (rule 3) |
| Keel | The slow-matter spine of every ship. Cut from Seam ore. | Core. Not in the costs (finding 7.3.1). |
| Thaw | Uncontrolled heat reverts slow matter, with a pale flash | Core (rule 8) |
| Cast / anchor | Mind sent as a pulse; the station that receives it | Core (rules 6, 7). Sealed: anchors stand on Seam keels. |
| Foundry | A plant that flips matter. Owned by the Chairs. | Core. Not in the game (later tier, `GAME_DESIGN.md:622`). |
| Heat combat | Heat output, cooling, heat capacity per unit (`GAME_DESIGN.md` 9) | Yes (rule 9) |
| Fuel | "Coolant and braking energy for fleets" (`GAME_DESIGN.md:52`, `building.fuelRefinery.description`) | Yes: sinking costs coolant, surfacing costs energy |
| Fuel Refinery | Refines coolant. Better on cold worlds. | Yes, weakly |
| Metal, crystal | Ordinary mined resources | None |
| Solar Array | Energy from the star | None |
| Fusion Plant | Energy; burns fuel | None stated. See below. |
| Energy | A capacity that runs mines and refineries | None |
| Depots, Fuel Tank | Storage | None |
| Cold Vault | Protects some stock from raids | Name only. "Cold" suggests slow matter, but it stores ordinary goods. |
| Drives: Shallow, Deep, Abyssal | Three ship drive families with their own speed research | Contradicts canon (finding 7.3.2) |
| Sensors, Sensor Array | Probe depth; earlier raid warning ("surfacing fleets") | Weak: the array detects surfacing trails |
| Thermal Sink, Cold Screen, Deep Screen | Defences that soak heat or cool a planet | Yes (heat combat). "Deep" collides with the canon word deep. |
| Flak, Lance, Rail, Plasma batteries | Weapons | Flak and rail are kinetic names in a world where weapons are heat |
| Nanoforge | Halves build times | None |
| Terraformer | Adds building fields | None |
| Salvage Yard, Salvager | Debris recovery | Yes in principle (keels are the prize), not in mechanics |
| Garrison Ship | Occupies a planet | None |
| Stills | Vigil bodies; their heat output is labelled "draw" | Core (sealed) |
| The Still Line | The gathered value that draws a strike | Core (sealed) |

### 3.1 Energy sources

- **Solar** is ordinary. **Fusion** burns fuel. The fiction never says what fuel is beyond "coolant and braking energy".
- The Lambda Chair is named for helium's lambda point and "held the first helium foundries" (`STORY.md:172`). Helium is a real coolant and (helium-3) a fusion fuel.
- **Proposal A (light link):** say in-world that fuel is a light cryogen (hydrogen and helium isotopes). It cools a keel to sink, brakes it to surface, and can be burned in a Fusion Plant. Fusion then competes with fleets for the same stock, which is already true in the rules.
- **Proposal B (strong link):** a late energy building that thaws slow matter under control and catches the coherent light (canon rule 8). In the sealed story every thaw ends an occupant, so this plant would be powered by the Absent. That is a strong dark payoff at Proof, but it touches sealed canon and needs an author decision. Candidate names: Thaw Plant, Light Well.
- **Proposal for QUESTIONS 81 (energy storage):** a population inversion stores energy (every laser runs on one, `STORY.md:49`). An "Inversion Bank" fits the real-physics list. It would not need slow matter.

### 3.2 Storage and "Cold Vault"

- The Cold Vault protects `4,000 x 1.6^L` of each resource from raids (`GAME_DESIGN.md:160`). Its description: "Holds stock out of reach of raiders."
- The name has no in-world reason. "Cold" in this world means slow matter or the thermal floor.
- "Deep store" would collide with "deep" (faster-than-light state, canon rule 2) and with Deep Screen and Deep Drive.
- **Proposal, candidates:** Strongroom; Bonded Store (a real customs term; it fits the Assay, who already has "bonded escorts", and implies the goods are sealed under a neutral's weight); Sealed Store (collides with the Seal record); Cache (fits breakers' world, less formal).

---

## 4. How the game works

### 4.1 Resources

- Metal, crystal, fuel (stored); energy (a capacity, not stored). Start stock 2,500 / 1,500 / 500, "the kit" (`economy.json`).
- **Value** compares everything: metal 1, crystal 1.5, fuel 3. Never shown as a currency.
- Planets: 9 slots per system. Hot slots favour solar, cold slots favour fuel. Traits: Ore-rich, Crystalline, Cryogenic, Dense, Barren, Ruins (`planets.json`).

### 4.2 Buildings (`buildings.json`)

- Economy: Metal Mine, Crystal Mine, Fuel Refinery, Solar Array, Fusion Plant (Refinery 5, Energy Systems 3), Metal Depot, Crystal Depot, Fuel Tank, Cold Vault (Metal Depot 2).
- Industry: Assembly Works, Shipyard (Assembly Works 2), Research Lab, Nanoforge (Assembly Works 10, Energy Systems 8).
- Colony: Anchor Station (level 1 on every planet; +1 queue slot per level; max 5), Sensor Array (Sensors 3), Trade Port, Salvage Yard (Shipyard 4), Terraformer (Energy Systems 6).
- The homeworld starts with Anchor Station 1 only. Buildings cannot be demolished.

### 4.3 Research

- One research at a time for the empire, queue of 3. The planet that queues it pays. Full tree in section 5.

### 4.4 Ships (`ships.json`)

| Ship | Class | Drive | Needs |
|---|---|---|---|
| Interceptor | Light | Shallow | Shipyard 1, Shallow Drive 1 |
| Probe | Light | Shallow | Shipyard 2, Shallow Drive 2, Sensors 2 |
| Courier | Light | Shallow | Shipyard 2, Shallow Drive 2 |
| Freighter | Medium | Shallow | Shipyard 3, Shallow Drive 3 |
| Striker | Medium | Deep | Shipyard 3, Deep Drive 2, Hull Capacity 2 |
| Colony Ship | Medium | Deep | Shipyard 4, Deep Drive 2, Anchor Network 1 |
| Salvager | Medium | Shallow | Shipyard 4, Shallow Drive 4, Salvage Techniques 1 |
| Cruiser | Medium | Deep | Shipyard 5, Deep Drive 4, Heat Projection 2 |
| Garrison Ship | Heavy | Deep | Shipyard 6, Deep Drive 4, Hull Capacity 4 |
| Battleship | Heavy | Abyssal | Shipyard 7, Abyssal Drive 2 |
| Lancer | Medium | Abyssal | Shipyard 8, Abyssal Drive 4, Heat Projection 6 |
| Siege Ship | Heavy | Deep | Shipyard 8, Deep Drive 6, Heat Projection 5 |
| Dreadnought | Heavy | Abyssal | Shipyard 9, Abyssal Drive 5, Hull Capacity 6 |
| Flagship | Capital | Abyssal | Shipyard 12, Nanoforge 1, Abyssal Drive 7 |

### 4.5 Defences (`defences.json`)

Flak Battery (Shipyard 1), Lance Turret (Shipyard 2, Energy Systems 2), Heavy Lance (Shipyard 4, Heat Projection 3), Thermal Sink (Shipyard 4, Cooling 2), Rail Battery (Shipyard 6, Heat Projection 4, Hull 3), Plasma Battery (Shipyard 8, Heat Projection 8), Cold Screen (Shipyard 2, Cooling 2, one per planet), Deep Screen (Shipyard 6, Cooling 6, one per planet).

- **Shipyard level 1 builds no ship.** The only unit open at Shipyard 1 with no research is the Flak Battery. The Interceptor needs Shallow Drive 1, which needs Energy Systems 1 (`ships.json`, `research.json`).

### 4.6 Missions (`GAME_DESIGN.md` 10)

Transport, Station, Probe, Colonise, Raid, Occupy, Salvage, Deliver. Plus trade routes. Fuel for the round trip is paid at departure.

### 4.7 Combat

- Up to 6 rounds. Each side's heat is split over enemy stacks by heat capacity. Cooling is shed each round. A unit is lost when its accumulated heat passes its capacity (`GAME_DESIGN.md` 9).
- Outcomes: attacker wins, defender wins, draw. Each report has a verdict (flawless to crushed).
- A fleet lost to the last ship sends no report; the player must probe (QUESTIONS 86).
- 30% of destroyed ships' metal and crystal becomes debris (Standard). Defences leave none. Stills leave none.

### 4.8 Colonies, exposure, occupation

- Colony limit = Anchor Network level. A Colony Ship is consumed on landing; 25% of its cost becomes first stock.
- **Exposure:** a colony is exposed after 72 hours below its conquest threshold (half a day of its own production at Standard). The homeworld is never exposed.
- **Conquest:** from the conquest start day, each Chair checks every 12 hours. Stages: scouts (0), ultimatum (0.25 W, tribute available), fleet launched (0.5 W, tribute doubled), arrival (W). W = 48 hours at Standard (`houses.json`, `houses.ts:220-276`, `:320-379`).
- **Tribute** is paid from the colony's own stock: one day of that colony's production per resource (Standard). It buys 5 days of safety from that Chair. It is never a standing payment.
- **Occupation:** on a lost defence the colony is occupied; everything on it is lost but the buildings. An Occupy mission with a Garrison Ship retakes it.
- **House holdings** can be raided (loot, record on first win) or occupied (the planet joins the player, mines at `10 + 2 x level`).

### 4.9 Trade

Exchange with moving rates; convoys (swap, ship batch, bonded escort); consignments; raiding a convoy doubles fees for 5 days and stops convoys for 3 (`traders.json`).

### 4.10 The clock

- Real time. Builds, research, flights and warnings take real hours.
- Game speed at creation: x0.5 to x4 (production and build times; warnings stay real hours).
- A hidden clock rate per device: x1 to x100 (`settings.json` `clockRates`, `ARCHITECTURE.md:101`).
- Pause is a freeze. The header shows the day of the charter.

### 4.11 The away summary, the inbox, letters and reports

- **Reports** are system records: build complete, battle, probe report, convoy, and so on.
- **Dispatches** are urgent reports (battles, raid warnings, conquest stages, changes of hand) shown as a pop-up to acknowledge (`ARCHITECTURE.md:173`).
- **Letters** are inbox items of kind `letter`. Senders: `log` (the instruments), `lambda`, `quench`, `assay`, `note` (carried note), `field` (field dispatch as a story beat), `record`, `chair` (`en.json` `letter.from.*`).
- **Inbox filters:** All, Combat, Fleet, Build, Trade, Correspondence, Open items, Terms, Records. **Every letter, including the instruments' story beats, is under Correspondence only. The "All" filter excludes them** (`Inbox.tsx:148-151`).
- **The away summary** groups reports by planet and shows letters only as a count: "{count} new letters in Correspondence" (`AwaySummary.tsx:120`, `away.letters`).
- **Open items** (ten questions), **Terms** (filled as beats use them), **Records** (story documents) are inbox lists.
- **Chapter cards:** full-screen, shown the next time the app is opened or comes to the foreground after an act begins (`ChapterCard.tsx:24-43`).

---

## 5. The research tree

### 5.1 Tree

Legend: **[S]** has a story link today. **[no link]** has none. **[drive]** is part of the drive line.

```
Research Lab 1
├── Energy Systems [no link]                   Lab 1
│     +3% fusion, +1% solar per level. Opens: Lance Turret (2), Fusion Plant (3, Refinery 5),
│     Terraformer (6), Nanoforge (8, Assembly Works 10)
│   ├── Shallow Drive [drive]                  Lab 1, ES 1
│   │     +10% speed, shallow ships. Opens: Interceptor (1), Courier (2), Probe (2 + Sensors 2),
│   │     Freighter (3), Salvager (4 + Salvage Techniques 1)
│   ├── Deep Drive [drive]                     Lab 2, ES 1
│   │     +20% speed, deep ships. Opens: Striker (2 + Hull 2), Colony Ship (2 + Anchor Network 1),
│   │     Cruiser (4 + Heat Projection 2), Garrison Ship (4 + Hull 4), Siege Ship (6 + HP 5).
│   │     Gate for Anchor Network (2)
│   ├── Extraction [no link]                   Lab 5, ES 4      +2% production per level
│   ├── Cryogenics [S weak: coolant]           Lab 5, ES 3      -3% fleet fuel per level, max -45%
│   └── Cooling Systems [S: heat combat]       Lab 6, ES 3      +10% cooling. Opens Thermal Sink (2),
│         │                                                     Cold Screen (2), Deep Screen (6)
│         └── Abyssal Drive [drive]            Lab 7, ES 5, Cooling 5
│               +30% speed, abyssal ships. Opens: Battleship (2), Lancer (4 + HP 6),
│               Dreadnought (5 + Hull 6), Flagship (7 + Nanoforge 1)
├── Logistics [no link]                        Lab 1            fleet slots = 3 + L
├── Hull Capacity [S: heat combat]             Lab 2            +10% heat capacity. Opens Striker (2),
│   │                                                           Rail Battery (3), Garrison (4), Dreadnought (6)
│   └── Fortification [no link]                Lab 4, Hull 2    +5% defence heat capacity, +2 rebuild points
├── Sensors [S weak: surfacing trails]         Lab 3            probe depth. Opens Probe (2), Sensor Array (3)
│   ├── Anchor Network [S: anchors]            Lab 3, Sensors 2, Deep Drive 2    colonies = L, max 8
│   └── Research Network [no link]             Lab 10, Sensors 6                 +1 lab per level, max 8
├── Cargo Engineering [no link]                Lab 3            +5% cargo per level
├── Heat Projection [S: weapons are heat]      Lab 4            +10% heat output. Opens Cruiser (2),
│                                                               Heavy Lance (3), Rail (4), Siege (5),
│                                                               Lancer (6), Plasma Battery (8)
└── Salvage Techniques [S weak: keels in wrecks]  Lab 4         +5% debris, opens Salvager
```

### 5.2 Notes on the tree

- 16 research fields. **No field links to slow matter itself.** The only field with a clear story link is Anchor Network (renamed from Anchor Theory, QUESTIONS 88). Heat Projection, Cooling Systems and Hull Capacity link to heat combat, which is slow-matter physics only through canon rule 9.
- **[no link]:** Energy Systems, Logistics, Cargo Engineering, Extraction, Fortification, Research Network. Weak: Sensors, Cryogenics, Salvage Techniques.
- **The drive line** (Shallow, Deep, Abyssal) contradicts canon (finding 7.3.2) and the ship-drive pairing does not follow class or mass (finding 7.3.3).
- **Anchor Network needs Deep Drive 2.** There is no in-world reason why receiving more casts needs a faster drive. It does tie colonising to the Colony Ship's drive, which is a gameplay reason.
- **The story touches research once:** the first research completed sends `firstResearch` ("Forty-one days of earlier work are on file under the closed charter. Access withheld"). The Proof record later credits 41 hours of research time (`story.ts:274-275`). Nothing else in the tree refers to the withheld work.

### 5.3 Proposal: a simpler tree with story links

For decision. Nothing below is canon.

**Drives: one line, by depth and mass.**

- Replace Shallow, Deep and Abyssal Drive with two fields:
  - **Sinking** (or Depth): speed for every ship. In canon, deeper is faster and heavier is slower (rules 2 and 4). One speed research fits that.
  - **Keel Cutting**: which keel sizes the yard can cut from Seam ore: light, medium, heavy, capital. It gates ship classes, which is what the drive levels do today. It ties every warship to the Seam's ore, and in the sealed story every keel is an occupant. This field would carry the story's weight.
- Cryogenics could become **Coolant Handling** (cheaper sinking). Speed and fuel then have one field each.
- Anchor Network would then need Sensors 2 and Keel Cutting 2 (the anchor rides a medium keel).

**A slow-matter spine.**

- **Flip Studies** (or Slow-State Physics) as a root field after Energy Systems. Its levels open the heat-combat fields. Its description refers to the 41 withheld days. The Proof credit could be paid into it.
- Levels of Flip Studies could unlock short log lines (the instruments' notes on the ore), one per level, as a soft story channel that rewards research.

**Renames for a link (each optional):**

| Today | Proposal | Link |
|---|---|---|
| Energy Systems | Inversion (or Population Inversion) | Real physics in `STORY.md:48-49`; also the energy-storage building |
| Hull Capacity | Thermal Mass | Heat combat |
| Sensors | Thermal Survey | The instruments read the thermal floor; prepares act 5 |
| Logistics | Standing Orders | Orders are small records (sealed: the Seam takes a little of each) |
| Salvage Techniques | Keel Recovery | Why breakers raid; why debris is worth having |
| Research Network | Lab Link (via anchors) | Casts carry data between labs |
| Extraction, Cargo Engineering, Fortification | keep | Plain craft words are fine; "Nobody finds it magical" (`STORY.md:35`) |

Result: 14 fields instead of 16, one speed line instead of three, and at least seven fields with a stated link.

---

## 6. Timeline of a game

Days are game days at Standard. Conquest start (C) is day 14 at Standard, 21 Calm, 10 Hard, 7 Brutal (`settings.json`). "Spaced" means a day beat is held until 2 hours after the last spaced beat (`story.ts:111-124`). "Action" beats arrive at once. Letters from the Chairs and the Assay that are not story beats go through `sendLetter`, which **drops** the letter if the same sender wrote in the last 3 days (`letters.ts:33-46`).

### 6.1 Act 1: One World (day 0)

| When (code) | What | Player sees |
|---|---|---|
| New game | "Sign the charter" button (`newGame.start`), then the briefing, 4 pages | Item 1 opens. The map flashes first (QUESTIONS 74). |
| t = 0 | Lambda `charter` letter (`letters.ts:110-116`, `sendOnce`) | "Charter {coords} is recorded..." |
| Day 0 | Chapter card 1 | "One charter. One world. One debt." |
| First building completes on the homeworld (`commands.ts:236-237`) | `firstBuild` (log) | Older bore beside the site, capped. Item 2 opens. |
| Each homeworld build, once fields used ≥ 60% (`commands.ts:238-240`) | `fieldsTight` | "more than half its ground is built over" |
| First research completes (`research.ts:142`) | `firstResearch` | 41 days of earlier work, withheld. Item 3 opens. |
| First ship built (`shipyard.ts:144`) | `firstShip` | What a keel is. Term: keel. |
| First exchange (`traders.ts:272`) or first convoy (`traders.ts:407`) | `assayFirst` | Term: the Assay. |
| Day 2, spaced | `clockDrift` | 0.4 s a day. Item 4 opens. |
| Day 3, spaced | `logGap` | Entry numbers skip. Log skips continue at 1 in 20 from day 3. |
| First probe that surveys a new system (`fleets.ts:660-662`) | `firstSurvey` | Ore holds its state with no cooling. Item 5 opens. Term: slow matter. |
| Same survey finds a yard (`fleets.ts:664-671`) | `firstYard` | Explains breakers and yard tiers. |
| First probe report on a yard (`fleets.ts:677-678`) or first raid warning (`pirates.ts:316`) | `breakers` | A keel with a closed registration. |
| Day 3 (Standard) onward | Breaker raids possible | Raid warning dispatch, 12 h ahead |
| C - 7 = day 7 (Standard) | Quench `reviewsAhead` (`history.ts:49-52`, hourly sample) | "In a week the third clause..." |

### 6.2 Act 2: No Friends

Gate: a colony exists, or `firstColony` was sent (`story.ts:184`). Typically day 4 to 7.

| When (code) | What | Player sees |
|---|---|---|
| First colony founded (`colonies.ts:185-189`) | Lambda `firstColony` letter (`sendOnce`, droppable); log `firstColony` | "A second world. The Chair observes..." and "Anchor raised... Only one of them is protected by statute." |
| Next app open after act 2 begins | Chapter card 2 | "A second world is a second thing to lose." |
| First colony on a Ruins planet | `ruins` (log) + a resource find (0.5 days of empire production) | "Old works under the site... Capped from the inside." |
| Day 6, or a second colony (`story.ts:220-222`) | `quenchHello` | Quench introduces itself. Item 7 opens. Term: Chair. |
| Day 7 (`letters.ts:118-151`) | Lambda `statement1` (droppable) | Return figure. Item 6 opens even if the letter was dropped. |
| First raid beaten off | Lambda `raidSurvived` (droppable) + log `raidRepelled` | |
| First raid that takes stock | `raidLost` | Mentions the Cold Vault |
| First fleet lost with no survivors | `fleetLost` | "A probe first, next time." |
| First salvage (`fleets.ts:727`) | `derelict` | A struck charter plate. Term: closed. |
| First yard broken (`fleets.ts:610-614`) | `yardBroken`; starts the carried-note clock | Keel with this world's closed charter |
| First broken yard returns in a surveyed system (`pirates.ts:74`) | `yardReturned` | "It raises the price." |
| Day 9, spaced | `stability` | Coordinates in the Drift |
| C - 3 = day 11 | Lambda `reviewsAhead` (`sendOnce`, droppable) | "Reviews of your holdings begin in three days." |
| From C - 3 | Lambda `exposed` letter when a colony first drops below its threshold (`houses.ts:173-182`, droppable) | |
| Day 14 | Lambda `statement2` (droppable) | |

### 6.3 Act 3: Holdings

Gate: `carriedNote` sent, or day 12 (`story.ts:185-188`, `act3FallbackDay`). Without a broken yard, act 3 begins on day 12 with no note.

| When (code) | What | Player sees |
|---|---|---|
| ≥ 24 h after the first broken yard and ≥ day 8 (`story.ts:311-357`) | `carriedNote` (Assay), `carriedNoteText` (note), `handwriting` (log), at once; a meeting consignment in the Drift, no expiry | The previous holder's note |
| Next app open | Chapter card 3 | "Somebody held this before you." |
| Meeting consignment delivered (`traders.ts:671`, `story.ts:360-369`) | `meeting` dispatch; notebook, first third; Gallery breakers -25% for 5 days | Item 2 closes |
| First won battle at Tally | Tally record | Item 2 closes if open; Lambda holdings appear on the map; statements add "Of which reissue fees: 3." |
| First won battle at Proof | Proof record; 41 h research credit | Items 3, 5 close; item 10 opens. "The Absent" first appears. |
| Next raid mission that arrives after Proof (`fleets.ts:690`) | `afterProof` | Fixed text: "Three hulls thawed. Keels recoverable: two." |
| First fleet home after C - 2 = day 12 (`fleets.ts:774-775`) | `coldContact` (field) | A missing hour |

### 6.4 Act 4: Collected

Gate: day C (`story.ts:190`).

| When (code) | What | Player sees |
|---|---|---|
| Day C, first house check (`houses.ts:220-235`) | `conquestBegins` per Chair (`sendOnce`, droppable) | Lambda: "The Chair will begin its reviews." Quench: "We see you have been busy. So have we." |
| Next app open | Chapter card 4 | "An exposed holding is not attacked. It is collected." |
| Every 12 h per Chair | Conquest of the most exposed colony (72 h below threshold) | Scouts, ultimatum, launch letters (all droppable) plus reports and dispatches |
| C + 3 = day 17 (`vigil.ts:269-299`) | A surveyed yard emptied for 5 days; `emptyYard` | Item 8 opens. Skipped silently if no surveyed yard stands. |
| C + 5 = day 19 | Next convoy lost, convoys pause 3 days; `convoyLost`, then `quenchWeather` (spaced) | Item 9 opens |
| Every 3 days after | Alternating yard and convoy events | |
| Day 21 | Lambda `statement3` (droppable) | "...closed at a similar stage." |
| First won battle at Seal | Seal record; Lambda tribute halved | Items 4, 7 close |
| First won battles at Scale, Brine | Scale (Quench holdings on map; item 9 opens), Brine (story only) | |

### 6.5 Act 5: The Standard

Gate: the first Vigil strike is launched, or day C + 7 + 2 = 23 without one (`story.ts:191-197`).

| When (code) | What | Player sees |
|---|---|---|
| From C + 7 = day 21, every 12 h | Vigil check: strike the planet with the most gathered ship value above the Still Line | |
| First strike launched (`pirates.ts:296-303`) | `floorDropping`, warning ≥ 10 h | "Thermal floor dropping..." Term: thermal floor |
| Next app open | Chapter card 5 | "It does not answer heat." |
| First strike battle (`vigil.ts:257-261`) | `stillSeen`; `secondNote` 12 h later | Term: still |
| First won battle at Standard | Standard record; the Still Line becomes visible | Item 8 closes |
| Day 28 | Lambda `statement4` (droppable) | "...against concentration." |
| First won battles at Temper, Anneal | Temper (forecast works against stills), Anneal (story) | |

### 6.6 Act 6: The Commitment

Gate: Tally, Proof, Seal and Standard held, and day ≥ C + 10 = 24 (`story.ts:198-203`).

| When (code) | What | Player sees |
|---|---|---|
| Act 6 begins (`finale.ts:138-141`) | `commitmentQuench`, `commitmentLambda`, `commitmentAssay`, `commitmentLog`; step 1 | Card 6: "Forge sails when it is full." |
| Every 24 h, up to step 5 (`finale.ts:109-120`) | `rising1` to `rising5`; seats lose strength; Still Line falls; no new conquests | |
| First won battle at Registry | Registry record; `registryAssay`, `registryLog`, notebook second part; return struck; no more Lambda conquests | Items 1, 6, 10 close |
| Forge occupied | `forge` | Item 9 closes |
| Registry record and Forge held | `beforeChoice` note; the choice screen | Cap it / Raise the anchors / Sail it |
| Operation completed | Five epilogue letters; card 7 "The Books"; sandbox rules | |

### 6.7 Design against code

| Item | Design | Code |
|---|---|---|
| Story beats spacing | Story beats exempt from the 3-day letter limit (`STORY.md:235`) | True for beats. Statements and conquest letters are not beats and can be dropped (`letters.ts:40-46`). |
| `charterRecorded` | A beat (`STORY.md:471`) | A plain letter `charter` (`letters.ts:112`) |
| `statement1` to `4` | Beats with own text (`STORY.md:480`, `:496`, `:521`, `:535`) | Plain letters; droppable |
| `firstColony` | "L, I" | Lambda letter droppable; log beat always |
| `derelict` | First salvage or first Derelict hull event | First salvage only. Random events (`GAME_DESIGN.md` 11.4) are not built (QUESTIONS 27). |
| `conquestAhead` | Quench a week before, Lambda three days before | Same, as `reviewsAhead` |
| `coldContact` | Listed in act 4 | Fires from C - 2, so in act 3 |
| `afterProof` | "Next battle report after Proof" | Next raid mission arrival, any outcome, fixed text |
| `emptyYard` | First yard emptied at C + 3 | Skipped if no surveyed yard stands; item 8 then waits |
| Briefing page 1 | Must say in two sentences what slow matter is (`STORY.md:465`) | `intro.wake.*` does not mention slow matter |
| `breakers` beat | "No charter, no statute. They want the stock and the keels." | `letter.log.breakers` reveals a closed charter keel, the act 2 turn, early |
| `fieldsTight` | Charter world more than 60% built; "Ground in use: 61%" | Threshold 60%; text says "more than half" |
| Chapter cards | At the next open after the act begins | Same (`ChapterCard.tsx:24-43`) |

---

## 7. Consistency findings

### 7.1 Delivery: why the story may not show up (QUESTIONS 99)

1. **Story letters are hidden from the default inbox view.** All letters, the instruments' story beats included, are filtered out of "All" and shown only under Correspondence (`Inbox.tsx:148-151`). The away summary gives only a count (`AwaySummary.tsx:120`). A player who reads "All" and the away summary never sees the story.
2. **Key Chair letters can be silently dropped.** `sendLetter` refuses a letter if the same sender wrote in the last 3 days (`letters.ts:40-46`). Statements, the first-colony letter, `reviewsAhead`, `conquestBegins`, `exposed`, every conquest stage letter and every raid reaction use it. Concrete collisions:
   - Standard: Lambda `reviewsAhead` on day 11; `statement2` and Lambda `conquestBegins` both on day 14. Only one of the day 14 letters can pass.
   - First colony between day 4 and day 7: the Lambda `firstColony` letter blocks `statement1` on day 7. Statement 1 carries "No return has been discharged from a charter world alone", the main reason to expand. Item 6 still opens (`letters.ts:147-150`).
   - Hard: Lambda `reviewsAhead` on day 7 collides with `statement1` on day 7.
   - Brutal: `conquestBegins` on day 7 collides with `statement1`.
   - Any Lambda conquest letter blocks the next statement for 3 days.
   - `sendOnce` marks the occasion as used even when the letter is dropped, so it never comes back (`letters.ts:73-75`).
3. **Chapter cards arrive late by design.** A card shows at the next open or foreground after its act begins (`ChapterCard.tsx:24-43`). In a long session, the card can follow the event by hours (QUESTIONS 90).
4. **Migrated saves.** The save migration that added the story layer marks earlier cards as seen and leaves the current act's card unseen (`save.ts:225`). A save that was already in act 2 when it was migrated showed card 2 on the next open, long after its colonies.

### 7.2 The text the playtester saw on reopening

- **"A second world is a second thing to lose."** is the line of chapter card 2, act "No Friends" (`en.json` `chapter.2.line`, `CAMPAIGN.md:52`).
- **Trigger:** act 2 begins when the first colony exists (`story.ts:184`). The card shows the next time the app opens or returns to the foreground (`ChapterCard.tsx:30-43`).
- **Why it came without context:** it is not a Chair letter and has no sender. It is a full-screen card with only "Chapter II, No Friends" and that line. Given the playtester's report (long after the second colony), the likely cause is finding 7.1.4 (migration) or the card waiting for an app reopen.

### 7.3 World and mechanics

1. **The keel is not in the mechanics.** Canon: every ship is built around a keel, it is "part of every ship's cost" and the most valuable part of a wreck (`STORY.md:69`, `:283`). In data, ships cost metal, crystal and fuel only; debris is metal and crystal (`GAME_DESIGN.md:321`). Breakers are said to raid for keels (`STORY.md:226`), but they choose targets by unprotected stock and never by ships (`pirates.json`, `GAME_DESIGN.md` 11.1).
2. **"Shallow Drive" contradicts canon rule 2.** Shallow slow matter is matter at rest; only deep slow matter moves faster than light (`STORY.md:66`). A "shallow-drive" ship should not be able to travel. "Abyssal" is not a canon state at all.
3. **Drive pairing does not follow mass.** Canon: heavier is slower (rule 4). The Lancer (medium, abyssal, 400) is faster than the Striker (medium, deep, 380); the Battleship and Dreadnought are abyssal while the Garrison and Siege Ships (also heavy) are deep. The drive family is a tech gate, not physics (`ships.json`).
4. **Weapons are heat, but some names are kinetic.** Flak Battery and Rail Battery are kinetic names in a world where "weapons are heat" (`STORY.md:73`).
5. **"Deep" is overloaded.** It names the faster-than-light state (canon), a drive, and a screen (Deep Screen). Any "deep store" for storage would add a fourth use.
6. **Cold Vault has no in-world reason for "cold"** (section 3.2).
7. **"Yard" is overloaded.** Shipyard, breaker yard, Salvage Yard (QUESTIONS 83).
8. **Shipyard level 1 builds no ship** without research (section 4.5). The first ship needs Energy Systems 1 and Shallow Drive 1.
9. **Tier and level are double-shown.** The map labels every surveyed yard "Breaker yard, tier N" and every holding "level N" (`slotLabel.ts:15-24`, `galaxy.base`, `galaxy.houseColony`), so the probe's step 3 ("the yard tier or holding level", `intel.step.3`, `GAME_DESIGN.md:395`) reveals nothing new. The firstYard beat also explains tiers in game terms ("Yards run from tier 1 to tier 8", `letter.log.firstYard`).
10. **Strength scales with distance by rule.** Yard tier rises one per region away from home (`GAME_DESIGN.md:448`). House levels rise toward each end. The playtester wants this loosened.
11. **Fusion has no reason to exist in the fiction or in play.** In play solar gives about 25 times the energy per value even on slot 9 (QUESTIONS 93). In the fiction nothing says what fusion burns or why.
12. **Anchor Station adds build queue slots** (`building.anchorStation.description`: "Receives casts. Each level adds a construction slot."). The link between receiving casts and construction slots is not explained.

### 7.4 The charter, the debt and the Chairs' aggression

1. **The briefing says the debt must be paid; the game gives no way to pay it.** "The Lambda Chair holds your debt and expects it paid" (`intro.friends.body`). Statements say "No action is required at this time" (`letter.lambda.statement`). There is no pay command and no consequence (`CAMPAIGN.md:77`). The player infers that tribute pays the debt. It does not.
2. **Tribute is not a standing payment, but the player reads it as protection money.** In the rules tribute is asked only when a Chair moves on an exposed colony, costs one day of that colony's production, and buys 5 days (`houses.json` `tributeSafeDays`). The words "cure" and "consideration" are not explained before the first ultimatum (QUESTIONS 91).
3. **Why the creditor seizes holdings is not motivated before act 5.** Clause 3 makes holdings security. But Lambda wants the return paid, and a founder who expands pays more (statement 2: "Returns are paid from holdings"). Seizing collateral from a debtor who is working it reads as self-defeating until the Standard record explains that Lambda keeps holders small. Quench's motive (acquisition) is clear.
4. **Tribute amount does not match its story.** A "cure" for a "deficiency" should relate to the deficiency (the defence shortfall). It is one day of the colony's production instead.
5. **"One charter. One world. One debt."** (`chapter.1.line`) conflicts with a game about many worlds (QUESTIONS 77). It is literally true at day 0.
6. **The founder knows names it should not.** "Memory: partial" (`intro.wake.log3`) and "You do not remember signing either" (`intro.wake.body`), yet page 2 names both Chairs, breakers and the Assay with confident opinions (`intro.friends.body`) (QUESTIONS 73).
7. **"The Seam" is used before it is explained** (`intro.begin.time`; the term list has no "Seam" entry) (QUESTIONS 76).
8. **The briefing reveals the act 1 turn.** Page 1 says the world was chartered before and the charter closed (`intro.wake.log4`, `intro.wake.body`). Act 1's turn is meant to be "Someone was here before" (`STORY.md:434`). `firstBuild` then repeats "Previous charter at this world: closed."
9. **The closed-charter motif is spent early.** It appears in the briefing, `firstBuild`, `breakers` ("One keel still carries a charter registration... closed"), `derelict` and `yardBroken`. The act 2 turn ("A breaker keel carries this world's own closed charter") loses force.
10. **Chair attacks go mostly unanswered** (QUESTIONS 98). A raid on a holding sends one letter (droppable) and makes the Chair "hostile" for 5 days, which only skips the 4-day conquest pause and only matters if a colony is exposed (`houses.ts:494-497`, `:619`).
11. **The Chairs are silent for days 1 to 5** apart from the charter letter at t = 0 (QUESTIONS 94).

### 7.5 Ruins and the previous charter

1. **Canon ruins are the Absent's works, not the previous charter's.** The Ruins trait marks where the Absent went in (`STORY.md:412`). The playtester and QUESTIONS 96 assume ruins come from earlier founders.
2. **Issue 3 never took a second world** (`STORY.md:394`). Issues 1 and 2 lasted 6 and 9 days. So no previous issue of this charter can have left ruins on other planets. Other founders' charters could have.
3. **Ruins are rare and silent.** About one planet in twelve; found only by colonising; one log line and a resource find (`GAME_DESIGN.md:107`, QUESTIONS 96). No one interprets them until Proof, which does not mention ruins either.
4. `GAME_DESIGN.md:107` still says Ruins are "reserved for the later relic layer" although the `ruins` beat exists.

### 7.6 Text that does not match what happened

1. **`afterProof` is fixed text.** "Three hulls thawed. Keels recoverable: two." fires on the next raid after Proof whatever the battle was, even with no losses (`fleets.ts:690`, `letter.log.afterProof`).
2. **`firstYard` uses game-system words** ("tier 1 to tier 8") in the instruments' voice.
3. **`letter.log.clockDrift`** gives 0.4 seconds a day; the design sample gives four seconds. Harmless; noted.
4. **`letter.lambda.colonyRaided`** ("An incident at {coords} is recorded against your charter") implies a consequence that does not exist.

### 7.7 Act pacing and fallbacks

1. **Act 3 can begin without its content.** The day 12 fallback starts act 3 and shows "Somebody held this before you." with no note, if no yard has been broken (`story.ts:185-188`). The note comes only after a broken yard.
2. **Act 5 can begin without its content.** Two days after the first-strikes day, act 5 begins with "It does not answer heat." though no strike has come (`CAMPAIGN.md:69`). A player who keeps fleets small may never see a still.
3. **Quench's notice before its introduction.** On Hard (C = 10) Quench's `reviewsAhead` comes on day 3, before `quenchHello` on day 6. On Brutal (C = 7) it comes at the first hourly sample on day 0.
4. **Act 1 can be long.** The first colony needs Anchor Network 1 (Lab 3, Sensors 2, Deep Drive 2) and Shipyard 4. A real player reaches it on day 6 or 7 (QUESTIONS 10).

### 7.8 Stale or conflicting docs

1. `GAME_DESIGN.md:627` lists "Campaign threat and endings ... Blocked on the open question in STORY.md". They are built.
2. `GAME_DESIGN.md:630-637` (open points) repeats QUESTIONS 8 to 11 without their later notes.
3. `STORY.md:237` lists correspondence occasions; it does not say that most of them can be dropped by the 3-day rule.
4. `STORY.md:249` says field dispatches come from "a fleet commander" or "a station watch". These are the only people near the founder; none has a name or continuity (relevant to the officer question).
5. `STORY.md:819-821` says "Nothing in the story is open". QUESTIONS has many open story points since (72 to 100).

---

## 8. Open story questions

Each question is for the author to decide. "Options" are not decisions.

### From QUESTIONS.md

1. **(Q72) What does "Sign the charter" sign?** One line above the difficulty choice.
   Options: a line from the charter itself ("Charter {coords}. Holder: unnamed. Issued by the Office of the Lambda Chair."); or a short "You are about to wake in the Seam" line.
2. **(Q73) How does the founder know the names?** Memory is partial, yet the briefing names everyone.
   Options: the kit carries a briefing file from the Lambda office (fits: the office wants the founder working); notes left by the previous holder (fits sealed canon, but the note comes later); the officer (question 26 below) tells them.
3. **(Q74) The map shows before the briefing.** A UI order point, but it breaks the "wake" moment.
   Options: black screen until the briefing; or the briefing over a dimmed map.
4. **(Q75) Why pay the return? Where am I from?**
   Options: say plainly in statement 1 that the return cannot be paid yet and need not be; add a "pay toward the return" command with no effect but a ledger line; let tribute be credited to the return in statements.
5. **(Q76) What is the Seam?** Explain on briefing page 1, together with slow matter (which page 1 should carry by `STORY.md:465`). Add a "Seam" term.
6. **(Q77) "One charter. One world. One debt."** Settled lore; changing it needs the author.
   Options: keep (true at day 0, the next card answers it); "One charter. One debt. One world, for now."; move it to the store subtitle only.
7. **(Q78) The briefing should hand over the planet with a task.**
   Options: a Lambda line on page 4 ("Work the charter world. Statements follow."); an open item 0 "Make the charter pay" that closes at the first colony.
8. **(Q79) System view strip jumps on iPhone.** Not story. Listed for completeness.
9. **(Q80) New words for "Colonise" and "Colony Ship".** Agreed to change; words open. See question 36.
10. **(Q81) Energy storage building.** Needs a story-fit name and an event that uses it (solar storm). See section 3.1.
11. **(Q83) A better name for the Shipyard.** See question 37.
12. **(Q86) Battle reports in full, except a total loss.** Settled as a rule; the story question is who writes the report. See question 26 (officer).
13. **(Q87) A registry prefix for convoy names** ("AV" for Assay Vessel was proposed).
    Options: "AV"; an Assay term such as "Weight" ("the Weight *Late But Whole*"); no prefix.
14. **(Q89) Consignments read as obligations.**
    Options: "Offer" instead of "Due"; let the Assay's voice post them ("Assay offer: ...").
15. **(Q90) A chapter card out of the blue; no warning before the first colony.**
    Options: show the card at the moment of the gate, over whatever is on screen; give the card a sender line; a Lambda letter (beat, not droppable) on the first Colony Ship built: "A holding is security. The Statute protects the charter world only."
16. **(Q91) "What is my purpose? Do I pay tribute?"** Teach tribute before the first ultimatum.
    Options: Lambda `reviewsAhead` explains cure in one sentence; a Term "Cure / consideration" added at the first conquest letter.
17. **(Q94) The Chairs are silent for the first days.**
    Options: a Lambda acknowledgement of the first build or first research ("The Chair notes that works have begun."); Quench earlier, at the first survey; both as beats, not droppable letters.
18. **(Q96) More ruins, each with less.** The user direction: raise the weight, lower `ruinsFindDays`. Open: the numbers and whether to apply to running saves (the map is seed-derived). Story side: see question 29.
19. **(Q98) The Chairs barely answer an attack.**
    Options: an attack letter as a beat that is never dropped; a visible hostility state; a counter-raid on the nearest planet; a fine added to the return; a level-dependent reaction (question 21).
20. **(Q99) The story does not show up in play.** Findings 7.1.1 and 7.1.2 are likely causes.
    Options: show letters in "All"; show the text of story letters (not just a count) in the away summary; make statements and first conquest letters beats exempt from the 3-day rule.
21. **(Q100) Fight reports tied to the story.**
    Options: a commander's line keyed to the holding's name (Tally, Proof...) and level; a Chair's line after each first raid; the officer's assessment after the report.
22. **(Q27) Random events** (Derelict hull, solar flare, house audit). `derelict` was meant to fire from a Derelict hull event; it now needs a salvage. Schedule them with the story?
23. **(Q29) Art for house colonies, convoys, occupied planets.** Briefs A26 to A31 exist.
24. **(Q47) A cooling site effect.** The story does not need it. Close it?
25. **(Q84) Push notifications versus the inbox.** Not story, but it decides where letters appear.

### New from the playtester (2026-12-03)

26. **An officer who travels with the founder.** A probe result should read as the officer's report, with interpretation.
    - Constraints from canon: a cast into the Seam arrives blank (sealed); staff posted to the Seam travel by ship and are relieved within 90 days (Seal record, clause 4); the founder's mind does not travel between holdings (`STORY.md:354`). "No friends" (`STORY.md:32`).
    - Options for who:
      - (a) **A Lambda office clerk who came with the kit by ship** (proposal name for the role: the Factor, an old word for an agent who runs an estate for an absent owner). Remembers, so knows the names (answers Q73). Works for the Chair, so not a friend. Sealed tension: the office knows the truth and withholds it; the Factor's own memory thins over the 90 days (proximity costs), which can be a slow beat; relieved and replaced around day 90, or stays and forgets.
      - (b) **A ship's master** who comes with the first armed ship, writes field dispatches and probe readings. Not Lambda's. Can die in a total loss, which ties into Q86.
      - (c) **An Assay agent** seconded with the kit. Neutral voice. Weaker for interpretation; the Assay states facts.
      - (d) **No person: the instruments gain an interpretive line** ("Reading: ..."). Least change, but the user asked for a person.
    - Voice: plain, tired, exact, first person, past tense like a dispatch; understates; never explains twice. Gives an assessment (low, even, heavy, beyond us) rather than numbers.
    - When: probe reports (assessment), first survey, first ruins, every battle at a holding (Q100), each chapter start, and the first conquest letter (to explain cure).
    - Open: does this person know any sealed truth? Must they also forget? Does a fourth channel (interpretation) fit the "three channels, three truths" principle (`STORY.md:420`)?
27. **Probe report as the officer's report.** Raw figures stay available (forecast depends on them). Open: officer line above the figures, or replacing them up to some depth?
28. **Ruins explained as probably the previous charter's.** Conflicts with canon (finding 7.5).
    Options: the officer guesses "probably an earlier charter" and Proof proves it wrong (keeps canon, adds a turn); two kinds of ruins: abandoned founders' works (common, little in them) and old works capped from inside (rare, the Absent's); change canon so ruins are founders' works and the Absent's works are a separate find.
29. **More ruins, each with less in them.** Tied to 18 and 33. If ruins are other founders' holdings, the many closed charters (breakers are closed founders) explain the number.
30. **The research tree has no link to slow matter; drives make little sense.** See the proposal in section 5.3: Sinking plus Keel Cutting instead of three drives; a Flip Studies root; renames. Open: accept, change, or keep the drives and fix only the names?
31. **Energy: does fusion link to slow matter?** See section 3.1. Options: fuel as light cryogen that fusion burns (light link); a Thaw Plant powered by controlled thaw (strong, sealed-dark link); leave fusion ordinary and fix its balance (Q93).
32. **Remove "Tier" and "Level" labels from yards and holdings.** A probe tells; the officer assesses strength (high or low). Strength need not scale with distance.
    Options: map shows only "Breaker yard" and the holding's name; a probe report adds an assessment word against the player's own fleet (the forecast already exists, `galaxy.matchup`); yard tiers drawn by seed within a band per region rather than strictly by distance. Note the Tally and Scale effects ("shown with its level") would need new wording.
33. **"A second world is a second thing to lose" came without context.** It is chapter card 2 (section 7.2). Options: give each card a source (the instruments, or a Chair); show it at the gate; reword so it reads as a Chair's warning ("The Chair observes: a second world is a second thing to lose.").
34. **Why "Cold Vault"?** See section 3.2. Candidates: Strongroom, Bonded Store, Cache. Avoid "deep".
35. **Why do the Chairs attack, and how does that fit the charter?** See finding 7.4.
    Options:
    - (a) **Collateral, stated early** (current canon, made explicit): holdings secure the return; an unsecured holding is forfeit; cure buys time. Lambda says so at the first colony; the motive to shrink holders stays sealed until Standard.
    - (b) **Protection, as the player read it:** the Chair offers to secure a holding for a standing fee per colony; unpaid and undefended holdings are collected. A new mechanic.
    - (c) **Hybrid:** cure is credited to the return in the statement ("Cure received: ... Balance restated."), so tribute feels like debt service without changing the rules.
    - Quench needs its own line: it is not the creditor, it collects under clause 3 ("any Chair may take it").
36. **New names for "Colony Ship" and "Colonise".** Lore words available: anchor, holding, charter, stake. Candidates:
    - Ship: Anchor Ship, Anchor Tender, Anchor Hull, Charter Hull.
    - Verb: Anchor ("Anchor at 19:3"), Raise an anchor (already in `letter.log.firstColony`: "Anchor raised at"), Stake, Take a holding.
    - Note: the ending "Raise the anchors" uses the same verb; that may be a feature (echo) or a clash.
37. **A better name for the Shipyard, and level 1 builds no ship.**
    Name candidates: Works, Arsenal, Fitting Bay (from Q83), Slipway, Cradle Hall (keels lie in cradles in the fiction), Keel Works. Avoid "yard" and "foundry" (taken).
    Level 1: options are to open the Interceptor at Shipyard 1 with no research, or to start the first ship's research with the kit (Q11), or to state on the building that level 1 fits defences only.

### New from this review

38. **Should Chair letters ever be dropped?** The 3-day rule (`STORY.md:235`) drops statements and conquest letters (finding 7.1.2). Options: exempt statements and all conquest-stage letters; queue instead of drop; keep the rule for flavour letters only.
39. **Should the keel be in the mechanics?** Options: a keel share in each ship's cost that becomes "keels recoverable" in debris; breakers that also target large stationed fleets; leave it as flavour and remove "part of every ship's cost" from `STORY.md:283`.
40. **Should `afterProof` read the actual battle?** It now says "Three hulls thawed" regardless.
41. **Should the briefing still reveal the previous charter?** It pre-empts the act 1 turn (finding 7.4.8).
42. **Should acts 3 and 5 wait for their content?** The fallbacks show the card without the note or the stills (finding 7.7).
43. **Quench's notice before its introduction on Hard and Brutal** (finding 7.7.3). Move `quenchHello` before `reviewsAhead`, or tie both to C?
44. **Kinetic weapon names** (Flak, Rail) in a heat-weapon world. Keep, or rename (for example Flash Battery, Bolt Battery)?
45. **What should Anchor Station levels mean?** Today: build queue slots. Options: more cast capacity (orders per hour, flavour only); keep and explain ("each level licenses another work crew cast in").

---

## 9. Glossary

Sealed terms are marked (S).

| Term | Meaning |
|---|---|
| The Absent (S) | The civilisation waiting in the Seam's ore. The previous holder's word. |
| Act | One of six story chapters, plus "After". Marked by a chapter card. |
| Anchor | The physical station that receives a cast. Delivered by ship. |
| Anchor Network | Research: how many colonies the founder may hold. Formerly Anchor Theory. |
| Anchor Station | Building on every planet. Receives casts; adds build queue slots. |
| The Assay | The neutral office that weighs cargo and runs the only market. |
| Bonded escort | Mercenary ships hired from a convoy, 48 hours, one planet. |
| Breakers | Crews with no charter who thaw ships and strip keels. Pirates. |
| Breaker yard | A breaker base. Tiers 1 to 8. |
| Cast | Sending a digitised mind, almost instantly, to an anchor. |
| Chair | One house of the Tenured, or its leader. |
| Chapter card | Full-screen card at the start of an act. |
| Charter | Licence to settle one world, with a kit and a debt. |
| Charter Statute | The only law in the frontier. Three clauses. |
| Charter world | The founder's first world. First Light by default. Cannot be conquered. |
| Closed | Of a charter: withdrawn by the issuing Chair. |
| Cold contact (S) | The instruments' word for a still before it has a name. |
| Cold Vault | Building that protects some stock from raids. Name under review. |
| Commitment (S) | Quench's sailing of the hoard; the finale phase. |
| Consignment | An Assay delivery contract. |
| Convoy | An Assay visit to a planet with three offers. |
| Cure | Lambda's word for tribute. |
| Consideration | Quench's word for tribute. |
| Deep | Slow matter in faster-than-light flight. Also a drive and a screen (overloaded). |
| Exposure | A colony 72 hours below its conquest threshold. |
| Field dispatch | First-person report from a fleet or station crew. |
| The Flip | Putting matter into the slow state. |
| Flip point | The conditions at which an element flips. |
| The Floor (S) | The Vigil's root, past system 40. |
| Forge (S) | Quench's seat, level 10. Holds the hoard. |
| Founder | Someone who settles a world under a charter. The player. |
| Foundry | A plant that flips matter. Owned by Chairs. Not in the game. |
| Gathered value (S) | Value of ships stationed at one planet; what the Vigil reads. |
| The Hearth | The old settled worlds behind system 1. |
| Hoard (S) | The keels Quench has gathered at Forge. |
| Holding | Any world beyond the charter world. A colony. |
| Instruments | The founder's own log. Sender "Your instruments". |
| Issue (S) | One waking of a pattern under a charter. The player is issue 4. |
| Keel | The slow-matter spine of every ship. |
| Kit | The start stock and buildings. The loan. |
| Lambda Chair | Oldest house in the Seam. Holds the Outcrop and the player's debt. |
| Open items | The instruments' list of ten unanswered questions. |
| Pattern of origin (S) | The mind an issue is made from. For this charter, the Lambda Chair. |
| Previous holder (S) | Issue 3. A breaker master in the Drift. |
| Quench Chair | Younger house. Holds the Face. |
| Record | A document recovered at a house holding on the first won battle. |
| Regions | Outcrop, Drift, Gallery, Dip, Face (systems 1 to 40, eight each). |
| The return | What a founder owes the issuing Chair. 30 days of production. |
| Registry (S) | Lambda's seat, level 9. Holds the file. |
| The Seam | The forty systems where slow matter needs no cooling. |
| Shallow | Slow matter at rest. |
| Sink / surface | Depart into deep flight / return to shallow to arrive. |
| Slow matter | Any element flipped below absolute zero. |
| The Standard (S) | Lambda's limit on gathered keels; also its level 7 holding. |
| Statement | Lambda's weekly account of the return. |
| Still (S) | One body of the Vigil. Lesser Still, Still, Great Still. |
| Still Line (S) | The gathered value per planet above which stills strike. |
| The Tenured | The immortal leaders of the houses, and the houses as a class. |
| Terms | Inbox list of explained words. |
| Thaw | Slow matter reverting to ordinary matter, with a pale flash. |
| Thermal floor (S) | The lowest temperature read at a place. Falls before stills arrive. |
| Tribute | Payment that ends a conquest at the ultimatum or launch stage. |
| The Unsurveyed | Everything past system 40. |
| The Vigil (S) | What the Absent left to keep them undisturbed. |
