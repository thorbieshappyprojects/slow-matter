# Slow Matter: Player Review

> **Spoiler note:** like `STORY_REVIEW.md`, this file discusses the sealed parts of the story. Sealed points are marked (S).

Status: written 2026-12-03 as a companion to `STORY_REVIEW.md`. It reads the story the way a player meets it: in order, with no access to the sealed files, asking "why is this happening to me?" at each step. It decides nothing. Every suggestion has a number (**P1**, **P2**, ...) so it can be accepted or rejected one at a time.

Basis: `STORY_REVIEW.md` (2026-12-03) and the project copies of `STORY.md` (draft 2) and `GAME_DESIGN.md` (draft 1). I did not see the repository, `CAMPAIGN.md`, `en.json` or the build. Where a point depends on text I have not read, it says **check**.

Effort tags: **[T]** text only, **[D]** data or rename, **[R]** rules or code.

## Contents

1. Verdict
2. Motivation: why each faction does what it does
3. Lore and pseudo-physics
4. The research tree
5. A world that shows progress
6. Wording and names
7. Answers to the 45 open questions
8. Findings that are not in the review
9. Suggested order of work

---

## 1. Verdict

The world is good. The physics has one invented step and nine rules that follow from it. The sealed answer (the ore is occupied, and staying cold costs memory) explains the clocks, the logs, the blank founder and the rotating crews with one idea. That is rare and worth protecting.

As a player I lose the thread in four places:

1. **I do not see the story.** Letters are hidden from the default inbox view and some are dropped. Nothing else in this file matters until that is fixed (review 7.1).
2. **I do not know what I am for.** I have a debt I cannot pay and no stated aim.
3. **The Chairs' behaviour looks arbitrary until act 5.** My creditor takes my worlds while I am working them, and says nothing about why.
4. **The research tree belongs to a different game.** It is a generic space tree with three drive lines that contradict the canon. Nothing I research is about slow matter.

The ten decisions that would change the most:

| # | Decision | Proposal | Effort |
|---|---|---|---|
| 1 | Show the story | Letters in "All", first line in the away summary, no Chair letter ever dropped | P25 [R] |
| 2 | What the debt is | The return is a lien on holdings, not a bill | P1 [T] |
| 3 | Why the Chairs take worlds | One sentence early: two Chairs race for the same unsecured holdings, because every holding is keel ore | P2 [T] |
| 4 | What tribute is | A "stay" (bought time). "Cure" is the real fix: defence | P3 [T] |
| 5 | Drives | Replace three drive lines with Keel Cutting (what you can build) and Depth (how fast it goes) | P21 [D] |
| 6 | First ship | The charter kit includes the licence for the lightest keel, so the first yard level builds a ship | P22 [D] |
| 7 | A person near the founder | The Factor: a Lambda agent who came with the kit by ship | P9 [T, some R] |
| 8 | Fusion | Light Well: power from controlled thaw (S: it thaws occupants) | P20 [D] |
| 9 | Wrecks | A thaw is rarely complete. What survives is the keel, and that is the debris | P11 [T] |
| 10 | Acts | An act never starts before its content has been delivered | P27 [R] |

---

## 2. Motivation: why each faction does what it does

### 2.1 Two facts the story has but does not use

Both follow from text that is already canon. Together they give every faction a motive a player can understand in one sentence.

**Fact 1: the Seam breaks the foundry monopoly.** The Tenured are rich because flipping matter needs foundries that cost more than planets, and they license every keel (History 4). In the Seam the ore is already flipped and a keel can be cut with no foundry (History 6). So the Seam is the one place where a keel can exist without a Chair's licence. Every Chair must either control that supply or lose its position. Nothing in the player-facing text says this.

**Fact 2 (S): the Tenured cannot afford to be here.** Their wealth is their continuity. The Seam eats memory. That is why Chairs lend instead of settling, why staff rotate out within 90 days, why the Assay rotates its crews, and why the people who actually work the Seam arrive blank and are replaceable. To an immortal, a founder is a way to mine the Seam without standing in it.

From these two facts:

> **Lambda rations keels. Quench corners them. Breakers sell them. The Assay weighs them. The Vigil takes them back.**

Each faction's behaviour toward the player is then the same behaviour seen from one holding.

### 2.2 Faction by faction

| Faction | What I see it do | Why, as a player understands it today | Gap | Proposal |
|---|---|---|---|---|
| Founder (me) | Build, expand, fight | "Make the charter worth something" | No aim after day 0. The debt cannot be paid. | P1, P8 |
| Lambda Chair | Lends, sends statements, seizes exposed holdings | It wants to be paid | Seizing a working debtor's collateral defeats the stated motive until act 5 | P1, P2, P3 |
| Quench Chair | Takes what I cannot hold, thanks me | It is greedy | Clear but shallow. Why does a house at the far end of the Seam care about my second world? | P2, P5 |
| Breakers | Raid stock, rebuild yards | They have nothing | Said to raid for keels, but only ever take stock | P6 |
| The Assay | Trades, carries a note | The fee | Fine. No hint before the sealed reveal that its scales are wrong. | P7 |
| The Vigil (S) | Strikes gathered fleets | None needed | The trigger (ship value, not defences) needs one physical sentence | P15 |
| People near me | Unnamed crews write dispatches | n/a | Nobody interprets anything for me | P9 |

### 2.3 Proposals

**P1 [T]. The return is a lien, not a bill.**

- Today the briefing says the Chair "expects it paid", the statement says "No action is required", and there is no way to pay (review 7.4.1). The player concludes that tribute is the payment. It is not.
- The rules already describe a lien. The return is restated each week as 30 days of production, so it grows as I grow and can never be cleared. Nothing is ever collected. Its only effect is that holdings stand as security. At the Registry it is struck and Lambda's conquests stop.
- Say so. Briefing: "The Lambda Chair holds a lien on everything you build beyond this world." Statement: "No payment is due. The return stands as a lien on holdings."
- This also answers Q75 without a "pay" command. A creditor that never asks for payment is more unsettling than one that does, and it fits "power is far away and polite".

**P2 [T]. Lambda's motive in layers, each true, each replacing the last.**

| Layer | When | What the player is told | Source |
|---|---|---|---|
| 1. Security | Day 0 | Holdings secure the return. An unsecured holding is forfeit. | Clause 3, P1 |
| 2. The race | First holding | "If the Chair does not secure it, another will." Any Chair may take an abandoned holding, so Lambda collects before Quench does. | Clause 3 ("any Chair") |
| 3. The licence | Tally, Scale | Every holding is keel ore. Unsecured ore feeds breakers, and breakers sell to Quench. | Fact 1; Scale record (S) |
| 4. The Standard (S) | Act 5 | The office keeps holders small because gathered keels draw the Vigil. | Existing canon |
| 5. The Chair (S) | Act 6 | The Chair sent itself blank to judge. | Existing canon |

- Layer 2 is the missing one. It makes seizure rational for a creditor on the first day it matters, and it needs one sentence in the Lambda `firstColony` letter.
- Layer 3 gives Tally and Scale something to reveal that is about the world and not only about the player.
- Quench gets its own line in `quenchHello`: it is not my creditor, it collects under "any Chair may take it" (review Q35).

**P3 [T]. "Cure" and "stay" are two things.**

- Today "cure" is Lambda's word for tribute. But tribute cures nothing: it costs one day of the holding's production and buys 5 days (review 7.4.4).
- Use both legal words correctly. **Cure** is raising the defence above the threshold; it ends the matter. A **stay** is paying to postpone execution for 5 days.
- Lambda: "Notice of deficiency, holding 22:4. Cure: secure the holding. A stay is available until execution, at one day's yield." Quench keeps "consideration".
- Statement line: "Stay fees received this period: 41,200. Fees are not applied to the return." That is Lambda's whole character in one line, and it stops the player from thinking tribute pays the debt.
- Interface label: "Stay" instead of "Tribute", or keep "Tribute" if plain words must win. See W4.

**P4 [R]. The two Chairs answer an attack differently** (Q98).

- **Lambda records it.** The next statement carries "Damages recorded: ..." added to the return. For 5 days its reviews skip the 72-hour grace: any holding below threshold is reviewed at once. The letter is a beat and is never dropped. This also makes `colonyRaided` ("recorded against your charter") true.
- **Quench answers it.** Within 24 hours it sends a stock raid, with the normal warning, against the planet the attack launched from. Then it thanks me. This reuses the breaker raid rules with a Quench label.
- Different reactions are character. Today both Chairs react the same way, which is almost not at all.

**P5 [T] (S). Why Quench sails.** **Check** whether the sealed text says why Quench wants one sailing to the Hearth. If it does not: among immortals, the youngest house stays the youngest forever. No seat ever falls vacant. Quench cannot wait its way up, so it must break the table, and a hoard of unlicensed keels landed in the Hearth ends the foundry monopoly in a day. That motive is one sentence, it follows from the word "Tenured", and it makes Quench more than greedy.

**P6 [T, small R]. Make "breakers strip wrecks for keels" true.**

- Rules: if raiders win a battle at my planet, the debris field from that battle is gone when they leave. The report says "Wreck field stripped."
- Text: breakers raid planets for stock (a closed founder has no kit) and wrecks for keels (their only buyer wants keels). Two wants, two behaviours.

**P7 [T]. Give the Assay one tell.** From act 2, convoy reports carry two weights: "Weighed out: 30,000. Weighed in: 29,997. Within tolerance." It costs nothing, it sits in a screen the player opens every day, and the Scale or Seal record can later say what the tolerance is for (S: weights in the Seam never close).

**P8 [T]. Give the founder an aim in each act.** One imperative line under the day counter, in the instruments' voice. It is a note to self, which fits a founder who cannot trust their memory.

| Act | Aim line |
|---|---|
| 1 | Work the charter world. Find out who capped the bore. |
| 2 | Hold a second world. |
| 3 | Find the previous holder. See what Tally keeps. |
| 4 | Keep what you hold. Read the Seal. |
| 5 | Find out what answers mass. |
| 6 | Reach the Registry. Reach Forge. |

**Check** that the note or the notebook tells the player in plain words that Lambda's holdings keep records and that a won battle there yields one. If the player has to guess that attacking their creditor is the way forward, most will not.

**P9 [T, some R]. The Factor** (Q26, Q73, Q86, Q100).

- **Who.** Canon rule 7 says an anchor is delivered by ship. So a ship reached the charter world before I woke, and someone flew it. That person is the Factor: a Lambda agent on a 90-day posting, left with the kit to see the charter worked. "Factor" is an old word for an agent who runs an estate for an owner who is somewhere else.
- **Why this one.** They came by ship, so they remember, so they can know the names (Q73). Briefing page 2 becomes their handover note, which explains its confident opinions. They are paid by my creditor, so "no friends" holds.
- **What they do.** One line above the figures on probe reports, battle reports at a holding, the first survey, the first old works, the first notice of deficiency. They assess; they do not count: "Light. We out-heat it twice over." "Even. I would not." "Beyond us."
- **They are fallible.** They guess that old works are "an earlier charter's, probably". Proof shows they are wrong (Q28). The instruments never lie and never interpret. The Chairs interpret in their own interest. The Factor interprets honestly and is sometimes wrong. That is a fourth channel with a fourth kind of truth, so it does not break "three channels, three truths".
- **They do not know the sealed truth.** They know the 90-day rule and think it is house custom.
- **They forget (S), in three beats and no more.** In act 4 a report repeats an earlier one word for word. In act 5 they ask whether they already sent the reading on Standard. In act 6 their relief date passes and they do not mention it.
- **Voice.** First person, past tense, tired, exact. Never explains twice.

**P10 [T] (S). Clause 3 cuts both ways.** Clause 3 says any Chair may take a holding its owner cannot protect. The founder is the Lambda Chair's own pattern. So every holding I took from Lambda and Quench was taken lawfully, by a Chair. One line in the Registry record would close that loop: "The takings at Tally, Proof, Seal and Standard are in order. Clause 3." **Check** whether the record already says it.

---

## 3. Lore and pseudo-physics

### 3.1 What holds

- **The invented step is small and honest.** Negative temperature, population inversion, tachyons and slowed light are real. The Flip joins them with one made-up move. "Light speed is a floor" is the tachyon picture stated plainly.
- **Stored energy.** A real inversion stores energy and gives it back as coherent light. Rule 8 (thaw releases coherent light) is exactly that. Good.
- **Sink and surface.** For a tachyon, removing energy speeds it up and adding energy slows it toward light speed. Rule 3 (coolant to leave, energy to arrive) matches.
- **The tenth rule (S).** One cause explains four public hints: no cooling needed, slow clocks, skipped log entries, blank founders.

One sentence would protect the physics from a reader who knows that a negative-temperature system is "hotter than hot": *the slow state is locked; it keeps its energy until heat unlocks it.* `STORY.md` already says "locks there". Put the same word in the Terms entry for slow matter.

### 3.2 Problems and fixes

**P11 [T]. Thaw against "keels recoverable".**

- Rule 8: thaw turns slow matter back into ordinary matter. Rule 9: a thawed ship is wreckage. But breakers strip wrecks for keels, and the log says "Three hulls thawed. Keels recoverable: two." If the keel thawed, there is no keel. This is the largest hole in the public physics, and the keel economy rests on it.
- Fix: **a thaw is rarely complete.** Heat breaks the hull's control of the keel. The ship drops out of flight. Part of the keel flashes to light; the rest stays slow, in pieces, and that is what a wreck is worth.
- This gives the debris rule a meaning: the 30% that becomes debris is the keel that did not thaw. Defences leave no debris because they have no keel. Call the field "wreck field" and count it in keels in the log.
- (S) It also sharpens the sealed horror without new text: every salvaged keel is a damaged occupant, and Quench is hoarding them.

**P12 [T]. "Heavier is slower" against the ship table.**

- A Courier (light, cheap) flies at 300. A Lancer (medium, sixteen times the cost) flies at 400. A Battleship at 280 beats a Freighter at 160. Mass alone does not order the table (review 7.3.3).
- Fix the rule, not the table: **a ship is as fast as its keel is deep for the mass it carries.** Warships are mostly keel. Haulers are a small keel under a large warm load. Add the engineer's line: "Cargo is warm. Warm is slow."
- That explains every speed in the table with no data change, and it is the tachyon rule again: ordinary matter carries energy, and energy slows slow matter.

**P13 [T] (S). One law for forgetting.**

- A cast mind arrives blank. Orders arrive intact. The log loses 1 entry in 20. Staff last 90 days. The Absent will forget themselves. These are five effects with no stated common rule. A fixed toll would wipe small records and dent large ones, which is the opposite of what happens.
- Fix: **what occupied matter holds, it spends; what only passes, it taxes. The cost grows with time in contact.** A mind must be held in the anchor's keel while a body is prepared, so it is spent. An order passes in an instant, so it is taxed lightly. Crews near the ore lose a little every day. The Absent have been in contact longest.
- One variable (contact time) then explains all five, and the 90-day rule becomes a number someone once measured.

**P14 [T] (S). Memory is the coolant.**

- Rule 10 says the occupant "sorts heat like Maxwell's demon and pays for it in memory". Landauer's principle, as quoted in `STORY.md`, is about the cost of erasing memory, which is the reverse direction.
- There is a real result that fits better: an ordered, blank memory can be spent like fuel to cool something, and it ends up scrambled (Bennett's analysis of the demon, 1982; **check** the reference before it goes into the real-physics list).
- So the Absent are not forgetting as a side effect. Their memories are what they are burning to stay cold, and when their own run short, anything ordered nearby will do: clocks, logs, people. "Proximity costs" stops being a spooky extra and becomes the same rule.

**P15 [T] (S). Say why the Vigil ignores guns.** The rules already have it right: defences do not count when the Vigil chooses a target, and they leave no debris. Both are true because a defence has no keel. One line in the Standard record: "Guns do not draw it. Keels do." It also tells the player what to do in act 5 (trade stationed ships for defences), which is the reverse of what acts 2 to 4 taught. That reversal is good and should be said aloud.

**P16 [T]. A charter lapses. It is never seized.**

- Clause 2 says no Chair may seize the charter world. But issue 3 was closed and the world reissued. And issues 1 and 2 are "lost to breakers", although in the rules breakers take stock, never a world, and raids never destroy buildings. In the game as built, nobody can lose a charter world on day 6.
- Fix: the statute has one way out, and all three earlier issues took it. **A charter lapses when its world is not worked.** Issue 3 capped the bore and stopped. Issues 1 and 2 were stripped by raids and walked away, most likely with the raiders. "Lost to breakers" then means what it should: they joined them.
- It keeps clause 2 intact, it means all three earlier issues may still be out there, and it is true to the game: the only way to lose is to stop playing.

**P17 [T]. Forty-one days, forty-one hours.** `firstResearch` says forty-one days of work are on file. Proof pays out 41 hours of research time. A player will notice the factor of 24. Either pay it in the words of the record ("Forty-one days of work. Forty-one hours of it survived the file.", which is also a proximity-cost hint) or change one number.

**P18 [T]. Who crews my ships?** (S) If every cast into the Seam arrives blank, crews cannot be cast in. Public text should settle it: crews come by ship on Assay passage and sign for 90 days, like everyone else. Then the Anchor Station does not receive work crews. It receives **orders**, and each level holds one more order (see Q45). The founder runs every holding by cast order, which is why the founder's mind never needs to travel.

**P19 [T]. Say what fuel is.** "Coolant and braking energy" is two jobs with no substance. Use review proposal A: fuel is a light cryogen (hydrogen and helium isotopes). It cools a keel to sink and burns to brake. It fits the Lambda Chair's helium foundries and the Fuel Refinery working best on cold worlds.

**P20 [D]. Light Well instead of Fusion Plant** (review proposal B, Q31, Q81, Q93).

- Rename the Fusion Plant to **Light Well**: a plant that thaws Seam ore under control and catches the coherent light (rule 8). It consumes fuel because a controlled thaw needs coolant to stay controlled. So the existing rule (burns fuel) stays, and proposal A and B are compatible.
- (S) After Proof the player knows what the wells burn. One log line then does the work: "Light Wells in service: 4. Ore thawed to date: 1,240 t." No new mechanic. The player's own power grid becomes part of the question the endings ask.
- In play it needs a reason to exist next to solar (Q93). Give it two: output that does not depend on the sun factor, so cold fuel worlds run on it, and immunity to solar flares if that event is built. Numbers belong to the balance bot.
- With that, no energy-storage building is needed (Q81). One building fewer is better than one more.

**Small points**

- **The fixed 15 minutes** in every flight (`900 +` in the travel formula) is the sink and the surface. Say so once: "Fifteen minutes of every flight are the sink and the surface. The crossing takes the rest."
- **"Shallow Drive"** cannot fly by rule 2. Solved by P21.
- **Statement 3** (day 21) says an earlier issue "closed at a similar stage". The issues closed on days 6, 9 and 41. **Check** what "stage" means there.
- **"Capped"** is used for issue 3's bore, for the Absent's works ("capped from the inside") and for the ending "Cap it". This rhyme is good. Keep "from the inside" exclusive to the Absent.

---

## 4. The research tree

### 4.1 What is wrong with it, as a player

- **Three drive lines, one idea.** Shallow, Deep and Abyssal are the same "+speed" three times. Which ship uses which is not something I can predict (review 7.3.3).
- **It contradicts the canon** I was taught in the briefing (review 7.3.2).
- **Six of sixteen fields are "+x%" with no unlock and no story.** Cargo Engineering and Extraction are the dullest.
- **The story touches the tree once**, at the first completed research, and never again.
- **The first yard level builds no ship.** My first hour ends on a research gate I did not know about.

### 4.2 Design rules for the proposal

1. Two questions drive ship progress: **what can I build** and **how fast does it go**. One field each.
2. Every field either unlocks something or says something. No field is only a percentage.
3. Keep the depth: three gated bands, cross-requirements, hull-specific gates. A veteran of this genre should not feel talked down to.
4. Plain craft names. A name is changed only where it contradicts the canon or collides with another word.
5. No new resource and no new screen.

### 4.3 Proposed tree: 14 fields

```
Research Lab 1
├── Keel Cutting [core]                 Lab 1. Grade 1 comes with the kit.
│   │   Which keels the yard can cut. Opens hulls, grade by grade (4.5).
│   │   Grades 4 to 6 need Lab 2. Grades 7 to 9 need Lab 7, Energy Systems 5, Cooling Systems 5.
│   ├── Depth [core]                    Lab 1
│   │     How deep a keel can be driven. +speed for every ship. Gate for the Lancer (6).
│   ├── Anchor Network [core]           Lab 3, Sensors 2, Keel Cutting 4
│   │     Holdings allowed = level, max 8. An anchor stands on a grade 4 keel.
│   └── Keel Recovery [link: wrecks]    Lab 4, Keel Cutting 3
│         +5% wreck field per level. Opens the Salvager.
├── Energy Systems [plain]              Lab 1
│   │   +3% Light Well, +1% solar. Opens Lance Turret (2), Light Well (3),
│   │   Groundworks (6), Automatic Works (8).
│   ├── Trim [link: coolant]            Lab 3, Energy Systems 2
│   │     +5% cargo and -3% fleet fuel per level (fuel floor -45%).
│   ├── Seam Studies [core]             Lab 5, Energy Systems 4
│   │     +2% production per level. Each level adds a finding to the log (4.6).
│   └── Cooling Systems [link: heat]    Lab 6, Energy Systems 3
│         +10% cooling. Opens Heat Soak (2), Cold Screen (2), Polar Screen (6).
├── Thermal Mass [link: heat]           Lab 2
│   │   +10% heat capacity. Gate for Striker (2), Arc Battery (3), Garrison Ship (4), Dreadnought (6).
│   └── Fortification [plain]           Lab 4, Thermal Mass 2
│         +5% defence heat capacity, +2 rebuild points.
├── Heat Projection [link: heat]        Lab 4
│     +10% heat output. Gate for Cruiser (2), Heavy Lance (3), Arc Battery (4),
│     Siege Ship (5), Lancer (6), Plasma Battery (8).
├── Sensors [plain]                     Lab 3
│   │   Probe depth. Opens Probe (2), Sensor Array (3).
│   └── Research Network [link: casts]  Lab 10, Sensors 6
│         Labs share work by cast. +1 lab per level, max 8.
└── Standing Orders [link: casts]       Lab 1
      Fleet slots. A fleet in flight is an order held open.
```

### 4.4 What changed and why

| Today | Proposal | Why |
|---|---|---|
| Shallow Drive, Deep Drive, Abyssal Drive | **Keel Cutting** and **Depth** | Canon rules 2, 4 and 5. One field for what, one for how fast. Three fields become two. |
| Cargo Engineering, Cryogenics | **Trim** | Two dull percentages become one field with a reason. Trimming a hull for depth is a real sailor's word and fits sink and surface. |
| Extraction | **Seam Studies** | Same effect. It is now the field about the ore, which is what the story is about. |
| Salvage Techniques | **Keel Recovery** | Says why wrecks are worth having. |
| Hull Capacity | **Thermal Mass** | Says what the number is. |
| Logistics | **Standing Orders** | Says what a fleet slot is. Rename the convoy "Standing Order" (W18). |
| Energy Systems, Sensors, Fortification, Heat Projection, Cooling Systems, Anchor Network, Research Network | keep | Clear already. "Inversion" and "Thermal Survey" are prettier and less clear. |

Eleven of fourteen fields now have a stated link. Three are plain on purpose.

Where this differs from review section 5.3:

- **No "Flip Studies".** A founder cannot flip matter. That is the Chairs' monopoly and the reason foundries are a later tier. A founder can study the ore they are standing on. Hence Seam Studies, built from Extraction and not added as a new field.
- **"Depth", not "Sinking".** "Sink" is already the verb for departing and the noun in Thermal Sink.
- **Energy Systems keeps its name.** It is the first thing a new player researches. It should say what it is.

### 4.5 Keel grades and hull requirements

Keel Cutting carries the gates the three drives carry today. The lab gates of the three bands are the lab gates of the three drives, so nothing should arrive earlier or later than now. Costs are for the balance bot, with one hard condition: **the model player's first colony stays at day 4.6.**

| Grade | Band | Needs | Opens |
|---:|---|---|---|
| 1 | Light | The kit | Interceptor |
| 2 | Light | Lab 1 | Courier; Probe (Sensors 2) |
| 3 | Light | Lab 1 | Freighter |
| 4 | Medium | Lab 2 | Striker (Thermal Mass 2); Anchor Tender (Anchor Network 1); Salvager (Keel Recovery 1) |
| 5 | Medium | Lab 2 | Cruiser (Heat Projection 2) |
| 6 | Medium | Lab 2 | Garrison Ship (Thermal Mass 4) |
| 7 | Heavy | Lab 7, Energy Systems 5, Cooling Systems 5 | Battleship; Siege Ship (Heat Projection 5); Lancer (Heat Projection 6, Depth 6) |
| 8 | Heavy | as 7 | Dreadnought (Thermal Mass 6) |
| 9 | Capital | as 7 | Flagship (Automatic Works 1) |

Yard levels stay as they are today. The Freighter sits on a light keel under a large hull, which is why it is slow (P12). The heavy band needs Cooling Systems 5 for a reason the player can now read: a heavy keel takes more cooling to sink.

| Ship | Today | Proposed |
|---|---|---|
| Interceptor | Shallow Drive 1 | Keel Cutting 1 (kit) |
| Probe | Shallow Drive 2, Sensors 2 | Keel Cutting 2, Sensors 2 |
| Courier | Shallow Drive 2 | Keel Cutting 2 |
| Freighter | Shallow Drive 3 | Keel Cutting 3 |
| Striker | Deep Drive 2, Hull Capacity 2 | Keel Cutting 4, Thermal Mass 2 |
| Colony Ship | Deep Drive 2, Anchor Network 1 | Anchor Tender: Keel Cutting 4, Anchor Network 1 |
| Salvager | Shallow Drive 4, Salvage Techniques 1 | Keel Cutting 4, Keel Recovery 1 |
| Cruiser | Deep Drive 4, Heat Projection 2 | Keel Cutting 5, Heat Projection 2 |
| Garrison Ship | Deep Drive 4, Hull Capacity 4 | Keel Cutting 6, Thermal Mass 4 |
| Battleship | Abyssal Drive 2 | Keel Cutting 7 |
| Siege Ship | Deep Drive 6, Heat Projection 5 | Keel Cutting 7, Heat Projection 5 |
| Lancer | Abyssal Drive 4, Heat Projection 6 | Keel Cutting 7, Heat Projection 6, Depth 6 |
| Dreadnought | Abyssal Drive 5, Hull Capacity 6 | Keel Cutting 8, Thermal Mass 6 |
| Flagship | Abyssal Drive 7, Nanoforge 1 | Keel Cutting 9, Automatic Works 1 |

**Balance notes.** Depth gives one speed rate to every ship where today the three families get +10%, +20% and +30% per level. Heavy ships will be slower late in the game unless the rate is set near +15%. Trim brings the fuel saving forward from Lab 5 to Lab 3. Both need a run of the balance bot.

### 4.6 Proposals

**P21 [D].** Adopt the tree in 4.3 to 4.5.

**P22 [D]. The kit includes Keel Cutting 1.** A charter is a licence, and the Chairs license every keel. So the kit carries the licence for the lightest keel, and the first yard level builds an Interceptor with no research. This closes review 7.3.8 and Q37 with a story reason. Every grade the player cuts beyond grade 1 is cut without a licence, which Lambda can notice (P28).

**P23 [R]. Show the closed file in the research screen.** From the first completed research, a greyed row sits at the bottom of the list: "Closed charter file. Forty-one days of work. Access withheld." It is not a field. At Proof it opens, pays the credit into Seam Studies, and becomes a Records entry. The tree then holds a visible locked door from day 1, and the Proof record opens it.

**P24 [T]. Seam Studies writes findings.** Each completed level adds one line to the log, in the instruments' voice. Levels 1 to 5 are the player's own observations and must stay inside what version 1 may hint: "Sample held at room temperature for nine days. State unchanged." "Heat put in: 400 J. Heat recovered: none." "Lab clock and site clock disagree by a second. Lab clock is nearer the sample." After Proof, the lines come from the closed file and are in issue 3's words.

### 4.7 Is it still complicated enough?

- Three bands with their own lab gates remain. The heavy band still needs Cooling Systems 5 and Energy Systems 5.
- Ten hulls have a second or third requirement outside Keel Cutting.
- Depth, Trim, Thermal Mass, Heat Projection and Cooling Systems are open-ended, so the late game still has somewhere to put research.
- What is gone: guessing which drive a hull uses, and two fields nobody was glad to research.

---

## 5. A world that shows progress

### 5.1 First, deliver what exists

**P25 [R].** In this order:

1. Letters appear under "All". Story beats from the instruments carry a small mark so they can be told from reports.
2. The away summary shows the sender and first line of each new letter, not a count.
3. No letter from a Chair is ever dropped. If two fall inside 3 days, the second waits; it is not discarded. Statements, the first-holding letter, `reviewsAhead`, `conquestBegins` and every conquest stage are exempt from the wait.
4. `sendOnce` marks an occasion as used only when the letter was delivered.

The 3-day rule then applies only to flavour letters, which is what it was for.

**P26 [R]. A chapter card arrives with its cause.** A card is shown directly after the report that opened the act, and carries one small line naming it: "Anchor set at 19:3. Day 6." The playtester's "second thing to lose" card then has a subject (review 7.2, Q33, Q90).

**P27 [R]. An act does not start before its content.**

- Act 3: if no yard has been broken by the fallback day, the previous holder writes first. The carried note arrives by convoy and gives its own reason ("Your keels have been seen in the Drift."). The card follows the note.
- Act 5: if no strike has been launched by the fallback day, a still is sighted crossing one of the player's systems without attacking. `floorDropping` and `stillSeen` fire from the sighting. The card follows.
- A player who keeps fleets small is playing well. The story should reach them anyway.

### 5.2 Something new every day or two

Standard difficulty. Existing beats are from review section 6. **+** marks an addition.

| Day | I can build | The world answers | I learn |
|---|---|---|---|
| 0 | Mines. First Interceptor **+** (P22) | Charter letter. **+** Lambda notes the first works (Q94) | Capped bore beside the site |
| 1 | First research | **+** The closed file appears in the tree (P23) | Someone worked here for 41 days |
| 2 | Probe, Courier | **+** Factor's first reading (P9) | Clock drift. The ore holds its state |
| 3 | Freighter | First breaker signatures | Log gaps. What a yard is |
| 4 to 5 | Grade 4 keels, Anchor Tender | **+** Lambda, on the first tender built: holdings are security (Q90). **+** Lambda notes keels beyond the charter's grade (P28) | What a lien is, before it bites |
| 5 to 7 | First holding | Card 2 with its cause. Quench says hello. Statement 1, never dropped | Two Chairs, one race (P2) |
| 7 to 9 | Cruiser | First raid. **+** Assay weights that do not close (P7) | A breaker keel with this world's charter |
| 8 to 12 | Garrison Ship | Carried note. Card 3. Reviews announced, with cure and stay explained (P3) | The previous holder is alive |
| 12 to 14 | Heavy keels, Battleship | Tally: Lambda's holdings appear on the map | Proof: the file opens. The Absent |
| 14 to 20 | Siege Ship, Lancer | Reviews begin. A yard goes empty. A convoy is lost | Something else is taking keels |
| 21 to 24 | Dreadnought | Thermal floor falls. Stills | The Standard. Guns do not draw it (P15) |
| 24 on | Flagship | The Commitment. The Still Line falls | Registry. Forge. The choice |

Quiet stretches today: days 1 to 5 (the Chairs are silent), and days 9 to 11. The additions above fill the first. The second is filled if `coldContact` and the Factor's readings on the first Lambda holding land there.

### 5.3 The world notices research

**P28 [T, small R].** Five hooks, all beats, none droppable. They make research feel like something that happened in the world.

| Trigger | Who | Line (for tone) |
|---|---|---|
| Keel Cutting 4 | Lambda | "The Chair notes keels cut beyond the grade of the charter. The matter is recorded." |
| Keel Cutting 7 | Quench | "Heavy keels. Good. We buy those." |
| Seam Studies, each level | Instruments | A finding (P24) |
| Anchor Network 3 | Lambda | "Three holdings. The Chair reminds the holder that security is assessed per holding." |
| First Light Well | Factor | "It runs. I have not seen one this far from the Hearth. I did not think they let founders build them." |

### 5.4 Smaller pacing points

**P29 [T]. Spend the closed-charter motif one step at a time** (review 7.4.8, 7.4.9). Today "closed" appears five times before the act 2 turn. Each beat should add exactly one fact:

| Beat | Adds | Does not yet say |
|---|---|---|
| Briefing | Nothing. Remove the previous charter from page 1 (Q41). | |
| `firstBuild` | Someone bored here and capped it. | Who, or the word "closed" |
| `firstResearch` | They worked 41 days. A charter was closed. | That it was this charter's holder |
| `breakers` | Breaker keels carry struck registrations. | Which ones |
| `derelict` | A struck plate. Part of a number. | The whole number |
| `yardBroken` | The number is this world's. | That the holder is alive |
| `carriedNote` | They are alive, and they write like me. | |

**P30 [R]. Quench introduces itself before it gives notice.** `quenchHello` fires at the earliest of day 6, the second holding, or one day before its `reviewsAhead`. That fixes Hard and Brutal (review 7.7.3).

---

## 6. Wording and names

The test from `STORY.md`: if a word would suit a war film or an advertisement, change it. Two more tests from play: one word should not carry two meanings on the same screen, and a name should not need the glossary.

| # | Today | Problem | Proposal | Alternative |
|---|---|---|---|---|
| W1 | Shipyard | Third "yard". Level 1 builds no ship. | **Cradle Hall**. Keels lie in cradles. Quiet, hopeful, no "yard". | Fitting Bay |
| W2 | Colony Ship | Generic. Hides what it carries. | **Anchor Tender**. A tender is a ship that carries and services something larger. | Anchor Ship |
| W3 | Colonise; "Anchor raised at" | To a sailor, raising anchor means leaving. The ending "Raise the anchors" uses the same verb. | Mission: **Set anchor**. Log: "Anchor set at 21:6." The ending keeps "raise" to itself. | Lay anchor |
| W4 | Tribute | A feudal word in a world of polite accounts. Read as protection money. | **Stay** (P3) | Keep "Tribute" as the plain label; use "stay" in letters only |
| W5 | Colony | The lore word is "holding", and it carries the lien. | **Holding** everywhere the player reads | |
| W6 | House; house colony | Three words (house, Chair, Tenured) for one thing. | **Chair** for the faction, **holding** for its worlds. Keep "the Tenured" for the class only. | |
| W7 | Pirates; pirate base | Two words for breakers. | **Breakers** and **breaker yard** everywhere | |
| W8 | Cold Vault | "Cold" means slow matter here. | **Bonded Store**. Goods under the Assay's seal. Nobody raids them, because the Assay would strike their seal. That is the same consequence the player faces for raiding a convoy, so the world enforces it the same way twice. | Strongroom |
| W9 | Fusion Plant | No place in the fiction. | **Light Well** (P20) | Thaw Plant |
| W10 | Nanoforge | "Nano" is borrowed science fiction. "Forge" is Quench's seat. | **Automatic Works**. Pairs with Assembly Works. | Pattern Works |
| W11 | Terraformer | Promises a new planet. Delivers six fields. | **Groundworks** | Levelling Works |
| W12 | Salvage Yard | "Yard" again. | **Recovery Dock**. Pairs with Keel Recovery. | Breaking Floor |
| W13 | Thermal Sink | "Sink" is the verb for departing. | **Heat Soak** | Thermal Well |
| W14 | Deep Screen | "Deep" is a canon state. | **Polar Screen** | Heavy Screen |
| W15 | Flak Battery | Kinetic name. Weapons are heat. | **Scatter Battery** | |
| W16 | Rail Battery | Kinetic name. | **Arc Battery** | Not "Flash": the flash is the thaw. |
| W17 | "Standard" difficulty | "The Standard" is an act, a holding and a sealed term. | Presets: Calm, **Steady**, Hard, Brutal | Even |
| W18 | Convoy "Standing Order" | Collides with the research name. | **Net Weight** | |
| W19 | Dispatch | An urgent pop-up and a kind of letter share the word. | Pop-up: **Signal**. Keep "field dispatch" for people. | |
| W20 | "Item 2 closes" | "Closed" is the word for a dead charter. | Open items are **answered** | settled |
| W21 | "tier 1 to tier 8" in the log | The instruments would not say "tier". | Remove tier and level from map and log. The Factor assesses (Q32). | |
| W22 | "still" as an adverb | After act 5, "it is still there" reads two ways. | Avoid the adverb in all log and letter text. | |
| W23 | Scale (Quench, level 2) | The Assay owns scales and weights. | **Bloom**. The first rough mass of worked iron. | Keep |
| W24 | "Bonded escort" | Fine. With W8 it gains a sibling. | Keep | |

Names that are right and should not move: First Light, the Seam and its five regions, the Tenured, Chair, the Assay, the return, Tally, Proof, Seal, Registry, Temper, Anneal, Forge, the Absent, the Vigil, the Still Line, and every convoy name but one. "The Commitment" as act title and Quench's word for a launched fleet is one word used twice on purpose, and it works.

Ship names (Interceptor to Flagship) are war-film words. I would still keep them. They are the one place where a player of this genre needs no explanation, and the tone is carried by what the reports say about them, not by what they are called.

---

## 7. Answers to the 45 open questions

Numbering follows review section 8.

| # | Question | Recommendation |
|---:|---|---|
| 1 | What does "Sign the charter" sign? | Show the charter's own first lines above the button: "Charter {coords}. Holder: unnamed. Issued by the Office of the Lambda Chair. The kit is the loan." The player signs something they will later be told they do not remember signing. |
| 2 | How does the founder know the names? | Briefing page 2 is the Factor's handover note (P9). |
| 3 | Map before the briefing | Black screen until page 1. The map fades in behind page 4. |
| 4 | Why pay the return? | It is a lien and no payment is due (P1). No pay command. |
| 5 | What is the Seam? | Briefing page 1: two sentences on slow matter, two on the Seam. Add "The Seam" to Terms. |
| 6 | "One charter. One world. One debt." | Keep. It is true on day 0 and card 2 answers it. |
| 7 | Hand over the planet with a task | Lambda on page 4: "Work the charter world. Statements follow." Then the act aims (P8). |
| 8 | System strip on iPhone | Not story. |
| 9 | New words for Colonise and Colony Ship | Set anchor, Anchor Tender, holding (W2, W3, W5). |
| 10 | Energy storage | Do not build it. The Light Well is the flare-proof source (P20). |
| 11 | Shipyard name | Cradle Hall (W1). |
| 12 | Full battle reports, except total loss | The Factor writes the assessment line. A total loss is silence, then the existing "A probe first, next time." in the Factor's voice. |
| 13 | Convoy prefix | None. "Convoy Fair Weight" already reads as a name. "AV" sounds like a navy. |
| 14 | Consignments read as obligations | "Offered" and "Open until", never "Due". Post them in the Assay's voice. |
| 15 | Card out of the blue; no warning before the first holding | Card with its cause (P26). Lambda beat when the first Anchor Tender is built. |
| 16 | "Do I pay tribute?" | Cure and stay explained in Lambda's `reviewsAhead` and as two Terms (P3). |
| 17 | Chairs silent in the first days | Lambda notes the first works. Quench is first seen, not heard: the first survey reports a trail with a Quench registration. |
| 18 | More ruins, each with less | Two kinds (see 28). Starting values: old works stay at about 1 planet in 12; lapsed works about 1 in 8 with a find of 0.15 days. New games only, because the map comes from the seed. |
| 19 | Chairs barely answer an attack | Lambda records, Quench answers (P4). |
| 20 | The story does not show up | P25. |
| 21 | Fight reports tied to the story | A Factor line keyed to the holding's name, and one line from the Chair after the first raid on each holding. |
| 22 | Random events | Build two for version 1: Derelict hull (restores the second trigger for `derelict`) and Solar flare (gives the Light Well its use). Leave the rest. |
| 23 | Art for Chair holdings, convoys, occupied planets | Not reviewed. |
| 24 | Cooling site effect | Close it. Cold already matters for fuel and, with P20, for power. |
| 25 | Push against inbox | Push for Signals only (raids, conquest stages). Letters never push. A new act may. |
| 26 | An officer | The Factor (P9). |
| 27 | Probe report as the officer's report | Factor line on top. Figures below, always available, because the forecast needs them. |
| 28 | Ruins as the previous charter's | Keep canon and add a second kind. **Old works** are the Absent's, capped from the inside, rare. **Lapsed works** are other founders' abandoned holdings, common, with a struck plate and a small find. The Factor takes old works for an earlier charter's and Proof corrects them. Issue 3 never left the charter world, so lapsed works are never this charter's. |
| 29 | More ruins, less in each | See 18. Many lapsed works also show how many founders the Seam has used up, which supports P2 layer 4. |
| 30 | Research tree | Section 4. |
| 31 | Does fusion link to slow matter? | Yes, as the Light Well (P20), with fuel as a light cryogen (P19). |
| 32 | Remove Tier and Level labels | Yes. The map shows "Breaker yard" and the holding's name. A probe adds the Factor's assessment against the player's own fleet. Yard strength is drawn from a band per region (tier of the region, plus or minus one), not fixed by distance. Tally and Scale then reveal "what it holds" instead of "its level". |
| 33 | Card 2 without context | P26. |
| 34 | Why "Cold Vault"? | Bonded Store (W8). |
| 35 | Why do the Chairs attack? | Lien, then the race, then the licence (P1, P2), with stay and cure separated (P3). No standing protection fee: it would be a new mechanic that says the opposite of the story. |
| 36 | Names for Colony Ship and Colonise | See 9. |
| 37 | Shipyard name; level 1 builds no ship | Cradle Hall. The kit carries Keel Cutting 1 (P22). |
| 38 | Should Chair letters be dropped? | Never. Queue, and exempt statements and conquest stages (P25). |
| 39 | Should the keel be in the mechanics? | No new resource. Put it in the words: the wreck field is counted in keels (P11), breakers strip it if they win (P6), the yard cuts keels by grade (P21). |
| 40 | Should `afterProof` read the battle? | Yes. Hold the beat until the first battle with at least one thawed hull, and use its real numbers. Then: "Recoverable is the wrong word. Logged." |
| 41 | Should the briefing reveal the previous charter? | No (P29). |
| 42 | Should acts 3 and 5 wait for content? | Yes, and the world delivers the content if the player does not trigger it (P27). |
| 43 | Quench's notice before its introduction | P30. |
| 44 | Kinetic weapon names | Scatter Battery, Arc Battery (W15, W16). |
| 45 | What do Anchor Station levels mean? | Orders held. "Receives cast orders. Each level holds one more." (P18) |

---

## 8. Findings that are not in the review

| # | Finding | Where handled |
|---:|---|---|
| N1 | A thawed keel cannot be "recoverable". The breaker economy and the debris rule rest on it. | P11 |
| N2 | Issues 1 and 2 are "lost to breakers", but the rules never let breakers take a world or a building. | P16 |
| N3 | Clause 2 forbids seizing the charter world, yet issue 3's charter was closed and the world reissued. | P16 |
| N4 | Forty-one days on file, forty-one hours paid out. | P17 |
| N5 | Statement 3 on day 21 says an earlier issue closed "at a similar stage". They closed on days 6, 9 and 41. | 3.2, check |
| N6 | The Seam ends the foundry monopoly. This follows from public history and is never used as a motive. | 2.1 |
| N7 | Clause 3 lets "any Chair" take an unprotected holding. (S) The founder is a Chair. | P10 |
| N8 | Minds arrive blank, orders arrive whole, logs lose a little. No single rule covers all three. | P13 |
| N9 | Landauer's principle points the wrong way for "pays in memory". A better real result exists. | P14 |
| N10 | If casts arrive blank, crews cannot arrive by cast. Who flies the ships? | P18 |
| N11 | The Vigil ignores defences, and defences leave no debris. Both are true because a defence has no keel, and nothing says so. | P15 |
| N12 | The return is restated as 30 days of production, so it grows with the player and can never be cleared. That is a lien's behaviour, described as a debt's. | P1 |
| N13 | "Standard" is a difficulty, an act, a holding and a sealed term. | W17 |
| N14 | "Raise anchor" means the opposite to anyone who sails, and the ending uses it. | W3 |
| N15 | "Sink" is a verb for departing and a defence. "Dispatch" is a pop-up and a letter. "Closed" is a dead charter and an answered question. "Still" is a body and an adverb. | W13, W19, W20, W22 |
| N16 | Nanoforge and Forge. Scale and the Assay's scales. | W10, W23 |
| N17 | Acts 2 to 4 teach the player to station ships on holdings. Act 5 punishes exactly that. This reversal is the best mechanical turn in the campaign and no text marks it. | P15 |
| N18 | The project copies of `STORY.md` (draft 2) and `GAME_DESIGN.md` (draft 1) are behind the repository. They still list the endings as "after version 1", the founder's memory as open, fleet slots as 1 + level, and "Anchor Theory". Anyone working from the project will get old canon. | Update the project docs |

---

## 9. Suggested order of work

| Step | What | Proposals | Effort |
|---:|---|---|---|
| 1 | Make the story visible | P25, P26 | [R], small |
| 2 | Fix motive with words only | P1, P2, P3, P8, P29, and questions 1, 5, 7, 16 | [T] |
| 3 | Fix the physics with words only | P11, P12, P15, P16, P17, P18, P19 | [T] |
| 4 | Rename | Section 6 | [D] |
| 5 | Research tree | P21, P22, P23, P24, then a balance run | [D], some [R] |
| 6 | Pacing rules | P27, P30, `afterProof` (question 40) | [R] |
| 7 | The Factor | P9, questions 12, 21, 27, 32 | [T], some [R] |
| 8 | New behaviour | P4, P6, P20, lapsed works (question 28), two events (question 22) | [R] |
| 9 | Sealed text, author only | P5, P10, P13, P14 | [T] |

Steps 1 to 4 need no balance work and would change how the first week feels. Steps 2, 3 and 9 touch canon and need the author's yes before any text is written.
