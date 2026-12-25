# Slow Matter: Story Plan

Status: draft 1, 2026-12-03. Written for Claude Code. **Decided 2026-12-03** (`QUESTIONS.md` points 115 to 122): D1 to D6 and D8 as recommended; D7 in part, with the two kinds of old site and the Solar flare, without breakers stripping wreck fields and without the Derelict hull event. Built: waves 1 to 6, 2026-12-03 and 2026-12-04 (QUESTIONS.md 123 to 125 record the decisions taken on the way).

It turns three player-perspective reviews of the story (`docs/story_audit/`) into decisions and a build order.

- The lead review is `STORY_REVIEW_PLAYER.md`. Its numbers (P1 to P30, W1 to W24) are kept, so every item can be traced back to its reasoning.
- The other two are used where they add something: `player_story_worldbuilding_review.md` (here "review A") and `SLOW_MATTER_PLAYER_REVIEW.md` (here "review C"). Section 12 lists what was taken and what was not.
- Everything was checked against the repository on 2026-12-03 (schema 16, commit `bdfad61` plus the uncommitted work). The lead review had seen only older project copies of the docs. Section 3 lists what that changed.

**This file is free of spoilers.** Items that need sealed text or sealed rules are in `STORY_PLAN_SEALED.md` and appear here only as "sealed S n". The user does not read that file.

Effort tags: **[T]** text only, **[D]** data or rename, **[R]** rules or code.

## 1. How to use this file

- Build in the order of section 4. Each wave can ship alone.
- "QUESTIONS n" is a point in `QUESTIONS.md`. "Review 8.n" is a question in `STORY_REVIEW.md` section 8.
- Sample lines set the tone. Final text is written under the voice rules of `STORY.md` and goes in `packages/content/locales/en.json`.
- The standing conditions in `QUESTIONS.md` section 11 apply: noir tone, no exclamation marks, numbers in content, formulas in `core`, `pnpm run check`, work non-destructively while the playtest runs, commit only when asked.
- Add section 2 to `QUESTIONS.md` as points 115 to 122 and record the answers there.

### Three rules for every change in this file

1. **Internal ids do not change.** A rename is a change in `en.json` and in the docs. `shipyard`, `coldVault`, `colonyShip`, `hullCapacity` and the rest keep their ids, as `anchorTheory` already does under the label "Anchor Network". Only the research fields that are removed or new get ids removed or added (section 7).
2. **A derived figure is a view in `core`.** The Factor's assessment, "keels recoverable" and the stay fees in a statement are pure functions with tests. `app` only renders them.
3. **New text passes the reveal rules.** `CAMPAIGN.md` section 2 says the content check fails on a locked word used too early. I found no such check in `packages/tools/src/content-check.ts`. Build it in wave 1, before waves 2 to 5 add text.

## 2. Decisions for the user

Each line is a recommendation with its alternative. Everything else in this file follows from the reviews and needs no decision.

| # | Topic | Recommended | Alternative |
|---|---|---|---|
| D1 | Research tree | Replace the three drives with **Keel Cutting** (what the yard can build) and **Depth** (how fast it flies). 16 fields become 14. One save migration, one balance run. Section 7. | Rename only, keep three drive lines |
| D2 | A person at the founder's side | **The Factor**: an agent of the Lambda Chair who came with the kit by ship. Paid by the creditor, writing in good faith, sometimes wrong about history. Section 9. | A station watch from the founder's own crew (review C). Or no person: an interpretive line from the instruments. |
| D3 | Fusion Plant | Becomes the **Light Well**: power from thawing Seam ore under control. Needs the cost fix of QUESTIONS 93, and has a consequence later in the story (sealed S10). | Keep the Fusion Plant and only say what fuel is. Review C argues for this: the consequence is large. |
| D4 | "Tribute" in the interface | **Stay**: bought time. Five days, one holding, one Chair. "Cure" becomes the word for the real fix, which is defence. | Keep "Tribute" on buttons, use "stay" in letters only |
| D5 | Names | The list in 6.4 | Strike any line of it |
| D6 | The Chairs answer an attack | Lambda records damages and reviews without the 72-hour grace for 5 days. Quench answers with a stock raid, with the normal warning, never at the charter world. This is a new hostile action. Section 10.1. | Letters only |
| D7 | Sites and events | Two kinds of old site (new games only), breakers strip a wreck field they win, two events (Derelict hull, Solar flare). Sections 10.2 to 10.5. | Any subset |
| D8 | Sealed changes | 18 small changes to sealed text and rules. None changes an ending or where an open item is answered. One adds a rule to the game after the ending, and only if D3 is accepted. Approve unseen, as with points 51 to 62. | Read `STORY_PLAN_SEALED.md` |

## 3. What changed after reading the repository

Corrections to the lead review. Where this file and the lead review disagree, this file is right.

| Lead review | In the repository | Result |
|---|---|---|
| P16, N2, N3, N5: charters, clause 2, statement 3 | `STORY.md` Part 2 already settles how a charter is closed, and statement 3 is worded as intended | One small sealed edit (S8). Statement 3 stays. |
| P13, N8: no single rule for what is lost | The sealed canon has the rule | One sentence in the docs (S5). No player text. |
| P5: one motive is missing | Half of it is in the sealed canon | One line (S3) |
| P20: the Light Well should not depend on the sun | The Fusion Plant formula has no sun factor already | The problem is cost: growth 1.6 against 1.35 for solar (QUESTIONS 93). Fix that, not the formula. |
| P22: first yard level builds no ship | Still true. Building cards now say what each level opens (QUESTIONS 101). | P22 stands |
| Probe at Keel Cutting 2, Sensors 2 | QUESTIONS 108 asks for a shorter probe path | Probe at grade 1 and Sensors 1 (section 7.3) |
| W23: rename the holding Scale | "Scale" is tied to a record and to sealed text | Dropped. Scale stays. |
| N18: the project copies of the docs are old | Confirmed. The claude.ai Project holds `STORY.md` draft 2 and `GAME_DESIGN.md` draft 1. | Replace the project copies from `docs/` when this plan is accepted |
| "Fleet slots 1 + level" | `3 + level` in the build | No change |

## 4. Build order

| Wave | What | Items | Effort | Changes saves |
|---:|---|---|---|---|
| 1 | Make the story visible | P25, P26, P30, review 8.3, the reveal check | [R], small | Yes, small |
| 2 | Words: motive, physics, briefing, names | P1, P2, P3, P8, P11, P12, P18, P19, P29, W1 to W22, review 8.1, 8.5, 8.7 | [T], [D] | One counter |
| 3 | Research tree | P21 to P24, QUESTIONS 108 (needs D1) | [D], some [R], balance run | Yes |
| 4 | Pacing, and the world noticing | P27, P28, P7, review 8.15, 8.17, 8.40 | [R], [T] | No |
| 5 | The Factor | P9, W21, review 8.12, 8.21, 8.27, 8.32 (needs D2) | [T], some [R] | No |
| 6 | New behaviour | P4, P6, P20, old sites, events (needs D3, D6, D7) | [R], balance run | Yes |

- Waves 1 and 2 need no balance work and change how the first week feels. Do them first.
- Sealed items ride with their wave. `STORY_PLAN_SEALED.md` names the wave for each.
- One schema migration per wave that changes saves. An old save must always load (section 11).

## 5. Wave 1: make the story visible

The playtester reached day 23 without seeing the story (QUESTIONS 99). Nothing else in this file matters until this is fixed.

| # | Change | Where | Detail |
|---|---|---|---|
| 1.1 | Letters appear under "All" | `app/src/screens/Inbox.tsx`, the `shown` filter | Correspondence stays as a filter of its own. Story entries from the instruments (sender `log`, `entry` set) carry a small mark so they can be told from reports. Opening "All" clears both unread counts. |
| 1.2 | The away summary shows letters, not a count | `core/src/away.ts` (`letters: number` becomes a list), `AwaySummary.tsx`, `away.letters` | Sender and first sentence of the newest three, then "and {count} more". A letter with an open action shows the action and its deadline. |
| 1.3 | No business letter is ever dropped | `correspondence.json`: a `letters` table with a `class` per letter id. `core/src/letters.ts`: `sendLetter` reads it. | **Business** letters are always sent, at once: `charter`, `statement` and `statement1` to `4`, `firstColony`, `reviewsAhead`, `conquestBegins`, the first `exposed` per holding, `scouts`, `ultimatum`, `launched`, every conquest outcome, `colonyRaided`, and the new letters of waves 2 to 6. **Flavour** letters keep the 3-day rule and may be dropped: `raidSurvived`, repeated `exposed`. The content check fails on a letter id without a class. |
| 1.4 | An occasion is used only when its letter was sent | `letters.ts`, `sendOnce` | Today the occasion is marked before `sendLetter` decides. |
| 1.5 | A chapter card arrives at the gate, with its cause (P26) | `story.ts` `storyCheck`; new `StoryState.actBegan`; `ChapterCard.tsx`; keys `chapter.{n}.cause` | The card follows the report that opened the act, in the same session, after any pop-up is acknowledged. It carries one small line: "Anchor set at 19:3. Day 6." After an absence it follows the away summary, and the line is dated. |
| 1.6 | Quench introduces itself before it gives notice (P30) | `story.ts`, `history.ts` `sample` | `quenchHello` at the earliest of day 6, the second holding, or one day before Quench's `reviewsAhead`. On Brutal the notice waits one day for the introduction. |
| 1.7 | No map before the briefing (review 8.3) | `app` | Black until page 1. The map fades in behind page 4. |
| 1.8 | The reveal check | `packages/tools/src/content-check.ts` | A table of locked words and the record or beat that unlocks each (sealed, from `STORY.md` "Reveal rules"). The check fails when a text key uses a locked word without that prerequisite. |

Running saves: letters dropped in the past are not sent again. Statements continue on their cadence and now always arrive.

## 6. Wave 2: words

### 6.1 Motive

| # | Change | Keys | Sample |
|---|---|---|---|
| P1 | The return is a lien, not a bill. No payment is ever called. | `intro.friends.body`, `letter.lambda.statement` and `statement1` to `4`, `term.return.text`, new `term.lien` | Briefing: "The Lambda Chair holds a lien on everything you build beyond this world." Statement: "Return assessed at current output: {return}. Payment called this period: none. The return stands as a lien on holdings." |
| P2 | Why a creditor takes a working holding: two Chairs race for the same unsecured ground | `letter.lambda.firstColony`, `letter.quench.quenchHello` | Lambda: "Holdings beyond the charter world secure the return. If the Chair does not secure an unsecured holding, another will." Quench: "We are not your creditor. The third clause says any Chair." Later layers: sealed S2. |
| P3 | "Cure" and "stay" are two things. Cure is raising the defence above the line and ends the matter. A stay is paid and postpones collection for 5 days. | `letter.lambda.reviewsAhead`, `ultimatum`, `launched`; `hostile.tribute`, `attention.tribute`, `report.conquestStoodDown.tribute`, `dispatch.conquestStoodDown.tribute.*`; new `term.cure`, `term.stay` | "Notice of deficiency, holding 22:4. Cure: secure the holding. A stay is available until execution, at one day's yield." Quench keeps "consideration". |
| P3 | The demand shows what it is | The conquest dispatch and the threat panel | Issuing Chair, amount from the holding's own stock, deadline, and "Five days. This holding. This Chair only." Paying one Chair must never look like protection from both (review C). |
| P3 | The statement shows where the money went [R, small] | `houses.ts` `payTribute` adds to a new `correspondence.stayFees` (Lambda only, as value); `letters.ts` `statement` prints and resets it | "Stay fees received this period: 41,200. Fees are not applied to the return." |
| P8 | An aim in each act: one line under the day counter, in the instruments' voice | new keys `aim.{act}`, shown in the header | Act 1: "Work the charter world. Find out who capped the bore." Act 2: "Hold a second world." Acts 3 to 6: sealed S1. |
| P29 | The closed-charter motif is spent one fact at a time | `intro.wake.log4` and `intro.wake.body` lose the previous charter. `letter.log.firstBuild` loses "Previous charter at this world: closed." | The later beats (`firstResearch`, `breakers`, `derelict`, `yardBroken`) already add one fact each and stay. |

### 6.2 The briefing

| Page | Change | Source |
|---|---|---|
| New Game | Above the button, the charter's own first lines: "Charter {coords}. Holder: unnamed. Issued by the Office of the Lambda Chair. The kit is the loan." | Review 8.1 |
| 1 | Two sentences on slow matter, two on the Seam. No previous charter (P29). Add the term "The Seam". | Review 8.5, QUESTIONS 76 |
| 2 | Labelled as a file that came with the kit, which is why it knows the names. In wave 5 it becomes the Factor's handover note. | Review 8.2, QUESTIONS 73 |
| 4 | Lambda hands over the task: "Work the charter world. Statements follow." | Review 8.7, QUESTIONS 78 |

"One charter. One world. One debt." stays. It is true on day 0, and the second card answers it.

### 6.3 Physics, in words only

| # | Rule, as the player will read it | Where |
|---|---|---|
| P11 | **A thaw is rarely complete.** Heat breaks the hull's hold on its keel. Part of the keel flashes to light. The rest stays slow, in pieces, and that is what a wreck is worth. | `STORY.md` rules 8 and 9, `term.thaw.text`. "Debris field" becomes "wreck field" (`galaxy.debris`, `battle.debris`, `system.debrisField`, `dispatch.debris`). Battle reports gain "Hulls thawed: {n}. Keels recoverable: {k}.", where `k` is a view: hulls lost times the debris share, rounded down. Defences have no keel, which is why they leave no field. No new resource. |
| P12 | **A ship is as fast as its keel is deep for the mass it carries.** Warships are mostly keel. Haulers are a small keel under a large warm load. "Cargo is warm. Warm is slow." | `STORY.md` rule 4, the Freighter's description. The ship table is not changed. |
| P18 | **Crews come by ship and sign on for a term. The founder commands by cast order.** The Anchor Station receives orders, and each level holds one more. | `building.anchorStation.description`: "Receives cast orders. Each level holds one more." Review 8.45. |
| P19 | **Fuel is a light cryogen**, hydrogen and helium isotopes. It cools a keel to sink and burns to brake. | `building.fuelRefinery.description`, new `term.fuel`, `GAME_DESIGN.md` section 3 |
| | The fixed 15 minutes of every flight are the sink and the surface | One hint on the mission sheet |
| | The slow state is **locked**: it keeps its energy until heat unlocks it | `term.slowMatter.text` |

### 6.4 Names (D5)

Ids stay. Each line is one or two keys in `en.json`, plus the glossary in `STORY.md`.

| # | Today | New | Why |
|---|---|---|---|
| W1 | Shipyard | **Cradle Hall** | Third "yard" in the game. Keels lie in cradles, and `firstYard` already says so. |
| W2 | Colony Ship | **Anchor Tender** | All three reviews agree |
| W3 | Colonise; "Anchor raised at" | **Set anchor**; "Anchor set at" | To a sailor, raising anchor is leaving |
| W5, W6, W7 | colony; house, house colony; pirates | **holding**; **Chair**, holding; **breakers**, breaker yard | One word per thing. Sweep `en.json` for leftovers. |
| W8 | Cold Vault | **Bonded Store** | "Cold" means slow matter here. Goods under the Assay's mark cannot be sold on, because the Assay is the only market. So raiders leave them. |
| W9 | Fusion Plant | **Light Well** | D3 |
| W10 | Nanoforge | **Automatic Works** | "Nano" is borrowed. Pairs with Assembly Works. |
| W11 | Terraformer | **Groundworks** | It adds six fields. It does not make a planet. |
| W12 | Salvage Yard | **Recovery Dock** | "Yard" again |
| W13 | Thermal Sink | **Heat Soak** | "Sink" is the verb for departing |
| W14 | Deep Screen | **Polar Screen** | "Deep" is a state of slow matter |
| W15, W16 | Flak Battery, Rail Battery | **Scatter Battery**, **Arc Battery** | Weapons are heat |
| W17 | Difficulty "Standard" | **Steady** | The word is needed elsewhere in the story |
| W18 | Convoy "Standing Order" | **Net Weight** | Frees the name for the research field |
| W19 | "Dispatch" for the urgent pop-up | **Signal** | "Field dispatch" stays for letters from people |
| W20 | Open items "close" | Open items are **answered** | "Closed" is the word for a dead charter |
| W22 | "still" as an adverb | Avoid it in log and letter text | Sweep `en.json` |
| | Hull Capacity, Logistics, Salvage Techniques, Extraction | **Thermal Mass**, **Standing Orders**, **Keel Recovery**, **Seam Studies** | Section 7 |

W4 is D4. W21 (tier and level labels) is in wave 5.

## 7. Wave 3: the research tree (D1)

Two questions drive ship progress: what can I build, and how fast does it go. One field each. Every field unlocks something or says something.

### 7.1 Fields

| Id | Label | Status | Cost (M / C / F), growth | Requires | Effect |
|---|---|---|---|---|---|
| `energySystems` | Energy Systems | as today | 0 / 800 / 200, x2 | Lab 1 | +3% Light Well, +1% solar. Gates as today. |
| `keelCutting` | Keel Cutting | **new**, max 9 | per grade, 7.2 | per band, 7.2 | Which keels the yard can cut. Opens hulls. |
| `depth` | Depth | **new** | 1,000 / 2,000 / 500, x2 | Lab 1 | +15% speed for every ship per level |
| `trim` | Trim | **new** | 3,000 / 4,500 / 1,500, x2 | Lab 3, Energy Systems 2 | +5% cargo and -3% fleet fuel per level, fuel floor -45% |
| `anchorTheory` | Anchor Network | requirement changes | as today | Lab 3, Sensors 2, Keel Cutting 4 | Holdings = level, max 8 |
| `salvageTechniques` | Keel Recovery | label, requirement | as today | Lab 4, Keel Cutting 3 | +5% wreck field per level |
| `extraction` | Seam Studies | label, findings | as today | Lab 5, Energy Systems 4 | +2% production. Each level adds a finding to the log (P24). |
| `hullCapacity` | Thermal Mass | label | as today | Lab 2 | as today |
| `logistics` | Standing Orders | label | as today | Lab 1 | Fleet slots, as today |
| `sensors` | Sensors | QUESTIONS 108 | 400 / 2,000 / 200, x2 | **Lab 1** | as today |
| `coolingSystems`, `heatProjection`, `fortification`, `researchNetwork` | unchanged | | | | |

Removed: `shallowDrive`, `deepDrive`, `abyssalDrive`, `cargoEngineering`, `cryogenics`.

### 7.2 Keel grades

Each grade costs what the drive levels it replaces cost today, so nothing should arrive earlier or later. These are starting values for the balance bot.

| Grade | Band | Needs | Cost (M / C / F) | Equals today | Opens |
|---:|---|---|---|---|---|
| 1 | Light | The kit (P22) | none | | Interceptor; Probe (Sensors 1) |
| 2 | Light | Lab 1 | 1,200 / 0 / 900 | Shallow Drive 1 and 2 | Courier |
| 3 | Light | Lab 1 | 1,600 / 0 / 1,200 | Shallow Drive 3 | Freighter |
| 4 | Medium | Lab 2 | 6,000 / 12,000 / 1,500 | Deep Drive 1 and 2 | Striker (Thermal Mass 2); Anchor Tender (Anchor Network 1); Salvager (Keel Recovery 1) |
| 5 | Medium | Lab 2 | 24,000 / 48,000 / 6,000 | Deep Drive 3 and 4 | Cruiser (Heat Projection 2) |
| 6 | Medium | Lab 2 | 12,000 / 24,000 / 3,000 | new step | Garrison Ship (Thermal Mass 4) |
| 7 | Heavy | Lab 7, Energy Systems 5, Cooling Systems 5 | 30,000 / 60,000 / 18,000 | Abyssal Drive 1 and 2 | Battleship; Siege Ship (Heat Projection 5); Lancer (Heat Projection 6, Depth 6) |
| 8 | Heavy | as 7 | 280,000 / 560,000 / 168,000 | Abyssal Drive 3 to 5 | Dreadnought (Thermal Mass 6) |
| 9 | Capital | as 7 | 960,000 / 1,920,000 / 576,000 | Abyssal Drive 6 and 7 | Flagship (Automatic Works 1) |

Yard levels stay as they are. The heavy band needs Cooling Systems 5 for a reason the player can now read: a heavy keel takes more cooling to sink.

### 7.3 What goes with it

| # | Change | Detail |
|---|---|---|
| P22 | **The kit includes Keel Cutting 1** | A charter is a licence, and the Chairs license every keel. `newGame.ts` starts `research.levels` from a kit entry in content. The first Cradle Hall level builds an Interceptor with no research. Every grade beyond 1 is cut without a licence, which Lambda notices (P28). |
| 108 | **A shorter probe path** | Probe: Cradle Hall 1, Keel Cutting 1, Sensors 1. Sensors opens at Lab 1 and costs double. To confirm, as QUESTIONS 108 says. |
| P23 | **The closed file is visible in the research screen** | From the first completed research, a greyed row at the bottom of the list: "Closed charter file. Forty-one days of work. Access withheld." It is not a field. What happens to it later: sealed S9. |
| P24 | **Seam Studies writes findings** | Each completed level adds one line to the log, in the instruments' voice. Levels 1 to 5 are the founder's own observations: "Sample held at room temperature for nine days. State unchanged." "Lab clock and site clock disagree by a second. Lab clock is nearer the sample." Later levels: sealed S9. |

Code and data:

- `content/src/schemas.ts`: remove `DRIVES` and the `driveSpeed` effect. Add a `speed` effect for all ships. Allow a cost per level and requirements per level range on a research field. Ships lose `drive`.
- `core/src/modifiers.ts`, `travel.ts`, `views.ts`: one speed percentage.
- `content/data/research.json`, `ships.json`: as 7.1 and 7.2. Ship requirements as the lead review's table in its section 4.5, with the Probe as above.
- `tools/src/bot/model.ts`: the research order names the old drives.
- `GAME_DESIGN.md` sections 6 and 7.

### 7.4 Balance run

| Check | Target |
|---|---|
| The model player's first holding | Stays at day 4.6 (Steady). This is the hard condition. |
| First probe launched | Earlier than today |
| Depth at +15% | Battleship and Dreadnought are no slower on day 21 and day 28 than with Abyssal Drive today. Raise the rate if they are. |
| Lancer (grade 7, Depth 6, Heat Projection 6) | Not earlier than today |
| Trim at Lab 3 | The fuel saving arrives two lab levels earlier than Cryogenics did. Check fuel stock on days 7 to 14. |
| Garrison Ship at grade 6 | Not later than the first conquest of an exposed holding |

## 8. Wave 4: pacing, and the world noticing

| # | Change | Detail |
|---|---|---|
| P27 | **An act never starts before its content** [R] | Act 3: on the fallback day the act's opening letter is sent by another route, and the card follows the letter. Today the card comes alone. Act 5: if the player has not triggered the act's opening event by the fallback day, the world delivers it, and the card follows. A player who keeps fleets small is playing well and still gets the story. Rules in `story.ts` `gatedAct`. Text and the event: sealed S12. |
| 8.40 | **A fixed-text beat reads the real battle** | `afterProof` (`fleets.ts`). Sealed S13. |
| P28 | **The world notices research.** Five hooks, all business letters or beats. | Keel Cutting 4, Lambda: "The Chair notes keels cut beyond the grade of the charter. The matter is recorded." Keel Cutting 7, Quench: "Heavy keels. Good. We buy those." Anchor Network 3, Lambda: "Three holdings. The Chair reminds the holder that security is assessed per holding." Seam Studies, each level: a finding. First Light Well: a line from the Factor (wave 5). |
| 8.15 | **A warning before the first holding** | When the first Anchor Tender is built, a Lambda beat: "A holding is security. The Statute protects the charter world only." On the Set anchor sheet, one line: "The Statute protects your first world. On the next, the watch is yours." (review C) |
| 8.17 | **The Chairs are not silent in the first days** | Lambda notes the first works on day 0 or 1: "The Chair notes that works have begun." Quench is first seen, not heard: the first survey reports a trail with a Quench registration. |
| P7 | **One tell for the Assay** | From act 2, convoy and consignment reports carry two weights: "Weighed out: 30,000. Weighed in: 29,997. Within tolerance." Display only. Nothing is lost. It joins the deliberate oddities (QUESTIONS 60). What the tolerance is for: sealed S15. |
| | **An occupied holding says why it went dark** | One line in the occupation report: the founder's orders no longer reach its anchor. The station stands. (review C) |

With wave 1 and these, the quiet stretches of today (days 1 to 5 and days 9 to 11) each get something every day or two. The lead review's table in its section 5.2 is the reference.

## 9. Wave 5: the Factor (D2)

**Who.** An anchor is delivered by ship (canon rule 7). So a ship reached the charter world before the founder woke, and someone flew it. That person is the Factor: an agent of the Lambda Chair on a fixed posting, left with the kit to see the charter worked. "Factor" is an old word for an agent who runs an estate for an owner who is somewhere else.

**Why this one.** They came by ship, so they remember, so they can know the names. They are paid by the creditor, so "nobody out here is on your side" holds.

**A fourth channel.** The instruments report what happened and never interpret. The Chairs interpret in their own interest. Records say what someone wanted nobody to read. The Factor interprets in good faith and is sometimes wrong. `STORY.md` principle 3 becomes four channels.

**One hard rule.** The Factor may be wrong about history. The Factor is never wrong about a forecast. An assessment is the battle forecast in words, because the player acts on it.

| Where | What the Factor adds | Source |
|---|---|---|
| Briefing page 2 | It becomes their handover note | QUESTIONS 73 |
| Probe report | One line of assessment above the figures. The figures stay below, always. | Review 8.27, QUESTIONS 105 |
| Map and probe (W21) | "Tier" and "level" leave the map and the log (`slotLabel.ts`, `galaxy.base`, `galaxy.houseColony`, `intel.step.3`, `letter.log.firstYard`). The map shows "Breaker yard" or the holding's name. A probe adds the assessment against the player's own fleet. | Review 8.32, QUESTIONS 111 |
| Battle report at a Chair holding | One line that knows which holding it was | Review 8.21, QUESTIONS 100 |
| First survey, first old site, first notice of deficiency, first Light Well | One line each. At the first notice they explain cure and stay. | P3, P28 |
| A total loss | Silence, then "A probe first, next time." in their voice | Review 8.12, QUESTIONS 86 |

- **Assessment** is a view in `core/src/views.ts` over the existing forecast and verdicts: *light* ("Light. We out-heat it twice over."), *even* ("Even. I would not."), *heavy*, *beyond us*, or *no reading* without a report. Three wordings per band in `en.json`, chosen by a hash of the report id, so no random counter moves.
- **Voice.** First person, past tense, tired, exact. Never explains twice. No jokes, no threats.
- **Sender** `factor`, `letter.from.factor`. They sign with a surname, drawn by seed from a short list in content.
- What they know, what they do not, and what happens to them: sealed S11.

## 10. Wave 6: new behaviour

### 10.1 The Chairs answer an attack (P4, D6)

Today a raid on a Chair holding sends one letter and changes almost nothing (QUESTIONS 98). The two Chairs should answer differently, because that is character.

- **Lambda records it.** The next statement carries "Damages recorded: {value}", added to the return. For 5 days its reviews skip the 72-hour grace: a holding below its line is reviewed at once. The staged warning is unchanged. This makes `letter.lambda.colonyRaided` ("recorded against your charter") true.
- **Quench answers it.** Within 24 hours it sends a stock raid against the holding the attack was launched from. If that was the charter world, it picks the holding with the most unprotected stock: no Chair touches the charter world. The raid uses the breaker rules for size, warning, deterrence and calling off, goes through the single hostile-arrival function, and warns at least 10 hours ahead. Afterwards Quench thanks the founder.
- Add both to the hostile-action invariants in `ARCHITECTURE.md` section 11.

### 10.2 Breakers strip wreck fields (P6)

If raiders win a battle at one of the player's planets, the wreck field from that battle is gone when they leave. The report says "Wreck field stripped." Breakers then want two things and show two behaviours: stock from planets, keels from wrecks.

### 10.3 The Light Well (P20, D3)

- The Fusion Plant becomes the Light Well: a plant that thaws Seam ore under control and catches the light (canon rule 8). It still burns fuel, because a controlled thaw needs coolant to stay controlled.
- It needs a reason to exist beside solar. The formula is already independent of the sun. The cost is the problem: lower the growth from 1.6 toward 1.4 until, on a slot 9 world, the Light Well is the better buy per unit of energy from Fuel Refinery 5 on, while solar stays better on slot 5. Numbers from the balance bot.
- No energy-storage building (QUESTIONS 81). One building fewer is better than one more.
- What it means later: sealed S10. If D3 is declined, keep the Fusion Plant, apply only P19 and the cost fix.

### 10.4 Two kinds of old site (review 8.28, QUESTIONS 96 and 106)

- **Old works** stay as they are: rare, about 1 planet in 12, and unexplained.
- **Lapsed works** are new: other founders' abandoned holdings. Common, about 1 planet in 8, with a struck plate and a small find (start at 0.15 days of empire production). Many lapsed works also show how many founders the Seam has used up.
- A probe shows either kind in the site list. The Factor speaks at the first of each.
- **New games only.** The map is derived from the seed and from `planets.json`. Give the state a `mapVersion`, and keep the old trait table for old saves, or their maps change under them.

### 10.5 Two events (review 8.22, QUESTIONS 27)

Build two of the events in `GAME_DESIGN.md` 11.4 and leave the rest: **Derelict hull**, which restores the second trigger of the `derelict` beat, and **Solar flare**, which gives the Light Well its use. Review C would defer both until the first three waves are proven. That is a fair order: do them last.

### 10.6 Strength by region, not by distance (review 8.32)

Yard strength is drawn from a band per region (the region's tier, plus or minus one, by seed) and no longer rises in a straight line. New games only, with 10.4. The ten named Chair holdings keep their authored order.

## 11. Saves and migration

Schema 16 today. One migration per wave that needs it.

| Wave | State | Migration |
|---|---|---|
| 1 | `story.actBegan` | Empty. Cards already seen stay seen. |
| 2 | `correspondence.stayFees` | Zero |
| 3 | `research.levels` | `keelCutting`: the highest grade whose old requirement was met (Shallow 2 gives 2, Shallow 3 gives 3, Shallow 4 or Deep 2 gives 4, Deep 4 gives 6, Abyssal 2 or Deep 6 gives 7, Abyssal 5 gives 8, Abyssal 7 gives 9; at least 1). `depth`: the highest of Shallow x 10, Deep x 20 and Abyssal x 30, divided by 15, rounded up, so no ship gets slower. `trim`: the higher of Cargo Engineering and Cryogenics. A queued drive research is refunded in full. |
| 6 | `mapVersion` | Old saves keep version 1: the old trait table and the old yard tiers |

Tests: every unit a save could build before the wave 3 migration, it can build after. No fleet in flight changes its arrival time. A save round trip is unchanged. The playtest save on port 5173 is backed up before it is first loaded with each wave.

## 12. What was taken from the other reviews, and what was not

| Taken | From |
|---|---|
| "Payment called this period: none" on the statement; the demand shows Chair, amount, deadline and scope | Review C |
| The clause 3 line on the Set anchor sheet; the line in the occupation report | Review C |
| The briefing labelled as a kit file until the Factor exists | Review C |
| Run the mystery out of order as an acceptance test; three opening routes on one seed | Review C |
| Fuel as helium-3 and other light cryogens; the first yard level builds a ship | Review A |
| The repossession voice for Lambda's seizure letters | Review A |

| Not taken | From | Why |
|---|---|---|
| Quench's "buyout" lines with a threat in them | Review A | Voice rule: no threats. Quench makes offers and thanks you. |
| "One charter. One debt. Take what you can hold." | Review A | The line is canon and true on day 0 |
| Thermal Survey, Inversion Power, Cryo-Shroud | Review A | Prettier and less clear. Plain craft names. |
| A hint at Keel Cutting 3 about what keels are | Review A | It gives away the middle of the story in week one |
| Breakers that hunt salvage after every large battle | Review A | P6 is the small version of it |
| Strongroom, Slipway, Layered Screen | Review C | Good names. Cradle Hall and Bonded Store tie into words the world already uses. |
| Cargo folded into Logistics; seven keel levels | Review C | Trim gives the two dullest fields one reason. Nine grades keep today's gates. |
| Keep rail and flak as names | Review C | Weapons are heat |
| A rotating station watch | Review C | One voice that lasts is worth more. Part of the idea lives on in sealed S11. |
| A "pay the return" command; a standing protection fee | Reviews A and C, QUESTIONS 75 | A creditor that never asks is the character. A fee would say the opposite of the story. |
| Renaming the holding Scale (W23) | Lead review | Section 3 |

## 13. Docs to update when a wave lands

- `STORY.md`: rules 4, 8 and 9 (6.3), the glossary (6.4), principle 3 (section 9), the correspondence rule (1.3), "How the story maps to mechanics".
- `GAME_DESIGN.md`: sections 3, 5, 6, 7, 8 and 11. Remove the stale lines named in `STORY_REVIEW.md` 7.8.
- `ARCHITECTURE.md`: section 11 (10.1), the schema note.
- `QUESTIONS.md`: points 115 to 122 from section 2. Mark as answered by this plan: 72 to 78, 80, 83, 86, 88 to 91, 94, 96, 98 to 101, 103 to 106, 108, 111 to 114. Close 47 and 81.
- `CAMPAIGN.md`: only through `STORY_PLAN_SEALED.md`.
- The claude.ai Project copies of the three docs.

## 14. How to tell it worked

Run on a fresh Steady game and on the playtest save, on a phone-sized window.

| Check | It worked if |
|---|---|
| "You have been away eight hours. What did the Chairs say?" | The player answers from the away summary alone |
| A Steady game with the first holding on day 5 | The first-holding letter, statement 1 on day 7, both notices and both day 14 letters all arrive. Same on Hard and Brutal, where Quench introduces itself before its notice. |
| "Do you owe a payment this week?" | "No. It is a lien." From the statement. |
| "A notice of deficiency arrives. What are your two ways out?" | Cure and stay, with the price and the deadline, from the notice alone |
| "Why did the Chair take that holding?" | One sentence, by day 7 |
| First Cradle Hall level | The player builds a ship in the same session |
| "What does Keel Cutting do? What does Depth do?" | Answered without opening the tree |
| Three openings on one seed: survey first, trade first, defence first | In each, the player can name something new the world can do, the reason for the next purchase, and a project put off. No session ends with nothing new to decide. |
| The story out of order: no broken yard, no old site, fleets kept small, a raid without losses, the seats in either order | Every chapter card has its content in hand when it shows, and its text matches what happened |
| A probe on a breaker yard | The player says "strong" or "weak" before reading a number |
| A raid on a Chair holding | The player can say what each Chair did about it within a day |
