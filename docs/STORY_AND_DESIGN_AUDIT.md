# Slow Matter: story and design audit

A single document for a holistic audit of Slow Matter's story, mechanics and text, written on 2026-12-14 against the code on branch `usability-wave1` (version 2.1, after the notes economy, the Accumulator and the sealed-story fixes).

**How this document is made.** Parts 1 to 6 are written by hand from the story documents (`docs/story/`), the design document (`docs/GAME_DESIGN.md`), the sealed version 1 material (`docs/archive/v1/`) and the code. Parts 7 to 10 are generated from the game's content files (`packages/content/data/*.json` and `packages/content/locales/en.json`), so every building, research line, ship, defence, glossary term and player message in them is exactly what the game ships. Where this document and `GAME_DESIGN.md` disagree, the content files win; tell me and the design document gets corrected.

**Contents**

1. The game in one page
2. The story: world, premise, investigation, arc, endings
3. How the story developed: version 1, 2.0, 2.1 and what is planned
4. Game design: time, resources, buildings, research, fleets, opponents, the charter, notes, markets, events, scores
5. Voices, tone and text rules
6. Audit findings and open points
7. Generated: start values, difficulties and speeds, key content data
8. Generated: buildings, research, ships and defences, with costs, curves and descriptions
9. Generated: the glossary
10. Generated: every message the player can see, by area

---

## 1. The game in one page

Slow Matter is a single player strategy game in real time for phones. The founder signs a charter for a proven mining claim in system 20 of the playable sector: forty star systems within the larger Seam. House Lambda sponsors the charter: it advanced the equipment as a loan, collects a royalty every week, and controls the buyers on the home markets. The game runs whether the app is open or not. Builds and flights take hours. The player opens it a few times a day, gives orders, and closes it again.

The loop: build mines, refineries and power on the charter world; research; fill the shipyard; found outposts and take House planets; carry ore. Breakers raid unguarded stock. The four Houses press their claims, demand, take over outposts and go to war after a capture. Every week Lambda collects. From 2.1, ore sold at the exit at Registry pays Assay notes into an account that no raid can touch; notes pay the collection, research licences, services, imports and ships.

The story, told in letters, logs and recovered records, follows the founder from a borrowed claim to an independent route to market. One ending is won: the Independent Charter, an independent export delivered while the founder holds Forge (the yard) and Registry (the exit). Two are lost: the forced sale and the charter world lost to a rival. After the Independent Charter the game runs on as a sandbox.

A campaign lasts about four weeks at Steady difficulty and normal speed. Four difficulties (Calm, Steady, Hard, Brutal) and four speeds (x0.5 to x4) are offered; test builds add x10 and x20.

---

## 2. The story

### 2.1 The world

**Slow matter** is iron, or another element, locked into a structure that briefly holds a distortion of space after a field is switched off. Earth foundries learned to make it in small, unreliable batches. Transit drives use rings of it to shorten distances. Every transit costs fuel and needs a braking reserve.

**The first freight.** The first useful slow-matter cargo was a spare water pump for Mars: a part a district might need once in twenty years. A guaranteed freight service beat a warehouse. Regular freight paid for the foundries through their bad batches, and people took jobs away from Earth because a replacement could reach them in time.

**The Houses.** Four firms grew into Houses over two centuries, each owning something the others needed: **Lambda** (foundries and charters), **Quench** (pressure hulls and shipyards, seated at Forge), **Vale** (fuel at the distant stops) and **Orrel** (mail, passengers and the routes home). Family trusts hold the shares; each House is run by a **Chair**.

**The Seam.** A geologist found ore in a broad band of stars that answered a field pulse like a drive ring. Rich veins lie in reach of a drill, but few sites can be lived on. The Houses bought claims and offered charters: the House advances equipment and passage, the crew works the claim and keeps what is left after loan and royalty. When a mine fails, the House writes down one investment; the crew loses everything.

**The Assay** weighs and certifies cargo for everyone and keeps receipts for both parties. In 2.1 it is also a neutral bank: buyers pay into an account there, in **Assay notes**. **Breakers** came from licensed shipbreakers and now take what is not guarded.

**The map.** The playable sector within the larger Seam: forty systems in five regions. Ten are recognized as Lambda's: systems 1 to 5 (Registry with the homeward exit, Tally, Proof, Seal, Standard) and 17 to 21 around the charter world (system 20). Orrel disputes 6 to 16, Vale 22 to 30 and Quench 31 to 40 (`houses.json`, `territory`). Forge, Quench's seat, is system 40.

### 2.2 The premise

The founder's freight shift on Earth has closed. A share of a mine could buy a ship of their own. They sign with the Assay for claim 20. Lambda signs as sponsor: the equipment loan (150,000 at the signing prices), a royalty of 10% of new metal and crystal plus another 10% against the loan each week, protection in its ten systems, and its list of approved buyers. The listing has one line on the last crew: "Previous charter surrendered by holder. Surface equipment sold with claim." **Kit**, the guidance robot supplied with the charter, reads the contract, the survey and the equipment. The **collection captain** gives her next sailing date: while she is in the system, call her; once she has left, somebody has to carry the message.

### 2.3 The investigation (optional, any order)

On landing the founder finds the last crew's things: jackets by the door, a supply list, and on the scales the last ticket: **lot eighteen**, eighteen tonnes packed for collection and never signed for. The records of four former charters come in any order, each from whoever could know it (Leads tab, `GAME_DESIGN.md` 11.2e):

- **Mara's crew, system 20.** A pipe taken from the pad's coolant line to repair the shelter pump in a storm (eleven people below, two injured). The Assay's copy of the ticket and the carrier's reply, delivered one sailing late: the carrier could not make the return leg without the pad. A shipbreaker's tug took all eleven off. Mara, who books salvage jobs now, explains the bargain: Lambda offered eleven passages home if she signed the works over before the tug sailed. Carrying lot eighteen on an export pays her crew for the ore; since 2.1 the founder earns a freight fee in notes.
- **South Cut, system 18.** A ship still on its pad, blast marks, the launch panel with the outer door held open at the local control. The crew died. It is the one total loss, and Kit uses it later to warn about massing ships.
- **Neri, Tank Farm.** A mine that survived its founder: a sale receipt and the final wage roll after pirates took her tanker.
- **Anik, near Junction.** Cash for two freighters, harbour orders requisitioning both when war broke out, and her letter giving the depth and grade of the vein the Assay recorded as exhausted.
- **Seam Studies findings 1 to 8.** One per research level: the grains hold their response at room temperature, they are older than the stars around them, water and heat moved them, the grades match the previous survey, every abandoned shaft and the shipping records line up, and a claim that owns its carriers and fuel outlasts every recorded failure. The finding the investigation leads to: mines fail when their freight fails.

### 2.4 The arc, aim by aim

One aim at a time, shown under the clock. Each opens with one letter, sent once, also if the aim was passed without being shown (`campaign.ts`, `AIM_LETTERS`):

| Aim | Done when | Letter when it first shows |
|---|---|---|
| Bring the mine online | Metal Mine 2 on the charter world | none |
| Prepare the first collection | First pickup, or the charter broken | none |
| Establish a second outpost | Two worlds | Lambda's clerk: where the ore goes, the approved buyers, the export paid in notes (only while Lambda sponsors, after a first pickup) |
| Carry a load in your own Freighter | A Freighter delivers cargo | Kit: a mine that carries its own ore is a business |
| The independent tender | An independent export, or the sponsorship ended | The Assay: notice of tender, and that a dispatch to it ends Lambda's sponsorship; after the break, a note acknowledging the founder's independent standing instead |
| Secure a yard and an exit (Forge and Registry) | Both held, neither occupied | Kit: Forge builds the ships, Registry clears the cargo |
| Deliver the independent shipment | The Independent Charter | The Assay: a delivery now is entered as an independent charter |

Around the aims runs the **sector mail**: fourteen editions over the first 28 days, one every two days, from Lambda, Orrel, Vale, the Assay and Quench in turn, each a small human detail with a point about the route (the drill case's account number, when the mail bag closes, the two marks on a reserve gauge, the two signatures on the file, why a school once owned a drive ring, and so on). A House at war sends its position on the dispute instead; after the break Lambda's edition becomes the captain's orders.

**The turn: the impound order.** When the founder first sends an export to an independent buyer, or attacks a Lambda place, the export desk shows the Chair of Lambda's impound order. Confirmed, Lambda's sponsorship ends, once: collections stop, packed loads return to stock, notes set aside for the pickup return to the account, the clerk sends the closing statement, and Lambda's protection ends in its ten systems. Its collection captain carries the order out: she meets independent cargo on the approach to the exit.

**Letters that follow the run (2026-12-14).** The collection captain signs a first note at the first pickup, so the player knows her before any order she may carry. Orrel and Vale send a clue before the founder surveys Junction or Tank Farm and their own testimony only after. When the founder's own freighter completes its first paying export, a short note home sits beside the receipt. After the Independent Charter, Quench writes to the founder who holds its yard, and the captain's farewell follows the record: loan cleared, loan still owed, or no pickup at all.

**The first Fleet Sighting** brings Kit's warning that massed ships in a House zone now draw a strike, with the South Cut image: both shifts at the pad.

### 2.5 Endings

| Ending | Condition | What happens |
|---|---|---|
| **Independent Charter** (won) | An independent export dispatched while the founder holds Forge and Registry, delivered while both are still held | The buyer signs for ore under the founder's own name. The founder trades under their own registration. The aim line shows the ending; the game becomes a sandbox: no aims, no forced sale, no loss of the charter world. One letter every two days follows from the Assay, Orrel, Vale, Quench and, last, Lambda's captain. The Fortune board opens. |
| **Forced sale** (lost) | Once a Shipyard has stood: every world with a yard is occupied and no world is free of a House (each occupied or under a takeover) | A 24 hour relief window is announced. Retaking a yard or freeing a world calls it off. Otherwise the charter is sold; the save stays readable but only pause is accepted. |
| **Charter world lost** (lost) | Orrel, Vale or Quench holds the charter world (only possible in a House war without end) | The claim is lost at once. Lambda holding it goes through the forced sale instead. |
| **Total destruction** | Not built (decision O4) | Needs inhabited sites and crewed ships the game does not model. |

**House Founded** is no longer awarded at independence. In the planned 3.0 story the founder, independent and trusted, writes a first charter for another crew, the Assay guarantees the crew's passage home, and the crew's acceptance founds the founder's House. The founder then holds the issuer's copy of the kind of agreement they once signed as a borrower.

### 2.6 Planned for 3.0

- **House pacts after the break** (`docs/story/HOUSE_PACTS.md`): Quench offers an escort and working access to Forge for first call on ore loads; Vale an escorted tanker at a chosen rendezvous for fuel business; Orrel a convoy berth and escort through Registry for hold space and a punctual sailing. Each offer cites something the founder actually did (evidence is recorded since 2.1). A House at war sends ceasefire terms; a stranger gets a qualifying job.
- **The Assay guarantee and the first charter**, as above.
- **Records at Lambda's empty places** (backlog, from the sealed review): one human document each at Tally, Proof, Seal and Standard, with a play effect, giving the campaign a second turn.

---

## 3. How the story developed

**Version 1 (builds 1.0 (1) to 1.0 (8), December 2026).** A darker, supernatural story in six acts. Its sealed second half (`docs/archive/v1/STORY.md` Part 2, `STORY_PLAN_SEALED.md`, `CAMPAIGN.md`, Part B art) revealed an older civilisation, the Absent, waiting inside the Seam's ore and paying for its cold with memory; the Vigil as a third opponent; the founder as a blank copy of the Lambda Chair; and a finale with three disposal endings (Cap it, Raise the anchors, Sail it) and sandbox modifiers. Its devices: log gaps, clock drift and two weights that never closed, the Factor as narrator, the "return" debt that grew with yield.

**2.0 (builds 2.0 (9) to 2.0 (19), 4 to 13 December 2026).** A rewrite with "no mysteries beyond the human ones". The supernatural layer, the identity reveal and the disposal endings were removed (`slow-matter-story.md` section 6 lists each removal and its replacement). The debt became a finite loan with weekly collections; the previous holder became Mara; the Factor became Kit; the open items became the Leads; the endings became the Independent Charter and the forced sale. It shipped in waves: sector chart, collections, House demands, exports and the break, aims and endings, the investigation, events in the Seam, the new briefing and art; then games list, House retakes and wars, annexes, own economy curves, records and the Scores page.

**What survives from version 1 in disguise** (`docs/story/SEALED_REVIEW.md`): Mara stands where the previous holder stood, the Leads tab is the open-items list, Kit's probe readings use the Factor's old keys, Fleet Sighting is the Vigil's strike rule applied to Houses, Registry and Forge are still "the seats". The review's verdict: the removal is clean, the bigger loss is structure (2.0 front-loads its story and had gone quiet after the ending). The fixes of 2026-12-14 address part of that (aim letters for skipped aims, Kit at the first sighting, letters after independence, a banned-word check).

**2.1 (built 14 December 2026, not yet released).** The playtest found that exports and trading only swapped resources. The fix is money: Assay notes, paid at the exit, safe from raids, spent on collections, licences, services, imports and ships, counted as the Fortune.

**3.0 (planned).** House pacts, the Assay guarantee and the first charter, then a balance pass with the balance bot extended to notes.

---

## 4. Game design

All numbers are at Steady difficulty and x1 speed unless stated. The tables in parts 7 and 8 give the exact data.

### 4.1 Time and pace

- **Real time.** Game time follows the wall clock. A closed game catches up when opened: production, builds, flights, raids and events all resolve in order. Pause freezes a game (only unpause is accepted). Up to five games are kept; each runs on while another is played.
- **Speeds** multiply production and divide build, research and travel times. Warning periods stay in real hours.
- **Difficulty** sets production, build time, loot share, the Assay and trader fee, tribute and the House and breaker pressure (part 7).
- **Pace target:** founding (days 0 to 3), first colonies (3 to 7), expansion (7 to 14), the Houses (14 to 21), endgame (21 to 28), flagship around day 28 to 36. The balance bot's model player founds its first colony on day 4.7.

### 4.2 Resources and energy

- **Metal, crystal, fuel** are mined on each world and stored in depots and tanks; a share of storage is protected from raids. Base income is 60 / 30 / 15 per hour. Value weights for all conversions: metal 1, crystal 1.5, fuel 3 (the exchange's base rate 3 metal = 2 crystal = 1 fuel).
- **Energy** is a balance, not a stock: mines and refineries need it, Solar Arrays and Fusion Plants supply it. A shortfall scales mines and refineries to supply / demand. Solar output depends on the slot's sun; a solar flare halves it for six hours.
- **Accumulator (2026-12-14):** stores surplus in energy-hours (1,000 x 1.3^L) and covers a shortfall in full until empty.
- **Notes** (2.1) are not a resource: an account at the Assay, the same on every world, shown in the resource bar.

### 4.3 Output and cost curves

- **Output:** per level `coefficient x L x (bend + L) / bend`, bend 7, times the site's sun or cold factor, the trait, research bonuses, difficulty and speed. A Metal Mine gives 70 x L x (7 + L) / 7 per hour; it uses 14 x L x (7 + L) / 7 energy. The curve grows a little faster than linear, so mines level off: around level 23 a home mine takes more than three days to pay for a level, and growth comes from more worlds (outposts and annexes).
- **Cost:** `base x growth^(L - 1)` per resource. Growth 1.3 for mines and arrays, up to 2.2 for Automated Works.
- **Time:** buildings take `(metal + crystal) / (5,000 x (1 + Assembly Works) x 2^Automated Works)` hours, times the difficulty's build time and divided by the speed. Research uses `5,000 x (1 + lab level)`; ships and defences `20,000 x (1 + Shipyard) x 2^Automated Works`. Minimum 5 seconds for builds and research, 1 for units.
- Part 8 tabulates output, energy and cost at levels 1 to 30 for the main buildings.

### 4.4 Buildings, research and the shipyard

- **Buildings** (19) fall into economy, industry and colony. Each takes one field; fields are set by the planet and raised by the Terraformer. The build queue has 5 base slots (test speeds 19).
- **Research** (14 lines) is empire wide and runs one stream at a time, plus one per Research Network level. Drive Manufacturing (`keelCutting`) has its own grade table. Seam Studies levels 1 to 8 each deliver a finding.
- **Ships** (14) and **defences** (8) are built in the shipyard queue. One flagship per empire.
- **Licences** (2.1): a House sells the designs for one level of a line it knows, for 75% of the level's cost value in notes; they arrive 12 hours later and halve that level's research time once.

### 4.5 Fleets and missions

Missions: transport, station, colonise, probe, raid, salvage, deliver (contracts), occupy, export and, since 2.1, collect. Every flight costs fuel, including the braking reserve, and takes time by distance and speed; a throttle saves fuel. Fleet slots are limited. Trade routes keep a shuttle running between two worlds.

**Combat** lasts up to six rounds. Both sides fire at once; fire is spread over enemy stacks by their heat capacity; heat beyond cooling accumulates; a unit is lost for each full heat capacity absorbed. Weapons, shields and hull research add 10% per level. Class bonuses favour certain matchups. The forecast runs the same resolution at a fixed spread against the latest probe report. Loot is a share of unprotected stock within free cargo; 30% of destroyed ships' metal and crystal becomes debris.

### 4.6 Opponents

- **Breakers** raid the planet with the most unprotected stock when their strength reaches 1.5 times its defence value (the deterrence line, shown to the player). Warnings come at launch, 12 hours ahead at Steady. They call off a raid if the stock is spent or the defence grows. Eight tiers of breaker yards are targets for the player.
- **Houses** demand (Quench: warships near its places; Vale: fuel sold at disputed ports; Lambda after the break: its systems back), scout, issue takeover warnings with a tribute to pay for a delay, and launch conquest fleets. A won takeover occupies the outpost. Fleet Sighting strikes ports where ships are massed. Raiding or taking a House planet makes the House hostile; a capture starts a war in which the House takes back two worlds for each it lost (never ending from the third capture). Captured House planets become **annexes**: no outpost place needed, nothing built, mines and arrays as taken, Solar Array sized to power the mines.
- **Traders**: the Exchange (moving rates), convoys every 18 hours (swap, ship batch, mercenaries), contracts to deliver goods within 24 hours (every second one pays notes since 2.1).
- **Events in the Seam** (wave 9): flares, debris crossings, distress calls, a war closing a route, pumping mines, dead couriers, exposed veins, derelict ships, discounted cargo, coolant leaks, evacuation convoys, cargo audits. Some offer a decision with a deadline.

### 4.7 The charter, collections and notes

- **Loan** 150,000 at signing prices. **Royalty** 10% of the metal and crystal each world mines, **loan share** another 10%, counted at signing value, billed weekly.
- **Since 2.1** the bill is in notes. At the manifest (24 hours before pickup) notes on account pay first, royalty then loan, unless the player switches that off. What notes leave goes on each world's pad as ore, credited at Lambda's ore price: 85% of its own export price (72% of value at Steady), so ore pays less than notes. A shortfall rolls forward once, then becomes arrears; two short pickups bring the clerk's demand and Lambda stops guarding the pads. Arrears can be paid in notes or ore.
- **Exports** (mission to system 1): a Lambda buyer pays the cargo's value less the Assay fee in notes on delivery; an independent tender 10% more, and it breaks the charter. Orrel intercepts independent cargo where it enters its systems unless passage (10% of the cargo's value, in notes) is paid; after the break Lambda's captain intercepts on the approach to the exit.
- **Notes buy:** the collection, licences, Orrel's passage, tribute, mercenaries and convoy ship batches (at their value), imports at Registry (125% of value, collected by a Collect mission) and Quench ships at Forge (150% of cost, research required, not while at war).
- **Fortune:** lifetime earnings in notes (exports, freight fees, note-paying contracts) less imports bought. Shown on the account; a Scores board from the Independent Charter on.

### 4.8 Records, achievements and the Scores page

Every game keeps boards (fastest Independent Charter, fastest flagship, highest mines and Shipyard, Seam Studies, most worlds, highest output, largest export, Fortune) and 16 achievements (part 10 lists their texts). Players may publish them, by choice and under a chosen name, to playslowmatter.com/scores. Test builds, test speeds and clock rates, instant building and imported games are never published.

### 4.9 Test tools (test builds only)

Admin page: queue sizes, offered speeds, the running game's speed, and **instant, free building** (new orders cost nothing and finish in seconds). Hidden clock rates up to x300. Fast forward. Screenshot feedback to the inbox on the website.

---

## 5. Voices, tone and text rules

- **Tone:** plain, dry, noir. Short sentences. Understatement. No exclamation marks, no dashes in player text.
- **Voices:** Kit (briefing, probe readings, advice), the collections clerk (manifests and arrears), the collection captain (cargo and operations), the Chair (signs only the impound), the Assay (weights, receipts, settlements, guarantees), Instruments (timestamped observations), crews in their own words, and the Houses in letters.
- **Banned in player text** (version 1 terms): keel, thaw, cold contact, stills, the Vigil, the floor, sinking or surfacing, the return, lien, statute, cure, stay, holding, the Tenured, casts, the Factor. Enforced since 2026-12-14 by `packages/tools/src/bannedWords.ts` in `pnpm run check`, with a short allow list of ordinary phrases. A captured House planet is an **annex** in player text.

---

## 6. Audit findings and open points

**Open decisions and design gaps**

- Balance: the bot does not yet model notes, licences, imports or the new collections; the ore credit (85%), import (125%) and ship (150%) prices are first guesses. Ore payers now give about 39% more ore per collection than before 2.1.
- The Accumulator's numbers are first guesses; no new energy-cutting event beyond the solar flare.
- Hull scrapping for notes: not decided.
- Quench's ore letters assume ore delivered to Forge, which the game cannot record (kept as is by decision, 2026-12-14).
- Total destruction is not built.
- Games keep running while another is open; whether to offer "pause while closed" is open.

**Story structure** (from the sealed review): the campaign's story is front-loaded; one mid-campaign turn (the impound). Candidates: records at Lambda's empty places (backlog), Mara's second letter at the break, the captain after an interception, Kit wrong once about lot eighteen, leads that pay, both prices on the collection receipt.

**Art:** `docs/ART_NEEDED.md` lists what is missing (notes icon placeholder, star, planet globes per trait, mission icons, Accumulator picture, sector-mail and pact headers, achievement badges) and which sealed Part B images can be reused.

**Release:** 2.1 is built but not uploaded; the App Store and Play privacy answers must change for opt-in scores; the scores server needs a deploy for the Fortune board.

**Where to look:** `docs/GAME_DESIGN.md` (rules and numbers), `docs/story/slow-matter-story.md` (story), `docs/story/HOUSE_PACTS.md` (planned pacts), `docs/story/SEALED_REVIEW.md` (version 1 review), `docs/BACKLOG.md` (open work), `docs/ART_NEEDED.md` (art), `docs/RELEASE.md` (builds).

---
## 7. Generated: start values, difficulties, speeds and content data

### 7.1 Start of a game

- Start stock: 2,500 / 1,500 / 500 (metal / crystal / fuel)
- Base income per hour: 60 / 30 / 15
- Start buildings: Operations Centre 1
- Start ships: Courier 1
- Value weights: metal 1, crystal 1.5, fuel 3
- Build rate 5,000 value per hour, ship build rate 20,000, build queue 9 slots, research queue 3 slots

### 7.2 Difficulties

| Setting | Calm | Steady | Hard | Brutal |
|---|---|---|---|---|
| buildTime | 0.8 | 1 | 1 | 1.15 |
| conquestDefenceDays | 0.25 | 0.5 | 0.75 | 1 |
| conquestStartDay | 21 | 14 | 10 | 7 |
| conquestWarningHours | 72 | 48 | 36 | 24 |
| debrisShare | 0.4 | 0.3 | 0.3 | 0.2 |
| defencesRebuilt | 0.7 | 0.5 | 0.4 | 0.3 |
| enemyCombatResearch | -2 | -1 | 0 | 1 |
| houseStrength | 0.4 | 0.6 | 0.9 | 1.3 |
| lootShare | 0.3 | 0.5 | 0.6 | 0.75 |
| pirateFullStrengthDay | 21 | 14 | 10 | 7 |
| pirateStrength | 0.2 | 0.35 | 0.5 | 0.75 |
| pirateWarningHours | 16 | 12 | 10 | 10 |
| playerProduction | 1.25 | 1 | 0.9 | 0.8 |
| protectedDepotShare | 0.2 | 0.1 | 0.1 | 0.05 |
| raidFreeDays | 7 | 3 | 2 | 1 |
| raidPauseHours | 48 | 24 | 16 | 10 |
| raidStockShare | 0.5 | 0.25 | 0.175 | 0.125 |
| traderFeePercent | 10 | 15 | 20 | 25 |
| tributeDays | 0.5 | 1 | 1.5 | 2 |

### 7.3 Game speeds

| Speed | Multiplier | Test only |
|---|---|---|
| x0.5 | 0.5 |  |
| x1 | 1 |  |
| x2 | 2 |  |
| x4 | 4 |  |
| x10 | 10 | yes |
| x20 | 20 | yes |

### 7.4 Content data files

The remaining data files, as shipped. Buildings, research, ships, defences and the glossary are in parts 8 and 9.

#### `charter.json`

```json
{
 "loanPrincipal": 150000,
 "royaltyShare": "0.1",
 "loanShare": "0.1",
 "periodDays": 7,
 "manifestHoursBefore": 24,
 "shortPickupsForDemand": 2,
 "reliefHours": 24
}
```

#### `notes.json`

```json
{
 "freightFeeShare": "0.1",
 "passageShare": "0.1",
 "oreCreditShare": "0.85",
 "importShare": "1.25",
 "shipShare": "1.5",
 "receiptsKept": 60,
 "licence": {
  "priceShare": "0.75",
  "deliveryHours": 12,
  "timeFactor": "0.5",
  "sellers": {
   "lambda": [
    "extraction",
    "energySystems",
    "anchorTheory",
    "researchNetwork"
   ],
   "quench": [
    "keelCutting",
    "hullCapacity",
    "heatProjection",
    "coolingSystems",
    "fortification"
   ],
   "vale": [
    "depth",
    "trim",
    "salvageTechniques"
   ],
   "orrel": [
    "logistics",
    "sensors"
   ]
  }
 }
}
```

#### `exports.json`

```json
{
 "independentPremium": "1.1",
 "passageShare": "0.1",
 "interceptCargoShare": "0.5",
 "interceptEscortFactor": "1.5"
}
```

#### `houses.json`

```json
{
 "charterHouse": "lambda",
 "houses": [
  {
   "id": "lambda",
   "colonies": [
    {
     "level": 9,
     "name": "registry",
     "system": 1
    },
    {
     "level": 1,
     "name": "tally",
     "system": 2
    },
    {
     "level": 3,
     "name": "proof",
     "system": 3
    },
    {
     "level": 5,
     "name": "seal",
     "system": 4
    },
    {
     "level": 7,
     "name": "standard",
     "system": 5
    }
   ]
  },
  {
   "id": "orrel",
   "colonies": [
    {
     "level": 8,
     "name": "mailstop",
     "system": 7
    },
    {
     "level": 6,
     "name": "junction",
     "system": 10
    },
    {
     "level": 4,
     "name": "longHaul",
     "system": 13
    },
    {
     "level": 2,
     "name": "terminus",
     "system": 16
    }
   ]
  },
  {
   "id": "vale",
   "colonies": [
    {
     "level": 1,
     "name": "reserve",
     "system": 22
    },
    {
     "level": 3,
     "name": "tankFarm",
     "system": 25
    },
    {
     "level": 5,
     "name": "pumpStation",
     "system": 27
    },
    {
     "level": 7,
     "name": "lastStop",
     "system": 30
    }
   ]
  },
  {
   "id": "quench",
   "colonies": [
    {
     "level": 2,
     "name": "scale",
     "system": 32
    },
    {
     "level": 4,
     "name": "brine",
     "system": 34
    },
    {
     "level": 6,
     "name": "temper",
     "system": 36
    },
    {
     "level": 8,
     "name": "anneal",
     "system": 38
    },
    {
     "level": 10,
     "name": "forge",
     "system": 40
    }
   ]
  }
 ],
 "territory": [
  {
   "from": 1,
   "to": 5,
   "house": "lambda",
   "recognized": true
  },
  {
   "from": 6,
   "to": 16,
   "house": "orrel",
   "recognized": false
  },
  {
   "from": 17,
   "to": 21,
   "house": "lambda",
   "recognized": true
  },
  {
   "from": 22,
   "to": 30,
   "house": "vale",
   "recognized": false
  },
  {
   "from": 31,
   "to": 40,
   "house": "quench",
   "recognized": false
  }
 ],
 "checkHours": 12,
 "pauseDays": 4,
 "ultimatumAt": "0.25",
 "launchAt": "0.5",
 "fleetDefenceMultiplier": "2.5",
 "composition": {
  "cruiser": "0.2",
  "battleship": "0.35",
  "lancer": "0.15",
  "siegeShip": "0.15",
  "dreadnought": "0.15"
 },
 "garrisonShare": "0.1",
 "tributeLaunchMultiplier": 2,
 "tributeSafeDays": 5,
 "garrisonGrowthPercentPerDay": 5,
 "garrisonMaxPercent": 200,
 "hostileDays": 5,
 "colonyRefitDays": 5,
 "retakeDays": 3,
 "colonyDefenceShare": "2/3",
 "colonyStockShare": "0.6",
 "colonyStockSplit": {
  "metal": "0.5",
  "crystal": "0.3",
  "fuel": "0.2"
 },
 "colonyLevels": [
  {
   "level": 1,
   "value": 150000
  },
  {
   "level": 2,
   "value": 270000
  },
  {
   "level": 3,
   "value": 490000
  },
  {
   "level": 4,
   "value": 870000
  },
  {
   "level": 5,
   "value": 1400000
  },
  {
   "level": 6,
   "value": 2200000
  },
  {
   "level": 7,
   "value": 3400000
  },
  {
   "level": 8,
   "value": 5200000
  },
  {
   "level": 9,
   "value": 8500000
  },
  {
   "level": 10,
   "value": 13000000
  }
 ],
 "defenceTiers": [
  {
   "fromLevel": 1,
   "defences": {
    "heavyLance": "0.4",
    "lanceTurret": "0.2",
    "thermalSink": "0.2",
    "flakBattery": "0.2"
   }
  },
  {
   "fromLevel": 4,
   "defences": {
    "railBattery": "0.35",
    "heavyLance": "0.25",
    "thermalSink": "0.2",
    "lanceTurret": "0.2"
   }
  },
  {
   "fromLevel": 7,
   "defences": {
    "plasmaBattery": "0.4",
    "railBattery": "0.35",
    "thermalSink": "0.25"
   }
  }
 ],
 "capturedMineBase": 10,
 "capturedMinePerLevel": 2,
 "capturedBuildings": [
  "metalMine",
  "crystalMine",
  "fuelRefinery"
 ],
 "capturedPower": "solarArray",
 "capturedStorage": {
  "buildings": [
   "metalDepot",
   "crystalDepot",
   "fuelTank"
  ],
  "level": 2,
  "largeLevel": 3,
  "largeFromLevel": 6
 },
 "war": {
  "takePerCapture": 2,
  "endlessFrom": 3,
  "restDays": 3
 },
 "quenchAnswerHours": 12,
 "demands": {
  "reachSystems": 1,
  "growthPercent": 50
 },
 "sighting": {
  "lineDays": "0.5",
  "lineMin": 60000,
  "strikeShare": "0.8",
  "warningHours": 12,
  "pauseDays": 3
 }
}
```

#### `pirates.json`

```json
{
 "checkHours": 6,
 "minUnprotectedValue": 20000,
 "deterrenceFactor": "1.5",
 "fleetDefenceMultiplier": 2,
 "minFleetValue": 10000,
 "callOffHoursBefore": 1,
 "callOffStockShare": "0.25",
 "destroyedBaseReduction": "0.25",
 "destroyedBaseFloor": "0.25",
 "destroyedBaseWindowDays": 5,
 "baseRespawnDays": 5,
 "basesPerRegion": 2,
 "raidTiers": [
  {
   "fromDay": 0,
   "composition": {
    "interceptor": "0.7",
    "striker": "0.3"
   }
  },
  {
   "fromDay": 7,
   "composition": {
    "interceptor": "0.4",
    "striker": "0.3",
    "cruiser": "0.3"
   }
  },
  {
   "fromDay": 12,
   "composition": {
    "striker": "0.25",
    "cruiser": "0.4",
    "battleship": "0.35"
   }
  },
  {
   "fromDay": 18,
   "composition": {
    "cruiser": "0.3",
    "battleship": "0.4",
    "lancer": "0.3"
   }
  },
  {
   "fromDay": 24,
   "composition": {
    "battleship": "0.4",
    "lancer": "0.25",
    "dreadnought": "0.25",
    "siegeShip": "0.1"
   }
  }
 ],
 "baseTiers": [
  {
   "tier": 1,
   "value": 20000,
   "stock": 12000,
   "sensors": 0,
   "defences": {
    "flakBattery": "0.5",
    "lanceTurret": "0.5"
   },
   "shipComposition": 1
  },
  {
   "tier": 2,
   "value": 50000,
   "stock": 30000,
   "sensors": 1,
   "defences": {
    "flakBattery": "0.3",
    "lanceTurret": "0.4",
    "heavyLance": "0.3"
   },
   "shipComposition": 2
  },
  {
   "tier": 3,
   "value": 120000,
   "stock": 72000,
   "sensors": 2,
   "defences": {
    "lanceTurret": "0.3",
    "heavyLance": "0.4",
    "thermalSink": "0.3"
   },
   "shipComposition": 3
  },
  {
   "tier": 4,
   "value": 310000,
   "stock": 186000,
   "sensors": 3,
   "defences": {
    "heavyLance": "0.4",
    "thermalSink": "0.2",
    "railBattery": "0.4"
   },
   "shipComposition": 4
  },
  {
   "tier": 5,
   "value": 780000,
   "stock": 468000,
   "sensors": 4,
   "defences": {
    "heavyLance": "0.3",
    "thermalSink": "0.2",
    "railBattery": "0.5"
   },
   "shipComposition": 5
  },
  {
   "tier": 6,
   "value": 2000000,
   "stock": 1200000,
   "sensors": 5,
   "defences": {
    "railBattery": "0.5",
    "plasmaBattery": "0.3",
    "thermalSink": "0.2"
   },
   "shipComposition": 5
  },
  {
   "tier": 7,
   "value": 4900000,
   "stock": 2900000,
   "sensors": 6,
   "defences": {
    "railBattery": "0.4",
    "plasmaBattery": "0.4",
    "heavyLance": "0.2"
   },
   "shipComposition": 5
  },
  {
   "tier": 8,
   "value": 12000000,
   "stock": 7200000,
   "sensors": 7,
   "defences": {
    "railBattery": "0.3",
    "plasmaBattery": "0.5",
    "thermalSink": "0.2"
   },
   "shipComposition": 5
  }
 ],
 "baseDefenceShare": "2/3",
 "baseStockHours": 4,
 "baseStockSplit": {
  "metal": "0.5",
  "crystal": "0.3",
  "fuel": "0.2"
 }
}
```

#### `traders.json`

```json
{
 "minFeePercent": 5,
 "tradePortFeeCutPercentPerLevel": 1,
 "rateShiftDays": 2,
 "rateShiftCapPermille": 300,
 "rateDecayPermillePerHour": 50,
 "convoyFirstHours": 18,
 "convoyIntervalHoursMin": 15,
 "convoyIntervalHoursMax": 21,
 "convoyStayHours": 6,
 "convoyOffers": 3,
 "extraOfferTradePortLevels": [
  3,
  6,
  9
 ],
 "swapDays": "0.25",
 "batchDays": "0.25",
 "batchPrice": "0.8",
 "mercenaryDays": "0.15",
 "mercenaryPrice": "0.3",
 "mercenaryHours": 48,
 "convoyEscortDays": "0.2",
 "convoyGoodsDays": "0.5",
 "convoyGoodsSplit": {
  "metal": "0.5",
  "crystal": "0.3",
  "fuel": "0.2"
 },
 "convoyRaidFeeMultiplier": 2,
 "convoyRaidFeeDays": 5,
 "convoyRaidStopDays": 3,
 "contractFirstHours": 12,
 "contractIntervalHours": 12,
 "contractMaxOpen": 2,
 "contractHours": 24,
 "contractResourceHours": 6,
 "contractCargoPercent": 80,
 "contractRewardMinPercent": 130,
 "contractRewardMaxPercent": 160,
 "ruinsFindDays": "0.5",
 "lapsedFindDays": "0.15",
 "ruinsFindSplit": {
  "metal": "0.5",
  "crystal": "0.3",
  "fuel": "0.2"
 },
 "convoyNames": [
  "fairWeight",
  "longPatience",
  "steadyHand",
  "lateButWhole",
  "evenKeel",
  "trueMeasure",
  "slowTide",
  "plainDealing",
  "fullTare",
  "standingOrder",
  "patientMargin",
  "secondScale"
 ]
}
```

#### `events.json`

```json
{
 "fromDay": 2,
 "everyHours": 18,
 "decisionHours": 6,
 "flareWarningHours": 2,
 "debrisDelayShare": "0.25",
 "debrisWaitHours": 6,
 "debrisLossShare": "0.1",
 "findDays": "0.1",
 "feeDays": "0.03",
 "localBuyerShare": "0.2",
 "localBuyerPrice": "0.7",
 "convoysStopHours": 24,
 "pumpFindFactor": 2,
 "floodFindShare": "0.5",
 "veinFields": 30,
 "surveyDays": "0.2",
 "discountMax": 20000,
 "leakHours": 8,
 "leakRepairDays": "0.1",
 "evacuationFuelDays": "0.05",
 "boostPercent": 5,
 "boostDays": 3,
 "auditDays": "0.05",
 "weights": {
  "debrisCrossing": 2,
  "distressCall": 2,
  "warClosesRoute": 1,
  "derelictShip": 2,
  "discountedCargo": 2,
  "coolantLeak": 2,
  "evacuationConvoy": 1,
  "cargoAudit": 1
 }
}
```

#### `leads.json`

```json
{
 "southCutSystem": 18,
 "lotMetal": 18000,
 "order": [
  {
   "id": "mara",
   "steps": [
    "scales",
    "pipe",
    "ticket",
    "tug",
    "meeting",
    "lot"
   ]
  },
  {
   "id": "southCut",
   "steps": [
    "panel"
   ]
  },
  {
   "id": "neri",
   "steps": [
    "receipt"
   ]
  },
  {
   "id": "anik",
   "steps": [
    "orders"
   ]
  },
  {
   "id": "finding",
   "steps": [
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8"
   ]
  }
 ]
}
```

#### `correspondence.json`

```json
{
 "minDaysBetween": 3,
 "letters": {
  "scouts": "business",
  "ultimatum": "business",
  "launched": "business",
  "paid": "business",
  "closed": "business",
  "defeated": "business",
  "occupied": "business",
  "colonyRaided": "business",
  "colonyTaken": "business",
  "raidAnswered": "business",
  "repaymentPlan": "business",
  "interceptNotice": "business",
  "closingStatement": "business",
  "buyers": "business",
  "homeMarket": "business",
  "tender": "business",
  "seats": "business",
  "shipment": "business",
  "packingSlip": "flavour",
  "mailbag": "flavour",
  "reserveGauge": "flavour",
  "twoSignatures": "flavour",
  "firstRing": "flavour",
  "ownersCopy": "flavour",
  "junctionRecord": "flavour",
  "tankFarm": "flavour",
  "openMarket": "flavour",
  "yardGate": "flavour",
  "captainsCopy": "flavour",
  "passageBook": "flavour",
  "whoseFuel": "flavour",
  "registryWindow": "flavour",
  "conflictPosition": "flavour",
  "collectorOrders": "flavour",
  "firstSighting": "business",
  "ownRegistration": "flavour",
  "carrierDesk": "flavour",
  "newCustomer": "flavour",
  "yardBook": "flavour",
  "captainLast": "flavour",
  "tenderIndependent": "business",
  "openMarketIndependent": "flavour",
  "collectorOrdersEarly": "flavour",
  "junctionClue": "flavour",
  "tankFarmClue": "flavour",
  "yardTaken": "flavour",
  "captainLastOwed": "flavour",
  "captainLastNoPickup": "flavour",
  "captainFirstPickup": "business",
  "firstRun": "business"
 }
}
```

#### `planets.json`

```json
{
 "systems": 40,
 "slotsPerSystem": 9,
 "systemsPerRegion": 8,
 "homeSystem": 20,
 "exitSystem": 1,
 "homeworld": {
  "slot": 5,
  "fields": 230,
  "sunFactor": "1.00",
  "coldFactor": "1.00"
 },
 "slots": [
  {
   "slot": 1,
   "sunFactor": "1.40",
   "coldFactor": "0.60",
   "fieldsMin": 130,
   "fieldsMax": 170
  },
  {
   "slot": 2,
   "sunFactor": "1.30",
   "coldFactor": "0.70",
   "fieldsMin": 150,
   "fieldsMax": 190
  },
  {
   "slot": 3,
   "sunFactor": "1.20",
   "coldFactor": "0.80",
   "fieldsMin": 170,
   "fieldsMax": 220
  },
  {
   "slot": 4,
   "sunFactor": "1.10",
   "coldFactor": "0.90",
   "fieldsMin": 200,
   "fieldsMax": 250
  },
  {
   "slot": 5,
   "sunFactor": "1.00",
   "coldFactor": "1.00",
   "fieldsMin": 210,
   "fieldsMax": 260
  },
  {
   "slot": 6,
   "sunFactor": "0.90",
   "coldFactor": "1.10",
   "fieldsMin": 200,
   "fieldsMax": 250
  },
  {
   "slot": 7,
   "sunFactor": "0.80",
   "coldFactor": "1.20",
   "fieldsMin": 170,
   "fieldsMax": 220
  },
  {
   "slot": 8,
   "sunFactor": "0.70",
   "coldFactor": "1.30",
   "fieldsMin": 150,
   "fieldsMax": 190
  },
  {
   "slot": 9,
   "sunFactor": "0.60",
   "coldFactor": "1.40",
   "fieldsMin": 130,
   "fieldsMax": 170
  }
 ],
 "traits": [
  {
   "id": "oreRich",
   "production": {
    "metal": "1.15"
   },
   "fields": 0,
   "weight": 7
  },
  {
   "id": "crystalline",
   "production": {
    "crystal": "1.15"
   },
   "fields": 0,
   "weight": 7
  },
  {
   "id": "cryogenic",
   "production": {
    "fuel": "1.15"
   },
   "fields": 0,
   "weight": 7
  },
  {
   "id": "dense",
   "production": {},
   "fields": 30,
   "weight": 7
  },
  {
   "id": "barren",
   "production": {
    "metal": "1.20"
   },
   "fields": -30,
   "weight": 7
  },
  {
   "id": "ruins",
   "production": {},
   "fields": 0,
   "weight": 10
  },
  {
   "id": "lapsedWorks",
   "production": {},
   "fields": 0,
   "weight": 15,
   "since": 2
  }
 ],
 "colonyNames": [
  "redRidge",
  "westCut",
  "highPlain",
  "copperHill",
  "splitRock",
  "dryCreek",
  "newField",
  "longReach",
  "threeForks",
  "dustBay",
  "roundHill",
  "crosswind",
  "secondLight",
  "longDawn",
  "farLamp",
  "morningWatch",
  "quietHarbour",
  "landfall",
  "patience",
  "lantern",
  "lowSun",
  "stillwater",
  "waymark",
  "goodLanding"
 ],
 "icyColonyNames": [
  "rime",
  "hoarfrost",
  "firn",
  "verglas",
  "sastrugi",
  "polynya",
  "graupel",
  "serac",
  "nunatak",
  "cirque",
  "tarn",
  "moraine"
 ],
 "colonyShipSalvage": "0.25"
}
```

#### `travel.json`

```json
{
 "distance": {
  "sameSystemBase": 20,
  "perSlot": 5,
  "otherSystemBase": 200,
  "perSystem": 95
 },
 "baseSeconds": 900,
 "fuelDistanceDivisor": 400,
 "minThrottlePercent": 50,
 "baseFleetSlots": 3,
 "routeWaitMinutes": 30
}
```

#### `combat.json`

```json
{
 "rounds": 6,
 "spreadMin": "0.9",
 "spreadMax": "1.1",
 "playerRaidLootShare": "0.5",
 "defenceRebuildCeiling": "0.85",
 "salvageYardRebuildPointsPerLevel": 3,
 "salvageYardRecoveryPercentPerLevel": 3,
 "verdict": {
  "easyLossPercent": 15,
  "hardLossPercent": 50,
  "closeKillPercent": 50
 },
 "matchups": {
  "ships": {
   "interceptor": {
    "interceptor": "even",
    "striker": "behind",
    "cruiser": "lose",
    "battleship": "lose",
    "lancer": "win",
    "siegeShip": "win",
    "dreadnought": "lose"
   },
   "striker": {
    "interceptor": "edge",
    "striker": "even",
    "cruiser": "win",
    "battleship": "behind",
    "lancer": "win",
    "siegeShip": "win",
    "dreadnought": "lose"
   },
   "cruiser": {
    "interceptor": "win",
    "striker": "lose",
    "cruiser": "even",
    "battleship": "lose",
    "lancer": "even",
    "siegeShip": "win",
    "dreadnought": "lose"
   },
   "battleship": {
    "interceptor": "win",
    "striker": "edge",
    "cruiser": "win",
    "battleship": "even",
    "lancer": "lose",
    "siegeShip": "win",
    "dreadnought": "lose"
   },
   "lancer": {
    "interceptor": "lose",
    "striker": "lose",
    "cruiser": "even",
    "battleship": "win",
    "lancer": "even",
    "siegeShip": "win",
    "dreadnought": "win"
   },
   "siegeShip": {
    "interceptor": "lose",
    "striker": "lose",
    "cruiser": "lose",
    "battleship": "lose",
    "lancer": "lose",
    "siegeShip": "even",
    "dreadnought": "lose"
   },
   "dreadnought": {
    "interceptor": "win",
    "striker": "win",
    "cruiser": "win",
    "battleship": "win",
    "lancer": "lose",
    "siegeShip": "win",
    "dreadnought": "even"
   }
  },
  "defences": {
   "interceptor": {
    "flakBattery": "lose",
    "lanceTurret": "lose",
    "heavyLance": "lose",
    "thermalSink": "behind",
    "railBattery": "lose",
    "plasmaBattery": "lose"
   },
   "striker": {
    "flakBattery": "lose",
    "lanceTurret": "lose",
    "heavyLance": "lose",
    "thermalSink": "even",
    "railBattery": "lose",
    "plasmaBattery": "lose"
   },
   "cruiser": {
    "flakBattery": "lose",
    "lanceTurret": "lose",
    "heavyLance": "lose",
    "thermalSink": "lose",
    "railBattery": "lose",
    "plasmaBattery": "lose"
   },
   "battleship": {
    "flakBattery": "behind",
    "lanceTurret": "lose",
    "heavyLance": "lose",
    "thermalSink": "even",
    "railBattery": "lose",
    "plasmaBattery": "lose"
   },
   "lancer": {
    "flakBattery": "lose",
    "lanceTurret": "lose",
    "heavyLance": "lose",
    "thermalSink": "lose",
    "railBattery": "lose",
    "plasmaBattery": "lose"
   },
   "siegeShip": {
    "flakBattery": "win",
    "lanceTurret": "win",
    "heavyLance": "win",
    "thermalSink": "win",
    "railBattery": "win",
    "plasmaBattery": "lose"
   },
   "dreadnought": {
    "flakBattery": "even",
    "lanceTurret": "behind",
    "heavyLance": "lose",
    "thermalSink": "edge",
    "railBattery": "lose",
    "plasmaBattery": "lose"
   }
  }
 }
}
```

#### `settings.json`

```json
{
 "difficulties": [
  {
   "id": "calm",
   "playerProduction": "1.25",
   "buildTime": "0.8",
   "protectedDepotShare": "0.2",
   "raidFreeDays": 7,
   "pirateStrength": "0.2",
   "pirateFullStrengthDay": 21,
   "raidStockShare": "0.5",
   "raidPauseHours": 48,
   "lootShare": "0.3",
   "pirateWarningHours": 16,
   "defencesRebuilt": "0.7",
   "debrisShare": "0.4",
   "enemyCombatResearch": -2,
   "traderFeePercent": 10,
   "conquestStartDay": 21,
   "conquestDefenceDays": "0.25",
   "houseStrength": "0.4",
   "conquestWarningHours": 72,
   "tributeDays": "0.5"
  },
  {
   "id": "standard",
   "playerProduction": "1",
   "buildTime": "1",
   "protectedDepotShare": "0.1",
   "raidFreeDays": 3,
   "pirateStrength": "0.35",
   "pirateFullStrengthDay": 14,
   "raidStockShare": "0.25",
   "raidPauseHours": 24,
   "lootShare": "0.5",
   "pirateWarningHours": 12,
   "defencesRebuilt": "0.5",
   "debrisShare": "0.3",
   "enemyCombatResearch": -1,
   "traderFeePercent": 15,
   "conquestStartDay": 14,
   "conquestDefenceDays": "0.5",
   "houseStrength": "0.6",
   "conquestWarningHours": 48,
   "tributeDays": "1"
  },
  {
   "id": "hard",
   "playerProduction": "0.9",
   "buildTime": "1",
   "protectedDepotShare": "0.1",
   "raidFreeDays": 2,
   "pirateStrength": "0.5",
   "pirateFullStrengthDay": 10,
   "raidStockShare": "0.175",
   "raidPauseHours": 16,
   "lootShare": "0.6",
   "pirateWarningHours": 10,
   "defencesRebuilt": "0.4",
   "debrisShare": "0.3",
   "enemyCombatResearch": 0,
   "traderFeePercent": 20,
   "conquestStartDay": 10,
   "conquestDefenceDays": "0.75",
   "houseStrength": "0.9",
   "conquestWarningHours": 36,
   "tributeDays": "1.5"
  },
  {
   "id": "brutal",
   "playerProduction": "0.8",
   "buildTime": "1.15",
   "protectedDepotShare": "0.05",
   "raidFreeDays": 1,
   "pirateStrength": "0.75",
   "pirateFullStrengthDay": 7,
   "raidStockShare": "0.125",
   "raidPauseHours": 10,
   "lootShare": "0.75",
   "pirateWarningHours": 10,
   "defencesRebuilt": "0.3",
   "debrisShare": "0.2",
   "enemyCombatResearch": 1,
   "traderFeePercent": 25,
   "conquestStartDay": 7,
   "conquestDefenceDays": "1",
   "houseStrength": "1.3",
   "conquestWarningHours": 24,
   "tributeDays": "2"
  }
 ],
 "defaultDifficulty": "standard",
 "gameSpeeds": [
  {
   "id": "x0.5",
   "multiplier": "0.5"
  },
  {
   "id": "x1",
   "multiplier": "1"
  },
  {
   "id": "x2",
   "multiplier": "2"
  },
  {
   "id": "x4",
   "multiplier": "4"
  },
  {
   "id": "x10",
   "multiplier": "10",
   "test": true,
   "buildQueueBaseSlots": 19
  },
  {
   "id": "x20",
   "multiplier": "20",
   "test": true,
   "buildQueueBaseSlots": 19
  }
 ],
 "defaultGameSpeed": "x1",
 "pirateWarningFloorHours": 10,
 "conquestWarningFloorHours": 24,
 "awaySummaryMinutes": 10,
 "exportPromptHours": 4,
 "attention": {
  "storageFullHours": 8,
  "energyPercent": 95
 },
 "testBoostMultipliers": [
  100,
  1000
 ],
 "clockRates": [
  1,
  2,
  5,
  10,
  20,
  50,
  100,
  200,
  300
 ],
 "clockRateRevealTaps": 5,
 "maxGames": 5,
 "feedbackUrl": "https://playslowmatter.com/api/feedback",
 "scoresUrl": "https://playslowmatter.com/api/scores",
 "scoresPageUrl": "https://playslowmatter.com/scores",
 "solarFlare": {
  "fromDay": 3,
  "everyDaysMin": 3,
  "everyDaysMax": 6,
  "hours": 6,
  "solarPercent": 50
 }
}
```

## 8. Generated: buildings, research, ships and defences

### 8.1 Buildings

| Building | Id | Category | Cost at level 1 (m / c / f) | Growth | Requires | Effects |
|---|---|---|---|---|---|---|
| Metal Mine | `metalMine` | economy | 75 / 25 / 0 | 1.3 | none | Metal per hour = 70 x L x (7 + L) / 7; Uses energy 14 x L x (7 + L) / 7 |
| Crystal Mine | `crystalMine` | economy | 55 / 40 / 0 | 1.33 | none | Crystal per hour = 45 x L x (7 + L) / 7; Uses energy 14 x L x (7 + L) / 7 |
| Fuel Refinery | `fuelRefinery` | economy | 200 / 120 / 0 | 1.3 | none | Fuel per hour = 25 x L x (7 + L) / 7 x cold factor; Uses energy 28 x L x (7 + L) / 7 |
| Solar Array | `solarArray` | economy | 100 / 35 / 0 | 1.3 | none | Energy 33 x L x (7 + L) / 7 x sun factor |
| Fusion Plant | `fusionPlant` | economy | 1,200 / 600 / 150 | 1.45 | Fuel Refinery 5, Energy Systems 3 | Energy 52 x L x (7 + L) / 7; burns fuel 6 x L x (7 + L) / 7 per hour |
| Accumulator | `accumulator` | economy | 600 / 900 / 0 | 1.5 | Solar Array 4, Energy Systems 2 | Stores 1,000 x 1.3^L energy-hours |
| Metal Depot | `metalDepot` | economy | 900 / 150 / 0 | 1.7 | none | Stores metal: 10,000 x 1.8^L |
| Crystal Depot | `crystalDepot` | economy | 700 / 500 / 0 | 1.7 | none | Stores crystal: 10,000 x 1.8^L |
| Fuel Tank | `fuelTank` | economy | 700 / 500 / 150 | 1.7 | none | Stores fuel: 10,000 x 1.8^L |
| Bonded Warehouse | `coldVault` | economy | 1,500 / 1,000 / 0 | 1.9 | Metal Depot 2 | Protects 4,000 x 1.6^L of each resource from raids |
| Assembly Works | `assemblyWorks` | industry | 300 / 150 / 80 | 1.9 | none | buildSpeed |
| Shipyard | `shipyard` | industry | 500 / 150 / 120 | 1.6 | Assembly Works 2 | shipyardSpeed |
| Research Lab | `researchLab` | industry | 150 / 500 / 150 | 1.9 | none | researchSpeed |
| Automated Works | `nanoforge` | industry | 450,000 / 450,000 / 90,000 | 2.2 | Assembly Works 10, Energy Systems 8 | buildSpeedDoubling |
| Operations Centre | `anchorStation` | colony | 4,000 / 8,000 / 2,000 | 2.5 | none | queueSlots {"perLevel": 1} |
| Sensor Array | `sensorArray` | colony | 15,000 / 30,000 / 5,000 | 2.0 | Sensors 3 | warningHours {"perLevel": 1} |
| Trade Port | `tradePort` | colony | 10,000 / 5,000 / 0 | 1.8 | none | tradePort |
| Recovery Dock | `salvageYard` | colony | 20,000 / 10,000 / 5,000 | 1.9 | Shipyard 4 | salvageYard |
| Groundworks | `terraformer` | colony | 40,000 / 40,000 / 40,000 | 1.8 | Energy Systems 6 | fields {"perLevel": 6} |

**Descriptions as the player reads them**

- **Metal Mine**: Extracts metal. Draws energy.
- **Crystal Mine**: Extracts crystal. Draws energy.
- **Fuel Refinery**: Refines fuel for reactors and for every transit. Yields more on cold worlds.
- **Solar Array**: Supplies energy. Yields more close to the star.
- **Fusion Plant**: Supplies steady power, also when stellar activity takes the Solar Arrays offline. Burns fuel.
- **Accumulator**: Stores surplus power and releases it when supply falls short: through a solar flare, or while new works come online. Mines run at full output until the charge is spent.
- **Metal Depot**: Raises metal storage. Mines stop at capacity.
- **Crystal Depot**: Raises crystal storage. Mines stop at capacity.
- **Fuel Tank**: Raises fuel storage. Refineries stop at capacity.
- **Bonded Warehouse**: Assay seals make marked cargo hard to resell. A share of stock is safe from raids.
- **Assembly Works**: Shortens construction time.
- **Shipyard**: Builds ships and fixed defences.
- **Research Lab**: Licensed research. Required for every field of study.
- **Automated Works**: Each level halves construction time.
- **Operations Centre**: Schedules local construction. Each level holds one more queued order.
- **Sensor Array**: Gives earlier warning of approaching fleets.
- **Trade Port**: Lowers Assay fees and draws more convoys.
- **Recovery Dock**: Recovers damaged ships and rebuilds defences after battle.
- **Groundworks**: Levels new ground: more building fields.

### 8.2 Output and energy by level (before site, trait, research, difficulty and speed)

| Building, effect | L1 | L2 | L3 | L5 | L8 | L10 | L12 | L15 | L18 | L20 | L23 | L25 | L30 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Metal Mine, output/h | 80 | 180 | 300 | 600 | 1,200 | 1,700 | 2,280 | 3,300 | 4,500 | 5,400 | 6,900 | 8,000 | 11,100 |
| Metal Mine, energy use | 16 | 36 | 60 | 120 | 240 | 340 | 456 | 660 | 900 | 1,080 | 1,380 | 1,600 | 2,220 |
| Crystal Mine, output/h | 51 | 115 | 192 | 385 | 771 | 1,092 | 1,465 | 2,121 | 2,892 | 3,471 | 4,435 | 5,142 | 7,135 |
| Crystal Mine, energy use | 16 | 36 | 60 | 120 | 240 | 340 | 456 | 660 | 900 | 1,080 | 1,380 | 1,600 | 2,220 |
| Fuel Refinery, output/h | 28 | 64 | 107 | 214 | 428 | 607 | 814 | 1,178 | 1,607 | 1,928 | 2,464 | 2,857 | 3,964 |
| Fuel Refinery, energy use | 32 | 72 | 120 | 240 | 480 | 680 | 912 | 1,320 | 1,800 | 2,160 | 2,760 | 3,200 | 4,440 |
| Solar Array, energy | 37 | 84 | 141 | 282 | 565 | 801 | 1,074 | 1,555 | 2,121 | 2,545 | 3,252 | 3,771 | 5,232 |
| Fusion Plant, energy | 59 | 133 | 222 | 445 | 891 | 1,262 | 1,693 | 2,451 | 3,342 | 4,011 | 5,125 | 5,942 | 8,245 |
| Fusion Plant, fuel burn/h | 6 | 15 | 25 | 51 | 102 | 145 | 195 | 282 | 385 | 462 | 591 | 685 | 951 |
| Accumulator, energy-hours | 1,300 | 1,690 | 2,197 | 3,712 | 8,157 | 13,785 | 23,298 | 51,185 | 112,455 | 190,049 | 417,539 | 705,641 | 2,619,995 |
| Metal Depot, capacity | 18,000 | 32,400 | 58,320 | 188,956 | 1,101,996 | 3,570,467 | 11,568,313 | 67,466,406 | 393,464,080 | 1,274,823,621 | 7,434,771,361 | 24,088,659,210 | 455,171,596,079 |
| Crystal Depot, capacity | 18,000 | 32,400 | 58,320 | 188,956 | 1,101,996 | 3,570,467 | 11,568,313 | 67,466,406 | 393,464,080 | 1,274,823,621 | 7,434,771,361 | 24,088,659,210 | 455,171,596,079 |
| Fuel Tank, capacity | 18,000 | 32,400 | 58,320 | 188,956 | 1,101,996 | 3,570,467 | 11,568,313 | 67,466,406 | 393,464,080 | 1,274,823,621 | 7,434,771,361 | 24,088,659,210 | 455,171,596,079 |
| Bonded Warehouse, protected | 6,400 | 10,240 | 16,384 | 41,943 | 171,798 | 439,804 | 1,125,899 | 4,611,686 | 18,889,465 | 48,357,032 | 198,070,406 | 507,060,240 | 5,316,911,983 |

### 8.3 Building cost by level (metal + crystal + fuel, as value at the signing prices)

| Building | L1 | L2 | L3 | L5 | L8 | L10 | L12 | L15 | L18 | L20 | L23 | L25 | L30 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Metal Mine | 112 | 145 | 189 | 320 | 704 | 1,192 | 2,016 | 4,429 | 9,730 | 16,445 | 36,131 | 61,065 | 226,729 |
| Crystal Mine | 115 | 152 | 202 | 359 | 845 | 1,496 | 2,647 | 6,230 | 14,659 | 25,933 | 61,013 | 107,928 | 449,152 |
| Fuel Refinery | 380 | 494 | 641 | 1,084 | 2,382 | 4,028 | 6,809 | 14,960 | 32,870 | 55,552 | 122,049 | 206,264 | 765,843 |
| Solar Array | 152 | 197 | 257 | 433 | 955 | 1,616 | 2,732 | 6,004 | 13,190 | 22,293 | 48,979 | 82,777 | 307,345 |
| Fusion Plant | 2,550 | 3,696 | 5,359 | 11,271 | 34,361 | 72,251 | 151,906 | 463,117 | 1,411,871 | 2,968,463 | 9,049,739 | 19,027,081 | 121,958,545 |
| Accumulator | 1,950 | 2,925 | 4,387 | 9,871 | 33,316 | 74,964 | 168,668 | 569,261 | 1,921,258 | 4,322,833 | 14,589,562 | 32,826,517 | 249,276,375 |
| Metal Depot | 1,125 | 1,912 | 3,250 | 9,394 | 46,162 | 133,411 | 385,557 | 1,894,249 | 9,306,452 | 26,895,648 | 132,138,322 | 381,879,754 | 5,422,146,435 |
| Crystal Depot | 1,450 | 2,465 | 4,190 | 12,110 | 59,497 | 171,950 | 496,941 | 2,441,477 | 11,994,982 | 34,665,501 | 170,311,615 | 492,200,571 | 6,988,544,294 |
| Fuel Tank | 1,900 | 3,230 | 5,489 | 15,866 | 77,962 | 225,314 | 651,162 | 3,199,175 | 15,717,562 | 45,423,759 | 223,166,944 | 644,952,471 | 9,157,402,868 |
| Bonded Warehouse | 3,000 | 5,700 | 10,830 | 39,096 | 268,160 | 968,061 | 3,494,706 | 23,970,199 | 164,411,604 | 593,525,895 | 4,070,994,123 | 14,696,288,791 | 363,894,659,835 |
| Assembly Works | 765 | 1,453 | 2,758 | 9,966 | 68,378 | 246,855 | 891,148 | 6,112,400 | 41,924,957 | 151,349,101 | 1,038,103,500 | 3,747,553,639 | 92,793,138,254 |
| Shipyard | 1,085 | 1,736 | 2,777 | 7,108 | 29,123 | 74,557 | 190,872 | 781,823 | 3,202,351 | 8,198,025 | 33,579,122 | 85,962,554 | 901,382,731 |
| Research Lab | 1,350 | 2,565 | 4,871 | 17,590 | 120,671 | 435,626 | 1,572,616 | 10,786,589 | 73,985,221 | 267,086,649 | 1,831,947,354 | 6,613,329,953 | 163,752,596,922 |
| Automated Works | 1,395,000 | 3,069,000 | 6,751,800 | 32,678,712 | 347,962,920 | 1,684,140,557 | 8,151,240,303 | 86,794,406,763 | 924,186,843,223 | 4,473,064,321,213 | 47,629,188,892,303 | 230,525,274,238,772 | 11,880,424,301,257,196 |
| Operations Centre | 22,000 | 55,000 | 137,500 | 859,375 | 13,427,733 | 83,923,338 | 524,520,870 | 8,195,638,653 | 128,056,854,006 | 800,355,337,556 | 12,505,552,149,376 | 78,159,700,933,611 | 7,632,783,294,297,947 |
| Sensor Array | 75,000 | 150,000 | 300,000 | 1,200,000 | 9,600,000 | 38,400,000 | 153,600,000 | 1,228,800,000 | 9,830,400,000 | 39,321,600,000 | 314,572,800,000 | 1,258,291,200,000 | 40,265,318,400,000 |
| Trade Port | 17,500 | 31,500 | 56,700 | 183,708 | 1,071,385 | 3,471,286 | 11,246,971 | 65,592,338 | 382,534,520 | 1,239,411,853 | 7,228,249,934 | 23,419,529,787 | 442,527,940,631 |
| Recovery Dock | 50,000 | 95,000 | 180,500 | 651,603 | 4,469,354 | 16,134,381 | 58,245,124 | 399,503,341 | 2,740,193,424 | 9,892,098,274 | 67,849,902,090 | 244,938,146,544 | 6,064,910,997,291 |
| Groundworks | 220,000 | 396,000 | 712,800 | 2,309,472 | 13,468,840 | 43,639,040 | 141,390,502 | 824,589,408 | 4,809,005,426 | 15,581,177,595 | 90,869,427,748 | 294,416,945,911 | 5,563,208,396,520 |

### 8.4 Research

| Research | Id | Cost at level 1 | Growth | Max | Requires | Effects |
|---|---|---|---|---|---|---|
| Energy Systems | `energySystems` | 0 / 800 / 200 | 2.0 |  | Lab 1 | fusionOutput percentPerLevel 3; solarOutput percentPerLevel 1 |
| Drive Manufacturing | `keelCutting` | 1,200 / 0 / 900 | 1 | 9 | Lab 1 | none |
| Transit Control | `depth` | 1,000 / 2,000 / 500 | 2.0 |  | Lab 1 | speed percentPerLevel 25 |
| Sensors | `sensors` | 400 / 2,000 / 200 | 2.0 |  | Lab 1 | sensors |
| Outpost Logistics | `anchorTheory` | 800 / 1,600 / 300 | 1.3 | 14 | Sensors 2, Drive Manufacturing 4, Lab 3 | colonies perLevel 1 |
| Standing Orders | `logistics` | 0 / 400 / 300 | 2.0 |  | Lab 1 | fleetSlots perLevel 1 |
| Ship Efficiency | `trim` | 3,000 / 4,500 / 1,500 | 2.0 |  | Energy Systems 2, Lab 3 | cargo percentPerLevel 5; fleetFuel percentPerLevel 3, maxPercent 45 |
| Structural Engineering | `hullCapacity` | 1,000 / 0 / 0 | 2.0 |  | Lab 2 | combatStat stat heatCapacity, percentPerLevel 10 |
| Salvage Engineering | `salvageTechniques` | 3,000 / 1,500 / 500 | 2.0 |  | Drive Manufacturing 3, Lab 4 | debris percentPerLevel 5 |
| Weapons Engineering | `heatProjection` | 800 / 200 / 0 | 2.0 |  | Lab 4 | combatStat stat heatOutput, percentPerLevel 10 |
| Fortification | `fortification` | 1,500 / 1,000 / 0 | 2.0 |  | Structural Engineering 2, Lab 4 | fortification heatCapacityPercentPerLevel 5, rebuildPointsPerLevel 2 |
| Seam Studies | `extraction` | 3,000 / 6,000 / 1,500 | 2.0 |  | Energy Systems 4, Lab 5 | production percentPerLevel 2 |
| Shield Systems | `coolingSystems` | 200 / 600 / 0 | 2.0 |  | Energy Systems 3, Lab 6 | combatStat stat cooling, percentPerLevel 10 |
| Research Network | `researchNetwork` | 10,000 / 20,000 / 5,000 | 2.5 | 8 | Outpost Logistics 3, Lab 4 | researchNetwork perLevel 1 |

**Drive Manufacturing: grades**

| Grade | Cost | Requires |
|---:|---|---|
| 1 | 0 / 0 / 0 | none |
| 2 | 1,200 / 0 / 900 | Lab 1 |
| 3 | 1,600 / 0 / 1,200 | Lab 1 |
| 4 | 6,000 / 12,000 / 1,500 | Lab 2 |
| 5 | 24,000 / 48,000 / 6,000 | Lab 2 |
| 6 | 12,000 / 24,000 / 3,000 | Lab 2 |
| 7 | 20,000 / 40,000 / 10,000 | Energy Systems 5, Shield Systems 5, Lab 7 |
| 8 | 70,000 / 140,000 / 35,000 | Energy Systems 5, Shield Systems 5, Lab 7 |
| 9 | 180,000 / 360,000 / 90,000 | Energy Systems 5, Shield Systems 5, Lab 7 |

**Descriptions as the player reads them**

- **Energy Systems**: Increases power output: Fusion Plants more, Solar Arrays a little. Required for most other fields.
- **Drive Manufacturing**: Nine grades unlock the drives that successive ship designs need. Grade 1 comes with the starting equipment.
- **Transit Control**: Improves fleet travel speed through more precise timing of the drive rings.
- **Sensors**: Deeper probe reports. Each level above a target's own sensors reads one step more: stock, then fleet, defences, a reading of its strength, combat research. Two extra probes in a fleet count as one level.
- **Outpost Logistics**: One more outpost per level.
- **Standing Orders**: Pre-authorized orders let one more fleet operate away from port per level.
- **Ship Efficiency**: Frees cargo space and reduces fuel use per flight.
- **Structural Engineering**: Strengthens ship hulls and defensive structures.
- **Salvage Engineering**: Improves wreck recovery and unlocks the Salvager.
- **Weapons Engineering**: Improves ship and battery damage.
- **Fortification**: Sturdier defences, and more of them rebuilt after a battle.
- **Seam Studies**: The study of the ore underfoot. More metal, crystal, and fuel on every planet.
- **Shield Systems**: Strengthens shields on ships and defences.
- **Research Network**: Links the labs of your worlds. Each level lets one more research run at the same time, each at the lab of the world that queued it.

### 8.5 Ships

| Ship | Id | Class | Armed | Cost | Speed | Cargo | Fuel use | Heat output | Heat capacity | Cooling | Bonus | Requires |
|---|---|---|---|---|---:|---:|---:|---:|---:|---:|---|---|
| Survey Probe | `probe` | light | no | 0 / 1,000 / 0 | 2,500 | 5 | 1 | 0 | 15 | 0 | {} | Shipyard 1, Drive Manufacturing 1, Sensors 1 |
| Outpost Ship | `colonyShip` | medium | no | 8,000 / 12,000 / 3,000 | 110 | 8,000 | 60 | 0 | 2,100 | 100 | {} | Shipyard 4, Drive Manufacturing 4, Outpost Logistics 1 |
| Courier | `courier` | light | no | 2,000 / 2,000 / 0 | 300 | 6,000 | 8 | 0 | 400 | 20 | {} | Shipyard 2, Drive Manufacturing 2 |
| Freighter | `freighter` | medium | no | 6,000 / 6,000 / 0 | 160 | 30,000 | 30 | 0 | 1,200 | 60 | {} | Shipyard 3, Drive Manufacturing 3 |
| Salvager | `salvager` | medium | no | 10,000 / 6,000 / 2,000 | 100 | 20,000 | 25 | 0 | 2,000 | 100 | {} | Shipyard 4, Drive Manufacturing 4, Salvage Engineering 1 |
| Garrison Ship | `garrisonShip` | heavy | yes | 25,000 / 15,000 / 10,000 | 120 | 2,000 | 50 | 190 | 7,800 | 390 | {} | Shipyard 6, Drive Manufacturing 6, Structural Engineering 4 |
| Interceptor | `interceptor` | light | yes | 2,400 / 800 / 0 | 420 | 50 | 2 | 90 | 360 | 18 | {} | Shipyard 1, Drive Manufacturing 1 |
| Striker | `striker` | medium | yes | 6,500 / 3,500 / 0 | 380 | 100 | 6 | 340 | 1,100 | 53 | {"medium": "1.6"} | Shipyard 3, Drive Manufacturing 4, Structural Engineering 2 |
| Cruiser | `cruiser` | medium | yes | 18,000 / 8,000 / 1,500 | 360 | 800 | 25 | 730 | 3,400 | 170 | {"light": "2.5"} | Shipyard 5, Drive Manufacturing 5, Weapons Engineering 2 |
| Battleship | `battleship` | heavy | yes | 42,000 / 16,000 / 0 | 280 | 1,500 | 45 | 1,600 | 7,600 | 460 | {} | Shipyard 7, Drive Manufacturing 7 |
| Lancer | `lancer` | medium | yes | 32,000 / 36,000 / 12,000 | 400 | 750 | 30 | 2,900 | 11,000 | 550 | {"heavy": "2", "capital": "2"} | Shipyard 8, Drive Manufacturing 7, Weapons Engineering 6, Transit Control 6 |
| Siege Ship | `siegeShip` | heavy | yes | 48,000 / 26,000 / 14,000 | 150 | 500 | 70 | 1,900 | 13,000 | 970 | {"structure": "3.5"} | Shipyard 8, Drive Manufacturing 7, Weapons Engineering 5 |
| Dreadnought | `dreadnought` | heavy | yes | 70,000 / 55,000 / 18,000 | 180 | 2,000 | 100 | 5,400 | 25,000 | 1,600 | {"light": "1.5"} | Shipyard 9, Drive Manufacturing 8, Structural Engineering 6 |
| Flagship | `flagship` | capital | yes | 1,200,000 / 900,000 / 300,000 | 120 | 50,000 | 800 | 86,000 | 520,000 | 39,000 | {} | Shipyard 12, Automated Works 1, Drive Manufacturing 9 |

### 8.6 Defences

| Defence | Id | Armed | Cost | Heat output | Heat capacity | Cooling | Bonus | Requires |
|---|---|---|---|---:|---:|---:|---|---|
| Scatter Battery | `flakBattery` | yes | 1,500 / 0 / 0 | 40 | 190 | 7 | {"light": "2"} | Shipyard 1 |
| Lance Turret | `lanceTurret` | yes | 1,200 / 400 / 0 | 54 | 220 | 11 | {} | Shipyard 2, Energy Systems 2 |
| Heavy Lance | `heavyLance` | yes | 5,000 / 2,000 / 0 | 260 | 1,000 | 48 | {} | Shipyard 4, Weapons Engineering 3 |
| Armoured Bunker | `thermalSink` | yes | 4,000 / 5,000 / 0 | 120 | 1,900 | 220 | {} | Shipyard 4, Shield Systems 2 |
| Arc Battery | `railBattery` | yes | 16,000 / 12,000 / 1,500 | 1,200 | 4,800 | 230 | {"medium": "1.8"} | Shipyard 6, Weapons Engineering 4, Structural Engineering 3 |
| Plasma Battery | `plasmaBattery` | yes | 40,000 / 40,000 / 20,000 | 4,800 | 20,000 | 960 | {"heavy": "2", "capital": "2"} | Shipyard 8, Weapons Engineering 8 |
| Planetary Shield | `coldScreen` | no | 8,000 / 16,000 / 0 | 0 | 4,800 | 1,800 | {} | Shipyard 2, Shield Systems 2 |
| Heavy Planetary Shield | `deepScreen` | no | 40,000 / 80,000 / 0 | 0 | 24,000 | 9,200 | {} | Shipyard 6, Shield Systems 6 |

**Descriptions as the player reads them**

- **Survey Probe**: Surveys systems and reports on targets. Does not fight.
- **Outpost Ship**: Carries the first crew, shelters, equipment and stores to a new site. Broken down on arrival.
- **Courier**: Small, fast cargo.
- **Freighter**: Bulk cargo. A heavy hull, and slow.
- **Salvager**: Recovers wreck fields.
- **Garrison Ship**: Occupies or retakes a planet after a won battle.
- **Interceptor**: Cheap and fast. Strong in numbers.
- **Striker**: Hunts medium hulls.
- **Cruiser**: Clears light ships.
- **Battleship**: Line ship. No weakness to light hulls.
- **Lancer**: Fast hunter of heavy hulls. Weak against swarms.
- **Siege Ship**: Breaks planetary defences. Loses fleet battles.
- **Dreadnought**: Heaviest line ship. Shrugs off swarms.
- **Flagship**: The command ship of your main fleet. One per empire.
- **Scatter Battery**: Cheap. Close volleys are effective against light ships.
- **Lance Turret**: General-purpose light defence.
- **Heavy Lance**: General-purpose medium defence.
- **Armoured Bunker**: Draws and survives heavy fire. Carries light weapons.
- **Arc Battery**: A heavy arc. Answers cruisers and lancers.
- **Plasma Battery**: Answers heavy ships.
- **Planetary Shield**: A shield covering the planet. One per planet.
- **Heavy Planetary Shield**: The stronger planetary shield design. One per planet.

## 9. Generated: the glossary

The terms the game and the website glossary explain (`glossary.json`, `term.*` in `en.json`).

- **Transit Drive**: powered rings of slow matter shorten the distance a ship must cross. Every flight needs fuel to enter and leave transit safely.
- **Slow matter**: material that briefly holds a distortion of space after the applied field is switched off. Slow iron keeps this property at ordinary temperatures.
- **The Seam**: a band of star systems with natural deposits of slow matter. Your charter covers forty of them.
- **The Assay**: an independent exchange that weighs cargo, certifies its grade and keeps receipts for both parties.
- **Chair**: the person authorized to commit a House's money and fleets.
- **Breakers**: pirate crews descended from licensed shipbreakers. They steal cargo and strip captured ships for parts.
- **Breaker Yard**: a place where Breakers repair ships and dismantle their prizes. Another crew can move into a cleared yard.
- **Outpost**: a staffed site you operate on a world. A claim is the legal mining right.
- **Reinforce**: raise an outpost's defence to the strength shown in the takeover warning.
- **Pay for a Delay**: pay the displayed fee to postpone this House's action at this site.
- **Fuel**: powers transit and local manoeuvres. A fleet order includes the fuel it needs to brake.
- **Charter**: an operating agreement signed with the Assay. A sponsor supplies claim rights, equipment and protection under the attached terms.
- **Royalty**: a bill in notes on the metal and crystal newly mined under the charter. Lambda takes notes at face value, or ore on the pad at its own lower price.
- **Loan**: the agreed value of the equipment advanced at signing. Each collection's instalment reduces the amount still owed.
- **Consignment**: a specified load entrusted to a carrier for delivery.
- **Collection**: the weekly settlement of the royalty and the loan instalment. Notes on account pay first; the collection ship picks up the ore packed on each pad for the rest.
- **Recognized system**: a system where rival Houses recognize Lambda's claim. Lambda protects your flag here while its sponsorship holds.
- **Disputed system**: a system where Lambda and another House claim operating rights. The map names the rival.
- **Kit**: the guidance robot supplied with your charter. Kit reads contracts, equipment and survey records.
- **Export**: an ore shipment sold to a home-market buyer through the sector exit. The buyer and terms appear before dispatch.
- **Assay notes**: money held on account at the Assay. Buyers at the exit pay into it when they sign for a cargo. Notes are safe from raids and survive a break with the sponsor.
- **Independent Charter**: the right to trade under your own registration, entered by the Assay when a founder holds a yard and an exit, Forge and Registry, and delivers ore under their own name.

## 10. Generated: every message the player can see

All 1,674 entries of `packages/content/locales/en.json`, grouped by the first part of the key. Placeholders in braces are filled in by the game. Letters are sent once unless their class in `correspondence.json` allows repeats.

### `letter.*` (119): Letters in the inbox, by sender (letter.<sender>.<letter>)

- `letter.from.lambda`: House Lambda
- `letter.from.quench`: House Quench
- `letter.from.assay`: The Assay
- `letter.lambda.scouts`: A survey of outpost {coords} is under way.
- `letter.lambda.ultimatum`: Takeover warning, outpost {coords}. Reinforce it to the required defence and the matter closes. A delay can be bought until our fleet arrives, at a fee set on the outpost's yield.
- `letter.lambda.launched`: Our fleet is under way to {coords}. Reinforce, or pay for a delay at the revised rate.
- `letter.lambda.occupied`: Outpost {coords} now flies our flag. Thank you for developing it.
- `letter.lambda.closed`: Outpost {coords} is defended to our satisfaction. The matter is closed.
- `letter.lambda.paid`: Delay fee for outpost {coords} received. Our action is postponed. Our objection stands.
- `letter.lambda.defeated`: Our action at {coords} did not succeed. The matter is closed, for now.
- `letter.lambda.colonyRaided`: An attack on our outpost at {coords} is on record.
- `letter.lambda.colonyTaken`: The loss of {coords} is on record.
- `letter.quench.scouts`: {coords} looks under-used. We are taking an interest.
- `letter.quench.ultimatum`: An offer regarding {coords}. Consideration now, and we look elsewhere.
- `letter.quench.launched`: We have committed to {coords}. The offer stands, at a new price.
- `letter.quench.occupied`: {coords} has been consolidated. Thank you for developing it.
- `letter.quench.closed`: {coords} is well kept. Interest withdrawn.
- `letter.quench.paid`: Consideration received for {coords}. Interest withdrawn. Thank you.
- `letter.quench.defeated`: {coords} held. Interest withdrawn, for now.
- `letter.quench.colonyRaided`: We noticed what happened at {coords}. So did everyone.
- `letter.quench.colonyTaken`: {coords} was ours. We will discuss it another time.
- `letter.quench.raidAnswered`: Thank you for your patience at {coords}. We consider the matter settled.
- `letter.from.kit`: Kit
- `letter.from.vale`: House Vale
- `letter.from.orrel`: House Orrel
- `letter.vale.scouts`: Our tankers have been watching {coords}. We would like a word about fuel.
- `letter.vale.ultimatum`: Terms for {coords}. Defend it to the line we name, or pay for a delay, or we come for the pumps.
- `letter.vale.launched`: Our fleet is on its way to {coords}. The delay is still for sale, at the new price.
- `letter.vale.occupied`: {coords} sells our fuel now. The pumps were in good order. Thank you.
- `letter.vale.closed`: {coords} is better defended than its trade suggested. We stand down.
- `letter.vale.paid`: Fee for {coords} received. We will wait. The pumps still bother us.
- `letter.vale.defeated`: {coords} held. We will price that in.
- `letter.vale.colonyRaided`: What happened at {coords} is on every tanker manifest by now.
- `letter.vale.colonyTaken`: {coords} was ours. Fuel finds its way back to us. So do debts.
- `letter.vale.raidAnswered`: The matter at {coords} is settled as far as we are concerned.
- `letter.orrel.scouts`: Outpost {coords} has been entered in our schedules for inspection.
- `letter.orrel.ultimatum`: Notice for {coords}. Meet the stated defence or pay the posted fee for a delay. Our fleet sails on the timetable.
- `letter.orrel.launched`: Our fleet has sailed for {coords} on schedule. The fee for a delay is revised accordingly.
- `letter.orrel.occupied`: {coords} now runs on our schedules. Your development is noted with thanks.
- `letter.orrel.closed`: {coords} meets the stated defence. The sailing is cancelled.
- `letter.orrel.paid`: Fee for {coords} received. The sailing is postponed. The notice stands.
- `letter.orrel.defeated`: {coords} held. The sailing is struck from the timetable, for now.
- `letter.orrel.colonyRaided`: The attack at {coords} is logged at every stop on our routes.
- `letter.orrel.colonyTaken`: {coords} is removed from our schedules. We will restore it.
- `letter.orrel.raidAnswered`: The account for {coords} is closed.
- `letter.from.clerk`: Lambda collections clerk
- `letter.clerk.repaymentPlan`: Two collections in a row have come up short. Outstanding: {figure}. Lambda expects a repayment plan: arrears paid in notes from your account, or in ore from any of your worlds. Until they are, Lambda does not guard your packed loads.
- `letter.quench.demand.warships`: We object to warships based within reach of our yards. Withdraw them or defend the port.
- `letter.vale.demand.fuelSales`: We object to fuel sold from your port in our stops. Stop selling, or defend the pumps.
- `letter.lambda.demand.retake`: That outpost was entered on our list. We are recovering it.
- `letter.lambda.demand.charterBroken`: Our protection ended with the sponsor agreement. We intend to recover the sites we covered.
- `letter.quench.demand.retake`: That yard was ours before it was yours. We are coming for it.
- `letter.vale.demand.retake`: Those pumps were Vale’s. We are sending tankers, and escorts with them.
- `letter.orrel.demand.retake`: The terminus is still in our timetable. A crew is scheduled to resume service.
- `letter.orrel.demand.war`: Your outposts are now on our timetable. Service resumes at each of them in turn.
- `letter.vale.demand.war`: Vale does not sell at a loss. You took from us, and we are taking more back.
- `letter.quench.demand.war`: You started this. We are finishing it, one port at a time.
- `letter.clerk.closingStatement`: Closing statement for Lambda’s equipment account. Sponsorship has ended. Loan outstanding: {figure}. Collections cease. Claims remain on record.
- `letter.orrel.interceptNotice`: Your cargo enters our systems in about {figure} hours, at {coords}. Our fleet will meet it.
- `letter.lambda.interceptNotice`: Our collection captain will meet your cargo in about {figure} hours, at {coords}, with orders to impound it.
- `letter.kit.firstSighting`: A House scout has counted the warships at {coords}. For weeks I told you to keep ships where the ore is. In a House zone that is now the wrong advice: a port with more ships than they think it needs draws a strike. Spread them out, or keep them moving. At South Cut both shifts were at the pad when it went. I would rather you were not.
- `letter.assay.ownRegistration`: For the record. Your receipts are now entered under your own registration, not Lambda's schedule. The office keeps both files. The fee is unchanged. So is the scale.
- `letter.orrel.carrierDesk`: The passage desk has moved your file from customers to carriers. Our patrols will still ask for a docket in our stretch. Our clerks will now ask you for berth space as well. That is a compliment, of a kind.
- `letter.vale.newCustomer`: A carrier that sails its own ore buys more fuel than a mine that waits for pickup. Our stops are open to you at the posted price. Sell fuel at a disputed port and we will discuss it then.
- `letter.quench.yardBook`: The yard book has your name in a new column. Quench builds for anyone who pays and keeps clear of our gate. Your ships have been seen at Forge. Mind which way their guns face.
- `letter.lambda.captainLast`: My route has been changed. The next captain will not bring drill heads. I kept the receipts from your collections; they balance, and the loan is cleared. You paid what you signed for. The collection captain.
- `letter.assay.tenderIndependent`: For the record. Lambda's sponsorship has ended, so its list no longer stands between your ore and a buyer. Independent tenders appear on the Exports desk at the quote plus their premium. Our office earns the usual fee. The account remains open.
- `letter.assay.openMarketIndependent`: A buyer on Earth has asked whether your route to Registry runs on a schedule. Independent tenders appear on the Exports desk. We state no sponsor's terms beside the price now; there are none to state. A second carrier brings us fees and gives every crew another way home.
- `letter.lambda.collectorOrdersEarly`: The Chair has withdrawn our sponsorship before my first pickup at your pad. We have not met. My instructions concern independent cargo approaching Registry. The impound notice carries the Chair's signature. I carry it out. The collection captain.
- `letter.lambda.captainFirstPickup`: Your pads were where the manifest said and the weights matched the ticket. I signed for the load and left the drill heads you asked for at the workshop door. My next sailing is on the schedule. If you need me while I am in the system, call. Once I have left, somebody has to bring me the message. The collection captain.
- `letter.orrel.junctionClue`: From the harbourmaster at Junction. Our board still lists two freighters that were booked and never sailed. If your survey ship passes Junction, ask at the port office why. The answer is in our ledger, and in someone else's account.
- `letter.vale.tankFarmClue`: At Tank Farm our fitters paint around one strip of an old tank and leave it bare. New hands always ask. A survey ship that reads the tanks up close will see why, and we can tell you the rest.
- `letter.quench.yardTaken`: The yard book has your name where Quench's used to be. You hold Forge; we keep our people and our claim. The ships in the cradles were ours when you took the gate. We will build for whoever holds the approach, when the war allows it.
- `letter.lambda.captainLastOwed`: My route has been changed. The next captain will not bring drill heads. I kept the receipts from your collections. They balance as far as they go; what the loan still shows is the clerk's business now, not mine. The collection captain.
- `letter.lambda.captainLastNoPickup`: My route has been changed before I ever stood on your pad. You will not see me again, and you did not see me at all. The Chair's notice stands. The collection captain.
- `letter.from.founder`: Your note home
- `letter.founder.firstRun`: The first load went through today. I used to fill in the carrier's name at the yard. Today I put mine there. I thought you'd like to know.
- `letter.lambda.buyers`: Your first collection is on our books. A note on where the ore goes. It leaves the Seam through the exit at Registry, to buyers on our approved list. Buyers outside the enclosed list cannot be cleared under our sponsorship. You may sell to the list yourself: an export from your own hold at the Assay quote, less its fee. The buyer pays your account at the Assay in notes when it signs. The Exports desk on your Trade screen shows the figures. The collections clerk.
- `letter.kit.homeMarket`: Every tonne we mine leaves the Seam on someone else's ship, for someone else's buyer. Lambda's list decides who buys. Orrel's sailings decide when. A mine that carries its own ore is a business. One that does not is a supplier with a loan. Build a Freighter and carry a load yourself. It is the first step.
- `letter.assay.tender`: A home-market buyer outside Lambda’s list offers a premium for ore delivered to Registry. Our office earns the usual fee whichever buyer you choose. Under the sponsor schedule you signed, independent dispatch ends Lambda’s protection and exposes the cargo to impound. You may keep selling to the approved list. Both choices go on record here.
- `letter.kit.seats`: Forge and Registry. Forge builds the ships that carry a route. Registry clears every cargo through the exit. A founder who holds both and delivers under their own name trades under their own registration from then on, and no list stands between the ore and its buyer. Take both and hold them.
- `letter.assay.shipment`: For the record. You hold Forge and Registry. A shipment dispatched under your own registration now, and delivered while both are still yours, will be entered as an independent charter. The tender stands. The route is yours to defend.
- `letter.from.log`: Instruments
- `letter.from.mara`: Mara, salvage bookings
- `letter.log.mara.scales`: Loading scales online. Last ticket recovered: eighteen tonnes, packed for collection. Carrier signature: blank. Crates on the pad: present. Kit has set them aside and asked the Assay who owns lot eighteen.
- `letter.kit.mara.pipe`: A length of pipe in the shelter carries the wrong part number. It came from the landing pad’s coolant connection; the fittings match the cut ends outside. The maintenance log has an entry from that day: “Pad circuit isolated. Took the long pipe for the shelter pump. Eleven of us down here. Thirty-eight degrees and rising. Mara, shift lead.” The entry is dated the day of a stellar storm.
- `letter.assay.mara.ticket`: Copy of cargo ticket, lot eighteen, with the shipping instructions attached: “Ore ready. We can load you. Come with coolant for both legs. Two injured for passage out. Please confirm before departure.” The carrier’s reply, written at the fuelling stop, delivered one sailing later: “Received after bunkering. At this load we can’t make the return leg without your pad. Holding your berth for the next run.”
- `letter.assay.mara.tug`: The harbour ledger lists a shipbreaker’s tug as the next vessel out of system 20 after the storm. Its old registration turns up at the yard at {coords}. Filed copy of its log, one passenger entry: “Eleven aboard. Two to infirmary. Took the chessboard from the mess. Mara says they’ll be back for the rest.”
- `letter.mara.mara.meeting`: “The tug could keep us aboard until morning. Then he had a paying job. Lambda offered eleven passages home if I signed the works over before he sailed. I signed. We’d spent three weeks getting that ore out. See if you can get something for it.”
- `letter.kit.mara.lot`: Eighteen tonnes delivered. The Assay paid Mara’s crew from the sale. I sent her the receipt.
- `letter.kit.southCut.panel`: An early survey of system 18 finds a ship still on its pad at South Cut. Blast marks cross the tank farm and end at a break in the enclosed walkway. I read the launch panel: engines ready, outer door held open at the local control. Someone was at the door. The Assay closed the claim with every member of the crew listed dead. There is no final speech from the pilot.
- `letter.kit.neri.receipt`: The old name of Neri’s partnership shows through the paint at {coords}. A sale receipt and the final wage roll are on file: pirates took her last tanker on day 67, and she sold the mine to Vale on day 71 to pay her crew. The mine still produces.
- `letter.kit.anik.orders`: Anik’s account near {coords} shows enough cash to hire two freighters. The harbour orders show both requisitioned when war broke out, on her charter’s forty-second day. Her last letter asks the Assay to correct the record: it says the ore ran out. She gives the depth and grade of the vein and signs her name.
- `letter.kit.finding.1`: Seam Studies, first finding. The samples hold their delayed response at room temperature. Whatever locked these grains did it long before anyone built a foundry.
- `letter.kit.finding.2`: Second finding. The grains are older than the stars around them: debris of dense stellar remnants, carried in the cloud these systems formed from.
- `letter.kit.finding.3`: Third finding. Water and heat moved the grains after the planets formed. The rich veins follow old channels, which is why a shaft fifty metres to the left can find nothing.
- `letter.kit.finding.4`: Fourth finding. Our grades match the certified survey of the previous charter to the second decimal. The ore was never the problem here.
- `letter.kit.finding.5`: Fifth finding. Compared with the drill logs of the earlier charters, every abandoned shaft in our records stopped above a known vein. They ran out of time, not ore.
- `letter.kit.finding.6`: Sixth finding. The Assay’s grade records show the same pattern across the sector: claims closed with ore in the ground, after a missed ship, a lost tanker or a requisition.
- `letter.kit.finding.7`: Seventh finding. Shipping records line up with the closures. A mine fails when its freight fails, sooner than when its vein does.
- `letter.kit.finding.8`: Eighth finding. A claim that owns its own carriers and its own fuel outlasts every record on file. That is the whole of what the Seam has to teach.
- `letter.lambda.packingSlip`: Keep the wooden case the drill came in. Our collection captain carries spare heads in that size. The brass number on the lid is your equipment account. Our foundry used to stamp the same number on the iron itself, back when an entire good batch would fit in this box.
- `letter.orrel.mailbag`: Outgoing mail closes when the last sling comes off the pad. Personal letters ride for the weight of the bag. My grandfather kept the Junction run through two winters with three paying passengers. We still have the mail contract he earned that way. Put a return address on yours.
- `letter.vale.reserveGauge`: A note from Last Stop. We mark the bottom of every tank twice. The upper mark is where a trader calls it empty. The lower is what gets the tanker crew home. When you survey an ice world, measure the distance to the pad as carefully as the depth of the ice.
- `letter.assay.twoSignatures`: Your file has two signatures on the first sheet. Yours runs the claim. Ours registers it. The equipment schedule behind it belongs to Lambda. If their figures and yours disagree, keep the pad ticket. Both parties can ask this office for a copy.
- `letter.quench.firstRing`: A drive ring came back to Forge with a school address stamped inside. It was made on Earth when one foundry batch paid a town’s wages. The school had bought a share in the furnace. We sent the ring back to them. Send clean ore and we can make the replacement here.
- `letter.lambda.ownersCopy`: Enclosed is the old foundry subscription form. Forty families paid wages through the first failed batches. The family trusts still elect the Chair. When you see our approved buyer list, remember that some of those buyers paid us before we had a ring to sell.
- `letter.orrel.junctionRecord`: From the harbourmaster at Junction. Anik could afford either of the two ships on our board. The order requisitioning them reached the port before her booking did. I signed the order. The Assay has her account if you want to know what losing a sailing cost.
- `letter.vale.tankFarm`: You surveyed Tank Farm, so you have seen the strip. Neri asked us to leave her partnership's name under the paint until her last wage payments cleared. They cleared years ago. We still paint around it. A depot that paid its crew to the end keeps its name on our tanks.
- `letter.assay.openMarket`: A buyer on Earth has asked how a second carrier might reach Registry. Independent tenders appear on the Exports desk. A second route brings us fees and gives every crew another way home. We will state Lambda’s terms beside the price. The choice of carrier belongs to the seller.
- `letter.quench.yardGate`: A yard order from Forge. Loaded ore carriers use the civilian approach. Warships stationed beside the yard can stop a launch before its engines clear the cradle. If you mean to sell to us, give our pilots room. They read a ship’s position before they read its flag.
- `letter.lambda.captainsCopy`: I carry the Chair’s sealed sailing orders in the same locker as the drill-head receipts. If an order concerns your ship, you will see the terms before you send her out. I have eaten at your table. You can have that much from me. The collection captain.
- `letter.orrel.passageBook`: The passage desk can clear an independent cargo through Orrel space if its fee is paid. Our patrol reads the ship and the docket. Lambda can still meet you at Registry. Our stamp gets you through our stretch of the run.
- `letter.vale.whoseFuel`: Our pump crews have asked whose side they are on. A full outbound ship buys fuel on the way back. An empty pad buys none. We have an interest in keeping freight moving. Start selling fuel past our own pumps and the same arithmetic turns against you.
- `letter.assay.registryWindow`: At Registry the clearance window and the Assay window face each other across a corridor. One can stop a ship. The other can certify who owns the cargo aboard it. A paid receipt has never opened a closed port. Every claimant to independence learns the difference.
- `letter.quench.conflictPosition`: You took a Quench site. There is a hull in the cradle at Forge that cannot leave while your warships hold the approach. Pull them back and it sails; keep them there and we come for the ground we lost. Our yard has had the casualty list. Our people expect an answer from us.
- `letter.vale.conflictPosition`: The owners of the pumps you took have asked for their sites back. We are putting ships behind that claim. Lambda has no vote on our sailing orders.
- `letter.orrel.conflictPosition`: You have taken an Orrel site. The evening sailing from that port is cancelled until it is ours again; eleven passengers are waiting at Junction with paid tickets. We have put its return on the fleet schedule. A paid passage covers one cargo. It does not settle a claim to a port.
- `letter.lambda.collectorOrders`: The Chair has withdrawn your protection. My instructions now concern independent cargo approaching Registry. You have my signature on the old drill-head receipts. The impound notice carries the Chair's. I carry it out. The collection captain.

### `dispatch.*` (93): Dispatches: the illustrated messages for battles, raids, arrivals and endings

- `dispatch.label`: Signal
- `dispatch.from.fleet`: Fleet commander, {target}
- `dispatch.from.station`: Station watch, {planet}
- `dispatch.from.instruments`: Instruments
- `dispatch.acknowledge`: Acknowledged
- `dispatch.next`: Next signal, {count} waiting
- `dispatch.inbox`: Open the inbox
- `dispatch.earlier`: Earlier signals not shown here: {count}. They are in the inbox.
- `dispatch.alerts.offer`: Alert me when this tab is in the background
- `dispatch.alerts.denied`: This browser blocks alerts for the page. Signals wait here and in the inbox.
- `dispatch.alerts.offer.native`: Notify me on this phone while I am away
- `dispatch.alerts.denied.native`: Notifications for Slow Matter are off in the phone's Settings. Signals wait here and in the inbox, but nothing reaches you while the game is closed.
- `dispatch.losses`: We lost {ours}. They lost {theirs}.
- `dispatch.losses.none`: No hulls lost on our side. They lost {theirs}.
- `dispatch.loot`: The holds carry {loot}.
- `dispatch.taken`: They loaded {loot} and left.
- `dispatch.debris`: Wreck field logged: {debris}.
- `dispatch.wiped.title`: Contact lost at {target}
- `dispatch.wiped.body`: The fleet's signal from {target} ended in round {rounds}. Then nothing on the band. {count} hulls are not coming back, and nobody aboard is left to report. A probe will show what remains.
- `dispatch.raid.attacker.title`: The yard at {target} is broken
- `dispatch.raid.attacker.body`: We are clear of the yard at {target}. Their guns went quiet in round {rounds}. {losses} Coming home.
- `dispatch.raid.defender.title`: Repelled at {target}
- `dispatch.raid.defender.body`: We could not crack the yard at {target}. After {rounds} rounds I pulled what was left off the line. {losses} Their guns are mostly intact. A fresh probe should go before anyone goes back.
- `dispatch.raid.draw.title`: No decision at {target}
- `dispatch.raid.draw.body`: {rounds} rounds at {target} and neither side gave. I broke off before we lost the rest. {losses} Coming home empty.
- `dispatch.defence.defender.title`: Breakers beaten off at {planet}
- `dispatch.defence.defender.body`: The breakers came in over {planet} and did not stay. {rounds} rounds. {losses} If there is wreckage in orbit, a salvager should reach it before they do.
- `dispatch.defence.attacker.title`: Breakers took stock at {planet}
- `dispatch.defence.attacker.body`: They held orbit over {planet} for {rounds} rounds. {losses} They take stock, not ground: the outpost stands. They will be back when it is worth the trip again.
- `dispatch.defence.draw.title`: Breaker raid broke off at {planet}
- `dispatch.defence.draw.body`: {rounds} rounds over {planet}, and both sides pulled back. {losses} Nothing was taken.
- `dispatch.convoy.attacker.title`: Convoy taken at {planet}
- `dispatch.convoy.attacker.body`: The convoy escort at {planet} is finished, in {rounds} rounds. {losses} The Assay has struck its seal. Its fees will remember this.
- `dispatch.convoy.defender.title`: The convoy escort held
- `dispatch.convoy.defender.body`: The escort at {planet} was more than it looked. {rounds} rounds. {losses} We have nothing to show for it, and the Assay has struck its seal regardless.
- `dispatch.convoy.draw.title`: No decision at the convoy
- `dispatch.convoy.draw.body`: {rounds} rounds at {planet} and the escort did not break. {losses} The Assay has struck its seal.
- `dispatch.houseRaid.attacker.title`: The outpost at {target} gave way
- `dispatch.houseRaid.attacker.body`: The outpost at {target} gave way in round {rounds}. {losses} The House will have noticed. Coming home.
- `dispatch.houseRaid.defender.title`: Repelled at the outpost {target}
- `dispatch.houseRaid.defender.body`: The outpost at {target} held for {rounds} rounds and we did not. {losses} The garrison is better than its paperwork. A probe should go before we try again.
- `dispatch.houseRaid.draw.title`: No decision at {target}
- `dispatch.houseRaid.draw.body`: {rounds} rounds at the outpost at {target}, and neither side gave. {losses} Fleet withdrawn.
- `dispatch.conquest.defender.title`: Takeover fleet repelled at {planet}
- `dispatch.conquest.defender.body`: The House fleet came for {planet} and did not take it. {rounds} rounds. {losses} They will put it in writing next.
- `dispatch.conquest.attacker.title`: {planet} has fallen
- `dispatch.conquest.attacker.body`: The station at {planet} is silent. The last reading lasted {rounds} rounds. {losses} The House holds the outpost now. An Occupy mission can take it back.
- `dispatch.conquest.draw.title`: The assault on {planet} broke off
- `dispatch.conquest.draw.body`: {rounds} rounds over {planet}, and the House fleet pulled back without the outpost. {losses} It will not be the last attempt.
- `dispatch.raidWarning.title`: Breakers inbound to {planet}
- `dispatch.raidWarning.body`: Inbound breaker fleet detected near {planet}. Estimated arrival in {time}. {reading} Spend the stock, move it, or put guns over it.
- `dispatch.raidWarning.ships`: Reading: {ships}.
- `dispatch.raidWarning.far`: Too far out to count hulls.
- `dispatch.raidCalledOff.title`: The breakers pulled back from {planet}
- `dispatch.raidCalledOff.body`: The breakers near {planet} have turned back. What they read on approach was not worth the trip. They will look again.
- `dispatch.conquestScouts.title`: Survey craft over {planet}
- `dispatch.conquestScouts.body`: Survey craft of {house} sighted near {planet}. Arrival expected in {time}. A House does not survey what it does not mean to take.
- `dispatch.conquestUltimatum.title`: Takeover warning for {planet}
- `dispatch.conquestUltimatum.body`: {house} has issued a takeover warning for {planet}. A delay costs {tribute}. Reinforced to the required defence, the outpost is safe and they stand down.
- `dispatch.conquestLaunched.title`: Takeover fleet under way to {planet}
- `dispatch.conquestLaunched.body`: A takeover fleet of {house} is under way to {planet}. Arrival in {time}. A delay can be bought until arrival: {tribute}.
- `dispatch.conquestStoodDown.defended.title`: Takeover of {planet} called off
- `dispatch.conquestStoodDown.defended.body`: {house} has called off the takeover of {planet}. The defences were read and found sufficient. For now.
- `dispatch.conquestStoodDown.tribute.title`: Delay paid for {planet}
- `dispatch.conquestStoodDown.tribute.body`: {house} has taken the delay fee for {planet} and stood down for now. The objection stands.
- `dispatch.planetOccupied.title`: {planet} is held
- `dispatch.planetOccupied.body`: {house} holds {planet}. Your orders no longer reach it, and nothing is produced there. The buildings stand. An Occupy mission with a Garrison Ship can take it back.
- `dispatch.planetRetaken.title`: {planet} is ours again
- `dispatch.planetRetaken.body`: {planet} is ours again. The buildings stand; the stock is gone.
- `dispatch.colonyCaptured.title`: Outpost taken at {planet}
- `dispatch.colonyCaptured.body`: The outpost of {house} at {planet} is ours. {house} will want it back.
- `dispatch.colonyCaptured.war`: The outpost of {house} at {planet} is ours. To a House that is war. They will come for this world first, then for the nearest of ours, one at a time, and they will not stop until they think they have taken enough.
- `dispatch.colonyCaptured.warEndless`: The outpost of {house} at {planet} is ours, and that is three. {house} no longer counts. They will come for every world we hold, the charter world last. If the charter world falls, the claim falls with it.
- `dispatch.ending.charterWorldLost.title`: The charter world is lost
- `dispatch.ending.charterWorldLost.body`: {house} holds the charter world. The claim was registered there, and without it nothing holds the rest together. The founder's orders reach no one now. A new game starts from Settings.
- `dispatch.houseWarEnded.title`: {house} stands down
- `dispatch.houseWarEnded.body`: {house} has taken {taken} of our worlds and calls the account settled. Its fleets go home. Another capture opens it again.
- `dispatch.raidWarning.bondedTitle`: Breakers under bond to {house} inbound to {planet}
- `dispatch.solarFlare.title`: Solar flare at {planet}
- `dispatch.solarFlare.body`: The arrays at {planet} run at {percent}% until {when}. Mines that run short of energy slow down with them. A Fusion Plant keeps running.
- `dispatch.raidWarning.sightingTitle`: {house} is coming for the ships at {planet}
- `dispatch.conquestStoodDown.withdrawn.title`: Takeover of {planet} called off
- `dispatch.conquestStoodDown.withdrawn.body`: {house} has stood down at {planet}. What it objected to has stopped. If it starts again, so will they.
- `dispatch.saleWarning.title`: A forced sale is pending
- `dispatch.saleWarning.body`: {house} holds your last working Shipyard, and no world of yours is free of a House. Unless you retake a yard or free a world by {when}, the charter is sold.
- `dispatch.saleCancelled.title`: The forced sale is off
- `dispatch.saleCancelled.body`: A yard works again, or a world is free. The sale is called off.
- `dispatch.ending.independent.title`: Independent Charter
- `dispatch.ending.independent.body`: The buyer signed for ore under your own name. You hold the yard that replaces your ships and the registry that clears them. From now on you trade under your own registration, and another founder can book a passage with you. The charter's story ends here. The Seam runs on without one: no aims, no sale of the charter, only the work.
- `dispatch.ending.forcedSale.title`: The charter is sold
- `dispatch.ending.forcedSale.body`: {house} holds your last yard and every road out. The sale went through at their price. Your crews are accounted for and booked home. The account stays readable; a new charter starts from Settings.
- `dispatch.fleetSighting.title`: Scouts over {planet}
- `dispatch.fleetSighting.body`: Scouts of {house} counted the ships at {planet}, {when}. They will be back with more.

### `report.*` (64): Reports: one-line inbox entries

- `report.buildComplete`: {building} level {level} complete on {planet}.
- `report.researchComplete`: {research} level {level} complete.
- `report.unitsBuilt`: {count} {unit} completed on {planet}.
- `report.fleetArrived.transport`: Transport delivered to {target}: {cargo}.
- `report.fleetArrived.station`: Fleet stationed at {target}.
- `report.fleetReturned`: {mission} fleet back at {planet}. Cargo: {cargo}.
- `report.systemSurveyed`: System {system} surveyed.
- `report.probeReport`: Probe report from {target}.
- `report.probeReport.weak`: Signal too weak for a reading.
- `report.battle.raid.attacker`: Breaker yard at {target} broken. Loot: {loot}.
- `report.battle.raid.defender`: Raid on the breaker yard at {target} repelled.
- `report.battle.raid.draw`: Raid on the breaker yard at {target} ended without a decision. Fleet withdrawn.
- `report.battle.defence.attacker`: Breakers overran {planet}. Taken: {loot}.
- `report.battle.defence.defender`: Breakers repelled at {planet}.
- `report.battle.defence.draw`: Breaker raid on {planet} broke off without a decision.
- `report.battle.summary`: Rounds: {rounds}. Destroyed: {ours} ours, {theirs} theirs. Wreck field logged: {debris}.
- `report.raidWarning`: Inbound breaker fleet detected near {planet}. Estimated arrival in {time}.
- `report.raidCalledOff`: Breakers near {planet} have turned back.
- `report.salvaged`: Salvage at {target}: {debris} recovered.
- `report.collected`: Collected at {place}: {cargo}; ships {ships}. On the way home.
- `report.colonyFounded`: Outpost established at {planet}.
- `report.colonyFounded.ruins`: Old works on site yielded {find}.
- `report.coloniseFailed.occupied`: Outpost fleet found {target} already taken. Turning back.
- `report.coloniseFailed.colonyLimit`: Outpost fleet at {target} could not establish the outpost: outpost limit reached. Turning back.
- `report.convoyArrived`: Convoy {convoy} holds at {planet} for {time}. {offers} offers.
- `report.contractOffered`: Consignment posted: {amount} {resource} to {target}. Payment {reward} {rewardResource}.
- `report.contractFulfilled`: Consignment met at {target}. Payment released: {reward} {rewardResource}.
- `report.contractMissed`: No Assay agent at {target}. The goods come back.
- `report.mercenariesLeft`: Bonded escort at {planet} released: {ships}.
- `report.battle.convoy.attacker`: Convoy at {planet} taken. Loot: {loot}. Seal struck.
- `report.battle.convoy.defender`: Convoy escort at {planet} beat off the raid. Seal struck.
- `report.battle.convoy.draw`: Raid on the convoy at {planet} ended without a decision. Seal struck.
- `report.conquestScouts`: Survey craft of {house} sighted near {planet}. Arrival expected in {time}.
- `report.conquestUltimatum`: Takeover warning for {planet} from {house}. Delay fee: {tribute}.
- `report.conquestLaunched`: Takeover fleet of {house} launched toward {planet}. Arrival in {time}. Delay fee now {tribute}.
- `report.conquestStoodDown.defended`: Takeover of {planet} called off by {house}. The outpost is defended.
- `report.conquestStoodDown.tribute`: Delay for {planet} paid to {house}. Action postponed.
- `report.planetOccupied`: {planet} is held by {house}. Your orders no longer reach it; the buildings stand.
- `report.planetRetaken`: {planet} is ours again.
- `report.colonyCaptured`: Outpost of {house} taken. {planet} is ours.
- `report.battle.conquest.attacker`: {planet} has fallen.
- `report.battle.conquest.defender`: Takeover fleet repelled at {planet}.
- `report.battle.conquest.draw`: Assault on {planet} broke off without a decision.
- `report.battle.houseRaid.attacker`: Assault on the outpost at {target} succeeded. Loot: {loot}.
- `report.battle.houseRaid.defender`: Assault on the outpost at {target} repelled.
- `report.battle.houseRaid.draw`: Assault on the outpost at {target} ended without a decision.
- `report.colonyFounded.landed`: The Outpost Ship was broken down for {landed}.
- `report.houseWarEnded`: {house} ends its war after taking {taken} of your worlds.
- `report.colonyFounded.cargo`: Cargo unloaded: {cargo}. Starting stock: {stock}.
- `report.routeEnded.ended`: Trade route {origin} to {destination} ended after {trips} trips. Delivered: {delivered}. Fuel burned: {fuel}.
- `report.routeEnded.destinationLost`: Trade route {origin} to {destination} ended: the destination is no longer ours. {trips} trips. Delivered: {delivered}.
- `report.routeEnded.originLost`: Trade route {origin} to {destination} ended: the origin is no longer ours. The shuttles went to the homeworld. {trips} trips.
- `report.fleetsReturnedEmpty`: {count} {mission} fleets back at {planet}. Nothing aboard.
- `report.raidWarning.bonded`: Inbound breaker fleet under bond to {house} detected near {planet}. Estimated arrival in {time}.
- `report.solarFlare`: Solar flare at {planet}. Solar Arrays at {percent}% until {when}.
- `report.collectionManifest`: Manifest for collection {period}. Paid from the account: {notes} notes. Packed on the pads: {loaded}. Short: {short}. Pickup {when}.
- `report.collectionReceipt`: Receipt for collection {period}. Royalty delivered: {royalty}. Loan paid: {loan}; still owed {principal}. Carried to the next collection: {carried}. Arrears: {arrears}.
- `report.raidWarning.sighting`: Strike fleet of {house} detected inbound to {planet}. Estimated arrival in {time}. Disperse the ships, reinforce, or meet it.
- `report.fleetSighting`: Fleet sighting: scouts of {house} counted ships worth {value} at {planet}, {when}.
- `report.conquestStoodDown.withdrawn`: Takeover of {planet} called off by {house}. What it objected to has stopped.
- `report.licenceArrived`: The designs for {research} level {level} reached the lab from {house}. The level runs in half the time.
- `report.exportSold.lambda`: Export sold to a Lambda buyer: {sold}. {proceeds} notes paid to your account. The ship comes home empty.
- `report.exportSold.independent`: Export sold to an independent buyer under your own name: {sold}. {proceeds} notes paid to your account. The ship comes home empty.
- `report.exportSold.lot`: Export sold: {sold}. {proceeds} notes paid to your account. Lot eighteen went with it: the Assay paid Mara's crew for the ore and you {fee} notes for the freight.

### `error.*` (76): Refusals: why an order cannot be given

- `error.paused`: The game is paused. Resume to give orders.
- `error.notPaused`: The game is not paused.
- `error.alreadyPaused`: The game is already paused.
- `error.unknownPlanet`: No such planet.
- `error.unknownBuilding`: No such building.
- `error.unknownQueueItem`: No such order in the queue.
- `error.maxLevel`: Already at maximum level.
- `error.requirementsNotMet`: Requirements not met.
- `error.queueFull`: Construction queue is full.
- `error.noFreeFields`: No free building fields.
- `error.insufficientResources`: Insufficient resources.
- `error.cancelHigherLevelFirst`: Cancel the higher level of this building first.
- `error.itemUnderWay`: It is already under way.
- `error.cannotMove`: It cannot move further.
- `error.levelOrder`: Levels of one building or research stay in order.
- `error.alreadyPaid`: Already paid.
- `error.unknownResearch`: No such research.
- `error.researchQueueFull`: This world's research queue is full.
- `error.researchElsewhere`: Already queued or under way at another world's lab.
- `error.unknownUnit`: No such ship or defence.
- `error.invalidCount`: Enter a whole number of at least one.
- `error.limitReached`: Limit reached.
- `error.unknownOrder`: No such order.
- `error.unknownFleet`: No such fleet.
- `error.notRecallable`: The fleet is already returning.
- `error.invalidTarget`: Not a valid target for this mission.
- `error.targetIsOrigin`: The fleet is already there.
- `error.noShips`: Select at least one ship.
- `error.notEnoughShips`: Not enough ships stationed.
- `error.fleetSlotsFull`: All fleet slots are in use.
- `error.probesOnly`: Probe missions take probes only.
- `error.missionNeedsSalvager`: Salvage needs a Salvager.
- `error.missionNeedsArmedShips`: A raid needs armed ships.
- `error.missionNeedsCargoShips`: Transport needs cargo space.
- `error.cargoExceedsCapacity`: Cargo exceeds the fleet's capacity.
- `error.insufficientFuel`: Not enough fuel for the flight.
- `error.invalidThrottle`: Speed must be between 50% and 100%.
- `error.noDebris`: No wreck field there.
- `error.nothingToProbe`: Nothing there for a probe to read. The system is surveyed and the slot holds no yard and no outpost.
- `error.systemNotSurveyed`: That system has not been surveyed. Send a probe first.
- `error.notAPlanet`: Nothing there to build an outpost on.
- `error.slotOccupied`: That planet is already held.
- `error.colonyLimitReached`: Outpost limit reached. Every outpost you found or develop needs one level of Outpost Logistics. House planets you take are kept as annexes and need none.
- `error.holdingNoBuild`: An annex runs as it was taken. Nothing is built there until it is made an outpost.
- `error.notAHolding`: That planet is not an annex.
- `error.missionNeedsColonyShip`: Needs an Outpost Ship.
- `error.noContract`: No Assay agent is waiting there.
- `error.contractCargoShort`: The cargo does not cover the consignment.
- `error.unknownResource`: Unknown resource.
- `error.sameResource`: Choose two different resources.
- `error.tradeTooSmall`: Below the Assay's minimum.
- `error.noConvoy`: No convoy in orbit.
- `error.unknownOffer`: That offer is gone.
- `error.houseClosed`: That House sells nothing to you now.
- `error.nothingToCollect`: Nothing waits there to be collected.
- `error.planetOccupied`: That planet is held by a House. Your orders do not reach it until it is retaken.
- `error.missionNeedsGarrisonShip`: Needs a Garrison Ship to hold the planet.
- `error.unknownHostile`: No such hostile fleet.
- `error.noTributeYet`: No delay can be bought before the takeover warning names its terms.
- `error.invalidName`: A name has 1 to 24 characters.
- `error.unknownGameSpeed`: Unknown game speed.
- `error.noCargoSpace`: These ships carry no cargo.
- `error.nothingToCarry`: Choose at least one resource to carry.
- `error.invalidAmount`: Amounts must be whole numbers, zero or more.
- `error.routeEnding`: The route is already ending.
- `error.nothingToMakeUp`: Nothing is owed there.
- `error.insufficientNotes`: Not enough notes on account.
- `error.licenceUnavailable`: No licence is on offer for that research now.
- `error.notTheExit`: Exports go to the homeward exit at system 1.
- `error.exportOreOnly`: An export carries metal or crystal, and nothing else.
- `error.noLambdaBuyer`: No Lambda buyer deals with a broken charter.
- `error.wouldBreakCharter`: This order ends Lambda’s sponsorship. Confirm it first.
- `error.noLot`: There is no lot to carry.
- `error.campaignOver`: The charter is sold. Your orders no longer reach anyone.
- `error.unknownDecision`: That decision is no longer open.
- `error.unknownChoice`: That is not one of the choices.

### `event.*` (48): Events in the Seam and their decisions

- `event.flare.title`: A flare at {planet}
- `event.flare.body`: Kit: the monitoring probe saw the flare. Its light is here; the charged particles are still coming.
- `event.flare.choice.shelter`: Shelter the crews: arrays offline until it passes
- `event.flare.choice.workThrough`: Work through it: arrays at half, one level burnt out
- `event.debrisCrossing.title`: Debris on the approach to {target}
- `event.debrisCrossing.body`: A survey shows grit from a recent collision in the braking corridor of a fleet in flight.
- `event.debrisCrossing.choice.longerApproach`: Chart a longer approach: a quarter longer
- `event.debrisCrossing.choice.wait`: Wait for the crossing to clear: six hours
- `event.debrisCrossing.choice.risk`: Go through: a tenth of every stack lost
- `event.distressCall.title`: A distress call near {target}
- `event.distressCall.body`: A wreck near a Breaker yard is calling for help. A probe may have seen another hull keeping station beyond it.
- `event.distressCall.choice.passOn`: Pass the coordinates to the Assay: a small fee
- `event.distressCall.choice.investigate`: Investigate: a wreck field to salvage, under the yard’s guns
- `event.warClosesRoute.title`: A war closes a route
- `event.warClosesRoute.body`: A harbour notice lists civilian freighters requisitioned by two rival Houses. Convoys will stay away for a day.
- `event.warClosesRoute.choice.ownShips`: Move freight in your own ships
- `event.warClosesRoute.choice.localBuyer`: Sell a fifth of the metal at {planet} to a local buyer, cheaply, for fuel
- `event.pumpingMine.title`: A working pump at {target}
- `event.pumpingMine.body`: A survey finds a power draw below an abandoned shaft. Someone wired the pump to the last surviving array.
- `event.pumpingMine.choice.divert`: Divert the power: the lower workings flood
- `event.pumpingMine.choice.keepPowered`: Keep it powered: dry machinery and the shift book for whoever settles there
- `event.deadCourier.title`: A dead courier near {target}
- `event.deadCourier.body`: Salvage recovered undelivered mail, with two messages giving different evacuation berths.
- `event.deadCourier.choice.viaAssay`: Deliver it through the Assay: a forwarding fee
- `event.deadCourier.choice.followSurvivor`: Follow the later registration to a survivor: a grateful reward
- `event.exposedVein.title`: A fresh vein at {target}
- `event.exposedVein.body`: A landslide beside a failed shaft matches the former surveyor’s prediction.
- `event.exposedVein.choice.sellSurvey`: Sell the survey now
- `event.exposedVein.choice.reopen`: Reopen the site: more ground for whoever settles there
- `event.derelictShip.title`: A derelict ship near {planet}
- `event.derelictShip.body`: Kit: a dead hull drifts into orbit. A wreck field worth about {amount} waits for a Salvager.
- `event.derelictShip.choice.noted`: Noted
- `event.discountedCargo.title`: Discounted cargo at {planet}
- `event.discountedCargo.body`: A dated Assay offer: crystal for metal at the plain rate, no fee, up to {amount} metal.
- `event.discountedCargo.choice.decline`: Decline
- `event.discountedCargo.choice.buy`: Take it
- `event.coolantLeak.title`: A coolant leak at {planet}
- `event.coolantLeak.body`: The refinery’s coolant loop is leaking.
- `event.coolantLeak.choice.divert`: Divert to the dock: the refinery at half for eight hours
- `event.coolantLeak.choice.repair`: Repair it now: costs metal
- `event.evacuationConvoy.title`: An evacuation convoy at {planet}
- `event.evacuationConvoy.body`: A convoy asks for fuel to carry families out of a failing claim. Their crews would work for you a while.
- `event.evacuationConvoy.choice.decline`: Decline
- `event.evacuationConvoy.choice.carry`: Give the fuel: more output at {planet} for three days
- `event.cargoAudit.title`: A cargo audit
- `event.cargoAudit.body`: The collections clerk disputes a line on the last manifest.
- `event.cargoAudit.choice.ignore`: Let it stand: the disputed line is added to the next collection
- `event.cargoAudit.choice.presentReceipt`: Present the receipt: the dispute is closed

### `lead.*` (22): The Leads tab: the investigation

- `lead.mara.name`: The last crew of system 20
- `lead.mara.scales`: Eighteen tonnes, packed for collection and never signed for.
- `lead.mara.pipe`: Mara’s crew took the pad’s pipe to keep eleven people alive in the shelter.
- `lead.mara.ticket`: Mara asked for coolant for both legs. The carrier’s reply came one sailing late.
- `lead.mara.tug`: All eleven left aboard a shipbreaker’s tug.
- `lead.mara.meeting`: Mara signed the works over to Lambda for eleven passages home.
- `lead.mara.lot`: Lot eighteen delivered; Mara’s crew paid.
- `lead.southCut.name`: South Cut, system 18
- `lead.southCut.panel`: A raid during a shift change. The ship was ready; the last shift never reached it.
- `lead.neri.name`: Neri’s partnership, Tank Farm
- `lead.neri.receipt`: Sold to Vale to pay wages after pirates took her tanker. The mine still produces.
- `lead.anik.name`: Anik’s charter, near Junction
- `lead.anik.orders`: Wound up on day 42 when a war requisitioned both her freighters. The ore had not run out.
- `lead.finding.name`: Seam Studies
- `lead.finding.1`: The grains were locked long before any foundry.
- `lead.finding.2`: Older than the stars around them.
- `lead.finding.3`: Rich veins follow old channels.
- `lead.finding.4`: The previous charter’s survey was right.
- `lead.finding.5`: Every abandoned shaft stopped above a known vein.
- `lead.finding.6`: Claims closed with ore still in the ground.
- `lead.finding.7`: A mine fails when its freight fails.
- `lead.finding.8`: Own carriers and own fuel outlast every record on file.

### `aim.*` (15): The aim line and its help

- `aim.mineOnline`: Bring the mine online.
- `aim.firstCollection`: Prepare the first collection.
- `aim.secondOutpost`: Establish a second outpost.
- `aim.ownFreighter`: Carry a load in your own Freighter.
- `aim.tender`: An independent buyer has posted a tender at the Assay. Consider it.
- `aim.seats`: Secure a yard and an exit: Forge and Registry.
- `aim.shipment`: Deliver the independent shipment through the exit.
- `aim.how.tender`: An Export from the Fleet screen or the Exports desk on Trade: Freighters or Couriers carry metal and crystal to the exit at Registry, system 1. The independent buyer pays more than Lambda's list, and independent dispatch ends Lambda’s sponsorship.
- `aim.how.seats`: Forge and Registry are House places. Take each with an Occupy mission and keep both out of any House's hands.
- `aim.how.shipment`: Send an Export to the independent tender while Forge and Registry are yours. It counts when the cargo reaches the exit at system 1 and both are still held. Orrel may stop it where it enters its systems: pay the passage or send an escort. On delivery you trade under your own registration. The charter's story ends there, and the Seam goes on without it.
- `aim.openExport`: Open an export
- `aim.ending.independent`: Independent Charter. Your receipt is on file at the Assay.
- `aim.ending.forcedSale`: Sold to {house}. The account is closed.
- `aim.ending.charterWorldLost`: The charter world is held by {house}. The claim is lost.
- `aim.label`: Aim

### `intro.*` (26): The briefing at the start of a game

- `intro.label`: Briefing
- `intro.skip`: Skip briefing
- `intro.next`: Continue
- `intro.back`: Back
- `intro.replay`: Replay the briefing
- `intro.replayHint`: The claim you signed, what you found on landing, and who else wants the Seam. Four short pages.
- `intro.sign.log1`: Claim {coords}. Bore depth and grade certified by the Assay.
- `intro.sign.log2`: Previous charter surrendered by holder. Surface equipment sold with claim.
- `intro.sign.log3`: Loan at signing: {loan}.
- `intro.sign.title`: What you sign
- `intro.sign.body`: The claim in system {system} costs more than an untouched prospect. You pick it because a crew has already found ore there. /  / Before you sign, Kit opens the loan schedule beside the survey. Every {days} days Lambda collects {royalty}% of what your mines bring up as its royalty, and another {share}% against the loan until it is paid. The rest is yours to sell. /  / The collection captain gives you her next sailing date. “While I’m in the system, call me. Once I’ve left, somebody has to bring me the message.” /  / You and the Assay clerk sign. Lambda is named on the attached schedule as the sponsor. The charter says nothing about why the last holder surrendered it.
- `intro.landing.log1`: Kit: the packing list says drill first. Or the excavator?
- `intro.landing.log2`: Kit: there’s a roof under the left landing foot. I’d like to know what’s holding it up.
- `intro.landing.title`: Someone else’s workshop
- `intro.landing.body`: Under the dust is a workshop. Someone greased the lathe and wrapped the jaws in cloth. Five work jackets hang beside the door. In one pocket, a list for the next supply ship: bootlaces, a chess set, photographs from home. /  / Kit checks the site plan against the date stamped on the roof supports. Your copy predates the workshop. Somebody has issued you a perfectly accurate map of the wrong year. /  / You can start mining straight away. What happened here can wait. It will turn up as you work.
- `intro.chart.log1`: Charter world {coords}: recognized as Lambda’s. Breakers raid everywhere.
- `intro.chart.title`: Ten systems recognized, thirty disputed
- `intro.chart.body`: Lambda’s flag protects you in ten systems. In the other thirty another House claims the same ground: Orrel, who carries the mail and the passengers home; Vale, who sells the fuel at the far stops; Quench, whose yards at Forge build the hulls. /  / They do not object to a mine. They object to what a mine starts doing: warships near their yards, fuel sold past their pumps, cargo carried home past their berths. Fixed defences raise the price of taking an outpost from you. /  / Lambda wants its royalty and its buyers. Sell your ore to anyone else and Lambda’s protection ends.
- `intro.begin.log1`: The Assay: “Charter {coords} registered. Lambda confirms delivery of your equipment. Your copy is on file.”
- `intro.begin.title`: Bring the mine online.
- `intro.begin.body`: Kit reads what the instruments find and tells you what it means.
- `intro.begin.build`: Planet: mines, and the power to run them. What you cannot afford yet waits in the queue.
- `intro.begin.collect`: Charter, on Home: what you owe, and when the collection ship comes.
- `intro.begin.reach`: Fleet: probes find what is out there; an Outpost Ship establishes an outpost. Every flight burns fuel.
- `intro.begin.time`: Builds and flights take real hours, and the Seam keeps moving while you are away. Pause freezes everything.
- `intro.begin`: Take the claim

### `term.*` (44): Glossary terms

- `term.slowMatter.name`: Slow matter
- `term.slowMatter.text`: material that briefly holds a distortion of space after the applied field is switched off. Slow iron keeps this property at ordinary temperatures.
- `term.assay.name`: The Assay
- `term.assay.text`: an independent exchange that weighs cargo, certifies its grade and keeps receipts for both parties.
- `term.chair.name`: Chair
- `term.chair.text`: the person authorized to commit a House's money and fleets.
- `term.breakers.name`: Breakers
- `term.breakers.text`: pirate crews descended from licensed shipbreakers. They steal cargo and strip captured ships for parts.
- `term.breakerYard.name`: Breaker Yard
- `term.breakerYard.text`: a place where Breakers repair ships and dismantle their prizes. Another crew can move into a cleared yard.
- `term.seam.name`: The Seam
- `term.seam.text`: a band of star systems with natural deposits of slow matter. Your charter covers forty of them.
- `term.fuel.name`: Fuel
- `term.fuel.text`: powers transit and local manoeuvres. A fleet order includes the fuel it needs to brake.
- `term.transitDrive.name`: Transit Drive
- `term.transitDrive.text`: powered rings of slow matter shorten the distance a ship must cross. Every flight needs fuel to enter and leave transit safely.
- `term.outpost.name`: Outpost
- `term.outpost.text`: a staffed site you operate on a world. A claim is the legal mining right.
- `term.reinforce.name`: Reinforce
- `term.reinforce.text`: raise an outpost's defence to the strength shown in the takeover warning.
- `term.payForDelay.name`: Pay for a Delay
- `term.payForDelay.text`: pay the displayed fee to postpone this House's action at this site.
- `term.charter.name`: Charter
- `term.charter.text`: an operating agreement signed with the Assay. A sponsor supplies claim rights, equipment and protection under the attached terms.
- `term.royalty.name`: Royalty
- `term.royalty.text`: a bill in notes on the metal and crystal newly mined under the charter. Lambda takes notes at face value, or ore on the pad at its own lower price.
- `term.loan.name`: Loan
- `term.loan.text`: the agreed value of the equipment advanced at signing. Each collection's instalment reduces the amount still owed.
- `term.consignment.name`: Consignment
- `term.consignment.text`: a specified load entrusted to a carrier for delivery.
- `term.collection.name`: Collection
- `term.collection.text`: the weekly settlement of the royalty and the loan instalment. Notes on account pay first; the collection ship picks up the ore packed on each pad for the rest.
- `term.recognizedSystem.name`: Recognized system
- `term.recognizedSystem.text`: a system where rival Houses recognize Lambda's claim. Lambda protects your flag here while its sponsorship holds.
- `term.disputedSystem.name`: Disputed system
- `term.disputedSystem.text`: a system where Lambda and another House claim operating rights. The map names the rival.
- `term.kit.name`: Kit
- `term.kit.text`: the guidance robot supplied with your charter. Kit reads contracts, equipment and survey records.
- `term.export.name`: Export
- `term.independentCharter.name`: Independent Charter
- `term.independentCharter.text`: the right to trade under your own registration, entered by the Assay when a founder holds a yard and an exit, Forge and Registry, and delivers ore under their own name.
- `term.assayNotes.name`: Assay notes
- `term.assayNotes.text`: money held on account at the Assay. Buyers at the exit pay into it when they sign for a cargo. Notes are safe from raids and survive a break with the sponsor.
- `term.export.text`: an ore shipment sold to a home-market buyer through the sector exit. The buyer and terms appear before dispatch.

### `building.*` (38): Buildings

- `building.metalMine.name`: Metal Mine
- `building.metalMine.description`: Extracts metal. Draws energy.
- `building.crystalMine.name`: Crystal Mine
- `building.crystalMine.description`: Extracts crystal. Draws energy.
- `building.fuelRefinery.name`: Fuel Refinery
- `building.fuelRefinery.description`: Refines fuel for reactors and for every transit. Yields more on cold worlds.
- `building.solarArray.name`: Solar Array
- `building.solarArray.description`: Supplies energy. Yields more close to the star.
- `building.fusionPlant.name`: Fusion Plant
- `building.fusionPlant.description`: Supplies steady power, also when stellar activity takes the Solar Arrays offline. Burns fuel.
- `building.accumulator.name`: Accumulator
- `building.accumulator.description`: Stores surplus power and releases it when supply falls short: through a solar flare, or while new works come online. Mines run at full output until the charge is spent.
- `building.metalDepot.name`: Metal Depot
- `building.metalDepot.description`: Raises metal storage. Mines stop at capacity.
- `building.crystalDepot.name`: Crystal Depot
- `building.crystalDepot.description`: Raises crystal storage. Mines stop at capacity.
- `building.fuelTank.name`: Fuel Tank
- `building.fuelTank.description`: Raises fuel storage. Refineries stop at capacity.
- `building.coldVault.name`: Bonded Warehouse
- `building.coldVault.description`: Assay seals make marked cargo hard to resell. A share of stock is safe from raids.
- `building.assemblyWorks.name`: Assembly Works
- `building.assemblyWorks.description`: Shortens construction time.
- `building.shipyard.name`: Shipyard
- `building.shipyard.description`: Builds ships and fixed defences.
- `building.researchLab.name`: Research Lab
- `building.researchLab.description`: Licensed research. Required for every field of study.
- `building.nanoforge.name`: Automated Works
- `building.nanoforge.description`: Each level halves construction time.
- `building.anchorStation.name`: Operations Centre
- `building.anchorStation.description`: Schedules local construction. Each level holds one more queued order.
- `building.sensorArray.name`: Sensor Array
- `building.sensorArray.description`: Gives earlier warning of approaching fleets.
- `building.tradePort.name`: Trade Port
- `building.tradePort.description`: Lowers Assay fees and draws more convoys.
- `building.salvageYard.name`: Recovery Dock
- `building.salvageYard.description`: Recovers damaged ships and rebuilds defences after battle.
- `building.terraformer.name`: Groundworks
- `building.terraformer.description`: Levels new ground: more building fields.

### `research.*` (56): Research

- `research.energySystems.name`: Energy Systems
- `research.heatProjection.name`: Weapons Engineering
- `research.coolingSystems.name`: Shield Systems
- `research.hullCapacity.name`: Structural Engineering
- `research.sensors.name`: Sensors
- `research.logistics.name`: Standing Orders
- `research.anchorTheory.name`: Outpost Logistics
- `research.salvageTechniques.name`: Salvage Engineering
- `research.extraction.name`: Seam Studies
- `research.researchNetwork.name`: Research Network
- `research.fortification.name`: Fortification
- `research.energySystems.description`: Increases power output: Fusion Plants more, Solar Arrays a little. Required for most other fields.
- `research.heatProjection.description`: Improves ship and battery damage.
- `research.coolingSystems.description`: Strengthens shields on ships and defences.
- `research.hullCapacity.description`: Strengthens ship hulls and defensive structures.
- `research.sensors.description`: Deeper probe reports. Each level above a target's own sensors reads one step more: stock, then fleet, defences, a reading of its strength, combat research. Two extra probes in a fleet count as one level.
- `research.logistics.description`: Pre-authorized orders let one more fleet operate away from port per level.
- `research.anchorTheory.description`: One more outpost per level.
- `research.salvageTechniques.description`: Improves wreck recovery and unlocks the Salvager.
- `research.extraction.description`: The study of the ore underfoot. More metal, crystal, and fuel on every planet.
- `research.researchNetwork.description`: Links the labs of your worlds. Each level lets one more research run at the same time, each at the lab of the world that queued it.
- `research.fortification.description`: Sturdier defences, and more of them rebuilt after a battle.
- `research.title`: Research
- `research.queue`: Under way
- `research.labs`: Lab levels {level}
- `research.start`: Research level {level}
- `research.requiresLab`: Research Lab {level}
- `research.empty`: No research under way.
- `research.waitsInLine`: Waits its turn: research ahead in the queue is still waiting for resources.
- `research.scope`: Research applies to all your worlds. Each world with a lab keeps its own queue: what you queue here is paid by {planet}, and its lab sets the time. Across your worlds, {streams} can run at the same time now; each Research Network level adds one. A field queued at one lab cannot be taken up at another.
- `research.paidBy`: at {planet}
- `research.noLab`: {planet} has no Research Lab: nothing can be researched from here until one is built.
- `research.noLabElsewhere`: {planet} has no Research Lab: nothing can be researched from here. Build one, or switch to {other}, which has a lab.
- `research.effect.fusionOutput`: Fusion Plant output +{now}%, +{next}% after.
- `research.effect.solarOutput`: Solar Array output +{now}%, +{next}% after.
- `research.effect.combatStat`: {detail} of ships and defences +{now}%, +{next}% after.
- `research.effect.sensors`: Sensors {now}, {next} after: one step deeper against the same target.
- `research.effect.fleetSlots`: Fleet slots {now}, {next} after.
- `research.effect.colonies`: Outposts allowed {now}, {next} after.
- `research.effect.cargo`: Cargo space +{now}%, +{next}% after.
- `research.effect.debris`: Wreck field from battles won +{now}%, +{next}% after.
- `research.effect.production`: Metal, crystal and fuel production +{now}%, +{next}% after.
- `research.effect.fleetFuel`: Fleet fuel use −{now}%, −{next}% after.
- `research.effect.researchNetwork`: Research at the same time: {now}, {next} after.
- `research.effect.fortification`: Defence structure +{now}%, +{next}% after. Rebuild +{now2} points, +{next2} after.
- `research.detail.heatOutput`: Weapon damage
- `research.detail.cooling`: Shields
- `research.detail.heatCapacity`: Hull and structure
- `research.keelCutting.name`: Drive Manufacturing
- `research.keelCutting.description`: Nine grades unlock the drives that successive ship designs need. Grade 1 comes with the starting equipment.
- `research.depth.name`: Transit Control
- `research.depth.description`: Improves fleet travel speed through more precise timing of the drive rings.
- `research.trim.name`: Ship Efficiency
- `research.trim.description`: Frees cargo space and reduces fuel use per flight.
- `research.effect.speed`: Speed of every ship +{now}%, +{next}% after.
- `research.grade`: Grade {level}

### `unit.*` (66): Ships and defences

- `unit.probe.name`: Survey Probe
- `unit.probe.plural`: Survey Probes
- `unit.probe.description`: Surveys systems and reports on targets. Does not fight.
- `unit.courier.name`: Courier
- `unit.courier.plural`: Couriers
- `unit.courier.description`: Small, fast cargo.
- `unit.freighter.name`: Freighter
- `unit.freighter.plural`: Freighters
- `unit.freighter.description`: Bulk cargo. A heavy hull, and slow.
- `unit.colonyShip.name`: Outpost Ship
- `unit.colonyShip.plural`: Outpost Ships
- `unit.colonyShip.description`: Carries the first crew, shelters, equipment and stores to a new site. Broken down on arrival.
- `unit.salvager.name`: Salvager
- `unit.salvager.plural`: Salvagers
- `unit.salvager.description`: Recovers wreck fields.
- `unit.garrisonShip.name`: Garrison Ship
- `unit.garrisonShip.plural`: Garrison Ships
- `unit.garrisonShip.description`: Occupies or retakes a planet after a won battle.
- `unit.interceptor.name`: Interceptor
- `unit.interceptor.plural`: Interceptors
- `unit.interceptor.description`: Cheap and fast. Strong in numbers.
- `unit.striker.name`: Striker
- `unit.striker.plural`: Strikers
- `unit.striker.description`: Hunts medium hulls.
- `unit.cruiser.name`: Cruiser
- `unit.cruiser.plural`: Cruisers
- `unit.cruiser.description`: Clears light ships.
- `unit.battleship.name`: Battleship
- `unit.battleship.plural`: Battleships
- `unit.battleship.description`: Line ship. No weakness to light hulls.
- `unit.lancer.name`: Lancer
- `unit.lancer.plural`: Lancers
- `unit.lancer.description`: Fast hunter of heavy hulls. Weak against swarms.
- `unit.siegeShip.name`: Siege Ship
- `unit.siegeShip.plural`: Siege Ships
- `unit.siegeShip.description`: Breaks planetary defences. Loses fleet battles.
- `unit.dreadnought.name`: Dreadnought
- `unit.dreadnought.plural`: Dreadnoughts
- `unit.dreadnought.description`: Heaviest line ship. Shrugs off swarms.
- `unit.flagship.name`: Flagship
- `unit.flagship.plural`: Flagships
- `unit.flagship.description`: The command ship of your main fleet. One per empire.
- `unit.flakBattery.name`: Scatter Battery
- `unit.flakBattery.plural`: Scatter Batteries
- `unit.flakBattery.description`: Cheap. Close volleys are effective against light ships.
- `unit.lanceTurret.name`: Lance Turret
- `unit.lanceTurret.plural`: Lance Turrets
- `unit.lanceTurret.description`: General-purpose light defence.
- `unit.heavyLance.name`: Heavy Lance
- `unit.heavyLance.plural`: Heavy Lances
- `unit.heavyLance.description`: General-purpose medium defence.
- `unit.thermalSink.name`: Armoured Bunker
- `unit.thermalSink.plural`: Armoured Bunkers
- `unit.thermalSink.description`: Draws and survives heavy fire. Carries light weapons.
- `unit.railBattery.name`: Arc Battery
- `unit.railBattery.plural`: Arc Batteries
- `unit.railBattery.description`: A heavy arc. Answers cruisers and lancers.
- `unit.plasmaBattery.name`: Plasma Battery
- `unit.plasmaBattery.plural`: Plasma Batteries
- `unit.plasmaBattery.description`: Answers heavy ships.
- `unit.coldScreen.name`: Planetary Shield
- `unit.coldScreen.plural`: Planetary Shields
- `unit.coldScreen.description`: A shield covering the planet. One per planet.
- `unit.deepScreen.name`: Heavy Planetary Shield
- `unit.deepScreen.plural`: Heavy Planetary Shields
- `unit.deepScreen.description`: The stronger planetary shield design. One per planet.

### `achievement.*` (32): Achievements

- `achievement.houseFounded.name`: House Founded
- `achievement.houseFounded.text`: Have a crew accept the first charter you write.
- `achievement.paidInFull.name`: Paid in Full
- `achievement.paidInFull.text`: Clear Lambda's loan.
- `achievement.neverShort.name`: Never Short
- `achievement.neverShort.text`: Pay the first four collections in full.
- `achievement.ownBottom.name`: Own Bottom
- `achievement.ownBottom.text`: Carry a load in your own Freighter.
- `achievement.lotEighteen.name`: Lot Eighteen
- `achievement.lotEighteen.text`: Deliver the stranded load.
- `achievement.passagePaid.name`: Passage Paid
- `achievement.passagePaid.text`: Bring an export through Orrel's systems on paid passage.
- `achievement.longHaul.name`: Long Haul
- `achievement.longHaul.text`: Keep one trade route running for 7 days.
- `achievement.yardAndExit.name`: The Yard and the Exit
- `achievement.yardAndExit.text`: Hold Forge and Registry.
- `achievement.noQuarter.name`: No Quarter Given
- `achievement.noQuarter.text`: Beat off 10 breaker raids.
- `achievement.held.name`: Held
- `achievement.held.text`: Beat off a House takeover.
- `achievement.threeHouses.name`: Three Houses
- `achievement.threeHouses.text`: Hold planets taken from Orrel, Vale and Quench at once.
- `achievement.brutalCharter.name`: Brutal Charter
- `achievement.brutalCharter.text`: Win the Independent Charter on Brutal.
- `achievement.wide.name`: Wide
- `achievement.wide.text`: Hold 20 worlds at once.
- `achievement.flagship.name`: Flagship
- `achievement.flagship.text`: Build a flagship.
- `achievement.flagshipBy30.name`: Flagship by Day 30
- `achievement.flagshipBy30.text`: Build a flagship before day 30.
- `achievement.records.name`: The Records
- `achievement.records.text`: Find every former charter's record.

### `scores.*` (27): Records and the Scores settings

- `scores.board.fortune`: Fortune in notes
- `scores.title`: Records
- `scores.days`: day {days}
- `scores.achievements`: Achievements
- `scores.board.independentCharterDays`: Independent Charter
- `scores.board.flagshipDays`: First flagship
- `scores.board.metalMine`: Highest Metal Mine
- `scores.board.crystalMine`: Highest Crystal Mine
- `scores.board.fuelRefinery`: Highest Fuel Refinery
- `scores.board.shipyard`: Highest Shipyard
- `scores.board.seamStudies`: Seam Studies
- `scores.board.worlds`: Most worlds at once
- `scores.board.outputPerDay`: Highest output per day
- `scores.board.largestExport`: Largest export delivered
- `scores.publish.title`: Publish on playslowmatter.com
- `scores.publish.body`: Off unless you turn it on. When on, the game sends this game's records and achievements to the Scores page under the name below, with a number made at random on this device. Nothing else leaves the phone. Test speeds and games imported from a file stay off the page.
- `scores.publish.name`: Name on the page
- `scores.publish.nameRule`: 3 to 24 letters, digits or spaces.
- `scores.publish.on`: Publish scores
- `scores.publish.off`: Stop publishing
- `scores.publish.now`: Send now
- `scores.publish.page`: Open the Scores page
- `scores.publish.sent`: Sent. The page shows it within a minute.
- `scores.publish.notSent`: Not sent. The page could not be reached, or nothing qualifies yet. The game tries again later.
- `scores.publish.not.test`: This game runs at a test clock rate or in a test build. Its scores stay on the device.
- `scores.publish.not.speed`: This game runs at a test speed. Its scores stay on the device.
- `scores.publish.not.imported`: This game came from a save file. Its scores stay on the device.

### `notes.*` (22): The Assay account

- `notes.receipt.service`: Paid service: {party}
- `notes.receipt.import`: Import at Registry
- `notes.receipt.ships`: Ships from the Quench yards
- `notes.party.convoy`: convoy
- `notes.fortune`: Fortune
- `notes.word`: notes
- `notes.receipt.contract`: Contract delivered
- `notes.name`: Notes
- `notes.account`: Assay account
- `notes.available`: On account
- `notes.earned`: Earned since the first sale
- `notes.receipts`: Receipts
- `notes.noReceipts`: No receipts yet. Notes are paid in when a buyer at Registry signs for your ore.
- `notes.body`: Assay notes are money held on account at the Assay. Buyers at the exit pay into it on delivery. Notes are safe from raids, and they stay yours whatever happens to the charter. They pay the weekly collection first, then licences, Orrel's passage, delays, mercenaries, imports and Quench ships.
- `notes.receipt.export`: Export to a {party} buyer: {sold}
- `notes.receipt.freight`: Freight fee, Mara's lot
- `notes.receipt.licence`: Licence from {party}: {research} level {level}
- `notes.receipt.passage`: Orrel's passage
- `notes.receipt.collection`: Collection, Lambda
- `notes.receipt.released`: Collection notes returned
- `notes.party.lambda`: Lambda
- `notes.party.independent`: independent

### `licence.*` (7): Research licences

- `licence.offer`: Licence from {house}: {notes} notes. The designs reach the lab {hours} hours after purchase, and level {level} then runs in half the time.
- `licence.buy`: Buy licence
- `licence.held`: Licence for level {level} from {house}: {status}
- `licence.onTheWay`: arrives in {time}
- `licence.ready`: at the lab, used when level {level} starts
- `licence.closed`: {house} sells no licences to you now.
- `licence.short`: Not enough notes on account: {notes} needed.

### `charter.*` (19): The charter panel on Home

- `charter.oreCredit`: Lambda's ore price
- `charter.oreCreditValue`: {percent}% of the ore's value: notes go further
- `charter.payFromNotes`: Pay collections from the Assay account first ({notes} notes on account). What the notes leave goes on the pads as ore.
- `charter.payArrearsNotes`: Pay arrears in notes
- `charter.title`: Charter
- `charter.standing.good`: In good standing. Lambda guards the packed loads until pickup.
- `charter.standing.suspended`: Two collections came up short. Lambda no longer guards the packed loads until the arrears are paid.
- `charter.standing.broken`: Lambda’s sponsorship has ended. Its collections have stopped. The Assay keeps your file open.
- `charter.loan`: Loan
- `charter.loanLeft`: {left} of {total} still owed
- `charter.manifest`: Next manifest
- `charter.pickup`: Pickup
- `charter.delivered`: Delivered so far
- `charter.deliveredValue`: royalty {royalty}, loan {loan}
- `charter.carried`: Carried to the next collection
- `charter.short`: {planet} is short of its load: {missing}.
- `charter.load`: Load from stock
- `charter.arrears`: Arrears: {value}.
- `charter.payArrears`: Pay arrears from {planet}

### `export.*` (12): The export desk

- `export.buyer.lambda`: Lambda buyer
- `export.buyer.independent`: Independent tender
- `export.terms.lambda`: A buyer on Lambda's approved list pays the Assay quote, less its fee: {proceeds} notes to your account at the Assay on delivery. The charter stands.
- `export.terms.independent`: The independent tender pays 10% above the Assay quote, less its fee: {proceeds} notes to your account on delivery.
- `export.risk`: Orrel can intercept the cargo where it enters its systems. An escort can fight through; passage lets it pass.
- `export.risk.broken`: Orrel can intercept the cargo where it enters its systems, and Lambda on the approach to the exit. An escort can fight through.
- `export.passage`: Pay Orrel's passage: {notes} notes (on account: {have})
- `export.carryLot`: Carry lot eighteen for Mara's crew as well. Her crew is paid for the ore; your freight fee is {fee} notes.
- `export.impound`: Order of impound. A shipment dispatched under your own registration to a buyer not on our list will be impounded by our collection captain. Our protection ends with the dispatch, in every system we hold. Collections end; the clerk will send the closing statement.
- `export.attackLambda`: An attack on a Lambda place ends our sponsorship. Our protection ends in every system we hold. Collections end; the clerk will send the closing statement.
- `export.impoundSign`: The Chair of Lambda
- `export.confirmBreak`: I understand. Sail anyway.

### `trade.*` (68): The Trade screen

- `trade.title`: Trade
- `trade.imports`: Imports at Registry
- `trade.imports.body`: Home-market goods can be bought at the exit for notes. They wait at Registry until a Collect mission brings them home in its hold. An import costs more than the same ore pays at export.
- `trade.imports.resource`: Resource
- `trade.imports.buy`: Buy for {notes} notes
- `trade.imports.bought`: Bought. It waits at Registry.
- `trade.imports.waiting`: Waiting at Registry: {goods}.
- `trade.collect`: Send a Collect mission
- `trade.quench`: Quench yards at Forge
- `trade.quench.body`: Quench sells hulls you have the research for, at a yard price, in notes. The ships wait at Forge until a Collect mission flies them home.
- `trade.quench.closed`: Quench sells nothing to you while its yards are at war with you.
- `trade.quench.buy`: Buy one for {notes} notes
- `trade.quench.bought`: Bought. It waits at Forge.
- `trade.quench.waiting`: Waiting at Forge: {ships}.
- `trade.acceptNotes`: Pay {notes} notes instead
- `trade.exports`: Exports
- `trade.exports.body`: Ore leaves the Seam through the exit at Registry, system 1. Lambda's approved buyers pay the Assay quote less its fee, in notes, into your account at the Assay as soon as they sign. The quote does not move however much you sell. An independent buyer pays more, and ends Lambda's sponsorship. Notes buy research licences from the Houses and Orrel's passage, and a raid cannot touch them.
- `trade.exports.bodyBroken`: Lambda's sponsorship has ended. Its buyers are closed to you. Independent buyers still take ore at the exit at Registry, system 1, above the Assay quote, and pay your account in notes on delivery.
- `trade.exports.notes`: {notes} notes
- `trade.exports.lambda`: Lambda buyer
- `trade.exports.independent`: Independent tender
- `trade.exports.sample`: For {amount} metal: notes paid into your account.
- `trade.exports.risk`: The flight takes hours and fuel. Orrel can stop an independent cargo where it enters its systems.
- `trade.exports.riskBroken`: The flight takes hours and fuel. Orrel can stop the cargo where it enters its systems, and Lambda on the approach to the exit.
- `trade.exports.count`: Exports delivered: {all}, of them independent: {independent}.
- `trade.exports.plan`: Plan an export
- `trade.exchange`: Exchange
- `trade.fee`: Assay fee here: {percent}%.
- `trade.feeRaised`: Doubled for {time}: your seal is struck.
- `trade.price`: {percent}% of base
- `trade.amount`: Amount
- `trade.confirm`: Trade
- `trade.want`: You want
- `trade.give`: You give for it
- `trade.resource`: Resource
- `trade.howMuch`: How much
- `trade.most`: Most you can get: {amount} {want}
- `trade.cost`: Costs {cost} {give}. You hold {have}.
- `trade.cannotAfford`: You hold {have} {give}: not enough for {amount} {want}. The most it buys here is {most}.
- `trade.confirmTrade`: Give {give} for {get}
- `trade.convoy`: Convoy
- `trade.noConvoy`: No convoy in orbit. The Assay sends one about every 18 hours.
- `trade.convoyStopped`: Seal struck. Convoys stay away for {time}.
- `trade.convoyAt`: Convoy {convoy} holds at {planet}. Leaves in {time}.
- `trade.noOffers`: Nothing left on offer.
- `trade.offer.swap`: Swap
- `trade.offer.swapText`: {sell} for {buy} at base rates, no fee. Up to {max}.
- `trade.offer.batch`: Ship batch
- `trade.offer.batchText`: {count} {unit} at 80% of cost, delivered to this planet.
- `trade.offer.mercenaries`: Bonded escort
- `trade.offer.mercenariesText`: {ships}. They guard this planet for {hours} hours and go nowhere else.
- `trade.accept`: Accept
- `trade.raid`: Raid the convoy
- `trade.escort`: Escort: {ships}.
- `trade.raidWarning`: The Assay strikes the raider's seal: no convoys for {stop} days and fees doubled for {fee}.
- `trade.raidNoShips`: No armed ships at {planet}.
- `trade.raidConfirm`: Raid
- `trade.contracts`: Consignments
- `trade.noContracts`: No consignments posted.
- `trade.contract`: {amount} {resource} to {target}, for {reward} {rewardResource}
- `trade.rate`: 1,000 {sell} buys {buys} {buy} here, after the {fee}% fee.
- `trade.after`: Left after: {left} {sell}. Rates after: {sell} {sellPrice}%, {buy} {buyPrice}% of base.
- `trade.state.ready`: Ready
- `trade.state.needsMore`: Needs stock or ships moved first
- `trade.state.tooLate`: Cannot be met in time
- `trade.feasible`: {planet} holds {percent}% of the {resource} asked. Its cargo ships carry {space} at once; one way takes {oneWay}.
- `trade.pays`: Pays {times} times the exchange rate.
- `trade.wholeOnly`: One fleet from one planet delivers it whole; part loads do not count.

### `fleet.*` (70): The Fleet screen

- `fleet.title`: Fleet
- `fleet.stationed`: Stationed at {planet}
- `fleet.none`: No ships stationed.
- `fleet.inFlight`: In flight
- `fleet.noneInFlight`: No fleets in flight.
- `fleet.slots`: Slots {used} / {total}
- `fleet.slotsFullUntil`: All fleet slots are in use. The next one is free in about {time}. Standing Orders research adds slots.
- `fleet.arrivesIn`: Arrives {time}
- `fleet.returnsIn`: Back {time}
- `fleet.recall`: Recall
- `fleet.newMission`: New mission
- `fleet.mission`: Mission
- `fleet.target`: Target
- `fleet.system`: System
- `fleet.slot`: Slot
- `fleet.ships`: Ships
- `fleet.all`: All
- `fleet.cargo`: Cargo
- `fleet.throttle`: Speed
- `fleet.oneWay`: One way
- `fleet.fuel`: Fuel
- `fleet.capacity`: Capacity
- `fleet.arrival`: Arrival
- `fleet.forecast`: Forecast
- `fleet.forecastResult`: {outcome}. Expected losses: {ours} ours, {theirs} theirs.
- `fleet.forecastNone`: No probe report with fleets and defences for this target.
- `fleet.launch`: Launch
- `fleet.launched`: Fleet launched.
- `fleet.launchedWith`: Fleet launched with {cargo}.
- `fleet.launchedEmpty`: Fleet launched. No cargo aboard.
- `fleet.intel`: Latest probe report
- `fleet.noIntel`: No probe report on this target. Whatever is there, you would be finding out the hard way.
- `fleet.loot`: Loot on a win: {loot}, by the report.
- `fleet.lootCapped`: Loot on a win: {loot}, all the cargo space will take. There is more than that.
- `fleet.contract`: Consignment: {amount} {resource} for {reward} {rewardResource}. Deadline in {time}.
- `fleet.cargoSpace`: {loaded} / {capacity} loaded, {left} space left
- `fleet.cargoOver`: {loaded} / {capacity} loaded: {over} over capacity
- `fleet.noCargoSpace`: Select ships with cargo space to load anything.
- `fleet.fill`: Fill
- `fleet.fillTitle`: Fill the space left with {resource}, as far as the stock allows
- `fleet.slotsHeldByRoutes`: Every fleet slot is held by a trade route. End one, or research Standing Orders.
- `fleet.routes`: Trade routes
- `fleet.tab.missions`: Missions
- `fleet.badge.armed`: Armed ships
- `fleet.badge.unarmed`: Unarmed ships
- `fleet.routes.none`: No trade routes. A route keeps ships shuttling between two of your planets until you end it.
- `fleet.route.new`: New trade route from here
- `fleet.route.explain`: Each trip loads what is above the reserve, up to the cargo space, and pays its fuel at departure. With nothing to carry, or no fuel for the trip, the shuttle waits here and burns nothing. A route holds one fleet slot until it ends.
- `fleet.route.needsTwo`: A trade route needs a second planet.
- `fleet.route.noCarriers`: No cargo ships here.
- `fleet.route.carry`: Carry, keeping a reserve here:
- `fleet.route.reserve`: Keep
- `fleet.route.plan`: Round trip {time}. Fuel {fuel} a trip, about {perHour} an hour while flying. Up to {capacity} a trip, {throughput} an hour.
- `fleet.route.start`: Start route
- `fleet.route.started`: Route started.
- `fleet.route.outbound`: Under way, arrives in {time}
- `fleet.route.returning`: Returning, home in {time}
- `fleet.route.docked`: Waiting at {origin} for surplus or fuel, looks again in {time}
- `fleet.route.ending`: Ending after this trip
- `fleet.route.totals`: {trips} trips. Delivered: {delivered}. Fuel burned: {fuel}.
- `fleet.route.burn`: About {fuel} fuel an hour while flying.
- `fleet.route.end`: End route
- `fleet.noTargetFor`: Nowhere this mission can go from here.
- `fleet.noTargetList`: Nowhere to go from here yet: {missions}.
- `fleet.chooseValidTarget`: Choose a valid target
- `fleet.roomAt`: Room at {planet}: {room}.
- `fleet.notTaken`: {mission} takes Probes only.
- `fleet.forecastFrom`: Forecast, from a report {age} old
- `fleet.arrivesAt`: arrives {when}
- `fleet.homeAt`: home again {when}

### `mission.*` (20): Missions

- `mission.transport.name`: Transport
- `mission.transport.description`: Deliver resources to one of your planets and return.
- `mission.station.name`: Station
- `mission.station.description`: Move this fleet to the selected world and keep it there. Its cargo is unloaded there.
- `mission.probe.name`: Probe
- `mission.probe.description`: Survey a system. At a breaker yard or a House outpost, report what the sensors read.
- `mission.raid.name`: Raid
- `mission.raid.description`: Attack a breaker yard or a House outpost. On a win, carry loot home.
- `mission.salvage.name`: Salvage
- `mission.salvage.description`: Collect a wreck field.
- `mission.colonise.name`: Establish Outpost
- `mission.colonise.description`: Establish an outpost on a free planet. The Outpost Ship is broken down on landing for part of its cost; that and the cargo become the outpost's first stock. Escorts stay there.
- `mission.deliver.name`: Deliver
- `mission.deliver.description`: Bring the Assay the goods a consignment asks for, before the deadline. Payment rides home with the fleet.
- `mission.collect.name`: Collect
- `mission.collect.description`: Fly to the exit at Registry for imports bought there, or to Forge for ships bought from the Quench yards, and bring them home.
- `mission.occupy.name`: Occupy
- `mission.occupy.description`: Take a House outpost, or retake one of yours. Needs armed ships and a Garrison Ship, which is consumed on a win.
- `mission.export.name`: Export
- `mission.export.description`: Fly ore to the homeward exit at Registry and sell it to a home-market buyer. The buyer pays your Assay account in notes on delivery, and the ship comes home empty.

### `hostile.*` (23): Hostile fleets and takeovers

- `hostile.banner`: Breakers inbound to {planet}. Arrival {time}.
- `hostile.size`: {count} hulls
- `hostile.more`: {count} more inbound. Next arrival {time}. All on Fleet.
- `hostile.listTitle`: Incoming
- `hostile.unknown`: Strength unknown. A Sensor Array reads incoming fleets.
- `hostile.payTributeNotes`: Pay {notes} notes instead
- `hostile.conquest.scouts`: Survey craft of {house} near {planet}. Expected arrival {time}.
- `hostile.conquest.ultimatum`: Takeover warning for {planet} from {house}. Fleet expected {time}.
- `hostile.conquest.launched`: Takeover fleet of {house} inbound to {planet}. Arrival {time}.
- `hostile.tribute`: Delay from {house}: {tribute}, from the outpost's own stock. {days} days. This outpost. This House only.
- `hostile.tributeShort`: The outpost does not hold enough. Ship it there first.
- `hostile.payTribute`: Pay for a delay
- `hostile.notLaunched.scouts`: No fleet launched yet. Reinforce the outpost before the terms are issued and the House stands down.
- `hostile.notLaunched.ultimatum`: No fleet launched yet. A delay costs half now what it costs after launch.
- `hostile.bannerBonded`: Breakers under bond to {house} inbound to {planet}. Arrival {time}.
- `hostile.demand.warships`: Objects to warships based within reach of its places. Move them away before the terms, or defend the outpost.
- `hostile.demand.fuelSales`: Objects to fuel sold from this outpost. Stop selling, or defend it.
- `hostile.demand.retake`: Wants back the outpost you took from it. Defend it, or pay the terms.
- `hostile.demand.war`: At war since you took its places. Defend the world, or pay for a delay. Paying does not end the war.
- `hostile.war`: At war. {taken} of our worlds taken so far.
- `hostile.demand.charterBroken`: Lambda has withdrawn protection and is moving against the systems it covered. Defend the world, or pay.
- `hostile.requiredDefence`: Required defence {need}; the outpost has {have}.
- `hostile.bannerSighting`: {house} strike fleet inbound to {planet}. Arrival {time}.

### `attention.*` (35): Attention items on Home

- `attention.title`: Needs attention
- `attention.none`: Nothing needs you just now.
- `attention.more`: And {count} more.
- `attention.hostile`: Breakers inbound to {planet}, contact {when}.
- `attention.conquest`: Takeover fleet inbound to {planet}, arrival {when}.
- `attention.tribute`: A delay for {planet} can be bought until arrival, {when}.
- `attention.exposed.breakers`: {planet} is exposed: its stock draws breakers and its defence does not deter them.
- `attention.storageFull`: {resource} storage on {planet} is full. Production there is wasted.
- `attention.storageSoon`: {resource} storage on {planet} fills {when}.
- `attention.convoy`: Convoy {convoy} holds at {planet}, leaves {when}.
- `attention.contract`: Consignment: {amounts} to {target}, due {when}.
- `attention.energy`: Mines on {planet} run at {percent}% for want of energy.
- `attention.idle`: Nothing is building on {planet}.
- `attention.researchIdle`: No research under way.
- `attention.shipsIdle`: Cargo ships idle at {planet}, with fleet slots free.
- `attention.letters`: {count} unread letters.
- `attention.openDefence`: Open defences
- `attention.openConquest`: Open the takeover
- `attention.openThreat`: Open the threat panel
- `attention.openStorage`: Open storage
- `attention.openOffers`: Open offers
- `attention.openEnergy`: Open energy
- `attention.openQueue`: Open the queue
- `attention.openResearch`: Open research
- `attention.openFleet`: Open fleet
- `attention.openLetters`: Read them
- `attention.export`: Your save game has not been exported for {hours} hours or more. It lives only in this browser.
- `attention.export.native`: Your save game has not been exported for {hours} hours or more. It lives only on this phone.
- `attention.notifyOff`: Notifications are off in the phone's Settings. Nothing reaches you while the game is closed.
- `attention.openAlerts`: Notifications
- `attention.openSaves`: Export a copy
- `attention.collectionShort`: {planet} is short of its collection load. Pickup {when}.
- `attention.openCharter`: Open the charter
- `attention.decision`: Waiting for your answer: {event}. Default {when}.
- `attention.openDecision`: Answer

### `factor.*` (13): Kit's probe readings (keys from version 1)

- `factor.assess.none`: No reading. A probe first.
- `factor.assess.light.1`: Light. We outgun it twice over.
- `factor.assess.light.2`: Light. I would send what we have and not worry.
- `factor.assess.light.3`: Light. It will not see the second round.
- `factor.assess.even.1`: Even. I would not.
- `factor.assess.even.2`: Even. Whoever brings more guns takes it, and that is not us yet.
- `factor.assess.even.3`: Even. I would wait for one more hull.
- `factor.assess.heavy.1`: Heavy. We would hurt it and lose.
- `factor.assess.heavy.2`: Heavy. Not with this fleet.
- `factor.assess.heavy.3`: Heavy. The records show founders who tried. Not with this.
- `factor.assess.beyond.1`: Beyond us.
- `factor.assess.beyond.2`: Beyond us. Do not send anything.
- `factor.assess.beyond.3`: Beyond us, for now. Count the guns again in a week.

### `houseColony.*` (18): House places

- `houseColony.tally`: Tally
- `houseColony.proof`: Proof
- `houseColony.seal`: Seal
- `houseColony.standard`: Standard
- `houseColony.registry`: Registry
- `houseColony.scale`: Scale
- `houseColony.brine`: Brine
- `houseColony.temper`: Temper
- `houseColony.anneal`: Anneal
- `houseColony.forge`: Forge
- `houseColony.mailstop`: Mailstop
- `houseColony.junction`: Junction
- `houseColony.longHaul`: Long Haul
- `houseColony.terminus`: Terminus
- `houseColony.reserve`: Reserve
- `houseColony.tankFarm`: Tank Farm
- `houseColony.pumpStation`: Pump Station
- `houseColony.lastStop`: Last Stop

### `colonyName.*` (36): Default outpost names

- `colonyName.rime`: Rime
- `colonyName.lantern`: Lantern
- `colonyName.hoarfrost`: Hoarfrost
- `colonyName.landfall`: Landfall
- `colonyName.firn`: Firn
- `colonyName.longDawn`: Long Dawn
- `colonyName.polynya`: Polynya
- `colonyName.secondLight`: Second Light
- `colonyName.verglas`: Verglas
- `colonyName.lowSun`: Low Sun
- `colonyName.sastrugi`: Sastrugi
- `colonyName.farLamp`: Far Lamp
- `colonyName.graupel`: Graupel
- `colonyName.stillwater`: Stillwater
- `colonyName.moraine`: Moraine
- `colonyName.quietHarbour`: Quiet Harbour
- `colonyName.serac`: Serac
- `colonyName.waymark`: Waymark
- `colonyName.nunatak`: Nunatak
- `colonyName.morningWatch`: Morning Watch
- `colonyName.tarn`: Tarn
- `colonyName.cirque`: Cirque
- `colonyName.patience`: Patience
- `colonyName.goodLanding`: Good Landing
- `colonyName.redRidge`: Red Ridge
- `colonyName.westCut`: West Cut
- `colonyName.highPlain`: High Plain
- `colonyName.copperHill`: Copper Hill
- `colonyName.splitRock`: Split Rock
- `colonyName.dryCreek`: Dry Creek
- `colonyName.newField`: New Field
- `colonyName.longReach`: Long Reach
- `colonyName.threeForks`: Three Forks
- `colonyName.dustBay`: Dust Bay
- `colonyName.roundHill`: Round Hill
- `colonyName.crosswind`: Crosswind

### `convoy.*` (13): Convoy names

- `convoy.fairWeight`: Fair Weight
- `convoy.longPatience`: Long Patience
- `convoy.steadyHand`: Steady Hand
- `convoy.lateButWhole`: Late But Whole
- `convoy.evenKeel`: Even Ballast
- `convoy.trueMeasure`: True Measure
- `convoy.slowTide`: Slow Tide
- `convoy.plainDealing`: Plain Dealing
- `convoy.fullTare`: Full Tare
- `convoy.standingOrder`: Net Weight
- `convoy.patientMargin`: Patient Margin
- `convoy.secondScale`: Second Scale
- `convoy.badge`: Convoy {convoy} at {planet}, leaves {when}

### `admin.*` (22): Admin page (test builds)

- `admin.instant`: Instant, free building
- `admin.instantHint`: For this game: buildings, research and shipyard orders placed from now on cost nothing and finish in seconds. Requirements and queue limits still apply. A game with this on is never published.
- `admin.title`: Admin
- `admin.intro`: Settings for playtesting, kept in this browser only. They will be hidden before a release.
- `admin.link`: Playtest settings: queue sizes, game speeds.
- `admin.open`: Open admin
- `admin.currentGame`: This game
- `admin.currentSpeed`: Game speed now
- `admin.currentSpeedHint`: Applies at once. Builds and flights already under way keep their times. Warnings stay in real hours.
- `admin.speedChanged`: Game speed set to {speed}.
- `admin.rules`: Rules
- `admin.buildQueue`: Build queue base slots
- `admin.buildQueueHint`: Queue slots are this plus the Operations Centre level.
- `admin.researchQueue`: Research queue slots
- `admin.researchQueueHint`: Per world with a lab, including the one under way.
- `admin.default`: Default {value}.
- `admin.speeds`: Game speeds offered on New Game
- `admin.speedsHint`: At least one stays offered.
- `admin.save`: Save
- `admin.reload`: Reload to apply
- `admin.reset`: Restore defaults
- `admin.saved`: Saved. Reload to apply the rules.

### `alert.*` (2)

- `alert.convoyArrived`: A convoy holds in orbit
- `alert.contractOffered`: A consignment is posted

### `app.*` (3)

- `app.renderError`: This screen could not be shown ({reason}). Your save game is safe and the game is still running.
- `app.reload`: Reload
- `app.planet`: Planet

### `away.*` (12)

- `away.log`: Away {time}. Log follows.
- `away.title`: While you were away
- `away.new`: new outpost
- `away.quiet`: Nothing to report.
- `away.built`: Finished: {list}.
- `away.stockChange`: Stock, after what was spent:
- `away.more`: {count} earlier entries are in the Inbox.
- `away.empire`: Elsewhere
- `away.lettersTitle`: Letters
- `away.lettersMore`: And {count} more in the inbox.
- `away.inbox`: Open the Inbox
- `away.continue`: Continue

### `battle.*` (15)

- `battle.attacker`: Attacker
- `battle.defender`: Defender
- `battle.player`: Your forces
- `battle.pirates`: Breakers
- `battle.start`: Engaged
- `battle.lost`: Destroyed
- `battle.rebuilt`: Rebuilt or recovered: {list}
- `battle.columns`: Units engaged, and how many were left
- `battle.unitLine`: {start} → {left}
- `battle.tech`: combat tech {level}. Engaged → left:
- `battle.rounds`: Rounds fought: {rounds}.
- `battle.loot`: Loot: {loot}.
- `battle.debris`: Wreck field left in orbit: {debris}.
- `battle.house`: A House
- `battle.traders`: Assay escort

### `category.*` (3)

- `category.economy`: Economy
- `category.industry`: Industry
- `category.colony`: Outpost

### `changes.*` (3)

- `changes.title`: Change log
- `changes.open`: Change log
- `changes.back`: Back to admin

### `class.*` (5)

- `class.light`: light
- `class.medium`: medium
- `class.heavy`: heavy
- `class.capital`: capital
- `class.structure`: structures

### `clock.*` (2)

- `clock.rate`: x{rate}
- `clock.rateLabel`: The clock runs at x{rate}

### `coords.*` (2)

- `coords`: {system}:{slot}
- `coords.long`: System {system}, slot {slot}

### `dashboard.*` (29)

- `dashboard.title`: Dashboard
- `dashboard.empire`: Empire
- `dashboard.day`: 24 h
- `dashboard.week`: 7 days
- `dashboard.noData`: No production recorded yet.
- `dashboard.flat`: No change in 24 h
- `dashboard.vs24h`: vs 24 h ago
- `dashboard.full`: Storage full. Production is wasted.
- `dashboard.fullIn`: {stock} of {cap}. Full in {time}.
- `dashboard.stockOf`: {stock} of {cap}.
- `dashboard.energyShort`: {supply} supplied, {demand} drawn. Mines run at this share.
- `dashboard.energyOk`: {spare} to spare. Mines at full output.
- `dashboard.shortageTitle`: Energy shortage: output at {percent}%
- `dashboard.shortageExplain`: Mines and the refinery draw more energy than the planets supply, so each runs at {percent}% of its rate. Base income is not affected. Production lost each hour:
- `dashboard.shortageFix`: Build Solar Arrays, or a Fusion Plant once Energy Systems 3 is researched. Each building card shows the energy its next level draws or supplies.
- `dashboard.shortageBand`: Energy shortage
- `dashboard.production`: Production per hour
- `dashboard.potential`: {resource} with full energy
- `dashboard.storage`: Stock and storage
- `dashboard.storageOf`: {resource} stock against capacity
- `dashboard.stock`: Stock
- `dashboard.capacity`: Capacity
- `dashboard.energy`: Energy supply and demand
- `dashboard.supply`: Supplied
- `dashboard.demand`: Drawn
- `dashboard.building`: Building
- `dashboard.empireOf`: Empire {what}
- `dashboard.firstFull`: First to fill: {planet}, in {time}.
- `dashboard.planetFull`: {planet} is full. Production there is wasted.

### `decisions.*` (4)

- `decisions.title`: Decisions
- `decisions.deadline`: Answer {when}, or: {choice}.
- `decisions.made`: {event}: {choice}.
- `decisions.answerOnHome`: Answer on Home.

### `difficulty.*` (8)

- `difficulty.calm.name`: Calm
- `difficulty.calm.description`: More production, later and weaker raids.
- `difficulty.standard.name`: Steady
- `difficulty.standard.description`: The intended pace.
- `difficulty.hard.name`: Hard
- `difficulty.hard.description`: Less production, earlier and stronger raids.
- `difficulty.brutal.name`: Brutal
- `difficulty.brutal.description`: Little margin. The Houses press early.

### `energy.*` (3)

- `energy.barCovered`: Accumulator: {stored} left
- `energy.barStored`: · stored {stored}/{capacity}
- `energy.barShortage`: Short: mines at {percent}%

### `fastForward.*` (3)

- `fastForward.label`: Test speed
- `fastForward.speed`: x{speed}
- `fastForward.title`: Test mode: run the clock faster than the game's own speed. Switch back to save and return to normal.

### `feedback.*` (8)

- `feedback.title`: Send this to the developer
- `feedback.body`: Test build. The picture, your note and this game's save go to the developer at playslowmatter.com, so the moment can be replayed. Nothing is sent unless you tap Send. See playslowmatter.com/privacy.
- `feedback.note`: What happened, or what you expected
- `feedback.send`: Send
- `feedback.dismiss`: Not now
- `feedback.sending`: Sending
- `feedback.share`: Share instead
- `feedback.failed`: Not sent: {reason}. Try again, or share the files instead.

### `forecast.*` (8)

- `forecast.title`: Storage, next 24 hours: {planet}
- `forecast.label`: Stock of each resource on {planet} as a share of its storage, hour by hour for the next 24 hours
- `forecast.now`: Now
- `forecast.full`: Full
- `forecast.firstFull`: {resource} storage is full in {time}.
- `forecast.fullNow`: {resource} storage is full now.
- `forecast.never`: No storage fills at these rates.
- `forecast.note`: At current rates, before payments, raids and deliveries.

### `galaxy.*` (37)

- `galaxy.title`: The Seam
- `galaxy.region`: Region {region} · {name}
- `galaxy.system`: System {system}
- `galaxy.unsurveyed`: Unsurveyed
- `galaxy.home`: Home
- `galaxy.empty`: Empty
- `galaxy.noPlanets`: No planets in this system.
- `galaxy.planet`: Planet, {fields} fields
- `galaxy.yours`: Your planet
- `galaxy.base`: Breaker yard
- `galaxy.baseDestroyed`: Breaker yard, broken
- `galaxy.debris`: Wreck field {debris}
- `galaxy.intel`: Report from {time}
- `galaxy.probe`: Probe
- `galaxy.probeRead`: Probe for a reading
- `galaxy.probeAgain`: Probe again
- `galaxy.raid`: Raid
- `galaxy.salvage`: Salvage
- `galaxy.summary`: {planets} planets
- `galaxy.summaryBases`: {planets} planets · breaker yard
- `galaxy.colonise`: Establish Outpost
- `galaxy.deliver`: Deliver
- `galaxy.select`: Show
- `galaxy.colonyTag`: Outpost
- `galaxy.contract`: Assay agent waiting for {amount} {resource}
- `galaxy.houseColony`: {name}, outpost of {house}
- `galaxy.occupied`: {planet}, held by {house}
- `galaxy.occupy`: Occupy
- `galaxy.retake`: Retake
- `galaxy.probeSent`: Probe away from {planet}. Arrives in {time}.
- `galaxy.noProbes`: No probe at any of your planets. The Shipyard builds them.
- `galaxy.probesElsewhere`: No probes here. {planet} has some: switch to it to send one.
- `galaxy.yardMark`: Breaker yard
- `galaxy.noArmed`: No armed ships at {planet} to send.
- `galaxy.matchup`: Against the armed ships at {planet}: {outcome}, by the report.
- `galaxy.sendTo`: Send ships here
- `galaxy.stationed`: Stationed:

### `game.*` (2)

- `game.title`: Slow Matter
- `game.tagline`: One planet, one charter, one debt.

### `games.*` (16)

- `games.title`: Games
- `games.body`: Up to {max} games are kept on this device. Each one runs on while you play another, and its warnings still reach you.
- `games.defaultName`: Game {number}
- `games.detail`: Day {day} · {difficulty} · game speed {speed}
- `games.open`: open
- `games.lastOpened`: last opened {time}
- `games.unreadable`: This save cannot be read by this version.
- `games.openAction`: Open
- `games.rename`: Rename
- `games.save`: Save name
- `games.cancel`: Cancel
- `games.delete`: Delete
- `games.deleteConfirm`: Delete {name}? It cannot be brought back.
- `games.deleteYes`: Delete this game
- `games.new`: Start a new game
- `games.full`: {max} games are kept. Delete one to start or import another.

### `home.*` (15)

- `home.empire`: Empire
- `home.planet`: Planet
- `home.fleet`: Ships
- `home.queue`: Queue
- `home.threat`: Breakers
- `home.full`: full
- `home.fullIn`: full in {time}
- `home.building`: {building} {level}, {time}
- `home.waiting`: {count} waiting
- `home.queueEmpty`: Build queue empty
- `home.threat.early`: Too early
- `home.threat.quiet`: No raid expected
- `home.threat.deterred`: Deterred
- `home.threat.exposed`: Exposed
- `home.trends`: Trends

### `house.*` (4)

- `house.lambda.name`: House Lambda
- `house.quench.name`: House Quench
- `house.vale.name`: House Vale
- `house.orrel.name`: House Orrel

### `inbox.*` (16)

- `inbox.title`: Inbox
- `inbox.empty`: No reports yet.
- `inbox.reports`: Reports
- `inbox.correspondence`: Correspondence
- `inbox.noLetters`: No correspondence.
- `inbox.filter.all`: All
- `inbox.filter.combat`: Combat
- `inbox.filter.fleet`: Fleet
- `inbox.filter.build`: Build
- `inbox.filter.trade`: Trade
- `inbox.filter.correspondence`: Correspondence
- `inbox.planetFilter`: Planet
- `inbox.allPlanets`: All planets
- `inbox.emptyFilter`: Nothing here under this filter.
- `inbox.filter.terms`: Terms
- `inbox.filter.leads`: Leads

### `intel.*` (14)

- `intel.stock`: Stock
- `intel.ships`: Fleet
- `intel.defences`: Defences
- `intel.research`: Combat research level {level}
- `intel.hidden`: Not read at this detail
- `intel.depth`: Reading depth {detail} of 4.
- `intel.faint`: Too faint to read. The target's sensors outclass ours.
- `intel.level.yard`: Yard tier {level}.
- `intel.level.holding`: Outpost level {level}.
- `intel.more`: A deeper reading would show {next}. Each Sensors level above the target's own, or two more probes in the fleet, reads one step deeper.
- `intel.step.1`: the fleet
- `intel.step.2`: the defences
- `intel.step.3`: a reading of its strength
- `intel.step.4`: their combat research

### `leads.*` (1)

- `leads.empty`: No leads yet. The site has more to tell.

### `list.*` (1)

- `list.none`: nothing

### `mark.*` (4)

- `mark.hostile`: hostile inbound
- `mark.exposed`: exposed
- `mark.full`: storage full
- `mark.idle`: build queue empty

### `nav.*` (18)

- `nav.overview`: Overview
- `nav.planet`: Planet
- `nav.inbox`: Inbox
- `nav.settings`: Settings
- `nav.research`: Research
- `nav.shipyard`: Shipyard
- `nav.fleet`: Fleet
- `nav.galaxy`: Galaxy
- `nav.trade`: Trade
- `nav.dashboard`: Dashboard
- `nav.system`: System
- `nav.admin`: Admin
- `nav.changes`: Changes
- `nav.unread`: {count} unread
- `nav.queueEmpty`: The build queue here is empty
- `nav.home`: Home
- `nav.map`: Map
- `nav.sites`: Sites

### `newGame.*` (9)

- `newGame.difficulty`: Difficulty
- `newGame.speed`: Game speed
- `newGame.speedNote`: Game speed scales production and build times. Raid warnings stay in real hours.
- `newGame.clockRateReset`: This device's clock rate is at x{rate}. Starting a game sets it back to x1, so the game runs at the speed chosen here.
- `newGame.start`: Sign the charter
- `newGame.back`: Back
- `newGame.loadError`: The saved game could not be read ({reason}). Starting a new game replaces it.
- `newGame.test`: test
- `newGame.charter`: You sign with the Assay for a proven claim. Lambda supplies the equipment, credit and protection. Its buyer terms are attached. / Your old freight shift on Earth has closed. Your share of this mine could buy a ship of your own.

### `notify.*` (9)

- `notify.otherGame`: {game}: {title}
- `notify.idle.build.title`: Build queue empty
- `notify.idle.build`: {planet}: the last building is done. Nothing waits in the queue.
- `notify.idle.research.title`: Research queue empty
- `notify.idle.research`: The last study is filed. Nothing waits in the research queue.
- `notify.idle.shipyard.title`: Shipyard idle
- `notify.idle.shipyard`: {planet}: the last order has left the Shipyard. It stands idle.
- `notify.full.title`: Store full
- `notify.full`: {planet}: the {resource} store is full. What the mines bring up now has nowhere to go.

### `outcome.*` (18)

- `outcome.attacker`: attacker wins
- `outcome.defender`: defender holds
- `outcome.draw`: no decision
- `outcome.rate`: {resource} {now}/h, {next}/h after.
- `outcome.energy`: Energy after: {balance}.
- `outcome.energyShort`: Energy after: {balance}. Mines at {percent}%.
- `outcome.restores`: Restores {amounts} an hour.
- `outcome.payback`: Pays back in {time}.
- `outcome.noPayback`: Does not pay back until energy is fixed.
- `outcome.holds`: Holds {now}, {next} after.
- `outcome.holdsFor`: Holds {now} ({nowTime} of output), {next} ({nextTime}) after.
- `outcome.protects`: Protects {now} of each, {next} after.
- `outcome.faster.assemblyWorks`: Build times {percent}% shorter.
- `outcome.faster.nanoforge`: Build, ship and defence times {percent}% shorter.
- `outcome.faster.shipyard`: Ship and defence times {percent}% shorter.
- `outcome.faster.researchLab`: Research times {percent}% shorter, for research this planet pays.
- `outcome.fields`: Uses 1 field. {left} left.
- `outcome.othersFall`: The rest falls by {amounts} an hour, for want of energy.

### `overview.*` (19)

- `overview.production`: Production
- `overview.stock`: Stock
- `overview.perHour`: Per hour
- `overview.capacity`: Capacity
- `overview.protected`: Protected
- `overview.energy`: {supply} supplied, {demand} drawn
- `overview.energyShortage`: Energy shortage. Mines and refinery at {percent}%.
- `overview.reports`: Latest reports
- `overview.allReports`: All reports
- `overview.threat`: Breaker threat
- `overview.defenceValue`: Defence
- `overview.deterrence`: Deters raids at
- `overview.unprotected`: Unprotected stock
- `overview.fleets`: Fleets
- `overview.colonies`: Outposts {colonies} of {allowed}, besides the charter world
- `overview.coloniesUnderway`: {count} outpost fleet underway
- `overview.convoy`: Convoy {convoy} holds at {planet} for {time}.
- `overview.toTrade`: Trade
- `overview.energyShortageLoss`: Energy short: mines and refinery run at {percent}%. Lost each hour: {lost}. Build Solar Arrays or a Fusion Plant.

### `paused.*` (2)

- `paused.banner`: Paused. Time is frozen.
- `paused.resume`: Resume

### `payLine.*` (5)

- `payLine.title`: Payment line
- `payLine.body`: {planet} pays its build queue, research, and Shipyard from one stock, oldest order first. An item goes when it heads its own queue.
- `payLine.about`: covered in about {time}
- `payLine.covered`: covered now
- `payLine.notProduced`: a resource it needs is not produced

### `pinned.*` (9)

- `pinned.title`: Open items
- `pinned.raid`: Breakers inbound to {planet}, contact {when}.
- `pinned.conquest`: Takeover fleet for {planet}, arrival {when}. Delay fee: {tribute}.
- `pinned.convoy`: Convoy {convoy} holds at {planet}, leaves {when}.
- `pinned.contract`: Consignment: {amount} {resource} to {target}, due {when}.
- `pinned.openDefence`: Open defence
- `pinned.openTribute`: See the delay
- `pinned.openOffers`: Open offers
- `pinned.deliver`: Deliver

### `planet.*` (34)

- `planet.homeworld`: First Light
- `planet.holding.title`: Annex of {house}
- `planet.holding.body`: Taken from {house} and kept as it was. It needs no outpost place. Its mines and arrays run as taken and nothing is built here. The House left its stores, enough to refuel a fleet. Carry the output away with transports or a trade route. Ships stationed here are its only defence.
- `planet.holding.develop`: Make it an outpost
- `planet.holding.developHint`: Making it an outpost uses one outpost place: {used} of {allowed} are in use.
- `planet.holding.full`: All {allowed} outpost places are in use. Another level of Outpost Logistics frees one.
- `planet.fields`: Fields
- `planet.queue`: Queue
- `planet.level`: Level {level}
- `planet.queued`: +{count} queued
- `planet.build`: Build level {level}
- `planet.opens`: Level {level} opens: {list}.
- `planet.opensNeeds`: {name} (also needs {list})
- `planet.requires`: Requires {list}
- `planet.affordableIn`: Starts when affordable, in {time}.
- `planet.exceedsStorage`: Waits in the queue: the cost exceeds storage capacity.
- `planet.notProduced`: Waits in the queue: a resource it needs is not being produced.
- `planet.full`: Full
- `planet.colony`: Outpost {coords}
- `planet.lost`: Lost planet
- `planet.rename`: Rename
- `planet.renameSave`: Save
- `planet.renameReset`: Default name
- `planet.renameLabel`: Name
- `planet.energyDrawn`: −{amount}
- `planet.energySupplied`: +{amount}
- `planet.energyDrawnTitle`: Energy this level adds to the planet's demand
- `planet.energySuppliedTitle`: Energy this level adds to the planet's supply
- `planet.queueUnpaid`: Queue level {level}
- `planet.waitsInLine`: Waits its turn: an item ahead in the queue is still waiting for resources.
- `planet.fuelBurned`: −{amount}/h
- `planet.fuelBurnedTitle`: Fuel per hour this level adds to what the Fusion Plants burn
- `planet.routeFuel`: Trade routes from here burn about {fuel} fuel an hour while flying.
- `planet.pad`: Packed for collection: {load}.

### `preset.*` (8)

- `preset.label`: Presets
- `preset.probe`: Probe the nearest unsurveyed system
- `preset.freight`: All freighters, full cargo
- `preset.repeat`: Repeat the last mission
- `preset.deliver`: Deliver the next consignment
- `preset.filled`: Filled in: {mission} to {target} with {ships}{cargo}. Check it, then launch.
- `preset.withCargo`: , carrying {cargo}
- `preset.cut`: Fewer ships are here than last time: the count is cut to what there is.

### `queue.*` (26)

- `queue.empty`: Nothing under construction.
- `queue.waiting`: Waiting
- `queue.cancel`: Cancel
- `queue.confirmCancel`: Cancel, refund {percent}%
- `queue.confirmCancelUnpaid`: Cancel, nothing was paid yet
- `queue.moveUp`: Move up
- `queue.moveDown`: Move down
- `queue.moveTop`: Move to the top
- `queue.payFirst`: Pay first
- `queue.payFirstHint`: First in this world's payment line, ahead of everything queued before it. Paid as soon as the stock covers it.
- `queue.keep`: Keep
- `queue.waitingForResources`: No. 1 in the payment line: {when}
- `queue.unpaid`: Unpaid, waiting
- `queue.needsStorage`: needs more storage
- `queue.waitsFor`: Waits for {item} in {queue}: queued earlier, so paid first. That one {when}.
- `queue.paidIn`: is paid in {time}
- `queue.waitsForMany`: Waits for {count} items queued earlier in {queue}, paid first: {items}. The stock covers all of them in {when}.
- `queue.allPaidIn`: about {time}, build times aside
- `queue.and`:  and 
- `queue.inLine`: No. {place} in the payment line
- `queue.name.building`: the build queue
- `queue.name.research`: research
- `queue.name.order`: the Shipyard
- `queue.cancelWithLater`: Cancel, with {count} later levels
- `queue.confirmCancelLevels`: Cancel {count} levels? Each is refunded by the usual rule.
- `queue.passedOver`: Too big for storage: passed over until a depot is built

### `region.*` (5)

- `region.1.name`: The Outcrop
- `region.2.name`: The Drift
- `region.3.name`: The Gallery
- `region.4.name`: The Dip
- `region.5.name`: The Face

### `resource.*` (4)

- `resource.metal`: Metal
- `resource.crystal`: Crystal
- `resource.fuel`: Fuel
- `resource.energy`: Energy

### `resourceBar.*` (4)

- `resourceBar.routes`: routes −{fuel}/h
- `resourceBar.scope`: Stock on {planet}
- `resourceBar.protected`: {amount} out of raiders' reach
- `resourceBar.notFilling`: not filling

### `seam.*` (15)

- `seam.label`: The forty systems of the Seam
- `seam.home`: charter world
- `seam.colony`: outpost
- `seam.yard`: breaker yard
- `seam.yardTier`: breaker yard
- `seam.house`: House outpost
- `seam.fleet`: fleet in flight
- `seam.exit`: homeward exit
- `seam.unknown`: dim: unsurveyed
- `seam.filter.all`: All
- `seam.filter.colonies`: My worlds
- `seam.filter.unsurveyed`: Unsurveyed
- `seam.filter.yards`: Yards
- `seam.filter.sites`: Outpost sites
- `seam.probeTime`: A probe from {planet} takes {time}.

### `settings.*` (32)

- `settings.title`: Settings
- `settings.pause.title`: Pause
- `settings.pause.body`: Pausing freezes the game. Nothing is produced, built, or attacked, and every countdown holds. While paused, no orders can be given.
- `settings.pause.action`: Pause the game
- `settings.resume.action`: Resume the game
- `settings.game.title`: This game
- `settings.game.difficulty`: Difficulty
- `settings.game.speed`: Game speed
- `settings.game.seed`: Seed
- `settings.game.time`: Game time
- `settings.clockRate.title`: Clock rate
- `settings.clockRate.body`: This device's clock runs faster than the wall clock. Everything comes sooner by the same factor: production, builds, flights, raids and their warnings, also while the game is closed. Notifications follow. Back to x1 keeps the time gained.
- `settings.clockRate.label`: Clock rate
- `settings.clockRate.option`: x{rate}
- `settings.saves.title`: Saves
- `settings.saves.body`: This game is stored on this device after every order. Export the save file to keep it safe or to move it to another device.
- `settings.saves.export`: Export save
- `settings.saves.import`: Import save
- `settings.saves.importFailed`: Import failed: {reason}.
- `settings.saves.exportFailed`: Export failed: {reason}.
- `settings.saves.failed`: The save game could not be stored on this device.
- `settings.alerts.title`: Browser alerts, while this page is open
- `settings.alerts.body`: Battles, raid warnings, and anything that changes who holds a world arrive as signals. Convoys and consignments can alert too. Browser alerts, while this page is open: they show while the tab is in the background.
- `settings.alerts.on`: Alerts are on
- `settings.alerts.off`: Alerts are off
- `settings.alerts.enable`: Turn alerts on
- `settings.alerts.disable`: Turn alerts off
- `settings.alerts.unsupported`: This browser cannot show alerts.
- `settings.alerts.title.native`: Notifications
- `settings.alerts.body.native`: Raids, takeover warnings, and anything that changes who holds a world reach this phone while the game is closed. They are worked out ahead, from what happens if you do nothing, and every order you give redraws them. Empty queues, full stores, and convoys in orbit are told the same way.
- `settings.saves.savedAt`: Save game stored on this device, {time}.
- `settings.saves.exportedAt`: Save file last exported: {time}.

### `sheet.*` (10)

- `sheet.title`: Mission
- `sheet.close`: Close
- `sheet.noShips`: No ships at {planet} that this mission takes.
- `sheet.pickShips`: Choose the ships.
- `sheet.fuel`: fuel {fuel}, {oneWay} one way
- `sheet.openForm`: Open in the Fleet form
- `sheet.launched`: Launched.
- `sheet.refused`: {mission} is not possible here: {reason}
- `sheet.sinkHint`: {minutes} minutes of every flight are entering and leaving transit. The crossing takes the rest.
- `sheet.anchorWatch`: Outposts beyond the charter world need their own defence.

### `shipyard.*` (29)

- `shipyard.title`: Shipyard
- `shipyard.ships`: Ships
- `shipyard.defences`: Defences
- `shipyard.orders`: Orders
- `shipyard.defenceStatus`: Defence of this world
- `shipyard.empty`: No orders.
- `shipyard.later`: Not yet available
- `shipyard.noneYet.ship`: No ship can be built here yet. What each one needs is listed below.
- `shipyard.noneYet.defence`: No defence can be built here yet. What each one needs is listed below.
- `shipyard.here`: {count} here
- `shipyard.onOrder`: {count} on order
- `shipyard.order`: Order {count}
- `shipyard.queueOrder`: Queue {count}
- `shipyard.max`: Max
- `shipyard.quantity`: Quantity
- `shipyard.perUnit`: {time} each
- `shipyard.progress`: {built} of {total}
- `shipyard.perPlanet`: Limit {count} per planet
- `shipyard.perEmpire`: Limit {count} per empire
- `shipyard.unarmed`: Unarmed
- `shipyard.total`: {total} in all, {each} each
- `shipyard.leftAfter`: Left after the order: {amounts}.
- `shipyard.figures`: Figures
- `shipyard.classWords`: Class: {class}.
- `shipyard.bonusWords`: {factor} times the damage against {class}.
- `shipyard.beats`: At equal value, beats {units}.
- `shipyard.losesTo`: Loses to {units}.
- `shipyard.holds`: At equal value, holds against {units}.
- `shipyard.fallsTo`: Falls to {units}.

### `site.*` (4)

- `site.solar`: Solar Arrays {value}
- `site.refinery`: Fuel Refineries {value}
- `site.trait`: {resource} {value}
- `site.explain`: Nearer the star, Solar Arrays give more and Fuel Refineries less. Further out, the cold works the other way. Against a planet in slot 5.

### `sites.*` (15)

- `sites.title`: Outpost sites
- `sites.from`: times from {planet}
- `sites.none`: No free planets in surveyed systems. Probes widen the list.
- `sites.sort.time`: Nearest
- `sites.sort.fields`: Most fields
- `sites.sort.solar`: Best for solar
- `sites.sort.cold`: Best for fuel
- `sites.where`: Where
- `sites.fields`: Fields
- `sites.solar`: Solar
- `sites.cold`: Refinery
- `sites.trait`: Trait
- `sites.time`: Outpost Ship
- `sites.yards`: Yards here
- `sites.yardTiers`: breaker yard

### `stat.*` (8)

- `stat.heatOutput`: Damage
- `stat.heatCapacity`: Hull
- `stat.cooling`: Shields
- `stat.speed`: Speed
- `stat.cargo`: Cargo
- `stat.fuelUse`: Fuel use
- `stat.bonus`: x{factor} vs {class}
- `stat.structure`: Structure

### `system.*` (14)

- `system.region`: {region}
- `system.previous`: Previous system
- `system.next`: Next system
- `system.home`: This planet's system
- `system.strip`: Systems of the Seam
- `system.sceneLabel`: System {system} with its star and planets on their orbits
- `system.unsurveyedNote`: Unsurveyed. Only your own worlds show here until a probe reports.
- `system.openPlanet`: Open planet
- `system.pickHint`: Select a planet on its orbit or in the list. Arrow keys move between systems.
- `system.slots`: Slots in this system
- `system.debrisField`: Wreck field
- `system.fleetsHere`: {count} fleets · next {time}
- `system.prevShort`: System
- `system.nextShort`: System

### `tab.*` (7)

- `tab.planet`: Buildings
- `tab.shipyard`: Shipyard
- `tab.research`: Research
- `tab.trade`: Trade
- `tab.system`: System
- `tab.galaxy`: Seam
- `tab.sites`: Sites

### `territory.*` (5)

- `territory.recognized`: Recognized: {house}
- `territory.disputed`: Disputed: {house} against House Lambda
- `territory.legend.recognized`: recognized
- `territory.legend.disputed`: disputed
- `territory.exit`: Homeward exit

### `threat.*` (9)

- `threat.state.early`: No raid expected. Breakers keep away from a new charter for its first days.
- `threat.state.quiet`: No raid expected. Stock is below what draws breakers.
- `threat.state.deterred`: Deterred. Defence is above the line.
- `threat.state.exposed`: Exposed. Stock draws breakers and defence does not deter them.
- `threat.bar.defence`: Defence at {percent}% of what deters a raid.
- `threat.bar.stock`: Unprotected stock at {percent}% of what draws one.
- `threat.wayOut.raid`: Raise defence to the line, or spend, ship, or bond stock until it falls below the mark.
- `threat.details`: Figures, in metal equivalent
- `threat.row.stockLine`: Draws breakers at

### `time.*` (11)

- `time.day`: Day {day}
- `time.now`: Day {day} · {clock}
- `time.momentDay`: {day} {clock}
- `time.momentDate`: {date} {clock}
- `time.units.d`: {n}d
- `time.units.h`: {n}h
- `time.units.m`: {n}m
- `time.units.s`: {n}s
- `time.inAt`: in {time}, at {clock}
- `time.inAtDay`: in {time}, at {clock} {day}
- `time.inPaused`: in {time} of game time, paused

### `trait.*` (7)

- `trait.oreRich.name`: Ore-rich
- `trait.crystalline.name`: Crystalline
- `trait.cryogenic.name`: Icy
- `trait.dense.name`: Dense
- `trait.barren.name`: Barren
- `trait.ruins.name`: Ruins
- `trait.lapsedWorks.name`: Abandoned Mine

### `verdict.*` (9)

- `verdict.flawless`: Clean. Not a hull of ours lost.
- `verdict.easy`: Easy. They were outclassed.
- `verdict.hard`: Hard-won. It cost us.
- `verdict.narrow`: Narrow. One more round and it goes the other way.
- `verdict.stalemate`: Neither side could finish it.
- `verdict.close`: Close. They paid nearly as much as we did.
- `verdict.outmatched`: Outmatched. We barely marked them.
- `verdict.crushed`: Crushed. We did not touch them.
- `verdict.shares`: By value we lost {ours}% of what we had there, they lost {theirs}%.

### `waiting.*` (5)

- `waiting.title`: Waiting for resources
- `waiting.hint`: Each planet pays in the order things were queued: buildings, research, and Shipyard orders alike.
- `waiting.paysIn`: Paid in {time}
- `waiting.afterEarlier`: After the one above
- `waiting.behindQueue`: Behind its own queue

