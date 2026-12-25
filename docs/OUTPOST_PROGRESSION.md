# First outpost on Hard and Brutal

**Follow-up** — The [Expansion bot, Kit guidance and recovery comparison](OUTPOST_RECOVERY.md) are now available. The analysis below preserves the original control runs.

The [seed 13 playtest](story/EARTH_AND_SEAM_IMPLEMENTATION_PLAN.md) is reproducible. Hard took 18.02 game days and Brutal took 6.46. On Hard the bot kept committing resources to other work while waiting for the Research Lab upgrades. The same payment backlog kept it from ordering a cheap defence. Repeated raids then stripped the resources it needed to catch up.

**Recommendation** — Correct the benchmark bot first, teach the player how to recognise competing payments, then test recovery from consecutive defeats. Keep current prices and difficulty settings for now. These are simulation results and proposals. No game rules or bot defaults changed.

## How often does the order reverse?

Freight policy, four sessions per day, same 100 starting seeds (1–100) on each difficulty. Each percentage counts all 100 runs. Times are elapsed days to founding, including travel.

| Difficulty | Seed 13 | Median | 90th percentile | By day 7 | By day 10 | By day 14 | By day 20 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Calm | 3.66 | 4.03 | 4.54 | 100% | 100% | 100% | 100% |
| Steady | 5.24 | 5.03 | 5.71 | 98% | 100% | 100% | 100% |
| Hard | 18.02 | 8.59 | 12.46 | 40% | 69% | 94% | 100% |
| Brutal | 6.46 | 10.03 | >20 | 25% | 48% | 84% | 89% |

Brutal was faster on 39 matched seeds, Hard on 59, with two ties at the recorded precision. Seed 13 was the second-slowest Hard run. Seed 50 was even more extreme at 19.46 versus 6.03. In the other direction, seed 62 took 9.03 days on Hard and still had no outpost at day 40 on Brutal. Matching the seed fixes the starting draw. Different purchase times change later decisions and encounters.

**The biggest player risk is prolonged failure to recover.** I reran the 11 unfinished Brutal seeds through day 40. Five founded between days 20.03 and 22.07. Six (8, 55, 57, 62, 68, 96) still had no outpost and had lost 41–44 defensive battles each. This shows a persistent stall under this strategy. It does not establish that a human player could never recover.

## Where the eleven and a half days went

The Outpost Ship needs Shipyard 4, Drive Manufacturing 4 and Outpost Logistics 1. Drive 4 needs Lab 2 and costs 12,000 crystal. Logistics needs Lab 3, Sensors 2 and Drive 4. The ship itself takes another 12,000 crystal. The yard alone cannot unlock it.

| Seed 13 milestone, game day | Hard | Brutal |
| --- | ---: | ---: |
| Shipyard 4 seen | 5.625 | 4.625 |
| Lab 2 seen | 13.438 | 4.625 |
| Drive Manufacturing 4 completed | 14.779 | 5.530 |
| Lab 3 seen | 17.438 | 4.625 |
| Outpost Logistics 1 completed | 17.443 | 5.667 |
| Outpost Ship ordered | 17.625 | 6.000 |
| Launched | 18.000 | 6.438 |
| Founded | 18.023 | 6.464 |

1. **The bot passes up a lab it can afford.** On Hard at day 2.438 it has 1,963 crystal. Lab 2 costs 950 crystal, 285 metal and 285 fuel. Power, mines and the yard get priority. With the next outpost research blocked, the bot keeps choosing other available research.
2. **An unpaid item affects all three queues.** At day 2.625 the Hard bot has 199 crystal and an unpaid Energy Systems 3 costing 3,200 crystal. It has 8,940 metal, enough for a 1,500-metal Flak Battery. The planet pays the earliest ready unpaid order across construction, research and units. The bot sees `behindUnpaid` and declines even to queue the defence. The flag is present for 29 consecutive unit phases through day 9.625. Players can use **Pay first**. The bot's refusal to place the order removes that option.
3. **Brutal gets a different opening.** Brutal produces at 80% versus Hard's 90% and has longer construction times. In this session the Brutal bot has no outstanding payment, 2,755 metal before unit purchases and orders one battery. It has already lost a raid on day 2.417. Its battery and Courier then hold four small attacks to six-round draws from days 3.417 to 5.917, protecting the stock. Hard loses eight undefended battles by day 9.583. No damaged lab explains the delay.
4. **The gap is already present before launch.** Hard loses 33,017 crystal and 42,142 fuel in nine defeats over its much longer wait. Once Logistics completes, both bots order the ship at the next session. The actual flights take about 33 and 37 game minutes.

Two checks isolate the interaction. Ordering a single battery before other spending at day 2.625 brings Hard to day 7.03. Forbidding all battery orders pushes Brutal to day 16.02 and leaves Hard unfinished at day 20. Disabling the bot's Assay rebalancing alone gives 17.46 and 11.02. Deferring unrelated research alone gives **6.03 on both**. These are seed 13 diagnostics. The broader battery experiment below has mixed results.

## Tests on seeds 1–100

Every row uses the same Hard and Brutal seeds. Columns show median days and the number founded out of 100 by each deadline. Each change is isolated unless explicitly combined.

| Experiment | Hard median | By 10 | By 20 | Brutal median | By 10 | By 20 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Current Freight | 8.59 | 69 | 100 | 10.03 | 48 | 89 |
| Model policy instead of Freight | 8.07 | 66 | 100 | 8.75 | 58 | 94 |
| Defer unrelated research (`noFiller`) | 6.03 | 100 | 100 | 6.70 | 100 | 100 |
| Prioritise Lab upgrades (`lab`) | 6.03 | 92 | 100 | 6.47 | 98 | 100 |
| Allow a waiting Outpost Ship order (`queue`) | 7.03 | 76 | 100 | 7.65 | 68 | 92 |
| Defer research and allow the order (`focus`) | 5.70 | 100 | 100 | 6.11 | 100 | 100 |
| Early Flak order (`flak`) | 7.30 | 83 | 100 | 7.16 | 64 | 83 |
| Lab priority and early Flak (`both`) | 5.68 | 100 | 100 | 6.24 | 95 | 96 |
| Drive 4 crystal cost 12,000 → 8,000 (`cheap`) | 9.03 | 70 | 100 | 9.86 | 50 | 85 |
| One extra raid-free day (`grace`) | 8.35 | 72 | 99 | 10.03 | 49 | 83 |
| Eight more hours between raids (`pause`) | 8.37 | 70 | 100 | 10.05 | 48 | 96 |
| Suppress normal raids during test (`peace`) | 7.03 | 84 | 100 | 7.03 | 71 | 100 |

By day 10 all 200 current Freight runs had reached Shipyard 4. Only 82 Hard and 76 Brutal had seen the ship unlocked, 73 and 61 had placed an order, 70 and 55 had launched, and 69 and 48 had founded. The first loss of progress comes before unlock, with another payment bottleneck after it. Even removing normal raids leaves 29 Brutal runs unfinished at day 10.

### Independent check on seeds 101–150

I selected the simpler research change for validation before testing these 50 fresh seeds per difficulty. It keeps existing orders and changes no game rules.

| Difficulty | Current median | Revised median | Current by day 10 | Revised by day 10 | Latest revised founding |
| --- | ---: | ---: | ---: | ---: | ---: |
| Hard | 9.04 | 6.08 | 36/50 | 50/50 | 7.10 |
| Brutal | 9.34 | 6.47 | 26/50 | 50/50 | 8.47 |

Across all 150 seeds per difficulty, the original bot founded by day 10 in 105 Hard and 74 Brutal runs. With the change, **300 of 300** founded by day 10. In the main sample, Calm and Steady medians stayed at 4.03 and 5.03. Brutal still beat Hard on 24 of the first 100 seeds. Individual reversals are compatible with a clear difference in typical difficulty.

## Balance proposals, in order

1. **Fix the simulation benchmark.** Keep current Freight as a control. For an expansion-minded bot, stop adding unrelated research while the next lab is missing. Test the waiting ship order separately too. The bot already tries to prioritise an unpaid Outpost Ship but can refuse to place it in the first place. Report the median, 90th percentile, unfinished count and stage reached on each difficulty. Use the same seeds and include the six long stalls in regression tests. As a provisional benchmark, aim for at least 95 of 100 expansion-minded runs founding by day 10 on each difficulty. The historical examples in [Game Design §11.5](GAME_DESIGN.md#115-scaling-check) describe an earlier economy.
2. **Give players the same information.** On the Outpost Ship, show the first missing prerequisite, the planet's next payment, the shortfall and a link to the relevant queue. When the yard is ready but the lab is behind, Kit on High can walk through one step at a time. On Medium, explain the conflict once when it first delays progress. On Low, retain immediate raid and loss warnings. Surface **Pay first** for a queued defence or ship and name what will be delayed. Warn about incoming fire without promising that one battery will suffice.
3. **Test a recovery rule if players also get stuck.** A blanket eight-hour increase in the raid pause (Hard 12 → 20 hours, Brutal 8 → 16) reduced Brutal's day-20 misses from 11 to four while barely moving its median. Try the extra eight hours only after two consecutive defeats before the first outpost, resetting on a successful defence or founding. The [follow-up](OUTPOST_RECOVERY.md) tests this narrower rule. Compare it with the unchanged game in blind playtests and fresh seeds. Track the number still stuck at days 14 and 20, raid losses, second outpost and day-35 military growth. Check that intentional losses cannot be exploited to farm safe time.
4. **Hold off on broad discounts, extra opening immunity or a mandatory battery.** Each left more Brutal runs unfinished by day 20 in this sample. Earlier spending can change the whole sequence of payments and raids. The experiments measure first founding only. They do not establish later balance or human difficulty.

## Reproduction and data

[Download all 3,017 run records](outpost-progression.csv). The standard bot can reproduce the baseline. Run from the repository root, substituting the desired difficulty and seed range.

```sh
pnpm bot --days 20 --seed 13 --difficulty hard --policy freight --json --collections passive
pnpm bot --days 20 --seed 13 --difficulty brutal --policy freight --json --collections passive
pnpm bot --days 20 --seed 1 --runs 100 --difficulty brutal --policy freight --json --collections passive
```

Use the JSON field `firstColonyDay` and retain nulls. At the time of this investigation the [CLI summary](../packages/tools/src/bot.ts) dropped missing values. It now includes unfinished runs. Here an unfinished run ranks later than day 20, with no assumed founding date. Medians average the middle pair and the 90th percentile uses nearest rank. The main and validation samples are separate. Extended runs repeat selected baseline seeds, and the six diagnostic rows repeat seed 13 under additional conditions.

A temporary harness used the [bot](../packages/tools/src/bot/model.ts) at 1× with session offsets 0, 5, 10.5 and 15 hours, advancing to each session and day boundary. It stopped on the first `colonyFounded` report or the horizon. Event days are recorded to 0.001 day. Columns ending in `_seen` give the first session observation, so an upgrade may have finished earlier. Blank means unobserved by the cutoff. The `player_defences` column counts battle reports where the player defended. Losses and loot are cumulative to the stop and have different exposure times. Steady is `standard` in the CSV.

The experimental rows use temporary overrides, separate from the shipped CLI.

- `noFiller` skips the bot's research selection for a session if Drive Manufacturing ≥3 and Sensors ≥2 and either Lab <2 or (Drive ≥4 and Lab <3). Already queued research stays in place.
- `queue` lets the first unlocked Outpost Ship join the queue even when `behindUnpaid` is set. Normal [payment rules](../packages/core/src/payments.ts) and the existing Pay first action apply.
- `lab` moves the Lab up to level 3 ahead of other builds except a leading Solar Array once the home Metal Mine is at least 8 and Shipyard at least 1. `flak` makes one order before normal spending at the first session with Shipyard 1 or higher, no installed battery and at least 1,500 metal. Payment can still wait.
- `cheap`, `grace` and `pause` change only the setting named in the table. `peace` sets 45 raid-free days. Changes to raid timing can also change the strength ramp and the bot's defence spending.
- Diagnostic `one` limits the early battery check to day 2.625. `noFlak` prevents battery orders and `noOffers` skips the bot's trade rebalancing. `extend` uses unchanged Freight rules through day 40.
