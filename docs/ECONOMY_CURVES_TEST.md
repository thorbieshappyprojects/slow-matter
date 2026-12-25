# Economy curves: first bot test (branch `economy-curves`, 2026-12-12)

An experiment for the backlog item "Own economy curves (needs testing)" and `docs/DISTANCE_AUDIT.md`.
Not merged; the numbers are proposals.

## What changed

**Output curve (core, `economy.ts`).** Every production and energy formula is now
`coefficient x L x (bend + L) / bend` instead of OGame's `coefficient x L x 1.1^L`. With `bend` 7
it is close to linear for low levels and quadratic after, far below a geometric curve: a mine at
level 30 makes about 3.5 times its level-10 output instead of 20 times.

| | Metal | Crystal | Fuel | Solar | Fusion |
|---|---:|---:|---:|---:|---:|
| Coefficient (was) | 70 (60) | 45 (38) | 25 (22) | 33 (28) | 52 (45) |
| Energy use (was) | 14 (12) | 14 (12) | 28 (24) | | fuel 6 (6) |
| Base cost (was) | 75/25/0 (80/20/0) | 55/40/0 (60/35/0) | 200/120/0 (250/90/0) | 100/35/0 (90/40/0) | 1200/600/150 (1000/450/200) |
| Cost growth (was) | 1.3 (1.35) | 1.33 (1.4) | 1.3 (1.35) | 1.3 (1.35) | 1.45 (1.4) |

**Own infrastructure costs** (the near-copies of OGame in the audit): depots 900/150/0,
700/500/0, 700/500/150 with growth 1.7 (was 800/x/x, 1.75); Assembly Works 300/150/80, Shipyard
500/150/120, Research Lab 150/500/150, all growth 1.9 (was 2.0); Automated Works
450000/450000/90000, growth 2.2; Terraformer 40000/40000/40000, growth 1.8.

**Outposts favoured:** Outpost Logistics 1000/2000/400, growth 1.45 (was 2000/4000/1000, 1.75),
maximum level 14 (was 8, which capped the game at 9 planets); base income per planet 60/30/15
(was 40/20/10).

**Bot (tools only):** skips a mine level whose payback exceeds 72 hours; researches Outpost
Logistics earlier and up to 12; sizes storage for its planned research; accepts outpost flights
up to two days; puts a waiting Outpost Ship first in the payment line; records the day of each
Outpost Logistics level as a milestone.

## Result (3 seeds, Standard, averages; today → branch)

```
day |    planets |  home mine |         metal/h |      crystal/h |       fuel/h |        prod/day |      military |         lost
  1 |  1.0→1.0  |  9.0→9.0  |    1313→1500    |    423→531    |   187→293   |     60k→76    k |      0k→0     k |      0k→0     k
  2 |  1.0→1.0  | 14.0→16.0 |    3229→3715    |   1212→1689   |   387→617   |    149k→194   k |      0k→0     k |      0k→0     k
  3 |  1.0→1.0  | 17.0→19.0 |    5195→5000    |   2281→2395   |   565→943   |    247k→274   k |      0k→0     k |      0k→0     k
  5 |  3.0→2.0  | 20.7→22.7 |   10037→6802    |   4176→3343   |  1407→1394  |    493k→384   k |      8k→11    k |      0k→0     k
  7 |  3.0→3.3  | 22.3→23.0 |   17942→12684   |   7527→6108   |  2622→2250  |    890k→686   k |     32k→47    k |     13k→5     k
 10 |  4.7→5.0  | 24.3→23.0 |   38011→26997   |  16034→13527  |  5437→5124  |   1881k→1504  k |    212k→181   k |     45k→48    k
 14 |  5.7→6.7  | 24.7→23.0 |   61549→40650   |  26565→20585  | 10539→8498  |   3192k→2328  k |    707k→1073  k |    389k→200   k
 21 |  7.0→8.0  | 26.0→23.0 |  125274→57968   |  52928→29430  | 21735→12116 |   6477k→3323  k |   3890k→4930  k |   1504k→1760  k
 28 |  7.7→10.0 | 26.7→23.0 |  180175→68212   |  77836→34830  | 33069→14582 |   9507k→3941  k |  10512k→8564  k |   5599k→4083  k
```

## Reading

- **The curve does what it should:** the home mine stops around level 23 because later levels pay
  back too slowly, and the surplus goes into outposts (10 planets on day 28 instead of 7.7).
- **Early game is intact:** days 1 to 10 run at 80 to 125% of today's output; military is higher
  on days 14 to 21.
- **Late game is far lower:** day 28 output is about 40% of today's (3.9M against 9.5M a day). A
  wide empire of capped worlds makes less than a tall one on a geometric curve. Research and ship
  costs did not change, so the late game would run slower.
- **Expansion depends on the seed:** seed 2 reaches 16 planets, seeds 1 and 3 stop at 7. Outpost
  Logistics is researched to 14 in all runs and sites are available, so the limit is inside the
  bot's routine (the Outpost Ship's payment and the home planet's stock); not yet resolved.
- **Tests:** 34 tests pin the old numbers to `GAME_DESIGN.md` and fail. They and `GAME_DESIGN.md`
  are updated only once the numbers are decided.

## Next steps (to decide)

1. Fix the bot's expansion so all seeds go wide, then judge the curve on stable numbers.
2. Decide the target: keep today's total output by day 28 (more planets, or a higher coefficient
   or bend), or accept a slower, wider late game and lower research and ship costs to match.
3. Then update `GAME_DESIGN.md` (sections 2, 3 and 5) and the tests, playtest on TestFlight.

## Round 2: cheaper drives and outposts (2026-12-12)

Changes on top of round 1:

| Research | Before | Now |
|---|---|---|
| Drive Manufacturing grade 7 | 30,000 / 60,000 / 18,000 | 20,000 / 40,000 / 10,000 |
| Drive Manufacturing grade 8 | 280,000 / 560,000 / 168,000 | 70,000 / 140,000 / 35,000 |
| Drive Manufacturing grade 9 | 960,000 / 1,920,000 / 576,000 | 180,000 / 360,000 / 90,000 |
| Outpost Logistics | 1,000 / 2,000 / 400, growth 1.45 | 800 / 1,600 / 300, growth 1.3 |

The bot plan now ends with grade 9 and Outpost Logistics 14; drive grades are recorded as milestones.
Grades 1 to 6 and the flagship path's buildings (Shipyard 12, Nanoforge) are unchanged.

Result, 3 seeds, day 28, today → branch: planets 7.7 → 13.7 (seeds: 18, 13, 10), output 9.5M →
5.1M per day (about 53%). Outpost Logistics 14 by day 13; grade 9 on days 18, 21 and 25.
The display at the last level no longer shows a cost (research and buildings).

## Round 3: cheaper Shipyard curve (2026-12-12)

Shipyard growth 1.9 → 1.6 (base 500 / 150 / 120 unchanged). Level 12 alone: 582k / 175k / 140k →
88k / 26k / 21k; levels 1 to 12 together: about 1.9M → 360k. The flagship path's other costs
(Nanoforge, the flagship) are unchanged by decision.

Result, 3 seeds, day 28, round 2 → round 3: planets 13.7 → 14.7 (seeds: 6, 19, 19), output 5.1M →
5.2M per day. Seed 1 lost outposts to a war and fell to 6. The bot never builds a Nanoforge, so it
does not show when the flagship comes within reach.

## Round 4: the bot builds the flagship (2026-12-12)

Once drive grade 8 is in, the model player raises Energy Systems to 8, Assembly Works to 10 and the
Shipyard to 12, builds one level of Automated Works (`nanoforge`), and orders one flagship. It no
longer trades away a resource an unpaid item on the same planet is saving for: one seed had piled
up 17M in stock while selling the crystal that drive grade 9 waited for.

Result, 3 seeds, 42 days: flagship built on days 36, 28 and 29; drive grade 9 on days 26, 23 and
20; 18 to 20 planets on day 42 in every seed, output 6.8M to 8.0M per day. GAME_DESIGN.md and the
tests now carry the branch numbers.
