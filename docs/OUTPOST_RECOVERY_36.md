# Lambda collections, fleets and the first 36 days

[Seed data](outpost-recovery-36.csv) · [Earlier 35-day study](OUTPOST_RECOVERY_35.md) · [Bot policies](../packages/tools/src/bot/model.ts) · [Collection decisions](../packages/tools/src/bot/collections.ts)

**Decision after the study** — Hard keeps its existing pause. Brutal now adds eight hours after consecutive losses before the first outpost. Further balance testing is deferred. The clearest benefit came when Freight let optional spending compete with the first outpost. On Brutal, seven starts still lacked an outpost on day 36 under normal timing and one did with recovery. Expansion and Fleet always founded by day 10. For Fleet, changing the pause moved mean armed ship value by less than 1% on both difficulties.

**The larger effect came from managing Lambda’s bill.** On matched controls, 28 of 160 passive campaigns and all 160 active campaigns remained playable through day 36. A campaign can survive while remaining stuck at one world. Track both outcomes in playtests.

## Experiment

The main comparison covers 100 matched seeds (251–350) on Hard and Brutal, with three strategies and two timings. All **1,200** campaign outcomes use active collection management. Each pair starts in the same game state at 1×. The bot plays at 00:00, 05:00, 10:30 and 15:00 each day. These are the previous study’s seeds, so the comparison controls for the starting draw. It is not an independent replication on fresh maps.

- **Expansion** prioritises the first outpost’s research and payment queue.
- **Freight** allows optional upgrades and other orders to compete with the outpost.
- **Fleet** uses the Expansion opening. After founding, it gives warships priority at working shipyards with no pending ship order. The priority pass targets half a day’s production in armed ships and counts pending warships. It buys up to half the affordable batch, rounded down with a minimum of one within budget. The normal surplus spending rule still applies. For raids and reinforcements, Fleet leaves at least half of each combat class at home, accounting for ships already away from that port.

**Normal → +8h** is the order in every timing table. After two consecutive lost ordinary Breaker raids before the first outpost, the experimental minimum pause before a new launch goes from 12 to 20 hours on Hard and from 8 to 16 on Brutal. Each further loss refreshes it. A draw, a win or founding ends it. The pause does not stack, delay an incoming attack or protect against Lambda. The comparison tool explicitly sets each arm to its original value.

## What collection management changes

Before optional orders, the bot checks the current forecast, pays arrears with available notes, and compares working ports while the pickup location is still flexible. It adjusts the reserve against projected production with a 10% margin, commits stores if needed and loads an open pad. For remaining gaps it checks inbound cargo and sends available transports that can make the deadline. It holds new outpost orders and optional licence purchases when a gap remains. These are ordinary player commands. The bot gets no extra stock or sessions.

We replayed **160 controls** using automatic collections alone on seeds 251–270, on both difficulties and both original policies. Compare them only to the same 160 active runs. The passive replay matched the prior study’s first and second founding dates, survival and commandable military on day 35.

| Policy | Passive playable D35 | Passive playable D36 | Active playable D36 | Passive defaults | Active defaults | Passive short receipts | Active short receipts |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hard · Expansion | 10 → 10 | 4 → 4 | 20 → 20 | 16 → 16 | 0 → 0 | 66 → 66 | 9 → 9 |
| Hard · Freight | 13 → 11 | 6 → 6 | 20 → 20 | 14 → 14 | 0 → 0 | 57 → 55 | 2 → 2 |
| Brutal · Expansion | 4 → 3 | 0 → 0 | 20 → 20 | 20 → 20 | 0 → 0 | 54 → 54 | 13 → 13 |
| Brutal · Freight | 9 → 12 | 4 → 4 | 20 → 20 | 16 → 16 | 0 → 0 | 45 → 48 | 11 → 11 |

The passive group had 72 playable campaigns at day 35. **44 more lost their charter world on day 36** after the fifth collection. All 132 passive losses were to Lambda. The matching active campaigns had 70 short receipts in 800 pickups, down from 445 in 685 for passive controls.

Across the full active sample, 344 campaigns had at least one short receipt, six finished with sponsorship suspended, and none triggered a recovery fleet. There were 5,998 pickups. On Hard Expansion seed 298, both timings started the Flagship during day 34, ending the charter before the fifth pickup. Those two missing receipts reflect the rule for breaking with Lambda. The bot adjusted the reserve in 1,197 campaigns, changed pickup port in 861, used the full reserve in 1,148, made supplementary deliveries in 978 and spent notes against arrears in nine. These decisions were tested together, so the results do not isolate any one command.

A short receipt has a balance carried forward or arrears outstanding at pickup. A **default** here means Lambda launched a recovery fleet after receiving less than 50% of the bill. Receipt counts are events. Each group above has 20 starts per timing, each below has 100. A campaign that ends early has fewer opportunities to receive a bill.

| Active policy | Short receipts | Any short receipt | Any arrears at pickup | Short on D35 | Defaults | Playable D35 | Playable D36 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hard · Expansion | 35 → 39 | 27 → 28 | 15 → 16 | 9 → 14 | 0 → 0 | 100 → 100 | 100 → 100 |
| Hard · Freight | 22 → 22 | 20 → 20 | 12 → 9 | 10 → 12 | 0 → 0 | 100 → 100 | 100 → 100 |
| Hard · Fleet | 24 → 24 | 21 → 21 | 10 → 11 | 13 → 14 | 0 → 0 | 100 → 100 | 100 → 100 |
| Brutal · Expansion | 57 → 56 | 46 → 46 | 26 → 24 | 25 → 26 | 0 → 0 | 100 → 100 | 100 → 100 |
| Brutal · Freight | 29 → 29 | 26 → 24 | 20 → 16 | 19 → 19 | 0 → 0 | 100 → 100 | 100 → 100 |
| Brutal · Fleet | 37 → 40 | 32 → 33 | 14 → 16 | 12 → 11 | 0 → 0 | 100 → 100 | 100 → 100 |

## How long the opening lasts

Dates are game days. The first and second columns of dates are the median and 90th percentile for the first founding. The second outpost date is a median. A missing date ranks after day 36. Eligible means the normal run reached the loss threshold, even if the outpost went up before another raid could launch. Losses sum ordinary pre-founding defeats. The last column compares first founding on the same seed.

| Policy | Eligible | Losses | First | First p90 | Second | By D10 | Missing D14 | Missing D20 | Missing D36 | Earlier / later / tied |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hard · Expansion | 21 | 100 → 99 | 5.70 → 5.70 | 6.54 → 6.71 | 6.73 → 6.73 | 100 → 100 | 0 → 0 | 0 → 0 | 0 → 0 | 1 / 2 / 97 |
| Hard · Freight | 71 | 278 → 262 | 9.03 → 8.37 | 12.23 → 13.05 | 12.16 → 11.24 | 61 → 68 | 3 → 9 | 0 → 1 | 0 → 1 | 28 / 23 / 49 |
| Hard · Fleet | 21 | 100 → 99 | 5.70 → 5.70 | 6.54 → 6.71 | 6.75 → 6.73 | 100 → 100 | 0 → 0 | 0 → 0 | 0 → 0 | 1 / 2 / 97 |
| Brutal · Expansion | 43 | 227 → 198 | 6.08 → 6.08 | 7.03 → 7.03 | 7.11 → 7.10 | 100 → 100 | 0 → 0 | 0 → 0 | 0 → 0 | 18 / 5 / 77 |
| Brutal · Freight | 71 | 733 → 466 | 9.35 → 7.88 | 20.46 → 17.02 | 14.10 → 13.75 | 52 → 58 | 22 → 21 | 13 → 6 | 7 → 1 | 37 / 22 / 41 |
| Brutal · Fleet | 43 | 227 → 198 | 6.08 → 6.08 | 7.03 → 7.03 | 7.47 → 7.29 | 100 → 100 | 0 → 0 | 0 → 0 | 0 → 0 | 18 / 5 / 77 |

On **Brutal Freight**, ten seeds crossed the day-20 threshold in the player's favour and three went the other way. By day 36, six had founded only with recovery (252, 256, 277, 286, 305 and 340). Seed 278 was stuck under both timings. On seed 252, the normal run lost 39 early raids and still had one world. With the longer pause it founded on day 7.47 and reached seven worlds.

On **Hard Freight**, the median improved but the slower openings got worse. Seed 329 went from founding on day 11.03 and controlling ten worlds to losing 25 early raids without founding. Different raid times also change later purchases and encounters. Extra hours do not guarantee an earlier outpost for a given seed.

## What the player commands on day 36

All means use all starting seeds, with zero controlled worlds, production and forces after defeat. Production, fixed defences and total military are in millions of metal-equivalent units. Ships are in **thousands** to keep small fleets visible. Military is the construction value of armed ships in flight and on controlled worlds plus armed fixed defences. It does not measure technology, position or combat effectiveness. House battle wins count successful player attacks against House defenders, including repeated raids at the same port.

| Policy | Playable | Worlds | Production/day M | Ships k | Fixed M | Total M | Total change | House battle wins |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hard · Expansion | 100 → 100 | 7.67 → 7.72 | 3.79 → 3.84 | 82.9 → 80.6 | 6.64 → 6.89 | 6.72 → 6.97 | +3.7% | 1.9 → 1.5 |
| Hard · Freight | 100 → 100 | 7.27 → 7.11 | 3.58 → 3.48 | 25.4 → 17.0 | 5.94 → 5.80 | 5.97 → 5.81 | -2.6% | 1.0 → 1.0 |
| Hard · Fleet | 100 → 100 | 7.53 → 7.58 | 3.72 → 3.76 | 1,863.9 → 1,878.7 | 3.91 → 4.05 | 5.78 → 5.93 | +2.7% | 83.6 → 83.0 |
| Brutal · Expansion | 100 → 100 | 7.00 → 6.98 | 3.03 → 3.04 | 7.9 → 21.8 | 5.68 → 5.76 | 5.69 → 5.78 | +1.7% | 0.5 → 0.8 |
| Brutal · Freight | 100 → 100 | 6.16 → 6.23 | 2.46 → 2.56 | 8.0 → 8.7 | 4.09 → 4.26 | 4.09 → 4.27 | +4.4% | 0.3 → 0.6 |
| Brutal · Fleet | 100 → 100 | 6.57 → 6.72 | 2.59 → 2.59 | 1,149.0 → 1,149.5 | 2.26 → 2.20 | 3.41 → 3.35 | -1.8% | 31.6 → 32.1 |

### What Fleet buys at the expense of other priorities

Here the comparison changes to **Expansion → Fleet at the same raid timing**. They founded their first outpost at the same time in all 400 matches. Percentages compare means. Ship value in this table is the median in millions.

| Timing | Ship value M | Any armed ships | Fleet higher / lower / tied | Total military change | Production change | Mean House battle wins | At least one win |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hard 0h | 0.00 → 1.89 | 28 → 100 | 99 / 1 / 0 | -14.1% | -1.7% | 1.9 → 83.6 | 13 → 100 |
| Hard 8h | 0.00 → 1.90 | 27 → 100 | 99 / 1 / 0 | -14.9% | -2.1% | 1.5 → 83.0 | 11 → 100 |
| Brutal 0h | 0.00 → 1.18 | 11 → 98 | 98 / 0 / 2 | -40.0% | -14.6% | 0.5 → 31.6 | 6 → 84 |
| Brutal 8h | 0.00 → 1.17 | 16 → 97 | 97 / 0 / 3 | -42.0% | -14.8% | 0.8 → 32.1 | 12 → 87 |

Fleet finished with higher ship value in 393 of 400 comparisons. Hard Expansion seed 298 accounted for the two reversals, with 5.27 million in armed ships including a Flagship under both timings. The remaining five were ties at zero. Expansion and Freight each had a median armed ship value of zero under every timing and difficulty. Their military totals largely reflect stationary batteries.

On Brutal at normal timing, Fleet averaged 31.6 successful attacks against House defenders versus 0.5 for Expansion. It gave up 14.6% of production and 40.0% of total military value. The next military test should track distinct ports captured and retained, since repeatedly raiding a single target can raise the win counter.

### Military over time

Mean total military in millions, again **normal → +8h**. The seven-day mean reduces the influence of a single battle just before a checkpoint.

| Policy | Day 14 | Day 21 | Day 28 | Day 35 | Day 36 | Days 30–36 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Hard · Expansion | 0.45 → 0.44 | 1.83 → 1.85 | 4.47 → 4.50 | 6.51 → 6.74 | 6.72 → 6.97 | 5.97 → 6.14 |
| Hard · Freight | 0.16 → 0.18 | 0.86 → 0.91 | 3.19 → 3.38 | 5.70 → 5.56 | 5.97 → 5.81 | 5.09 → 5.05 |
| Hard · Fleet | 0.79 → 0.79 | 1.79 → 1.78 | 3.66 → 3.65 | 5.55 → 5.65 | 5.78 → 5.93 | 5.05 → 5.13 |
| Brutal · Expansion | 0.26 → 0.25 | 0.93 → 0.97 | 3.13 → 3.23 | 5.37 → 5.49 | 5.69 → 5.78 | 4.81 → 4.95 |
| Brutal · Freight | 0.07 → 0.07 | 0.37 → 0.40 | 1.62 → 1.73 | 3.74 → 3.97 | 4.09 → 4.27 | 3.12 → 3.37 |
| Brutal · Fleet | 0.33 → 0.34 | 1.02 → 1.07 | 1.82 → 1.87 | 2.99 → 2.97 | 3.41 → 3.35 | 2.70 → 2.69 |

### How much the timing results vary with the seed

Each entry gives the average paired difference (+8h minus normal) and an approximate 95% interval from 10,000 paired bootstrap resamples per group. First founding by day 20 is in percentage points. Values for ships and military are in thousands. The last column counts pairs by day-36 total military. The same seeds recur across strategies. Intervals describe sensitivity to the seed sample, without correcting for multiple comparisons or variation in human strategy.

| Policy | Founded by D20 | Ships D36 | Total D36 | Total D30–36 | Higher / lower / tied |
| --- | ---: | ---: | ---: | ---: | ---: |
| Hard · Expansion | 0 [0, 0] | -2.3 [-10.5, +3.6] | +245.9 [-12.3, +563.1] | +176.7 [-35.0, +439.6] | 6 / 7 / 87 |
| Hard · Freight | -1 [-3, 0] | -8.4 [-18.5, +0.7] | -156.7 [-679.2, +340.5] | -37.9 [-472.4, +378.4] | 34 / 27 / 39 |
| Hard · Fleet | 0 [0, 0] | +14.8 [-18.0, +48.7] | +155.7 [-53.9, +370.9] | +78.6 [-34.9, +197.4] | 10 / 3 / 87 |
| Brutal · Expansion | 0 [0, 0] | +13.9 [+2.9, +27.6] | +95.1 [-254.8, +466.1] | +143.6 [-124.2, +427.9] | 20 / 15 / 65 |
| Brutal · Freight | +7 [0, +14] | +0.7 [-6.0, +7.7] | +179.1 [-209.8, +579.3] | +249.2 [-68.4, +569.5] | 37 / 31 / 32 |
| Brutal · Fleet | 0 [0, 0] | +0.5 [-68.4, +69.9] | -60.5 [-244.1, +121.0] | -17.0 [-179.4, +145.3] | 14 / 21 / 65 |

Every interval for **total military** includes zero. Brutal Expansion gained about 13,900 in mean ship value with recovery, from a very small base. Its median stayed at zero. For the dedicated Fleet policy, the estimated changes were +0.79% on Hard and +0.05% on Brutal.

Almost all of Brutal Freight’s 4.4% increase in mean total military came from six starts that escaped a lasting stall. Across the 93 seeds that founded under both timings, the two means rounded to 4.40 million. This is a descriptive check on the source of the difference. Selecting those seeds changes the question. Use the full paired sample for the balance decision.

## Reproduce the comparison

From the repository root, `pnpm bot --policy fleet --difficulty brutal --seed 254 --days 36` runs the new strategy with normal raids. Use `--collections passive` for the older collection behaviour. Expansion, Freight and Fleet default to active management. Other policies keep their previous defaults.

From `packages/tools`, the following commands run both timings. Omit `--weekly` for the final observation alone at this horizon. The CLI reports milestones as of each checkpoint and cumulative payment receipts in `paid`.

```sh
for difficulty in hard brutal; do
  node --import tsx src/recovery.ts 251 100 36 "$difficulty" all active --weekly
  for policy in expansion freight; do
    node --import tsx src/recovery.ts 251 20 36 "$difficulty" "$policy" passive --weekly
  done
done
```

- The [study CSV](outpost-recovery-36.csv) has six rows per start. Filter to one day and collection mode before counting campaigns. Founding dates, ending, early defeats, trigger count, defaults, command counts and shared-tail flag are final run data repeated for convenience. Blank milestone dates mean the event never occurred within the window. Payment data refer only to a pickup on that day. A blank is different from a zero payment. The archival column `won` counts House battle wins.
- Both timings were simulated through the first founding day. If the full game state, bot history and recorded outcomes were identical then, the deterministic remainder was shared since the pause could no longer apply (373 active and 48 passive pairs). All pairs that never qualified agreed on every daily observation. Separate CLI replays verified Brutal Fleet 254 and the weekly checkpoints for passive Hard Freight 251. Of 1,200 active campaigns, 670 had at least one refused command, most commonly fuel or yard limits. Refusals stayed in the sample and never counted as completed orders.
- The bootstrap uses Python’s Random with seed 938336, groups in table order, paired seed indices sampled with replacement and sorted draws 250 and 9,750. These runs model four daily visits. They cannot establish how frequently human players follow Kit’s advice or whether they will learn to exploit the pause.
