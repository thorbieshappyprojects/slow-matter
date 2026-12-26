# Slow Matter · 36 days of mine output and construction timing

[Campaign checkpoints](mine-works-36.csv) · [Queue timings](mine-works-visits.csv) · [Opening study](CHARTER_ECONOMY.md) · [Bot strategies](../packages/tools/src/bot/model.ts)

**Take the quick start to a phone playtest. Keep mine output and prices unchanged for that test.** On Steady the first three upgrades finished in 2m 57s and ten took 3h 28m 38s. The same queue took under an hour with either current rules or the earlier mine and Works proposal. The quick start preserved most of the economy. Across difficulties and strategies it finished 1.1% below current daily production and 3.4% below military value. It still left some long waits on Brutal.

**Do not ship either trial unchanged.** Use a limited starter benefit for the first Solar Array, Metal Mine and Crystal Mine to avoid an incentive to rush costly buildings. Test how easily players can fill the queue on a phone in three minutes and whether the next visit has meaningful choices. Retest Hard and Brutal before committing to the longer timers. In particular, check whether Kit can help players prioritise the first outpost when several orders compete for payment.

All 432 campaigns were still playable through day 36. Each repaid the 150,000 loan by day 21. None triggered a Lambda recovery fleet. These outcomes reflect a bot that actively manages collections.

## What changed in the trials

Every three-part cell reads **Current / Mine + Works / Quick start**. All changes ran in isolated copies of the game. Existing game rules and saves were untouched.

- **Current** uses today's metal and crystal production and 5,000 units of construction per hour multiplied by one plus Assembly Works level.
- **Mine + Works** tests the original proposal on every planet. Multiply each metal and crystal mine’s production coefficient by `1 + max(0, 10 − level) / 10` and round to the nearest whole coefficient before applying the existing output formula. The bonus fades from 90% at level 1 to zero at 10. Building speed multipliers at Works levels 0–8 are 1, 1.25, 1.5, 2.25, 3.25, 4.5, 6, 7.5 and 9. Levels 3–7 were an experimental transition because the earlier test ended at level 2. Current speed resumes at 8.
- **Quick start** tests a separate idea for short visits. Keep current production and prices. On the charter world only, build the first three upgrades at 20,000 units/hour and the fourth at 2,500. From order five, throughput at Works levels 0–7 is 1,000, 1,600, 2,600, 4,200, 7,000, 11,500, 18,500 and 30,000. Current speed resumes at 8. This trial uses completed building levels above the starting Operations Centre as a proxy for progress. A release rule should protect against reusing the fast slots by dismantling buildings or using them for expensive infrastructure.
- Difficulty, game speed and Automated Works modifiers still apply. The Shipyard and research timers, mining energy requirements, royalty, collection logic, starting stock and 3,000 cash within the 150,000 loan are identical. Brutal retains the eight-hour opening recovery extension in all trials.

## What a player can leave running

These are exact event times for one funded ten-slot queue on seed 251, rounded down to minutes for durations over an hour. Orders are Solar Array, Metal Mine, Crystal Mine, then the same three again, Solar Array 3, Fuel Refinery and two Assembly Works levels. All ten are paid immediately. There are no extra commands during the five-hour interval.

| Difficulty | First three | All ten | Types affordable at 5h |
| --- | ---: | ---: | ---: |
| Calm | 9m 29s / 9m 29s / 2m 22s | 44m 06s / 46m 33s / 2h 46m | 10 / 10 / 10 |
| Steady | 11m 52s / 11m 52s / 2m 57s | 55m 10s / 58m 15s / 3h 28m | 10 / 10 / 10 |
| Hard | 11m 52s / 11m 52s / 2m 57s | 55m 10s / 58m 15s / 3h 28m | 10 / 10 / 10 |
| Brutal | 13m 38s / 13m 38s / 3m 23s | 1h 03m / 1h 06m / 3h 59m | 10 / 10 / 10 |

The opening duration depends on the order. Replacing the refinery with an early extra Metal Mine level and bringing metal forward changes Steady’s quick start to 3m 10s for three and 3h 02m for ten. The first-visit test uses all ten slots. The Expansion bot normally places eight orders on its first pass and rarely plans beyond the first unpaid item.

In a separate Steady replay with the same initial ten, at hour five all versions could fund another ten immediately. At 10½ hours the third batch could fund 4 / 6 / 4 immediately, with the others automatically waiting. At hour 15 there had been 27 / 30 / 26 completions, and at hour 24 there had been 33 / 38 / 33. This is a fixed building plan without purchases for ships or research. Its five visits followed `SMCSMCSFAA LYMSCFSMCS FMCLYSMCSF MSCFMSCFSM CSFMC` in order, topping up available slots. S, M, C, F, A, L and Y denote solar, metal, crystal, refinery, Assembly Works, lab and Shipyard.

### Normal Expansion visits over the first 72 hours

For each version we traced 48 openings, four difficulties by 12 seeds, at four visits per day. The first three time columns are means per charter world and sum to 72 hours before rounding. A waiting queue has orders but no running timer. An empty queue has no orders. The last column counts returns with at least two different building types that can be paid for and queued immediately. This measures the choices available. Human playtests are needed to measure engagement.

| Version | Building | Waiting for payment | Queue empty | Builds completed | Returns with 2+ affordable types |
| --- | ---: | ---: | ---: | ---: | ---: |
| Current | 6.9h | 4.5h | 60.6h | 56.0 | 511 of 576 |
| Mine + Works | 8.9h | 7.0h | 56.1h | 56.9 | 463 of 576 |
| Quick start | 30.7h | 4.8h | 36.5h | 53.9 | 505 of 576 |

The table below gives mean construction hours on each day. The last column counts day 3 returns with at least two affordable types out of 48 visits per difficulty and version.

| Difficulty | Day 1 building | Day 2 building | Day 3 building | 2+ options at return on D3 |
| --- | ---: | ---: | ---: | ---: |
| Calm | 3.9h / 3.7h / 14.9h | 1.6h / 2.3h / 6.9h | 1.4h / 1.1h / 5.8h | 31 / 26 / 45 |
| Steady | 4.3h / 4.5h / 18.1h | 2.0h / 2.5h / 9.3h | 1.2h / 1.5h / 6.5h | 28 / 18 / 43 |
| Hard | 3.6h / 4.8h / 17.7h | 1.4h / 3.3h / 11.1h | 1.3h / 1.8h / 6.2h | 45 / 27 / 28 |
| Brutal | 4.4h / 5.1h / 18.4h | 1.6h / 3.0h / 5.4h | 0.7h / 1.7h / 2.5h | 23 / 24 / 17 |

A player can also queue unpaid orders. For a follow-up, test whether players can tell when their last order will finish and how much time they will spend waiting for stock. Use their next planned visit as the target.

## Campaign progression

All times below are game days. Outpost dates are medians, with missing arrivals ranked after day 36. World count, output, research and military figures are arithmetic means across all starts. M denotes millions of resource value at signing prices. Research is the sum of levels. The production column is a snapshot of the value of 24 hours at current rates.

| Difficulty | First outpost, day | Second, day | No founding by D10 | Worlds D36 | Production/day D36 (M) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Calm | 3.66 / 3.66 / 4.47 | 4.66 / 4.73 / 5.19 | 0 / 0 / 0 | 11.1 / 10.1 / 10.4 | 7.12 / 6.87 / 7.09 |
| Steady | 4.87 / 4.70 / 5.03 | 5.90 / 5.54 / 6.08 | 0 / 0 / 0 | 8.9 / 8.3 / 8.7 | 4.80 / 4.64 / 4.77 |
| Hard | 5.52 / 5.08 / 5.68 | 6.52 / 6.03 / 6.52 | 0 / 0 / 1 | 7.6 / 7.5 / 7.9 | 3.92 / 3.79 / 3.98 |
| Brutal | 6.17 / 6.03 / 7.03 | 7.42 / 7.12 / 8.56 | 6 / 0 / 5 | 7.1 / 6.2 / 6.8 | 3.07 / 2.59 / 2.87 |
| All | 5.08 / 4.70 / 5.16 | 6.10 / 5.72 / 6.10 | 6 / 0 / 6 | 8.7 / 8.0 / 8.4 | 4.73 / 4.47 / 4.68 |

### Progress through all five pickups

| Day | Working worlds | Production/day (M) | Research levels | Armed ships (M) | Military (M) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 1.0 / 1.0 / 1.0 | 0.06 / 0.07 / 0.06 | 1.0 / 1.0 / 1.0 | 0.00 / 0.00 / 0.00 | 0.00 / 0.00 / 0.00 |
| 3 | 1.0 / 1.0 / 1.0 | 0.12 / 0.12 / 0.12 | 6.2 / 6.9 / 5.1 | 0.00 / 0.00 / 0.00 | 0.00 / 0.00 / 0.00 |
| 7 | 2.8 / 3.0 / 2.8 | 0.41 / 0.45 / 0.38 | 19.9 / 20.4 / 18.7 | 0.05 / 0.06 / 0.05 | 0.06 / 0.08 / 0.06 |
| 14 | 4.8 / 4.8 / 5.1 | 1.75 / 1.80 / 1.78 | 62.4 / 64.2 / 60.4 | 0.27 / 0.26 / 0.27 | 0.66 / 0.70 / 0.69 |
| 21 | 6.3 / 6.1 / 6.5 | 2.83 / 2.88 / 2.95 | 94.0 / 96.4 / 92.5 | 0.45 / 0.44 / 0.48 | 2.16 / 2.31 / 2.31 |
| 28 | 7.6 / 7.2 / 7.4 | 3.88 / 3.77 / 3.90 | 110.2 / 111.0 / 110.2 | 0.85 / 0.71 / 0.74 | 4.84 / 4.64 / 4.62 |
| 35 | 8.4 / 7.9 / 8.3 | 4.66 / 4.42 / 4.60 | 119.1 / 119.3 / 119.1 | 1.23 / 1.03 / 1.23 | 7.27 / 6.65 / 6.98 |
| 36 | 8.7 / 8.0 / 8.4 | 4.73 / 4.47 / 4.68 | 120.2 / 120.2 / 120.0 | 1.26 / 1.06 / 1.35 | 7.63 / 6.87 / 7.38 |

Mine + Works gave the fastest median first outpost. Its average daily output advantage of 9.2% on day 7 had reversed to a 5.5% disadvantage by day 36. A possible contributor is the [outpost policy](../packages/tools/src/bot/model.ts), which usually stops upgrading Assembly Works at level 4. At that level building throughput in this trial stays at 3.25× instead of 5× even after the mine boost expires. This is a plausible explanation to test separately.

Quick start moved the pooled median first outpost by only 0.08 days, but 97 of 144 starts founded later on their matching maps. The largest median delays were on Calm and Brutal. The single late Hard start was Freight seed 258 at day 10.03.

## Military strength on day 36

Armed ships include commandable ships in flight and on working planets. Military is the value of those ships plus fixed defences. It measures replacement cost. Combat research, fleet location and force composition also affect battle outcomes. The last column counts defensive battles lost out of those fought, including interceptions and House attacks.

| Difficulty | Armed ships (M) | Fixed defences (M) | Combined (M) | Defensive losses / battles |
| --- | ---: | ---: | ---: | ---: |
| Calm | 3.15 / 2.37 / 3.26 | 7.41 / 6.91 / 6.79 | 10.56 / 9.28 / 10.05 | 770 of 1833 / 665 of 1618 / 750 of 1761 |
| Steady | 1.00 / 0.92 / 1.00 | 6.94 / 6.64 / 6.71 | 7.94 / 7.56 / 7.72 | 1386 of 2278 / 1355 of 2180 / 1474 of 2407 |
| Hard | 0.63 / 0.68 / 0.67 | 6.34 / 5.82 / 6.34 | 6.97 / 6.50 / 7.01 | 1826 of 2901 / 1899 of 2957 / 2041 of 3078 |
| Brutal | 0.26 / 0.27 / 0.48 | 4.81 / 3.87 / 4.26 | 5.07 / 4.15 / 4.74 | 1692 of 2707 / 1491 of 2453 / 1527 of 2568 |
| All | 1.26 / 1.06 / 1.35 | 6.38 / 5.81 / 6.03 | 7.63 / 6.87 / 7.38 | 5674 of 9719 / 5410 of 9208 / 5792 of 9814 |

### Fleet strategy only

Each row has 12 starts per version. A separate view avoids confusing dedicated shipbuilding with incidental fleets on the other two strategies.

| Difficulty | Mobile mean (M) | Mobile median (M) | Fixed mean (M) | Total mean (M) |
| --- | ---: | ---: | ---: | ---: |
| Calm | 3.95 / 3.41 / 4.11 | 3.74 / 3.14 / 3.46 | 6.28 / 5.34 / 5.74 | 10.23 / 8.75 / 9.85 |
| Steady | 2.49 / 2.42 / 2.67 | 2.38 / 2.40 / 2.36 | 5.73 / 6.19 / 4.78 | 8.22 / 8.61 / 7.45 |
| Hard | 1.79 / 2.00 / 1.95 | 1.80 / 2.00 / 2.05 | 3.15 / 4.07 / 3.90 | 4.95 / 6.06 / 5.85 |
| Brutal | 0.78 / 0.81 / 1.41 | 0.90 / 0.98 / 1.54 | 2.16 / 2.02 / 2.17 | 2.93 / 2.82 / 3.59 |
| All | 2.25 / 2.16 / 2.53 | 2.17 / 2.09 / 2.16 | 4.33 / 4.40 / 4.15 | 6.58 / 6.56 / 6.68 |

### Paired results

The percentages compare each alternative’s mean with the current mean on exactly the same maps and policies. The final column counts seeds that gained military value after summing the matched strategies in that row. This checks how heavily a mean depends on a few unusually strong runs. Ties in outpost dates use exact simulation seconds.

| Comparison to current | Earlier / tied / later | D36 production | D36 military | D36 ships | Seeds with higher military |
| --- | ---: | ---: | ---: | ---: | ---: |
| Calm · Mine + Works | 21 / 4 / 11 | -3.6% | -12.1% | -24.7% | 4 of 12 |
| Calm · Quick start | 0 / 4 / 32 | -0.5% | -4.8% | +3.6% | 4 of 12 |
| Steady · Mine + Works | 21 / 4 / 11 | -3.4% | -4.8% | -8.2% | 7 of 12 |
| Steady · Quick start | 9 / 5 / 22 | -0.6% | -2.8% | +0.5% | 8 of 12 |
| Hard · Mine + Works | 25 / 4 / 7 | -3.4% | -6.8% | +7.5% | 6 of 12 |
| Hard · Quick start | 14 / 4 / 18 | +1.5% | +0.5% | +5.8% | 6 of 12 |
| Brutal · Mine + Works | 29 / 2 / 5 | -15.8% | -18.2% | +5.1% | 4 of 12 |
| Brutal · Quick start | 8 / 3 / 25 | -6.8% | -6.5% | +84.8% | 5 of 12 |
| All · Mine + Works | 96 / 14 / 34 | -5.5% | -10.0% | -15.8% | 3 of 12 |
| All · Quick start | 31 / 16 / 97 | -1.1% | -3.4% | +7.4% | 4 of 12 |

The quick start left a larger share of military value in mobile forces on average. Its armed ship value was 7.4% above current while fixed defence value was 5.5% below. On Brutal, the mobile increase comes from a small baseline. The dedicated Fleet strategy is a better check on warship production, and its median armed value across difficulties was almost unchanged. Under Mine + Works the pooled loss in total military value appeared on nine of the twelve maps when summing all difficulties and strategies.

## House Lambda

Each week the bill includes royalty, loan instalments and any carried amount. Paid royalties and principal come from the Charter ledger, which includes make-up payments. Cargo audit charges can enter the royalty ledger. A balance carried due to an audit is not itself a missed pickup. The note advance is separate from earnings. Ended sponsorship stops future collections, so a lower lifetime payment alone need not mean greater difficulty paying.

| Difficulty | First bill | Loan cleared by D14 | Royalties D36 (M) | Charters ended |
| --- | ---: | ---: | ---: | ---: |
| Calm | 190,957 / 193,559 / 182,800 | 36 / 36 / 35 | 7.18 / 7.67 / 7.45 | 13 / 6 / 18 |
| Steady | 128,267 / 135,723 / 128,140 | 35 / 34 / 36 | 5.79 / 5.97 / 6.16 | 1 / 0 / 1 |
| Hard | 108,419 / 126,051 / 95,930 | 36 / 36 / 35 | 4.91 / 5.06 / 4.92 | 0 / 0 / 0 |
| Brutal | 74,892 / 87,026 / 61,392 | 29 / 36 / 29 | 3.27 / 3.15 / 3.03 | 0 / 0 / 0 |
| All | 125,634 / 135,590 / 117,065 | 136 / 142 / 135 | 5.29 / 5.46 / 5.39 | 14 / 6 / 19 |

Across all starts, the mean total credited by day 36 was **5,439,440 / 5,610,247 / 5,539,603** notes, including 150,000 of principal in each version. The remaining 8 / 2 / 9 loans cleared on day 21. The last column counts breaks with Lambda, including starting a Flagship.

### Collection risk

Short counts pickup events where some of that load fell short. Arrears counts campaigns with outstanding arrears at a pickup. A shortfall can be carried once before becoming arrears. A recovery fleet launches for less than 50% paid. Missing pickups after a break are excluded.

| Difficulty | Pickups | Short | Starts with shortfall | Starts with arrears at pickup | Recovery fleets |
| --- | ---: | ---: | ---: | ---: | ---: |
| Calm | 160 / 171 / 162 | 0 / 2 / 2 | 0 / 1 / 2 | 0 / 1 / 0 | 0 / 0 / 0 |
| Steady | 179 / 180 / 179 | 9 / 7 / 1 | 8 / 7 / 1 | 5 / 1 / 1 | 0 / 0 / 0 |
| Hard | 180 / 180 / 180 | 4 / 5 / 11 | 4 / 5 / 9 | 2 / 2 / 5 | 0 / 0 / 0 |
| Brutal | 180 / 180 / 180 | 20 / 14 / 14 | 15 / 14 / 13 | 8 / 7 / 8 | 0 / 0 / 0 |
| All | 699 / 711 / 701 | 33 / 28 / 28 | 27 / 27 / 25 | 15 / 11 / 14 | 0 / 0 / 0 |

### Weekly bills across all difficulties

The weekly means include only actual pickups. Notes share divides total locked notes by total credited on the pickup receipts. The remainder is the value of delivered ore after Lambda’s discount. Later make-up payments are included in the Charter ledger totals above.

| Pickup day | Mean bill | Mean credited | Notes as share of credit | Short pickups |
| --- | ---: | ---: | ---: | ---: |
| 7 | 125,634 / 135,590 / 117,065 | 125,634 / 135,590 / 117,065 | 23% / 24% / 25% | 0 of 144 / 0 of 144 / 0 of 144 |
| 14 | 576,900 / 601,674 / 575,555 | 576,518 / 601,412 / 575,544 | 13% / 11% / 12% | 3 of 144 / 2 of 144 / 2 of 144 |
| 21 | 1,205,535 / 1,220,711 / 1,225,698 | 1,203,324 / 1,216,166 / 1,225,396 | 8% / 7% / 9% | 7 of 144 / 10 of 144 / 5 of 144 |
| 28 | 1,679,659 / 1,700,064 / 1,809,830 | 1,674,984 / 1,698,184 / 1,805,005 | 6% / 7% / 6% | 10 of 137 / 7 of 141 / 7 of 141 |
| 35 | 2,151,009 / 2,078,651 / 2,084,812 | 2,141,300 / 2,073,047 / 2,079,441 | 6% / 4% / 6% | 13 of 130 / 9 of 138 / 14 of 128 |

All first bills were paid in full. Short receipts accounted for 4.7% / 3.9% / 4.0% of pickups. Quick start reduced the Steady count from nine to one and increased Hard from four to eleven. On Brutal it reduced the count from twenty to fourteen. That mix warrants separate difficulty checks even though the totals look similar.

### Protection could be suspended with zero arrears

Three campaigns finished with suspended protection and a current balance carried to the next pickup. All had cleared the day 28 arrears by day 29. At day 35 a new partial payment extended the short streak, with no arrears owed at that moment.

| Version | Difficulty · strategy · seed | Carried at day 36 | Arrears |
| --- | --- | ---: | ---: |
| Current | Brutal · Freight · 259 | 191,647 | 0 |
| Current | Brutal · Fleet · 262 | 124,144 | 0 |
| Quick start | Hard · Expansion · 262 | 25,413 | 0 |

In [collection.ts](../packages/core/src/collection.ts) the rollover check runs before the new short streak can suspend protection. Clearing arrears while still in good standing need not clear that streak. A carried balance is due on the next manifest and cannot be settled with the arrears control. Check whether sponsorship should remain suspended until the next pickup and what Kit tells the player when no payment can be made now. No rule was changed.

## Strategy breakdown

Each row has 12 starts per version. Expansion prioritises the first outpost. Fleet follows the same opening, then buys mobile forces before discretionary orders. Freight lets other spending compete with expansion. D10 and D36 counts refer to first outpost founding. Military includes fixed defences.

| Difficulty and strategy | First, day | No founding by D10 | First by D36 | Military D36 (M) | Short pickups |
| --- | ---: | ---: | ---: | ---: | ---: |
| Calm · Expansion | 3.66 / 3.56 / 4.47 | 0 / 0 / 0 | 12 / 12 / 12 | 10.69 / 9.58 / 10.96 | 0 / 0 / 0 |
| Calm · Freight | 4.03 / 3.70 / 4.47 | 0 / 0 / 0 | 12 / 12 / 12 | 10.75 / 9.50 / 9.34 | 0 / 2 / 0 |
| Calm · Fleet | 3.66 / 3.56 / 4.47 | 0 / 0 / 0 | 12 / 12 / 12 | 10.23 / 8.75 / 9.85 | 0 / 0 / 2 |
| Steady · Expansion | 4.26 / 4.28 / 5.03 | 0 / 0 / 0 | 12 / 12 / 12 | 8.08 / 7.56 / 7.70 | 2 / 4 / 0 |
| Steady · Freight | 5.14 / 5.10 / 5.18 | 0 / 0 / 0 | 12 / 12 / 12 | 7.52 / 6.50 / 8.01 | 4 / 2 / 0 |
| Steady · Fleet | 4.26 / 4.28 / 5.03 | 0 / 0 / 0 | 12 / 12 / 12 | 8.22 / 8.61 / 7.45 | 3 / 1 / 1 |
| Hard · Expansion | 5.38 / 4.80 / 5.61 | 0 / 0 / 0 | 12 / 12 / 12 | 8.26 / 6.24 / 6.92 | 3 / 2 / 6 |
| Hard · Freight | 5.87 / 5.27 / 5.84 | 0 / 0 / 1 | 12 / 12 / 12 | 7.72 / 7.20 / 8.26 | 0 / 3 / 3 |
| Hard · Fleet | 5.38 / 4.80 / 5.61 | 0 / 0 / 0 | 12 / 12 / 12 | 4.95 / 6.06 / 5.85 | 1 / 0 / 2 |
| Brutal · Expansion | 6.08 / 6.05 / 6.87 | 0 / 0 / 0 | 12 / 12 / 12 | 6.89 / 5.22 / 5.72 | 9 / 5 / 5 |
| Brutal · Freight | 8.68 / 6.03 / 7.97 | 6 / 0 / 5 | 12 / 12 / 12 | 5.39 / 4.40 / 4.91 | 5 / 3 / 5 |
| Brutal · Fleet | 6.08 / 6.05 / 6.87 | 0 / 0 / 0 | 12 / 12 / 12 | 2.93 / 2.82 / 3.59 | 6 / 6 / 4 |

### Brutal Freight and the long delays

Six current Freight campaigns on Brutal took more than ten days to establish the first outpost. Mine + Works eliminated all six long waits in this sample. Quick start left five above ten days. The longest waits were 18.52 / 9.07 / 17.46 days. Before the first outpost, these 12 campaigns lost 49 / 17 / 54 ordinary Breaker raids. Eight / three / seven encountered consecutive defeats. Longer exposure also allows more attacks, so these counts alone do not establish which caused the delay.

All other Brutal starts with an outpost-first policy founded by day 10. In the Fleet policy, day 36 military value on Brutal was 2.93 / 2.82 / 3.59 million. The aggregate for the difficulty hides how much the result depends on strategy.

## Reproduction and limits

- **432 campaigns** across 12 map seeds (251–262), four difficulties, three strategies and three versions. Each version has 144 campaigns, 36 per difficulty. Strategies on the same seed are correlated. These comparisons use 12 distinct map seeds. The same seeds appeared in earlier recovery work, but both controls and alternatives here start with the revised loan.
- Use `Bot(seed, difficulty, content, policy, false, true)` at ×1 speed with session offsets 0, 5, 10½ and 15 hours. Advance to each day boundary and scan the inbox. The bot actively manages the pickup port, reserve, deliveries and arrears in all arms. It exports and buys licences under its usual rules. No manual assistance or extra sessions. Actual production and orders use the experimental rules. The bot’s existing 72-hour mine payback heuristic was kept fixed across versions.
- Record the first and second founding from the bot’s reports. Use `bot.row` and `charterView` for daily snapshots, `collectionReserve` at billing and the matching receipt at pickup. Day 36 follows the fifth pickup on day 35, leaving time for a Lambda counterattack. Day 36 playable counts are 144 / 144 / 144 out of 144. The campaign CSV includes days 1, 3, 7, 14, 21, 28, 35 and 36. Blank pickup fields mean no receipt on that day. CSV version ids are `current`, `proposal` and `queue`.
- The visit CSV includes 1,728 Expansion intervals plus 24 ten-order openings using two plans on each difficulty and version. Completion timestamps are game seconds from signing. Timings were replayed to each event and checked against the uninterrupted bot at each return for identical completions and available stock.
- The combined proposal changes two levers simultaneously. Quick start deliberately changes a different set of timers. Differences cannot be attributed to an individual lever without further comparisons. Active collection management understates risks for a player who ignores warning messages. No player telemetry was used.
