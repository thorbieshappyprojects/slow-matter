# Slow Matter: Campaign Rules

Status: draft 1, 2026-12-01. **SEALED.** Written for Claude Code. This file holds the rules and starting numbers the story layer needs. It sits beside `GAME_DESIGN.md` and follows its conventions (section 1 there): value, a day of production, tables as content, formulas as code.

It is a separate file so that `GAME_DESIGN.md` stays free of spoilers. The user playtests the game and does not read this file. Never quote it to the user, in chat or in commit messages, unless they ask. The story itself is in `STORY.md` Part 2.

None of the numbers here have been through the balance model. Section 13 lists what to check.

## 1. What this adds

| Layer | What it is | New code |
|---|---|---|
| Story layer | Beats, open items, a terms list, chapter cards, the return as a figure | A beat engine, two inbox lists, one full-screen card |
| Records | Story items found at house colonies, each with an effect | A flag per record, five effects |
| The meeting | One special consignment | A consignment with no expiry and a fixed reward |
| The Vigil | A third opponent | Three units, one threat check, one hostile-arrival type |
| The Commitment | The finale phase | A step counter with scheduled effects |
| The choice and the sandbox | Three endings | One screen, three operations, three rule sets |

Everything goes through the existing combat, mission, warning, and forecast code. Nothing here needs a new screen apart from the chapter card and the choice.

## 2. The beat engine

- A beat has an id, a trigger, an optional day floor, optional prerequisites, a sender, and text keys. All of it is content (`data/story.json`); text is in `locales/en.json`.
- A beat is sent once per save. Sent ids are stored in the state.
- Triggers are checked after every event and every command, like exposure.
- **Floors** use the same clock as the conquest start day. A floor written as "conquest start + 3" follows the difficulty preset.
- **Spacing.** When a beat's conditions are met it is scheduled for delivery at the later of now and two hours after the last scheduled story delivery. Records, dispatches, and anything that answers a player action are delivered at once and do not move the spacing clock.
- **Order.** Beats waiting at the same time are delivered in the order of the beat table in `STORY.md`.
- **Fallbacks.** No beat that gates an act may depend on something the player might never do. Gates and fallbacks are in section 3.
- **Reveal rules** in `STORY.md` are enforced in content: a text key that uses a locked word carries the record that unlocks it, and the content check fails if a beat without that prerequisite uses the key.
- Beats are delivered through the inbox. Story deliveries appear in `forecast` at the lowest notification priority.
- Scheduling uses no randomness. Where a beat needs a place (coordinates for `stability`, the meeting point), it draws from the `story` stream.

### Inbox additions

| List | Content |
|---|---|
| Your instruments | Exists. Story entries carry a running entry number. Numbers skip on purpose (section 12). |
| Correspondence | Exists. |
| Records | New. One entry per record held, readable at any time. |
| Open items | New. Ten one-line questions with a lead each (`STORY.md`). An open item shows its lead and coordinates. A closed item is struck through and names what closed it. |
| Terms | New. A term is added the first time a beat uses it, with its one-clause explanation. |

### Chapter cards

One full-screen card when an act begins: image, numeral, title, one line. Dismissed with one tap. Shown once, at the next time the app is opened after the act begins. Cards and lines:

| Act | Title | Line |
|---|---|---|
| 1 | One World | "One charter. One world. One debt." |
| 2 | No Friends | "A second world is a second thing to lose." |
| 3 | Holdings | "Somebody held this before you." |
| 4 | Collected | "An exposed holding is not attacked. It is collected." |
| 5 | The Standard | "It does not answer heat." |
| 6 | The Commitment | "Forge sails when it is full." |
| After | The Books | "The matter is closed." |

## 3. Acts and gates

Acts are entered in order. An act begins when its gate is met and the previous act has begun.

| Act | Gate | Fallback |
|---|---|---|
| 1 | New game | |
| 2 | First colony founded | None needed: the game cannot go on without one |
| 3 | `carriedNote` sent: `yardBroken` plus 24 hours, floor day 8 | Day 12 without a broken yard: `carriedNote` is sent anyway, its text says "Your keels have been seen in the Drift." (`carriedNoteTextDrift`), and the card follows the note. A yard broken later still sends `yardBroken`: the plate confirms the note. (S12, story wave 4) |
| 4 | Conquest start day | |
| 5 | First Vigil strike launched at the player, or `stillPassing` | Two days after the "first strikes" day (section 10), with no strike: `stillPassing`, a field dispatch. Contacts cross one of the player's systems and do not turn. It sends `floorDropping` and `stillSeen` in their passing variants, and `secondNote` twelve hours later. No battle, no loss, no hostile arrival. (S12, story wave 4) |
| 6 | Tally, Proof, Seal, and Standard held, floor conquest start + 10 | None. The open items list carries the leads. |
| After | An ending completed | |

Expected days at Standard for the model player: 0, 4.6, 9, 14, 21, 27, 32.

## 4. The return

- A displayed figure. It has no effect on play.
- `return = 30 x empire production per day`, as value, read when a statement is issued. It is written as metal at Assay weights: "Balance: 13,290,000 metal at Assay weights."
- A statement is issued every 7 days from day 7. Statements 1 to 4 have their own text (`STORY.md`). Later ones use the standard line.
- After the Tally record, statements add a line: "Of which reissue fees: 3."
- At the Registry record the return is struck. Statements stop.

## 5. Records

A record is granted the first time the player wins a battle at that house colony, by Raid or by Occupy. It is granted even if no loot is taken. Records are never lost.

| Record | Colony | Level | Defence value | Effect in play |
|---|---|---:|---:|---|
| Tally | Lambda | 1 | 150k | Every Lambda holding is shown on the map by name, with the Factor's assessment and no probe needed (S14). Statements show the reissue line. |
| Proof | Lambda | 3 | 490k | The withheld lab work is released: 41 hours of research time are credited, taken off the research in progress and then off those that follow. |
| Seal | Lambda | 5 | 1.4M | Tribute to the Lambda Chair costs half. |
| Standard | Lambda | 7 | 3.4M | The Still Line is shown for every planet, with the current gathered value beside it (section 7). |
| Registry | Lambda | 9 | 8.5M | The return is struck. The Lambda Chair starts no more conquests, and running ones stand down. Lambda holdings are never hostile again. |
| Scale | Quench | 2 | 270k | Every Quench holding is shown on the map by name, with the Factor's assessment and no probe needed (S14). |
| Brine | Quench | 4 | 870k | Story only. |
| Temper | Quench | 6 | 2.2M | The battle forecast works against stills. Before this it reports "no table matches". |
| Anneal | Quench | 8 | 5.2M | Story only. |
| Forge | Quench | 10 | 13M | See section 9. |

The five Lambda records and Forge are needed to finish the arc. The four lower Quench records are optional.

## 6. The meeting

- `carriedNote` posts one special consignment in the Consignments list, with no sender: "Fuel, to {meet}. No expiry."
- The meeting point is an empty slot in the Drift, drawn from the `story` stream. Its system is marked surveyed when the note arrives.
- It asks for fuel worth 0.05 days of empire production as value, at least 2,000 fuel, read when the note arrives.
- It never expires and does not count toward the two-consignment limit.
- On delivery: the `meeting` dispatch and the first third of the notebook (a record-style entry under Records). Breaker strength in the Gallery is lowered by 25% for 5 days, by the same rule as a destroyed base.
- Nothing is loaded for the trip home.

## 7. The Vigil

A third opponent. It uses the combat rules of `GAME_DESIGN.md` section 9 unchanged. In reports its heat output is labelled "draw". It never loots, never occupies, and never writes.

### Stages

| Stage | Starts | What happens |
|---:|---|---|
| 0 | Day 2 | Text only: `clockDrift`, `logGap`, `stability`. |
| 1 | Conquest start - 2 | `coldContact`: the next returning fleet reports a missing hour. Its arrival time is not changed. |
| 2 | Conquest start + 3 | World events, alternating between two kinds: a breaker yard in a surveyed system is emptied (removed as if destroyed, back after 5 days at the same tier, with no strength reduction for the region), or the next convoy is cancelled and convoys pause for 3 days. The first yard is emptied at conquest start + 3 and sends `emptyYard`. The first convoy is lost at conquest start + 5 and sends `convoyLost`. After that, about one event every 3 days. |
| 3 | The "first strikes" day (section 10) | Strikes on the player. |
| 4 | The Commitment | Section 8. |

### Strength and the Still Line

- `vigil strength = vigil factor x empire production per day x stage factor`. The vigil factor is 0.4 at Standard. The stage factor rises linearly from 0.6 to 1.0 over the first 7 days of stage 3.
- **Gathered value** of a planet is the value of every ship stationed there, armed or not, bonded escorts included. Ships in a shipyard queue and fleets in flight do not count. Defences do not count.
- `Still Line = line factor x empire production per day`, at least 200,000. The line factor is 0.2 at Standard.

### Strikes

Every 12 hours, if no strike is under way and the pause since the last one has passed (36 hours at Standard):

1. A planet is a candidate if its gathered value is above the Still Line. The homeworld can be a candidate.
2. The Vigil picks the candidate with the highest gathered value.
3. The strike is worth `min(vigil strength, 1.5 x gathered value)`.
4. The warning is issued at launch, through the single hostile-arrival function. Arrival follows after the strike warning (12 hours at Standard, never less than 10). The warning reads as a falling thermal floor, not as a fleet. A Sensor Array reveals it as it reveals a raid.
5. One hour before arrival the Vigil looks again. It turns back if the gathered value is at or below the Still Line.
6. The battle is fought against everything at the planet: defences, stationed ships, bonded escorts. The Vigil chose its target by ships alone, so a planet's defences are the answer it does not count.
7. Stills win, lose, or draw by the normal rules. Nothing is looted. No debris is left by either side, and the Salvage Yard recovers nothing. Destroyed defences are rebuilt by the normal rule.
8. Stills use the enemy combat research rule (the player's average plus the difficulty offset).

The counters, all of which the Standard record spells out: keep fleets under the line, split them across planets, keep them in flight, or keep them under guns.

### Units

Stills are generated from a value budget like any opponent fleet. The player cannot build them. They are added to unit lists once the player has fought them.

| Unit | Class | Value | Draw (heat output) | Heat capacity | Cooling | Bonus |
|---|---|---:|---:|---:|---:|---|
| Lesser Still | Medium | 30,000 | 620 | 4,800 | 330 | - |
| Still | Heavy | 80,000 | 1,600 | 13,000 | 900 | - |
| Great Still | Capital | 3,000,000 | 62,000 | 520,000 | 36,000 | - |

Per value, stills hit a little less hard than line ships of the same class, soak about half as much again, and shed twice the heat. They are meant to be slow to break and to punish a defender who cannot finish them in six rounds. Lancers, Strikers, Rail Batteries, and Plasma Batteries keep their class bonuses against them.

| Phase | Composition by value |
|---|---|
| Stage 3 | Lesser Still 60%, Still 40% |
| Commitment steps 1 and 2 | Lesser Still 40%, Still 60% |
| Commitment steps 3 to 5 | Lesser Still 25%, Still 55%, Great Still 20% if the budget covers one, otherwise more Stills |

## 8. The Commitment

Starts when the player holds Tally, Proof, Seal, and Standard and the floor has passed. The `commitment` beat is sent from four senders at once.

- A step counter runs from 1 to 5, one step every 24 hours. It stops at 5 and stays there until an ending is completed. There is no deadline and no fail state.
- Each step sends one `rising` line from the instruments with the current figures.

| Per step | Effect | At step 5 |
|---|---|---|
| The seats | Registry and Forge lose an equal share of their original defence value each step, in forces and stock alike, down to the preset's floor (section 10). At Standard that is 13% a step. They do not refit during the Commitment. | 35% |
| Still Line | Falls by 10% of its base value | 50% |
| Vigil stage factor | Rises by 0.1 from 1.0 | 1.5 |
| Pause between strikes | 36 hours at steps 1 and 2, 24 hours from step 3 | 24 hours |

- Neither house starts a new conquest during the Commitment. Conquests already under way run their course.
- Convoys do not visit planets in the Face.
- Stage 2 world events continue.

With the seats at 35%, Registry stands at about 6M and Forge at about 10.5M. The model player has spent 6.2M on military by day 28 and produces 8.6M a day.

## 9. The seats, the choice, the last operation

### The seats

- Registry and Forge do not count toward the colony limit. Occupying either is always allowed.
- **Registry.** A won Raid is enough for the record. An Occupy also takes the holding.
- **Forge** must be held: an Occupy mission, by the normal rules. Its mines start at level 30. It cannot be conquered by a house during the Commitment.
- The order is free. If Forge is taken first, the `forge` beat is sent and the choice waits for the Registry record.

### The choice

- Opens when the Registry record is held and Forge is held.
- One screen, three entries, texts in `STORY.md`. No entry is highlighted, recommended, or listed first by default: the order is fixed as Cap it, Raise the anchors, Sail it.
- Confirmed twice. Stored in the state. Never changed.
- Until the player chooses, the Commitment holds at its current step and the game goes on.

### The last operation

Starts at confirmation. All strikes go through the hostile-arrival function with at least 12 hours of warning.

| Entry | Operation | Done when | If lost |
|---|---|---|---|
| Cap it | Two strikes on Forge. The first is launched at once and is worth the full vigil strength. The second is launched when the first has been met and is worth half. Each strike the stills do not win lowers half the hoard. | Both halves are lowered | That half is repeated 24 hours later, at the same size |
| Raise the anchors | One strike on the homeworld, worth 1.5 times the vigil strength. No other planet is struck while it runs. | The stills do not win | Repeated 24 hours later at 1.25 times, then at 1.0 times from the third attempt on |
| Sail it | A target appears at the outermost empty slot of system 40, labelled as lying beyond the chart: the Floor. Its value is 2.0 times the vigil strength, all stills, composed as for steps 3 to 5, Sensors level 6. The player attacks it with a Raid. Strikes on the player continue by the step 5 rules until it falls. | The player wins a battle there | The Floor does not refit. Its losses stay. |

A draw counts for the player in the first two operations. No operation can be failed for good.

When the operation is done the five epilogue messages are delivered in order, the "After" chapter card is queued, and the sandbox rules take effect.

## 10. Difficulty

New lines for `GAME_DESIGN.md` section 12. Each is also a slider.

| Setting | Unit | Calm | Standard | Hard | Brutal |
|---|---|---:|---:|---:|---:|
| Vigil strength | days of empire production | 0.25 | 0.4 | 0.55 | 0.8 |
| Still Line | days of empire production, in ships at one planet | 0.3 | 0.2 | 0.15 | 0.1 |
| Strike warning | hours | 16 | 12 | 10 | 10 |
| Pause between strikes | hours | 48 | 36 | 24 | 18 |
| First strikes | days after conquest start | 10 | 7 | 6 | 5 |
| Commitment floor | days after conquest start | 12 | 10 | 9 | 8 |
| Seats at step 5 | share of original defence value | 30% | 35% | 45% | 55% |

Fixed for every preset: strike warning is never below 10 hours, stills never loot or occupy, and no ending can be locked out.

## 11. The sandbox

After an ending the save continues under one of three rule sets. In all three: stage 4 ends, the step counter is cleared, every record stays readable, statements have stopped, and Lambda holdings remain on the map as targets that never turn hostile.

| Rule | The Quiet Seam (Cap it) | The Open Seam (Raise the anchors) | The Third Chair (Sail it) |
|---|---|---|---|
| Stills | None, ever | None. A still is drawn standing off each player planet in the System view. It does nothing. | None, ever |
| Still Line | Removed | Removed | Removed |
| Ship cost | Metal and crystal +15%. Defences unchanged. | Unchanged | Unchanged |
| Production | Unchanged | +10% on every planet | +5% on every planet ("returns received") |
| One-time payout | None | None | 3 days of empire production as value, split 50/30/20, delivered to the homeworld beyond capacity |
| Quench conquest | Ends. Quench holdings stay as targets and do not refit. | Continues. House strength x1.25, pause between conquests 3 days. | Continues. House strength x1.25. |
| Breakers | Strength x0.75 | Unchanged | Strength x1.25. Pause between raids in the Gallery halved. |
| Convoys | Normal | Normal | Normal |
| Log gaps | Continue | Stop | Continue |


Light Wells after an ending (S10): in the Quiet Seam they are relit as plain burners, output -25%, and the tonnage line stops; in the Open Seam the card reads "It is only ore now."; in the Third Chair the count goes on. Each ending shows in the next ordinary report (S17): the Quiet Seam's ship cards show the fittings premium, the Open Seam's first instrument entry says the entries are complete, and in the Third Chair the office and the Assay write to "the Chair".

## 12. Deliberate oddities

These are story. They must not be fixed, and the interface must not explain them.

- Instrument entry numbers skip, from day 3: about one entry in twenty takes two numbers. The skip is drawn from the `story` stream.
- `coldContact` reports a missing hour. No time is actually lost.
- `clockDrift` reports two clocks that disagree. The game clock is exact.
- In the Open Seam, entry numbers stop skipping from the moment the operation is done.
- From act 2, consignment reports carry two weights, out and in, a trace apart, "within tolerance". They never close. Display only: no stock is ever lost (P7, S15).

## 13. Notes for the build

### State

```ts
interface StoryState {
  act: number;                     // 1 to 7
  sent: string[];                  // beat ids, in order of delivery
  lastStoryDelivery: GameTime;
  openItems: Record<number, 'closed' | 'open' | 'hidden'>;
  terms: string[];
  records: string[];
  cardsShown: number[];
  vigilStage: number;              // 0 to 4
  commitmentStep: number;          // 0 to 5
  ending: null | 'cap' | 'raise' | 'sail';
  operationDone: boolean;
}
```

- Bump `schemaVersion`. The migration gives an old save a `StoryState` at act 1 and marks as sent, without delivering them, any act 1 and act 2 beats whose trigger already lies in the past. The act is then set from the gates.
- New random streams: `story` and `vigil`. No existing stream gains a draw.
- New recurring event: the Vigil check, every 12 hours, from stage 3.
- Add to the hostile-action invariants (`ARCHITECTURE.md` section 11): a Vigil strike has a warning at least 10 hours earlier, is created only through the hostile-arrival function, never changes a planet's owner, and never takes stock.
- `forecast` returns strike warnings and arrivals with the same priority as raids.

### Suggested order

| Step | Content | Why here |
|---|---|---|
| 7a | Beat engine, open items, terms, records list, chapter cards, the return figure, the record effects, the meeting | Text and flags only. It makes the playtest tell its story from day 1. |
| 7b | The Vigil: stages 1 to 3, the three units, the Still Line | One threat check and one arrival type, on existing combat |
| 7c | The Commitment, the seats, the choice, the three operations, the sandbox rule sets | Needs 7a and 7b |

### To check with the balance model

- That the model player at Standard takes Tally by day 10, Proof by day 14, Seal by day 21, and Standard by day 27. If not, the record ladder is too steep for a four-week arc; the house colony values in `GAME_DESIGN.md` section 11.2 are the lever.
- That a real-pace policy (60 to 70% of the model player) reaches the choice within six weeks.
- The Still Line: at Standard the model player's main fleet should cross it around day 21 and not before day 16.
- Stills against equal value of each ship and each defence type, as in the matchup tables of `GAME_DESIGN.md` section 9. Intended: Lancers and Plasma Batteries win, Interceptors lose, mixed defences draw or win.
- A strike at 1.5 times gathered value against a planet whose defences are worth as much as its ships: intended result, a draw or a narrow hold.
- Each last operation against the model player's day 32 state: intended, winnable at the first or second attempt.
- The three sandbox rule sets over 30 further days: none should stall or run away.
