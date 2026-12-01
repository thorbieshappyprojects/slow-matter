# Questions for clarification

Open points collected from `STORY.md`, `ARCHITECTURE.md`, and `GAME_DESIGN.md`, plus the assumptions made while building and the playtest decisions. Answer inline, below each question, in any form. Points 1 to 7, 12, and 31 were answered by `STORY.md` draft 2. Points 32 to 45 come from the playtest; most were answered on 2026-12-01. Until a point is answered, the game uses the placeholder or assumption named here.

**Still open at a glance:** 8 to 11 (balance), 13 to 26 (milestone 7 assumptions, in place until objected to), 27 to 30 (not yet scheduled), 46 to 50 (playtest and story).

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
   **Answered in `STORY.md`:** the Absent, final, but a spoiler: not used in version 1 text.

## 2. Story

6. **What is behind the Seam:** A (the Absent) or B (purely human)? This blocks the late-game threat and the endings, not version 1.
   **Answered in `STORY.md`:** A, the Absent (spoiler).
7. **House notices.** `STORY.md` has a sample house notice line. Should houses send messages outside conquest, for example debt reminders, without any mechanical effect?
   **Answered in `STORY.md`:** yes, as correspondence with no mechanical effect.

## 3. Balance (open points from `GAME_DESIGN.md` section 14)

8. Is a Standard pirate strength of 0.35 days of empire production the right pressure?
9. Should the Dreadnought stay the most efficient ship per value, or be brought level with the Battleship?
10. Should the first colony come earlier than day 4 or 5 for an efficient player?
11. Should the homeworld start with Assembly Works 1 and Research Lab 1 to shorten the first session?
12. Brutal lists "Homeworld can be conquered: optional, off by default". The architecture says the homeworld is never a conquest target. Should version 1 offer that option at all?
    Assumption: no. The homeworld is never conquered.
   **Answered in `STORY.md`:** no. The charter world is inviolable.

## 4. Milestone 7 assumptions (houses and conquest)

`GAME_DESIGN.md` section 11.2 leaves these open. They are in place now. Object to any of them.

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
28. **The command-line client** (`pnpm play`) covers only the economy. Should it grow with the game, or stay a debugging tool?
29. **Art.** Should there be art for house colonies, convoys, and occupied planets, or are icons enough for version 1 (`ARCHITECTURE.md` section 18)?
30. **Duplicates in `visuals/`.** `visuals/research/` duplicates the building images, and `logo_wordmark_1` looks like a spare copy. Can they be removed?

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

## 7. Still open from the playtest and the story

46. **Hide empty orbits in the System view.**
    Placeholder: every orbit is drawn, with or without a planet.
    No decision for now (2026-12-01).
47. **A cooling site effect.** Distance from the star could change cooling, as it changes solar and refinery output.
    Placeholder: no cooling effect. Only solar, refinery, and trait effects exist.
    No decision for now (2026-12-01).
48. **How version 1 is won** (`STORY.md`, OPEN). Candidates: discharge the return (pay the debt to the Lambda Chair), or take a seat (capture Registry or Forge).
    Placeholder: no stated finish.
49. **Why the founder remembers nothing** (`STORY.md`, OPEN).
    Placeholder: text stays neutral on it.
50. **Why the Absent are waiting** (`STORY.md`, OPEN, spoiler).
    Placeholder: not mentioned in version 1 text.

## 8. Standing conditions from the user

These hold for all work until the user changes them.

- Tone is noir: cold, dry, understated. No exclamation marks.
- Priority is immersion and long-term motivation.
- The user does not read the story ahead. The game must teach it in play.
- Ask before deciding anything listed as open.
- Player-facing text goes in `packages/content/locales/en.json`. Numbers go in content, formulas in `core`.
- Pause is a freeze.
- Run `pnpm run check` before calling work done.
- Work non-destructively while the user playtests on port 5173: back up the save before any reload, reload only when needed, and tell the user when it happens.
- A second playtest server for a fresh start runs on port 5174.
- Commit only when asked. Git is blocked until the user runs `sudo xcodebuild -license accept`.
