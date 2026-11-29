# Questions for clarification

Open points collected from `STORY.md`, `ARCHITECTURE.md`, and `GAME_DESIGN.md`, plus the assumptions made while building. Answer inline, below each question, in any form. Until a point is answered, the game uses the placeholder or assumption named here.

Placeholders live only in `packages/content/locales/en.json`, so a name changes in one edit.

## 1. Names

1. **The two Tenured houses.** One sits in region 1, the other in region 5.
   Placeholder: "The First House" (region 1) and "The Far House" (region 5).
2. **Which house holds the player's debt** (`STORY.md`, "The player's start")? Should that house behave differently, for example by sending notices or starting its conquest checks first?
   Assumption: neither house is special yet.
3. **Trader groups.** The convoys and contracts currently just say "trader" and "convoy". Should there be one trading house or several, and what are they called?
4. **Places.**
   - Regions are "Region 1" to "Region 5" and systems are "System 1" to "System 40". Should regions or systems have names?
   - Colonies are "Colony 19:3", and the start planet is "Homeworld". Should the player be able to rename planets, or should the game name them?
   - The frontier is "The Seam" everywhere. Should anything nearby (the next sector, the border) have a name?
5. **The vanished civilisation.** "The Absent" is still only a candidate name.

## 2. Story

6. **What is behind the Seam:** A (the Absent) or B (purely human)? This blocks the late-game threat and the endings, not version 1.
7. **House notices.** `STORY.md` has a sample house notice line. Should houses send messages outside conquest, for example debt reminders, without any mechanical effect?

## 3. Balance (open points from `GAME_DESIGN.md` section 14)

8. Is a Standard pirate strength of 0.35 days of empire production the right pressure?
9. Should the Dreadnought stay the most efficient ship per value, or be brought level with the Battleship?
10. Should the first colony come earlier than day 4 or 5 for an efficient player?
11. Should the homeworld start with Assembly Works 1 and Research Lab 1 to shorten the first session?
12. Brutal lists "Homeworld can be conquered: optional, off by default". The architecture says the homeworld is never a conquest target. Should version 1 offer that option at all?
    Assumption: no. The homeworld is never conquered.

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

## 5. Not yet scheduled

27. **Random events** (`GAME_DESIGN.md` section 11.4) are in no milestone. Should they go into milestone 7, a separate milestone, or after version 1?
28. **The command-line client** (`pnpm play`) covers only the economy. Should it grow with the game, or stay a debugging tool?
29. **Art.** Should there be art for house colonies, convoys, and occupied planets, or are icons enough for version 1 (`ARCHITECTURE.md` section 18)?
30. **Duplicates in `visuals/`.** `visuals/research/` duplicates the building images, and `logo_wordmark_1` looks like a spare copy. Can they be removed?
