# How eight extra hours affect the first 35 days

[Follow-up through day 36 with active collections and the Fleet strategy](OUTPOST_RECOVERY_36.md)

**I recommend keeping the current raid timing while testing a bot that actively manages Lambda collections.** The extra eight hours reduced early raid losses in every group. The clearest benefit was fewer prolonged stalls on Brutal Freight. By day 35, the evidence for a lasting change in survival or military strength was mixed. Every estimated interval for those two outcomes includes zero.

The original ten-seed Brutal Expansion result overstated the case for a large increase in military power. The apparent 43% rise in the median fell to about 6% on fresh seeds, using the same raw calculation. Under both rules only 29 of 100 fresh Brutal Expansion campaigns were still playable. In 21 of the 23 pairs where both survived, commandable military value was identical.

[Weekly observations and endings](outpost-recovery-35.csv) · [Earlier experiment](OUTPOST_RECOVERY.md) · [Simulation rule](../packages/tools/src/bot/recovery.ts)

## What was compared

I ran **800 campaigns**, four groups of 100 matched pairs on fresh seeds 251–350. Within each pair, the only change was the pause between ordinary Breaker raids. All tables read **normal → extra eight hours**. These are counts out of 100 unless noted otherwise.

- Hard normally waits 12 hours after a raid and Brutal waits eight. After the second consecutive defeat the experiment uses 20 and 16 hours respectively. Each further loss refreshes the longer pause. Protection ends on a draw, successful defence or first outpost. The extra time does not accumulate. Raid checks still happen every four hours and new attackers still have to travel.
- Expansion gives the first outpost priority over optional research and competing payments. Freight is the original bot. Both policies use the same trade and defence decisions once the first outpost is founded. Neither policy was modified during this study.
- A separate 40-run replay checks the original ten Expansion seeds per difficulty. Four deliberately selected pairs were also replayed through defeat or day 36 to inspect collection deadlines. None of these replays enter the fresh sample.

## Progression

Outpost times are medians in game days. Unfinished runs rank after day 35. Eligible seeds experienced two consecutive defeats, including cases where no further raid could launch before founding anyway. Losses count pre-outpost defeats by ordinary Breaker raids across the 100 runs.

| Difficulty and policy | Eligible | First outpost | Second outpost | First by day 10 | By 20 | By 35 | Losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hard · Expansion | 20 | 5.66 → 5.66 | 6.72 → 6.71 | 100 → 100 | 100 → 100 | 100 → 100 | 101 → 99 |
| Brutal · Expansion | 44 | 6.08 → 6.08 | 7.47 → 7.11 | 100 → 100 | 100 → 100 | 100 → 100 | 229 → 200 |
| Hard · Freight | 72 | 8.73 → 8.25 | 11.11 → 10.70 | 63 → 72 | 100 → 100 | 100 → 100 | 323 → 265 |
| Brutal · Freight | 67 | 9.65 → 9.84 | 15.10 → 15.27 | 51 → 50 | 91 → 93 | 94 → 97 | 661 → 462 |

Brutal Freight lost 199 fewer raids before founding, a 30% reduction. The number of runs still waiting for a first outpost on day 35 halved from six to three. Seeds 291, 317 and 340 got unstuck, while 278, 305 and 318 still had no outpost. The median first outpost actually came 0.19 days later. This is relief for some severely delayed starts, with little benefit for typical founding time in this sample.

Hard Freight saw nine more first outposts by day 10. Expansion already founded by day 10 on every seed, leaving little room for a faster opening. On Brutal, Expansion's median second outpost advanced by about nine hours.

## Who can still play?

A campaign ends when a House takes the charter world or a forced sale goes through. The ordinary bot stops issuing commands. Its simulation clock may continue recording assets on other planets. Counting those assets as military power can give a misleading impression of how well the player is doing.

| Difficulty and policy | Day 14 | Day 21 | Day 28 | Day 35 | Playable with ≥4 worlds on day 35 | Only with / only without recovery | Survival change, points (95% interval) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hard · Expansion | 100 → 100 | 100 → 100 | 78 → 78 | 48 → 48 | 48 → 48 | 2 / 2 | +0.0 (-4.0 to +4.0) |
| Brutal · Expansion | 100 → 100 | 100 → 100 | 65 → 74 | 29 → 29 | 29 → 29 | 6 / 6 | +0.0 (-7.0 to +7.0) |
| Hard · Freight | 100 → 100 | 100 → 100 | 81 → 86 | 45 → 41 | 45 → 41 | 14 / 18 | -4.0 (-15.0 to +7.0) |
| Brutal · Freight | 100 → 100 | 100 → 100 | 86 → 90 | 52 → 55 | 44 → 46 | 16 / 13 | +3.0 (-8.0 to +13.0) |

All 453 defeats were recorded as loss of the charter world, 162 on day 22 and 291 on day 29. The schedule matches the day after a weekly collection. I checked the attacker in the selected replays below. The full dataset records the ending type and day, so it cannot identify the attacking House in every case.

On Brutal Expansion, nine more campaigns survived through day 28 under recovery. Nine more then fell on day 29, erasing the difference. On Hard Freight a five-campaign lead at day 28 became a four-campaign deficit. Brutal Freight was the only group to end with more playable campaigns, and only two more had reached at least four controlled worlds.

I included a four-world threshold to distinguish survival from getting stuck at the homeworld. It counts the homeworld and other controlled, unoccupied worlds.

## Military strength over time

Military value is the [metal-equivalent construction cost](../packages/core/src/units.ts) of armed ships, including ships in flight, plus armed fixed defences on unoccupied worlds. It does not measure how many ships can reach a given battle, research bonuses or fleet composition.

The following figures are **means in millions per starting seed**, assigning zero after defeat because those assets can no longer be commanded. This captures the combined effect of survival and force growth. The last column compares the two runs within each seed on day 35.

| Difficulty and policy | Day 14 | Day 21 | Day 28 | Day 35 | Day 35 change (95% interval) | Higher / lower / same |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Hard · Expansion | 0.45 → 0.44 | 2.09 → 2.09 | 3.74 → 3.71 | 2.78 → 2.78 | +0.00 (-0.31 to +0.31) | 2 / 3 / 95 |
| Brutal · Expansion | 0.27 → 0.26 | 1.10 → 1.14 | 2.31 → 2.71 | 1.60 → 1.77 | +0.17 (-0.26 to +0.64) | 7 / 7 / 86 |
| Hard · Freight | 0.16 → 0.17 | 0.92 → 0.95 | 2.74 → 3.02 | 2.33 → 1.99 | -0.34 (-0.88 to +0.20) | 16 / 27 / 57 |
| Brutal · Freight | 0.08 → 0.07 | 0.42 → 0.38 | 1.13 → 1.25 | 1.40 → 1.70 | +0.30 (-0.11 to +0.72) | 29 / 21 / 50 |

Hard Freight went from a 0.28 million advantage on day 28 to a 0.335 million deficit on day 35. Brutal Freight ended about 0.30 million higher. These are sample estimates. The uncertainty intervals include changes in either direction, so a general military boost is not established.

### Did established players get stronger?

The raw median repeats the original calculation including remnants after defeat. The final week averages daily commandable strength from days 29–35. The paired survivor columns include only seeds still playable under both rules at day 35. This isolates differences in strength among those campaigns, but excludes every pair where the rule changes who survives. The last column includes all eligible seeds and again assigns zero after defeat.

| Difficulty and policy | Raw median | Final week mean | Both playable, pairs | Both playable, mean | Higher / lower / same among those pairs | Eligible mean |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Hard · Expansion | 4.68 → 4.67 | 2.42 → 2.41 | 46 | 5.70 → 5.70 | 0 / 1 / 45 | 1.68 → 1.69 |
| Brutal · Expansion | 3.14 → 3.33 | 1.30 → 1.38 | 23 | 5.74 → 5.94 | 1 / 1 / 21 | 1.27 → 1.65 |
| Hard · Freight | 3.55 → 3.82 | 1.91 → 1.64 | 27 | 5.75 → 5.04 | 2 / 9 / 16 | 2.21 → 1.74 |
| Brutal · Freight | 1.58 → 1.75 | 1.02 → 1.22 | 39 | 2.77 → 3.11 | 13 / 9 / 17 | 1.23 → 1.68 |

### How much did survival change the result?

Each contribution below is in millions per starting seed. The first column measures change in pairs where both runs survived. The second adds assets from seeds that survived only with the extra pause. The third subtracts assets lost when only the normal campaign survived. The three contributions add to the total effect, apart from rounding.

| Difficulty and policy | Both playable | Only with recovery | Only without recovery | Total |
| --- | ---: | ---: | ---: | ---: |
| Hard · Expansion | -0.002 | +0.157 | -0.152 | +0.002 |
| Brutal · Expansion | +0.047 | +0.401 | -0.282 | +0.166 |
| Hard · Freight | -0.191 | +0.631 | -0.774 | -0.335 |
| Brutal · Freight | +0.132 | +0.484 | -0.315 | +0.301 |

### What was built?

These are day-35 totals over **playable** campaigns. The ship share is total armed ship value divided by total military value in each group.

| Difficulty and policy | Playable | With armed ships | Armed ship value, whole units | Total military value, millions | Ship share |
| --- | ---: | ---: | ---: | ---: | ---: |
| Hard · Expansion | 48 → 48 | 5 → 5 | 254,400 → 254,400 | 277.51 → 277.73 | 0.09% → 0.09% |
| Brutal · Expansion | 29 → 29 | 4 → 6 | 249,650 → 264,950 | 160.24 → 176.86 | 0.16% → 0.15% |
| Hard · Freight | 45 → 41 | 10 → 9 | 923,300 → 1,111,650 | 232.55 → 199.10 | 0.40% → 0.56% |
| Brutal · Freight | 52 → 55 | 8 → 7 | 349,850 → 264,750 | 139.61 → 169.74 | 0.25% → 0.16% |

**Fixed defences accounted for over 99% of commandable military value in every group.** Of the 174 playable normal runs, only 27 had even one armed ship. With recovery, 27 of 173 did. The [bot’s military spending](../packages/tools/src/bot/model.ts) prioritises defence gaps and can skip warships when a shipyard order is unpaid. Even a high defensive value spread over several worlds may leave the homeworld vulnerable. These runs give little evidence about a player who builds a large mobile fleet.

## Economy and research

Worlds and production are means across all 100 starts with zero after defeat. Production is the current daily rate in millions of metal-equivalent units. Research counts completed levels across all fields among pairs playable in both arms on day 35.

| Difficulty and policy | Worlds 14 | Worlds 21 | Worlds 28 | Worlds 35 | Production 21 | Production 35 | Research levels 35 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hard · Expansion | 5.0 → 5.0 | 6.3 → 6.3 | 5.7 → 5.7 | 3.3 → 3.3 | 2.49 → 2.49 | 1.69 → 1.68 | 119.5 → 119.7 |
| Brutal · Expansion | 4.2 → 4.2 | 5.7 → 5.7 | 4.7 → 5.3 | 2.0 → 2.2 | 1.91 → 1.92 | 0.86 → 0.92 | 109.4 → 109.3 |
| Hard · Freight | 3.4 → 3.5 | 5.5 → 5.6 | 5.5 → 6.0 | 3.1 → 2.8 | 1.91 → 1.94 | 1.53 → 1.36 | 114.3 → 112.6 |
| Brutal · Freight | 2.4 → 2.4 | 4.1 → 4.1 | 4.4 → 4.7 | 2.8 → 3.0 | 1.11 → 1.10 | 1.06 → 1.19 | 88.4 → 92.7 |

Hard Freight averaged more worlds on day 28 with recovery but fewer on day 35, and daily production fell about 11% by the cutoff. Brutal Freight ended with slightly more worlds and about 12% higher production. Among pairs playable both ways, Brutal Freight gained roughly four completed research levels. The Expansion policy's research totals changed by less than one level on both difficulties.

## Why earlier expansion can backfire

The [collection code](../packages/core/src/collection.ts) sends Lambda’s fleet when the payment falls below half the bill. Its [takeover](../packages/core/src/houses.ts) is separate from ordinary Breaker raids. The experiment gives no protection against it. These selected replays illustrate both directions of the effect.

- **Hard Freight, seed 257.** Recovery advanced the first outpost from day 11.02 to 8.23. On day 28 the faster run controlled ten worlds and had 4.55 million in military assets, compared with five worlds and 1.27 million normally. The faster run paid only 358,972 against the collection, triggered a Lambda fleet and lost the charter world on day 29. The normal run paid 792,530 and survived through day 36.
- **Hard Freight, seed 259.** With recovery the first outpost came later, on day 16.46 versus 11.51. The slower run kept the charter world through day 36. Without recovery it fell on day 29.
- **Brutal Expansion, seed 254.** Recovery brought the second outpost forward from day 7.66 to 7.11. Day-21 military assets rose from 286,500 to 1,445,000, but only 14,400 of the latter was in armed ships. Lambda took the charter world on day 22. Without recovery, the bot still controlled 5.22 million on day 35 and lost on day 36.
- **Brutal Freight, seed 256.** Recovery kept the charter world playable through day 35 instead of losing it on day 29. The day-35 bill nevertheless sent a Lambda fleet which won on day 36.

Day 35 is a collection date. A fleet triggered that day can arrive outside the window. The examples demonstrate a cutoff risk. They cannot establish its frequency. Both bots rely on the automatic reserve. Neither calls `fillReserve`, changes the pickup planet or makes a `makeUpDelivery` on an approaching shortfall. Both also prioritise fixed defences and avoid ordering warships when an unpaid shipyard order is pending. These policy choices matter when interpreting survival and fleet strength.

## Rechecking the ten-seed follow-up

All 40 original first-outpost and day-35 military readings reproduced. On Brutal, three of ten campaigns remained playable under each rule. Only two seeds stayed playable under both. On seed 153, the raw figure rose from 2.12 million to 5.38 million while the extra-pause campaign actually lost on day 29. The original 43% increase in raw median therefore cannot be treated as a general increase in player strength.

| Expansion | Original raw median | Original playable / 10 | Original commandable mean | Fresh raw median | Fresh playable / 100 | Fresh commandable mean |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Hard | 4.57 → 4.90 | 5 → 6 | 3.48 → 3.75 | 4.68 → 4.67 | 48 → 48 | 2.78 → 2.78 |
| Brutal | 2.30 → 3.30 | 3 → 3 | 1.33 → 1.52 | 3.14 → 3.33 | 29 → 29 | 1.60 → 1.77 |

## Next balance test

Keep the same two policies as controls. In a separate variant, have the bot check the projected shortfall before committing to another outpost, use the reserve and delivery commands, and decide how many armed ships to keep at home. Change one behaviour at a time. Compare both raid timings again through at least day 36 so a day-35 default has time to resolve. If Brutal still shows fewer prolonged stalls without materially increasing the mobile fleet or the frequency of defaults, trial recovery there with human players first.

## Scope and reproducibility

- Each pair starts in the same game state at 1×. The bot plays four sessions per day with the [standard offsets](../packages/tools/src/bot/model.ts). Different raid timing can change later purchases, encounters and targets. These simulations do not measure human play or Kit's effectiveness.
- The approximate 95% intervals are percentile intervals from 10,000 resamples of the 100 **paired differences** in each group, using Python’s Random with seed 938335. Positive values favour recovery. The four groups share seeds. They should not be pooled as independent studies. Intervals describe sensitivity to the seed sample, and do not account for the choice of strategy.
- The CSV includes five weekly observations per campaign. Filter to one day and sample before counting runs. The first and second founding dates, loss day, ending, qualifying losses and early defeats are run-level fields repeated for each week. A blank date means the milestone was not reached. After a loss, commandable values are blank and raw military remains available for auditing. Use zero for blanks when averaging across all starts. The last-week mean is recorded on day 35 only. Attack and defeat counters include hostile combat beyond ordinary Breaker raids.
- Use passive collections to reproduce the original policies. The runner now reports zero commandable military after defeat. The historical CSV preserves raw military as well. From `packages/tools`, run the following for each difficulty and policy. The longer study also recorded `bot.row(day)`, `bot.fleetValue()` and `bot.state.campaign.ending` immediately after each daily `scanInbox()`.

```sh
node --import tsx src/recovery.ts 251 100 35 hard expansion passive
node --import tsx src/recovery.ts 251 100 35 hard freight passive
node --import tsx src/recovery.ts 251 100 35 brutal expansion passive
node --import tsx src/recovery.ts 251 100 35 brutal freight passive
```
