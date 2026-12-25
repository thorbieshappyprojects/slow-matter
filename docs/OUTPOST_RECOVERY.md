# First outpost recovery experiment

**Recommendation** — Use Expansion as the benchmark for a player pursuing a first outpost. Keep Freight as a comparison for a player who spends on other priorities. Keep the eight-hour recovery rule in the simulation tools for now. It looks promising for struggling Brutal players. On Hard the slowest players still need attention, and the small day-35 sample suggests a possible effect on later military growth.

This follows the [original progression investigation](OUTPOST_PROGRESSION.md). The [run records](outpost-recovery.csv) include the fresh sample, six previously stalled Brutal seeds and a small follow-up through day 35.

## What changed

- The new [Expansion policy](../packages/tools/src/bot/model.ts) uses Freight’s trade and licences. With Sensors 2 and Drive Manufacturing 3, it stops filling the research queue while waiting for Lab 2. At Drive 4 it waits for Lab 3. It can queue the first Outpost Ship behind an unpaid order and use the same Pay first action as the player. After founding, ordinary Freight priorities resume. Freight and the default policy are unchanged.
- The [bot summary](../packages/tools/src/bot/progression.ts) includes unfinished seeds when reporting median and 90th percentile. It also shows how many runs were still locked, unlocked, ordered, launched or founded at the cutoff. The order and launch milestones record observations at sessions.
- The [Shipyard](../packages/app/src/screens/Shipyard.tsx) shows the next prerequisite, stock shortfall or storage problem, next payment and queue links. Pay first guidance names the competing order. Low retains immediate alerts and help on request. Medium introduces a payment conflict once. High walks through individual steps and points players facing a detected raid toward completed defences. These UI changes are covered by automated tests. The bots do not read Kit’s advice, so these results cannot quantify its benefit to human players.

## Experimental rule

The [simulation](../packages/tools/src/bot/recovery.ts) adds eight hours to the regional pause before the next ordinary Breaker raid can launch after the second and every subsequent consecutive lost raid before first founding. Each loss starts a fresh pause. The bonus never stacks. A draw or successful defence breaks the streak. A called-off raid counts as neither a defeat nor a defence. First founding ends protection immediately. House attacks, reprisals, fleet interceptions and the travel time of incoming raids are unchanged.

Each table compares **normal → extra eight hours** on the same 100 fresh seeds (151–250) per difficulty, four sessions daily. Each seed has both policies and both pause settings, for 1,600 simulations. The endpoint is the first founding report. Median days include unfinished runs ranked beyond the 20-day window. “Eligible” counts runs that reached two consecutive defeats, even if a new raid would never have launched in the extra time. Losses are totals across 100 runs before founding or day 20. They depend on time spent at risk as well as defensive performance.

## Expansion

| Difficulty | Eligible | Median day | 90th percentile | Founded by day 7 | Founded by day 10 | Raid losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Calm | 0 | 3.70 → 3.70 | 4.09 → 4.09 | 99 → 99 | 100 → 100 | 0 → 0 |
| Steady | 3 | 4.70 → 4.70 | 5.09 → 5.09 | 100 → 100 | 100 → 100 | 26 → 26 |
| Hard | 25 | 5.66 → 5.66 | 6.30 → 6.29 | 96 → 98 | 100 → 100 | 118 → 110 |
| Brutal | 43 | 6.24 → 6.18 | 7.09 → 7.08 | 78 → 83 | 100 → 100 | 217 → 201 |

All 400 seeds across difficulties founded by day 10 under each rule. Hard improved on four seeds and slowed on one. Brutal improved on 12 and slowed on six. The rest were unchanged to the second. Calm and Steady founding times were identical with and without recovery.

## Freight control

| Difficulty | Eligible | Median day | 90th percentile | By day 10 | By day 14 | By day 20 | Raid losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Calm | 0 | 4.03 → 4.03 | 4.66 → 4.66 | 100 → 100 | 100 → 100 | 100 → 100 | 0 → 0 |
| Steady | 7 | 5.03 → 5.03 | 6.03 → 6.03 | 98 → 98 | 100 → 100 | 100 → 100 | 37 → 37 |
| Hard | 72 | 9.03 → 8.49 | 12.06 → 11.51 | 67 → 75 | 97 → 95 | 100 → 100 | 293 → 248 |
| Brutal | 64 | 9.86 → 8.35 | >20 → 15.68 | 50 → 53 | 76 → 83 | 89 → 93 | 566 → 411 |

On Hard the median improved by about half a day, but five runs were still waiting at day 14 compared with three before. On Brutal, seeds 152, 160, 200, 202, 213 and 239 crossed the day-20 deadline in time with recovery. Seeds 153 and 233 newly missed it. Changing raid timing also changes the orders the bot can afford. An extra pause can help some players while slowing others.

**Regression sample** — Separately, I replayed the six historical Brutal seeds that had failed to found by day 40 under Freight. In these 24 runs I used the same day-20 cutoff as the main study. Freight went from zero to two successes (57 and 62). Expansion succeeded on all six by day eight with either rule. These deliberately difficult seeds are excluded from the fresh sample.

## Longer follow-up

For the first ten fresh seeds per difficulty (151–160), 80 Expansion runs continued through day 35. The figures are medians. Military value includes armed ships and defences.

| Difficulty | Second outpost day | Day-35 military value |
| --- | ---: | ---: |
| Calm | 4.66 → 4.66 | 9,695,700 → 9,695,700 |
| Steady | 5.71 → 5.71 | 5,293,600 → 5,293,600 |
| Hard | 6.81 → 6.81 | 4,567,600 → 4,895,600 |
| Brutal | 7.20 → 7.20 | 2,299,700 → 3,299,250 |

Ten pairs per difficulty are enough to flag a possible downstream effect. A larger follow-up is needed to estimate its size. Before enabling recovery, test repeated intentional losses and run human playtests with players who prioritise trade over expansion. A player can keep qualifying while delaying the first outpost, but must actually lose raids to do so.

## Reproduction

From the repository root, the first command runs the new policy in the standard CLI. The next two generate the main CSV rows and a longer sample for one difficulty.

```sh
pnpm bot --policy expansion --difficulty hard --seed 13 --runs 2 --days 6 --collections passive
cd packages/tools
node --import tsx src/recovery.ts 151 100 20 all all passive
node --import tsx src/recovery.ts 151 10 35 brutal expansion passive
```

The recovery runner takes a starting seed, count, day limit and optional difficulty, policy and collection mode. The historical runs used passive collections and the Expansion and Freight policies. Filter out the new Fleet policy when replaying them. Use `standard` for Steady. It pairs 0 and 8 hours on every run. Through day 20 it stops at the end of the first founding day. Longer horizons run to the end and include second founding and military value. Blank first-day values mean unfinished. The CSV’s `triggers` column counts qualifying losses, including in the control arm. Filter by horizon and seed range before aggregating.
