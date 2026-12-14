# Questions for clarification

Open points collected from `STORY.md`, `ARCHITECTURE.md`, and `GAME_DESIGN.md`, plus the assumptions made while building and the playtest decisions. Answer inline, below each question, in any form. Points 1 to 7, 12, and 31 were answered by `STORY.md` draft 2. Points 32 to 45 come from the playtest; most were answered on 2026-12-01. Points 48 to 50 were answered by `STORY.md` draft 3. Points 51 to 62 come from the story pass of 2026-12-01. Until a point is answered, the game uses the placeholder or assumption named here.

This file is free of spoilers. Where an answer would give the story away, it points to the sealed part of `STORY.md` instead.

**Still open at a glance:** 8 to 11, 92, 93 and 95 (balance), 97 (salvage rule), 13 to 26 (milestone 7 assumptions, in place until objected to), 27 to 29 (not yet scheduled), 47 (playtest), 72 to 81, 83 to 87, 89 to 91, 94 and 96 (iOS playtest feedback, documented for now). Points 52 and 65 wait for the balance bot.

Placeholders live only in `packages/content/locales/en.json`, so a name changes in one edit.

## 1. Names

1. **The two Tenured houses.** One sits in region 1, the other in region 5.
   Placeholder: "The First House" (region 1) and "The Far House" (region 5).
   **Answered in `STORY.md`:** the Lambda Chair (region 1) and the Quench Chair (region 5).
2. **Which house holds the player's debt** (`STORY.md`, "The player's start")? Should that house behave differently, for example by sending notices or starting its conquest checks first?
   Assumption: neither house is special yet.
   **Answered in `STORY.md`:** the Lambda Chair. No mechanic; it appears in correspondence only.
3. **Trader groups.** The convoys and contracts currently just say "trader" and "convoy". Should there be one trading house or several, and what are they called?
   **Answered in `STORY.md`:** one neutral body, the Assay. Convoys have names; contracts are consignments; mercenaries are bonded escorts.
4. **Places.**
   - Regions are "Region 1" to "Region 5" and systems are "System 1" to "System 40". Should regions or systems have names?
   - Colonies are "Colony 19:3", and the start planet is "Homeworld". Should the player be able to rename planets, or should the game name them?
   - The frontier is "The Seam" everywhere. Should anything nearby (the next sector, the border) have a name?
   **Answered in `STORY.md`:** regions are the Outcrop, the Drift, the Gallery, the Dip, and the Face; systems keep their numbers. The homeworld is First Light; colonies take default names in seed order and can be renamed (1 to 24 characters). Pirate bases are breaker yards.
5. **The vanished civilisation.** "The Absent" is still only a candidate name.
   **Answered in `STORY.md`:** the Absent, final, but a spoiler: not used in player-facing text before the game reveals it.

## 2. Story

6. **What is behind the Seam:** A (the Absent) or B (purely human)? This blocks the late-game threat and the endings, not version 1.
   **Answered in `STORY.md`:** A, the Absent (spoiler).
7. **House notices.** `STORY.md` has a sample house notice line. Should houses send messages outside conquest, for example debt reminders, without any mechanical effect?
   **Answered in `STORY.md`:** yes, as correspondence with no mechanical effect.

## 3. Balance (open points from `GAME_DESIGN.md` section 14)

8. Is a Standard pirate strength of 0.35 days of empire production the right pressure?
   Note from the story pass: the late game gains a second source of pressure (point 55). Judge this number again once that is in.
9. Should the Dreadnought stay the most efficient ship per value, or be brought level with the Battleship?
10. Should the first colony come earlier than day 4 or 5 for an efficient player?
    Recommendation from the story pass: yes, a little. The first colony opens the second act. A real player at 60 to 70% of the model player reaches it around day 6 or 7, which is a long first act on one planet. Aim for day 3.5 to 4 for the model player. Point 11 is the gentlest lever.
11. Should the homeworld start with Assembly Works 1 and Research Lab 1 to shorten the first session?
    Recommendation from the story pass: yes. It fits the story (the kit is "the start stock, and any buildings the homeworld starts with"), and it brings the first research, which carries a story beat, into the first session.
12. Brutal lists "Homeworld can be conquered: optional, off by default". The architecture says the homeworld is never a conquest target. Should version 1 offer that option at all?
    Assumption: no. The homeworld is never conquered.
   **Answered in `STORY.md`:** no. The charter world is inviolable.

## 4. Milestone 7 assumptions (houses and conquest)

`GAME_DESIGN.md` section 11.2 leaves these open. They are in place now. Object to any of them.

Note from the story pass: the arc relies on 13 (the levels and their order) and on 16 (a captured colony keeps its name). It needs one exception to 25, which is point 56. The rest are unaffected.

13. **House colonies:**
    - Each house has 5 colonies on free planets in its own region.
    - The First House holds levels 1, 3, 5, 7 and 9, and the Far House holds 2, 4, 6, 8 and 10.
    - The lowest levels sit closest to the player.
14. **House colony make-up:**
    - Forces: two thirds of the table's defence value is defences (a mix that changes at levels 4 and 7) and one third is ships, using the conquest fleet mix.
    - Stock: worth 0.6 times the defence value, split 50/30/20.
    - Sensors: level ÷ 2, rounded down, plus 1.
15. **After a raid on a house colony:** losses stay until the colony refits to full strength 5 days later.
16. **A captured house colony:**
    - It becomes a player colony if the colony limit allows.
    - Its Metal Mine, Crystal Mine, Fuel Refinery and Solar Array start at `10 + 2 × level`. The solar arrays are included so the mines have power.
    - It keeps the planet's normal fields and trait.
17. **Exposure is tracked exactly, not sampled.** After every event and command, a colony's defence is compared with its threshold. The 72 hours restart whenever the defence rises above it.
18. **Which colony a house picks:** the one with the largest shortfall (threshold minus defence) among colonies exposed for 72 hours.
19. **The 4-day pause** counts from the end of the last conquest, as pirate raids do.
20. **Conquest warning:** the difficulty value plus the colony's Sensor Array hours, never below 24.
21. **Tribute:**
    - It is paid from the colony's own stock, as a day of that colony's production of each resource times the difficulty factor.
    - It can be paid from the ultimatum until arrival, and costs double after launch.
22. **The conquest fleet:**
    - The mix is fixed when it launches (0.5 W).
    - It adds Garrison Ships worth 10% of its value, at least one.
    - Your Sensor Array reveals it the same way as a pirate raid.
23. **Occupation:**
    - On a lost defence, everything at the colony is lost: the remaining defences, stationed ships and mercenaries, stock, the build queue and shipyard orders.
    - Production stops, but research started there finishes.
    - Fleets returning to an occupied colony go to the homeworld instead. Fleets sent to it turn back.
24. **The garrison:** it grows by 5% of its original ship counts per day, up to double, and losses from a failed retake stay lost.
25. **Retaking (Occupy mission):**
    - It needs armed ships and a Garrison Ship.
    - On a win, one Garrison Ship is consumed and the rest of the fleet stays at the retaken colony.
    - Occupy against a house colony counts toward the colony limit while the fleet is on its way, like Colonise.
26. **House research:** houses use the same combat research rule as pirates (the player's average plus the difficulty offset).

31. **Tribute and storage.** A day of a colony's production is usually more than its depots hold. With tribute paid from the colony's own stock, the player has to ship resources in first; deliveries can exceed capacity. Alternatives: pay from any planet, or from the homeworld.
    Assumption: from the colony's own stock.
   **Answered in `STORY.md`:** from the colony's own stock (matter is slow).

## 5. Not yet scheduled

27. **Random events** (`GAME_DESIGN.md` section 11.4) are in no milestone. Should they go into milestone 7, a separate milestone, or after version 1?
    Recommendation from the story pass: build them with the story layer (point 51, step 7a). The first Derelict hull carries a story entry, and the events give the quiet hours between sessions something to report.
28. **The command-line client** (`pnpm play`) covers only the economy. Should it grow with the game, or stay a debugging tool?
29. **Art.** Should there be art for house colonies, convoys, and occupied planets, or are icons enough for version 1 (`ARCHITECTURE.md` section 18)?
    Recommendation from the story pass: one image each, listed in `STORY_VISUALS.md` as A26 (convoys), A28 (an occupied holding), A29 and A30 (the two kinds of house holding), and A31 (a conquest notice). Icons are enough for everything else.
30. **Duplicates in `visuals/`.** `visuals/research/` duplicates the building images, and `logo_wordmark_1` looks like a spare copy. Can they be removed?
    **Answered 2026-12-01 (clean-up of `visuals/`):** `research/` was a byte-for-byte copy of 11 building images and is removed. `logo_wordmark_1.png` differs from `logo_wordmark.png`, so it stays until you say which one is current.

## 6. Playtest decisions (answered 2026-12-01)

32. **Transport and Station.** Do both missions earn their place?
    **Answered 2026-12-01:** both stay. A stationed fleet can carry cargo too; the Station description now says so. Leave as is.
33. **Colony Ship salvage.** The Colony Ship is broken down on landing for 25% of its cost, which joins the carried cargo as the colony's first stock.
    **Answered 2026-12-01:** under investigation. The player suspects the loaded cargo did not reach the colony's stock. To be checked and reported.
34. **Sensors and probe reports.** The design promises buildings at detail 3, but reports did not show them.
    **Answered 2026-12-01:** yes, improve the probe reports.
35. **The charter world story** (`STORY.md`, "The charter world before you", PROPOSAL).
    **Answered 2026-12-01:** the player does not read the story ahead. The game must lead them through it. Priority is immersion and long-term motivation; "we do what works best". The proposal is adopted as working canon and judged in play.
36. **Story entries tied to events** (first breaker yard sighted, first yard broken, raid survived or lost, fleet lost, a yard returning a tier higher, letters foreshadowing conquest).
    **Answered 2026-12-01:** yes.
37. **Plural unit names** ("2 Striker").
    **Answered 2026-12-01:** fix them wherever they appear.
38. **Raid frequency.** Raids were rare at test speeds.
    **Answered 2026-12-01:** a planet becomes a target once its unprotected stock passes a share of its storage, as value: 50% Calm, 25% Standard, 17.5% Hard, 12.5% Brutal. Not chosen for now: event clocks following test speed, and more, smaller raids.
39. **Storage cost.** Storage was a bottleneck.
    **Answered 2026-12-01:** depot and tank cost growth 2.0 to 1.75, capacity growth 1.65 to 1.8 (`10,000 x 1.8^L`).
40. **Breaker yard stock.** Yards held fixed stock by tier, far below a grown empire.
    **Answered 2026-12-01:** a yard holds its tier stock or 4 hours of empire production, whichever is more, read when probed or raided.
41. **Ruins find.** Half a day of empire production.
    **Answered 2026-12-01:** kept as is.
42. **Research Network** had no maximum level.
    **Answered 2026-12-01:** capped at level 8, one per colony.
43. **Terraformer and full fields.**
    **Answered 2026-12-01:** a building that adds fields can be queued even when every field is taken.
44. **Energy Systems** raised Fusion Plant output before one could be built.
    **Answered:** it also adds 1% Solar Array output per level.
45. **Briefing and the home base.**
    **Answered:** a short four-page briefing, the rest told in play; the home base is explained in the story.

## 7. Still open from the playtest

46. **Hide empty orbits in the System view.**
    Placeholder: every orbit is drawn, with or without a planet.
    **Answered 2026-12-01 (`USABILITY_PLAN.md`, D13):** every orbit is drawn; empty ones faint and numbered, unsurveyed ones as unknown.
    Recommendation from the story pass: keep drawing them, dimmed. Breaker yards and consignment traders sit on empty slots, and distance is part of the feel ("most of what the player sees is distance").
47. **A cooling site effect.** Distance from the star could change cooling, as it changes solar and refinery output. Status (2026-12-04): closed by the story plan (STORY_PLAN.md section 13).
    Placeholder: no cooling effect. Only solar, refinery, and trait effects exist.
    No decision for now (2026-12-01).
    Note from the story pass: the story does not need it either way.

## 8. Story points that were open

These three were decided in the story pass of 2026-12-01, on the instruction to give the story a finale that concludes all open ends. They follow the precedent of point 35: working canon, judged in play, not read ahead. Say so if you would rather decide them yourself; that means reading the sealed part.

48. **How version 1 is won** (`STORY.md`, OPEN). Candidates: discharge the return (pay the debt to the Lambda Chair), or take a seat (capture Registry or Forge).
    **Answered in `STORY.md` draft 3 (sealed):** a staged finale that uses both candidates. Its outline, without the story, is in points 55 to 57.
49. **Why the founder remembers nothing** (`STORY.md`, OPEN).
    **Answered in `STORY.md` draft 3 (sealed).**
50. **Why the Absent are waiting** (`STORY.md`, OPEN, spoiler).
    **Answered in `STORY.md` draft 3 (sealed).**

## 9. New from the story pass (2026-12-01)

The story is now one arc in six acts, taught in play from nothing, with a finale and a sandbox after. The rules it needs are in `CAMPAIGN.md` (sealed). These are the decisions it needs from you. None of them requires reading the sealed files.

51. **Where the story goes in the build order.** `CAMPAIGN.md` splits it into three steps: 7a (story entries, the open items list, chapter cards, text and flags only), 7b (a late-game opponent), 7c (the finale and the sandbox). `ARCHITECTURE.md` currently has "campaign and endings" in milestone 10, after iOS and Android.
    Proposal: 7a now, so the running playtest tells its story from the first day. 7b and 7c before iOS, so the game that ships has an ending.
    Until answered: nothing is built.
    **Answered 2026-12-01:** as proposed. 7a now; 7b and 7c before iOS.
    **Done 2026-12-01:** 7a, 7b and 7c are built. Two details are left: one ending's sandbox is meant to show something standing off each of the player's worlds in the System view, which is not drawn yet; and the arc has not been played to its end by the bot (points 52 and 71). **2026-12-02:** both settled: the System view draws it, and points 52 and 71 are done.
52. **Length of the arc.** The last steps of the arc lead through the upper house colonies. With the current defence values, the model player finishes around day 32, and a real player in five to six weeks. The four-week target in `GAME_DESIGN.md` section 2 would need lower values for house colonies at levels 7 to 10.
    Proposal: check with the balance bot first, then decide between a longer arc and lower values.
    **Answered 2026-12-01:** build the balance bot first, then decide between a longer arc and lower values.
    **Bot, first version (2026-12-01), 10 seeds, 30 days:** the economy matches the model player up to day 14 (Standard: first colony day 6, 5 planets and 2.9M a day on day 14). After that the bot loses 2 to 4 colonies to house conquests and beats holdings only up to level 2 or 3; act 5 begins on day 23 (Standard), 18 (Hard), 14 (Brutal). It is not yet good enough to measure the end of the arc. Next: let the bot fund colony defence from the homeworld before exposure builds, and retake occupied colonies; then measure again.
    **Bot, second version (2026-12-01), Standard, 10 seeds, 30 days:** with colony defence funded and surplus traded, the turtle policy (every planet above both lines) loses a median of 0 colonies, reaches 7 planets and about 10M a day by day 28, but puts nearly all military spending into fixed defence and beats holdings only up to level 2. The raider policy (colonies above the houses' threshold only, the rest into the fleet) beats up to level 4 (median) and 6 (best seed) by day 30. Holding strength roughly doubles per level: about 0.09M, 0.18M, 0.31M, 0.67M, 1.3M, 2.5M, 4.8M, 8.9M, 16.7M, 29.8M for levels 1 to 10 (seed 1, day 28). At about 10M a day, levels 9 and 10 need roughly 2 and 3 days of the whole empire's production in one fleet. Extrapolated, the bot would finish the arc in week 6 or later. Still open: a longer arc, or a flatter curve for levels 7 to 10 (for example 1.5 times per level instead of 2, which would put level 10 near 7M).
    **Answered 2026-12-02:** a flatter curve for levels 5 to 10 (option A).
    **Done 2026-12-02:** house colony defence values for levels 5 to 10 are now 1.4M, 2.2M, 3.4M, 5.2M, 8.5M and 13M (were 1.6M, 2.8M, 5.1M, 9.2M, 17M and 30M). With them the model bot (one main fleet, Standard, 10 seeds, 50 days) wins the level 1 holding in every seed, levels 3 and 5 in six, level 7 in two (around day 37) and level 9 in three (days 38 to 43). The bot's own tactics are now the limit, not the values; point 71 follows that up.
53. **An "Open items" list in the inbox.** The founder's instruments keep a short list of unanswered questions, one line each, with a lead and coordinates for the next step. It is the quest log, in the world's voice. It never gives orders.
    Proposal: yes. It is the main tool for long-term motivation.
    **Answered 2026-12-01:** yes.
54. **Chapter cards.** One full-screen card when an act begins: an image, a title, one line. Seven in all. They are the only full-screen story moments apart from the briefing and the finale.
    Proposal: yes.
    **Answered 2026-12-01:** yes.
55. **A third opponent in the late game.** It adds three units the player cannot build, one threat check, and seven difficulty lines. It uses the existing combat, warning, and forecast code, and never gives less than 10 hours of warning. It is what makes the last third of the arc escalate.
    Proposal: yes. Details are sealed.
    **Answered 2026-12-01:** yes.
56. **The two seats and the colony limit.** Registry and Forge would not count toward the colony limit, so a player at the limit is never locked out of the finale. This is an exception to point 25.
    Proposal: yes.
    **Answered 2026-12-01:** yes.
57. **The shape of the ending.** The finale ends in one choice between three entries. It cannot be changed afterwards. Each entry is played out as a different kind of battle and leads to a different set of sandbox rules, from a quiet builder's game to a harder one. There is no way to lose the arc and no deadline: pressure rises until the player acts.
    Proposal: yes.
    **Answered 2026-12-01:** yes.
58. **Pacing of story entries.** At most one story entry every two hours, so that a busy session does not bury the player in text. Entries that answer something the player just did arrive at once.
    Proposal: yes.
    **Answered 2026-12-01:** yes.
59. **The return gets a figure.** The weekly statement shows the debt as a number. It cannot be paid for most of the game. Draft 2 gave it no figure.
    Proposal: yes.
    **Answered 2026-12-01:** yes.
60. **Deliberate oddities.** A few things in the instrument log will look like small bugs and are story. Claude Code has the list (`CAMPAIGN.md` section 12) and will not fix them. If something in the log looks wrong during a playtest, ask whether it is deliberate; the answer will be yes or no and nothing more.
    No decision needed. Listed so that it does not cost you a bug report.
61. **Visuals.** `STORY_VISUALS.md` lists 64: 31 in an open part (frames, acts 1 and 2) and 33 in a sealed part (acts 3 to 6 and the endings). 38 are marked must-have. The sealed briefs are written to be pasted into a generator unread.
    Question: generate the sealed ones blind, generate them as you reach each act, or hand them to someone else?
    **Answered 2026-12-01:** generated blind; the sealed images are in `visuals/story/part_b_sealed/`.
62. **The founder's name.** Does the player enter a name at the start, or is the founder only "the holder of charter {home}"? The story works either way, and several texts need to know.
    Placeholder: no name. The charter number stands in for one.
    **Answered 2026-12-01:** no name. The charter number stands in for one.

## 10. From the usability plan (2026-12-01)

From `USABILITY_PLAN.md` section 9. Nothing here is built until answered.

63. **Queue reordering.** All three reviews want it. It is a rule, not a layout: the queue pays in the order items were queued, across build, research, and shipyard, and levels of one building keep their order (`GAME_DESIGN.md` section 5).
    Proposal: waiting items move up, down, or to the top with buttons; drag is an extra. Levels of the same building keep their order. A paid item keeps its payment. An unpaid item takes its new place in the payment order.
    **Answered 2026-12-01:** as proposed.
    **Done 2026-12-01:** buttons in all three queues (command `moveQueueItem`). Drag not built.
64. **"Build to level N" and "research to level N" orders.** Each level takes a queue slot.
    Proposal: one order fills as many slots as are free and says how many it could not place.
    **Answered 2026-12-01:** as proposed.
    **Done 2026-12-01:** "Several levels" on building and research cards (commands `queueBuildingTo`, `queueResearchTo`; view `queueToPlan`).
65. **Consignment size.** In the x20 save the consignments could not be met by any means. A consignment is worth 0.2 days of the whole empire's production, asked for in one resource.
    Proposal: decide after verify item 5 of the plan. If it holds at normal speed, size a consignment against the production of the resource asked and cap it at what the player's cargo ships can carry in the time.
    **Answered 2026-12-01:** as proposed, after the balance bot check.
    **Bot check (2026-12-01), Standard, normal speed, 10 seeds, median of the largest open consignment:** day 7: 95k asked, 146k held, 6k cargo; day 14: 563k asked, 688k held, 96k cargo; day 21: 608k asked, 902k held, 90k cargo. A consignment is 10 to 16 hours of that resource's production; the stock is there, cargo capacity is 6 to 15 times too small, and 0 to 2 of 43 were fulfilled per run. The problem is not a test-speed effect: the proposal stands (size by the resource's production, cap at what the cargo ships can carry in the time).
    **Done 2026-12-01:** 6 hours of the resource's production, at most 80% of the player's freight capacity in one trip, at least one Courier's load (`contractResourceHours`, `contractCargoPercent` in traders.json). Bot check, 5 seeds: day 14 asks 275k against 312k cargo; 2 to 19 of 43 delivered, the rest missed by the bot's own delivery rules.
66. **A planet header scene that changes as the colony grows.** It needs art. Placed buildings are not adopted.
    Proposal: one scene per planet type in three or four stages, chosen by total building levels.
    **Answered 2026-12-01:** as proposed; needs art, later.
67. **Research as a tree.**
    Proposal: later, or never.
    **Answered 2026-12-01:** as proposed: later, or never.
68. **How much desktop polish before iOS.** The reviews saw desktop only; the product is a phone game.
    Proposal: keep desktop usable through wave 2. Do wave 3 step 3.4 only if the browser stays a real way to play.
    **Answered 2026-12-01:** as proposed: desktop kept usable; 3.4 only if the browser stays a real way to play.
69. **Trends.** Two reviews would drop the production charts; one would keep them as a secondary view.
    Proposal: keep them collapsed at the bottom of Home. Add a per-planet storage forecast as the first chart.
    **Answered 2026-12-01:** as proposed: Trends stay collapsed on Home, with a per-planet storage forecast as the first chart.
    **Done 2026-12-01:** view `storageForecast`, chart for the active planet at the top of Trends.

## 10a. From building the third opponent (2026-12-01)

70. **The third opponent's units against the player's, at equal value.** The design intends two specific player unit types (a heavy-hitting ship and a heavy battery) to beat them, the lightest ship to lose, and mixed defences to draw or win. With the values as designed, nearly every player unit draws within the six rounds, one mid-size ship loses, and nothing wins. A strike at 1.5 times a planet's ships, against ships plus an equal value of defences, ends as intended: a draw or a narrow hold. Lowering their heat capacity by 15% lets the two batteries win but not the ship; by 30%, a light ship wins as well.
    Proposal: leave the values as designed until the bot plays far enough to meet them, then tune with real battles. A draw already means nothing is taken.
    **Bot, model policy with `--stand` (2026-12-02), Standard, 10 seeds, 40 days:** a median of 8 strikes warned per run. Even with the ships kept home on a warning, about three in four turn back, because the main fleet is out raiding when they arrive. Met: median 2, at most 3. None lost; about half held, the rest drawn. That matches the design's intent (a draw or a narrow hold against ships plus defences), on a small sample.
    **Answered 2026-12-02:** leave the values as designed; tune later from real strikes in the playtest.
71. **The bot does not reach the line that draws the third opponent.** By the design, the model player's main fleet should cross it around day 21. The bot's largest fleet at one planet is about a sixth of the line on day 21, because it spends too little on ships (the same finding as point 52). Strikes are tested in code, not yet in a full run.
    Proposal: a third bot policy that keeps one main fleet, as the design's model player does, and measure again with point 52.
    **Bot, model policy (2026-12-02), Standard, 10 seeds, 40 days:** the main fleet crosses the line on day 20 to 30 (median 24; the design says about 21). Strikes then come: a median of 8 warned per run. The bot moves its ships away on every warning, as the design's model player does, and every one of them turned back. None was fought. To measure point 70, the bot has a `--stand` option that keeps the ships home.
    **Answered 2026-12-02:** closed. Day 24 against the design's 21 needs no change.

## 10b. iOS playtest feedback (2026-12-02)

From the user's first test of the iOS build (TestFlight, build 1.0 (3)). Logged only; not yet worked on. Each point needs a proposal before it is built.

72. **"Sign the charter" has no context.** The New Game screen ends in a button that signs something the player has not been told about. Wanted: one opening line above the difficulty choice, so the button makes sense. Status (2026-12-03): answered by story wave 2: the New Game screen shows the charter's own first lines above the button.
73. **How does the founder know the names?** The briefing says the founder's memory is partial, yet the founder knows the Lambda Chair, the Quench Chair and the breakers. Suggested: notes left by a previous person, or similar, as the source. Status (2026-12-03): answered in part by story wave 2: briefing page 2 is labelled as a kit file; the Factor (wave 5) completes it. Status (2026-12-04): answered by story wave 5: briefing page 2 is the Factor's handover note.
74. **The map shows before the briefing.** After Sign the charter, the System view appears for a moment before the briefing starts. Status (2026-12-03): answered by story wave 1 (1.7): the map stays black until the briefing and comes up behind its last page.
75. **Why pay for my return? Where am I from?** The debt and the return are not motivated for the player. Status (2026-12-03): answered by story wave 2: the return is a lien; statements say no payment is called.
76. **What is the Seam?** The word is used before it is explained. Status (2026-12-03): answered by story wave 2: briefing page 1 explains slow matter and the Seam; "The Seam" is a term.
77. **"One world. One charter. One debt."** Sounds dramatic but reads as wrong: the game has more than one world. Note: this is the premise line in `STORY.md` Part 1 and the store subtitle draft, so a change touches settled lore; ask before changing. Status (2026-12-03): answered by story wave 2: kept, as the plan says; the second card answers it.
78. **The briefing leaves the player without a task.** It should hand over the management of the planet explicitly: what is expected of the founder, and what the Lambda Chair wants. Status (2026-12-03): answered by story wave 2: the Lambda Chair hands over the task on page 4, and each act shows an aim under the day counter.
79. **System view on iPhone: the strip jumps.** In the 40-system strip, the systems of the Outcrop sit lower than those of the four other regions.
80. **Another word for "Colonise".** The user finds it loaded. The same goes for the ship. Status (2026-12-03): answered by story wave 2: Anchor Tender, Set anchor, holding.
    **Answered 2026-12-02:** both change: the verb "colonise" and the Colony Ship. New words still to propose; story-related, documented for now.
81. **Energy storage building** (new feature): stores surplus energy and covers a shortage during events or while new buildings come online. Goes with a new kind of event, such as a solar storm. In `BACKLOG.md`. Status (2026-12-04): closed by story wave 6: no energy-storage building; the Light Well is the answer to a solar shortage.
82. **Hidden time acceleration in Settings** (new feature): a hidden control that makes real time run 2x, 5x, 10x or 100x, so everything moves faster, raids and warnings included.
    **Done 2026-12-02:** five taps on "Game time" in Settings show a clock rate, x1 to x100 (`clockRates` in `settings.json`). In every build, test mode or not. A device setting, kept across restarts, not in the save; offline time and the notification schedule follow it. The header shows the rate while it is above x1. `ARCHITECTURE.md` section 6.
83. **A better name for the Shipyard.** It builds ships and defences, so "Shipyard" is too narrow, and "yard" already names the breakers' bases. Story-related: documented for now; candidates in the chat of 2026-12-02 (Works, Arsenal, Fitting Bay). Status (2026-12-03): answered by story wave 2: Cradle Hall.

84. **Push notifications and the inbox are different things.** Do not mix small notices with substantial messages. A finished building is at most a push notification, if that. A probe report or a battle report deserves a full message in the inbox.
85. **No notifications arrived on the iPhone.** The user thinks none have reached the phone. To check: whether permission was asked and granted (iOS Settings, Notifications, Slow Matter), and whether anything scheduled has come due yet.
86. **Battle reports.** Keep as a feature: a battle in which the whole fleet is lost sends no report at once; the player has to probe the place where it happened to learn the outcome. Every other battle gets a full report of what was won and lost, in the manner of classic browser strategy battle reports (sides, rounds, losses, loot, debris). Status (2026-12-04): answered in part by story wave 4: a fixed beat reads the real battle; the Factor's voice follows in wave 5. Status (2026-12-04): answered by story wave 5: after a total loss, silence, then the Factor: "A probe first, next time."

87. **Convoy names are hard to read in a sentence.** "Convoy Late But Whole at First Light" runs the name into the text. Wanted: the names formatted as ship names, and maybe a prefix that marks them as the Assay's, the way "HMS" marks a navy ship.
    Proposal: set every convoy name apart in italics (or in quotes where italics cannot be shown, such as notifications), and give the Assay's ships a registry prefix, for example "AV" for Assay Vessel: *AV Late But Whole* holds at First Light. The prefix is naming within the lore: documented for now, to decide with the other story points.
    **Done 2026-12-02 (italics only):** convoy names in italics on screen and in quotes in notifications (`components/shipNameText.ts`). The prefix waits.

88. **"Anchor Theory" reads wrong.** Once researched, the theory is known; what the levels do is raise how many worlds the founder can manage. Wanted: a different name.
    Candidates (from `STORY.md` Part 1: anchors are the receiving stations a cast needs, and the Chairs license every anchor): "Cast Bandwidth" (how many anchors the founder's mind can hold a link to), "Anchor Network", "Anchor Licensing". Story-related: documented for now.
    **Answered 2026-12-02:** Anchor Network. Renamed in the locale and `GAME_DESIGN.md`; the id stays `anchorTheory`, so saves are unaffected.
89. **Consignments sound like an obligation.** "Due in 13h" reads as if the founder must deliver. They are optional Assay contracts: deliver an amount of one resource to a stated planet within 24 hours, for 130% to 160% of its value in another resource; an unmet one simply lapses (`GAME_DESIGN.md`, contracts). Wanted: wording that makes them read as offers. Story-related: documented for now. Status (2026-12-03): answered in part by story wave 2 through the "stay" wording; consignment wording follows with wave 4.

90. **A chapter card out of the blue.** The second act's card appeared some time after the first colony, not right after colonising, and nothing had warned that a second world draws the Chairs' attention. Wanted: the card at the moment it is earned, and a warning before (or when) the first colony is founded that colonies can be exposed and taken. Status (2026-12-03): answered by story wave 1 (1.5): the card comes in the same session, after the report that opened the act, with a line naming the cause and the day.
91. **"What is my purpose? Do I have to pay a tribute? When and how?"** The player does not know what is expected of them (see points 75 and 78), and tribute is not explained before the first ultimatum. In the rules, tribute is never a standing payment: it is asked only when a house moves on an exposed colony, from the ultimatum stage, and buys five days of safety (`GAME_DESIGN.md` 11.2). Wanted: the game to teach this before it happens. Story-related: documented for now. Status (2026-12-03): answered by story wave 2: lien, cure and stay are explained in the briefing, the statements, the notice, and the Terms list.

92. **Defences feel cheap or weak.** It is cheap to build many early, especially against what mines cost. For reference: a Flak Battery costs 1,500 metal, about what a Metal Mine costs at level 11 (80 x 1.35^(L-1)); a mine at level 20 costs about 24,000 metal. So from the mid game on, a battery is a small fraction of one mine level. Balance: to measure with the bot (defence value per day of production, raids held) before any number changes; the numbers are `GAME_DESIGN.md` section 8.
    **Bot, model policy (2026-12-02), Standard, 10 seeds, 30 days, medians, defence prices scaled:** at x0.5 the bot loses 3 of 35 raids and 2.0M value by day 30; at today's prices 17 of 34 and 11.9M (about one day of production); at x2 28 of 33 and 12.7M, one colony lost; at x3 27 of 31 and 16.4M. Production on day 30 barely moves (10.2M to 11.0M): defence does not hold back the mines. In the first week every price level holds: the deterrence line is small (8,006 value on day 5, about five Flak Batteries) and a built defence keeps deterring, so early on a few batteries buy safety for less than 5% of a day's production.
    Reading: defences are cheap only early, against a deterrence line that starts very low; later the line grows with production, and today's prices already cost the bot half its raids. Proposal: keep the prices; if the first week should cost more, raise the early pirate strength or the deterrence factor instead (`pirates.json`), and measure again. Open: the user decides.

93. **The Fusion Plant is no alternative to solar, even on cold worlds.** Its cost grows by 1.6 per level against 1.35 for the Solar Array. Per level, from the formulas in `GAME_DESIGN.md` section 4: at level 10 a Solar Array level adds 132 energy x sun factor for about 2,200 value, a Fusion Plant level adds 212 energy for about 156,000 value and burns fuel. Even on slot 9 (sun factor 0.6) solar gives about 25 times the energy per value. Fusion only saves building fields. To decide: whether fusion should be the cold worlds' answer (a lower cost growth, for example 1.4, measured with the bot), or stay a late field-saver. Status (2026-12-04): answered by story wave 6 (QUESTIONS 125): growth 1.4; the case is fields, not cost.

94. **The Chairs are silent for the first days.** On day 4 the player has heard nothing from any Chair: nothing hostile, expectant or friendly. In the rules, the first statement from the Chair that holds the debt comes on day 7 (`statementDays` in `correspondence.json`) and conquests can start on day 14 at Standard (`conquestStartDay`). Wanted: a word from the Chairs early, so the world is there from the start. Goes with points 75, 78 and 91. Story-related: documented for now. Status (2026-12-04): answered by story wave 4: the Lambda Chair notes the first works, Quench is first seen as a trail in the first survey, and wave 1 has Quench introduce itself before its notice.

95. **A second Research Lab does little.** Research runs one at a time for the whole empire (`GAME_DESIGN.md` section 6), so a lab on another world adds no second queue. Today a lab there only lets that world queue and pay for research at its own lab's speed; other labs add to the speed only through Research Network (one more lab per level, Lab 10 and Sensors 6). Until then extra labs feel pointless. To decide: keep this (and say so in the lab's description), let every lab add something from the start (for example a share of its levels), or let each world with a lab run research of its own.
    Decided (2026-12-03): each world with a lab runs its own research queue at its own lab's speed; a field queued at one lab is blocked at the others; 1 + Research Network level items run at once. Research Network is cheaper (10,000 / 20,000 / 5,000, growth 2.5, Lab 4 and Anchor Network 3). Bot, model policy, 5 seeds, 45 days, medians: Research Network 1 on day 7 (before: day 40, or never); research levels at day 10 / 20 / 30 / 45 were 44 / 56 / 115 / 138 and are 54 / 106 / 127 / 143; production per day at day 45 14.7M before, 12.4M now, as the colonies build labs. Tech comes about twice as fast between days 10 and 25 and evens out by day 30.

96. **More ruins across the Seam.** If there was a charter before, more worlds were settled, so ruins should be more common. Today half of all planets have no trait and the other half pick one of six traits evenly (`core/src/map.ts`), so about one planet in twelve has ruins (`GAME_DESIGN.md` section 2, traits; reserved there for the later relic layer). Status (2026-12-04): answered by story wave 6: two kinds of old site on new maps, lapsed works common with a small find, old works rare.
    Proposal: weights for traits in `planets.json` (data), with ruins at three times the others, which makes about one planet in five or six a ruin; ruins clustered along the route a previous charter would have taken could follow with the relic layer. Note: the map is derived from the seed, so a new distribution also changes planets that a running game has surveyed but not settled; settled planets keep their trait. To apply only to new games, the weights would go with a save schema bump. Story-related: documented for now.
    User direction (2026-12-02): ruins are fine as they are in play, but there should be more of them because of the story, each with less in it: raise the ruins weight and lower `ruinsFindDays` so the total found stays about the same. Numbers and the save question (seed-derived map) still to settle.

97. **Planetary defence and salvage.** The user feels a planet's defences should make salvage around it harder. Today only the player's own Salvagers ever take debris (`core/src/fleets.ts`); breakers and Chairs never collect it, and a Salvager meets nothing in orbit. Two readings, to confirm with the user: (a) others (breakers, a Chair) come for debris too, and a defended planet keeps them off its orbit; (b) the player's salvage at a defended foreign place (a breaker yard, a house holding) is harder or needs the defences beaten first. Either is a new rule for `GAME_DESIGN.md` section 10.

98. **The Chairs barely answer an attack.** The user raided several Chair holdings and felt "no response what so ever". Today a raid or an Occupy does three things (`core/src/houses.ts`): a one-line letter from that Chair, which is lost when the same Chair wrote in the last 3 days (`correspondence.json` `minDaysBetween`, shared by all letters); hostility for 5 days (`houses.json` `hostileDays`), which only skips the pause before the Chair's next conquest and only bites if one of the player's planets is exposed; and a refit of the holding after some days. Nothing a player sees follows directly. Ideas, to confirm: an attack letter that is never dropped by the spacing; a visible hostility state on the Chair (header or galaxy); a counter-raid within days on the attacker's nearest planet; a standing cost (a fine, a lower trade rate). Story-related: documented for now. Status (2026-12-04): answered by story wave 6: Lambda records damages and reviews without grace for 5 days; Quench answers with a stock raid under its bond.

99. **The story does not show up in play.** At day 23 the user reports that none of the story arrives: no reaction, no further explanation, no "why are you here". Raids happen and are fairly easy to prevent, which the user finds fine. Related: point 94 (the Chairs are silent for the first days) and point 98 (attacks go unanswered). To check before any story work: whether the chapter beats and letters fire at all in a real save (a delivery bug), or fire but too rarely or too quietly (pacing). Story-related: documented for now. Finding (2026-12-03, `STORY_REVIEW.md` section 7): letters, including the story entries of the log, are left out of the inbox's All view (`screens/Inbox.tsx`, the filter), and the away summary only counts them. Letters from the same sender within 3 days are dropped (`core/src/letters.ts`), which can swallow a Chair statement or a conquest letter. Both are likely causes; to decide before changing. Status (2026-12-03): answered in part by story wave 1: letters appear under All, the summary after an absence shows them, and business letters are never dropped.

100. **Fight reports tied to the story.** The user finds fight reports anticlimactic. Done for now (2026-12-02): each report has a verdict (flawless, easy, hard-won, narrow, stalemate, close, outmatched, crushed) with the loss shares by value, and a unit-by-unit list for both sides (`GAME_DESIGN.md` section 9). Still open, story-related: link a fight to the story, especially attacks on Chair holdings of different levels: a line from the commander or the Chair that knows which holding it was and what it means, rising with the holding's level. Documented for now. Status (2026-12-04): answered in part by story wave 5: the Factor writes a line that names the holding after the first battle at each.

Playtest feedback, 2026-12-03. The story points are also collected, as questions, in `STORY_REVIEW.md` section 8.

101. **Shipyard level 1 seems to build nothing.** It does: the Flak Battery, and the Interceptor with Shallow Drive 1. The game never said so. Done: every building card says what its next level opens and which research each item still lacks ("Level 2 opens: Probe (also needs Shallow Drive 2, Sensors 2), …"). Still open: the user would rather drop level 1 than have a level that opens little, and make the first level dearer. Linked to the Shipyard's name (point 83). Status (2026-12-04): answered by story wave 3: the kit carries Keel Cutting 1, so the first Cradle Hall level builds an Interceptor with no research.

102. **Ship order and scrolling.** Players build probes first, then colony ships, and the Shipyard made them scroll past every locked hull. Done: ships.json order is Probe, Colony Ship, Courier, Freighter, Salvager, Garrison Ship, then the warships; units that cannot be built yet are one-line rows under a "Not yet available" heading. The Colony Ship's new name is still open (point 80).

103. **The research tree has no link to slow matter, and too many drives.** Three drives (Shallow, Deep, Abyssal) read as arbitrary. Wanted: a simpler tree, fewer drives, every field tied to the world. Story and design: see `STORY_REVIEW.md`. Status (2026-12-04): answered by story wave 3: Keel Cutting and Depth replace the three drives; 14 fields; Seam Studies writes findings.

104. **Energy in the pseudo-science.** Does fusion link to slow matter? What are solar and fusion in this world? Story and design: see `STORY_REVIEW.md`.

105. **A person at the founder's side.** Someone, an officer, who brings in the lore step by step. A probe result reads as that officer's report, with interpretation and explanation, not a raw table. Story: see `STORY_REVIEW.md`. Status (2026-12-04): answered by story wave 5: the Factor, with a line of assessment above the figures of every probe reading.

106. **Ruins, explained.** More ruins, each with less in them (point 96), and when a probe finds one, someone says it is probably from the previous charter. Story: see `STORY_REVIEW.md`. Status (2026-12-04): answered by story wave 6: the Factor reads the first of each kind; Proof corrects their guess about the old works.

107. **Research waiting for "the wrong building".** The hint named only the top of the build queue. But when that building starts, the next one in the build queue comes up, is also older than the research, and is paid first, so the research really waits for every building queued before it. Done: the hint names all items queued earlier in other queues and when the stock covers them all (`components/waitText.ts`, with a test). Follow-up from the user: research and shipyard showed the same "waits for" without their place in line. Done: a payment line per planet (`components/PaymentLine.tsx`) on the Buildings, Research and Shipyard screens, and each unpaid item says "No. N in the payment line".

108. **Probes take too many research steps.** Today a probe needs Shipyard 2, a lab of level 3, and five research levels (Energy Systems 1, Shallow Drive 1 and 2, Sensors 1 and 2). Wanted: fewer steps; if it is about the cost, make each step dearer. Proposal, to confirm: Probe needs Shipyard 1, Shallow Drive 1 and Sensors 1; Sensors needs a lab of level 1; those two fields cost about what the five levels cost together. Balance: numbers to settle, and `GAME_DESIGN.md` sections 6 and 7 to follow. Status (2026-12-04): answered by story wave 3: the Probe needs Cradle Hall 1, Keel Cutting 1 (the kit) and Sensors 1, which opens at Lab 1 and costs double. First probe in flight on day 2.4 instead of 4.0 in the bot.

109. **The away summary read as a loss.** It showed the stock change, which is negative after a busy build queue. Done: the row is labelled "Stock, after what was spent", and each planet lists what was finished (buildings, research, ships) in one line, above the other reports.

110. **"Game" and "copy of the game" for the save.** Done: the Settings and reminder texts say "save game" and "save file".

111. **Tier and Level on breaker yards and Chair holdings.** Wanted: no numbers on the map; a probe tells, and the officer (point 105) says whether it is a strong or a weak place. Strength need not rise in a straight line with distance from home. Design and story. Status (2026-12-04): answered by story wave 5: no tier or level on the map or in the log; the Factor's assessment says strong or weak.

112. **"A second world is a second thing to lose" out of the blue.** This is the chapter card for act 2 ("No Friends"), the same as point 90. It came again long after the second colony, on reopening the game. Story: see `STORY_REVIEW.md`.

113. **Why "Cold Vault"?** Why not a deep store or a safe? The cold and heat theme is clear, but the name does not say what it does. Story and naming. Status (2026-12-03): answered by story wave 2: Bonded Store.

114. **Why do the Chairs raid?** The player read the charter as a protection deal: the Chair wants tribute, so the founder builds colonies and pays. A Chair that raids and conquers contradicts that unless it is motivated. Story: see `STORY_REVIEW.md`. Status (2026-12-03): answered by story wave 2: holdings secure the return, and if Lambda does not secure an unsecured holding, another Chair will.

Decisions on `STORY_PLAN.md` section 2, answered by the user on 2026-12-03.

115. **D1, research tree.** Decided: replace the three drives with Keel Cutting and Depth; 16 fields become 14 (`STORY_PLAN.md` section 7, wave 3).

116. **D2, a person at the founder's side.** Decided: the Factor, an agent of the Lambda Chair who came with the kit (`STORY_PLAN.md` section 9, wave 5).

117. **D3, Fusion Plant.** Decided: it becomes the Light Well, with the cost fix of point 93 (`STORY_PLAN.md` 10.3, wave 6).

118. **D4, "Tribute".** Decided: "Stay" in the interface and in letters; "cure" is the real fix, defence (`STORY_PLAN.md` 6.1, wave 2).

119. **D5, names.** Decided: the whole list in `STORY_PLAN.md` 6.4 (wave 2). Ids do not change.

120. **D6, the Chairs answer an attack.** Decided: Lambda records damages and reviews without the grace for 5 days; Quench answers with a stock raid, never at the charter world (`STORY_PLAN.md` 10.1, wave 6).

121. **D7, sites and events.** Decided: two kinds of old site (10.4) and the Solar flare event (10.5) are built. Not built: breakers stripping wreck fields (10.2, P6) and the Derelict hull event (10.5). Region-band yard strength (10.6) goes with the old sites.

122. **D8, sealed changes.** Decided: approved unseen. Sealed items S1 to S18 ride with their waves.

123. **Reveal rules against the order records are won in.** The reveal check built in story wave 1 (`tools/src/reveal.ts`) finds text that can show a locked word before its unlock, because holdings can be won in any order: three record texts, and the labels of the limit one record shows. They are waived for now and listed in `correspondence.json` (`reveal.waived`). Options, to decide: (a) require the lower record before a higher one can be won, (b) give those texts a neutral variant until the unlocking record is held, (c) accept it, since only a strong player reaches them early. Decided (2026-12-03): (b), neutral variants until the unlocking record is held. Built with story wave 2. A further group of texts is waived until wave 4, which closes it as planned.

124. **Story wave 3 balance (decided 2026-12-04).** With the new tree the model player's first holding lands on day 4.52 on Steady (plan target 4.6; the build before measured 4.03). The user accepted it. To meet the other targets Depth gives +25% per level instead of the plan's +15%: Battleship and Dreadnought are as fast as before on day 21 and faster on day 28; side effect, every ship gains the same bonus, so Freighters fly about 30% faster by day 21. The model player's research order was adjusted so a large grade does not hold the research stream when Anchor Network becomes possible. Bot, model policy, 10 seeds, 30 days, medians: first probe 2.4 (was 4.0); Lancer 14.6 (13.8); Garrison Ship 7.2, first conquest 14.0; fuel stock day 7 7.0k (5.2k), day 14 70k (18k).

125. **Story wave 6 decisions (2026-12-04).** The Light Well cannot be the cheaper energy on a cold world by its cost growth alone (base cost about 16 times solar's for 1.6 times the output, plus fuel). Decided: growth 1.6 to 1.4 only; its case is fields, not cost (on slot 9, 1,200 energy is 10 fields against 16 for solar), and it ignores solar flares. The Solar flare as proposed: one planet with Solar Arrays at half output for 6 hours, every 3 to 6 days from day 3; the fleet delay from `GAME_DESIGN.md` 11.4 is not built. Balance run, model policy, 10 seeds, 30 days, medians: first holding day 4.50; first probe 2.4; Garrison Ship 7.2 against the first conquest on 14.0; production on day 30 unchanged (6.29M against 6.25M), raid losses lower. The Lancer comes on day 13.5 against 13.8 before wave 3, within seed noise but slightly earlier than its target; not changed.

126. **Bypassing the queue.** The user wants quick research or defences done now while a long build queue waits. Research and the shipyard already run beside the build queue; what held them was the payment line, which pays every building queued earlier first, and moving an item only moved it within its own queue. Decided (2026-12-04): "Pay first", free, on any unpaid item: top of its own queue and first in the planet's payment line (`GAME_DESIGN.md` section 5, command `payFirst`). Not built: pausing the building under way, or a paid rush.

127. **Home mixed the empire and one planet.** Done (2026-12-04): Home keeps what needs attention, the empire table, the convoy, fleets in flight, the payment waits per world, and the latest reports. The selected planet's production and energy moved to the Buildings screen; its exposure, raid and Vigil panels to the Cradle Hall ("Defence of this world"); its build, research and Cradle Hall queues are on their own screens only. This changes USABILITY_PLAN.md D3, which had this planet below the empire on Home.

## 11. Standing conditions from the user

These hold for all work until the user changes them.

- Tone is noir: cold, dry, understated. No exclamation marks.
- Priority is immersion and long-term motivation.
- The user does not read the story ahead. The game must teach it in play.
- Sealed, not to be quoted to the user unless asked: `STORY.md` Part 2, `CAMPAIGN.md`, `STORY_VISUALS.md` Part B.
- Ask before deciding anything listed as open.
- Player-facing text goes in `packages/content/locales/en.json`. Numbers go in content, formulas in `core`.
- Pause is a freeze.
- Run `pnpm run check` before calling work done.
- Work non-destructively while the user playtests on port 5173: back up the save before any reload, reload only when needed, and tell the user when it happens.
- A second playtest server for a fresh start runs on port 5174.
- Commit only when asked. Git is blocked until the user runs `sudo xcodebuild -license accept`.

## House pacts (planned)

The follow-up decisions on House support are in the spoiler-marked story design and implementation guide: [House pacts and implementation guideline](story/HOUSE_PACTS.md).
