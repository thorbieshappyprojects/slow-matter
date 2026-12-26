# The first week and the cost of Lambda’s charter

## Recommendation

Keep the loan at **150,000 notes**, including the **3,000 cash advance**, if the fare home should be available around the second pickup for an experienced player. Keep Auto as the default. Offer building first as a risk the player can choose. For the next balance test, raise early mine output and reduce the first two construction speed bonuses together. The economic experiments below have not changed the live rules.

## Where the time goes

On Steady, the first 19 upgrades in a controlled build order had materials ready on completion of the previous order. The next 26 each needed a wait. The median of their individual saving time divided by construction time was **12.0×**. Metal was missing for all 26. The reserve explains part of this gap. Assembly Works 2 triples construction speed even when the mines cannot keep up.

| Steady example | Wait for materials | Construction |
| --- | ---: | ---: |
| Solar Array 6 | 36m 22s | 4m 01s |
| Metal Mine 5 | 1h 12m 15s | 2m 29s |
| Shipyard 2 | 1h 36m 06s | 4m 09s |

| Steady experiment | Median wait / build when waiting | Hours saving | Hours building | Hours to finish |
| --- | ---: | ---: | ---: | ---: |
| Current Auto | 12.0× | 32.10 | 3.86 | 35.97 |
| Reserve off | 8.5× | 22.30 | 3.86 | 26.16 |
| Early mine bonus | 9.5× | 24.23 | 3.86 | 28.09 |
| Smaller Works bonuses | 5.7× | 29.44 | 6.86 | 36.30 |
| Both bonuses adjusted | 4.4× | 21.53 | 6.86 | 28.39 |

In the combined test, Metal Mine 5 took 39m 50s to fund and 4m 58s to build. The first 45 upgrades finished about 21% sooner. Simply extending construction also improves the ratio, but adds time to the opening. Reducing both material costs and build times proportionally would give little control over the ratio.

Current prices grow geometrically, with a factor of 1.20 per Metal Mine level and 1.22 for Crystal. Production follows `coefficient × L × (7 + L) / 7`. The experiment multiplied the metal and crystal coefficients by `1 + max(0, 10 − L) / 10`, rounded to the nearest whole coefficient. That gives about 90% extra at level 1, 50% at level 5 and no bonus from 10 onwards. Assembly Works levels 1 and 2 gave 1.25× and 1.5× construction speed instead of 2× and 3×. No other construction speeds were needed for this test.

| Difficulty | Current median ratio | Combined ratio | Current hours | Combined hours |
| --- | ---: | ---: | ---: | ---: |
| Calm | 11.9× | 4.4× | 28.79 | 22.64 |
| Steady | 12.0× | 4.4× | 35.97 | 28.39 |
| Hard | 13.6× | 5.1× | 40.66 | 32.11 |
| Brutal | 13.6× | 5.1× | 46.62 | 36.91 |

**Method.** One charter world, seed 22, ×1 game speed, starting stock and notes, no trade, research, units or external events. Submit each building the instant the last one is finished and the materials are available. Measure the intervening wait with `affordableAt` and the actual construction timer separately. Order `SMCSMCFAALYMCFMCFMCLYMCFMCFMCFMCFMC` with S for Solar Array, M and C for mines, F for refinery, A for Assembly Works, L for lab and Y for Shipyard. Add a Solar Array whenever the next order would exceed supply. Both mines reach 10. Times are rounded independently. These are isolated comparisons. A player can queue purchases earlier, trade and spend on other priorities.

Before changing live balance, test the transition to Works 3 and higher. A sudden jump straight to 4× would undo part of the improvement. Test a gradual catch-up and check the first bill, first outpost, raids and later expansion. A faster start can compound even after the bonus ends.

## Building first

Auto sets aside up to 28% of new metal and crystal on Steady while repaying, then 14%. Lambda credits ore at 85% of the approved export price, which is 85% of signing value. Thus 20% divided by 72.25% rounds up to 28%. Only the pickup planet contributes ore. The target accounts for available notes. With the new advance, the initial Steady estimate of 1,990 is fully covered and Auto initially reserves no ore. Raising output or spending notes can change this quickly.

Off releases unbilled savings. It leaves the bill unchanged and still allows automatic use of local stores at billing. Refusing pickup is a separate action. A last-call letter is scheduled six game hours before full diversion would be needed at current rates. Estimates change with mining, raids and spending. Do not rely on an alert as a guaranteed safe deadline.

The expansion bot ran four sessions daily on seeds 1–6 at ×1 speed. For this comparison only, automatic bot intervention in collections was disabled. The game applied the selected reserve policy normally. Each delayed run started with Off and restored Auto at the indicated elapsed time. All kept Notes first. There were 120 seven-day runs.

| Reserve policy | Calm first outpost, day | Steady | Hard | Brutal | Short first payments / 24 | Below half / 24 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Auto throughout | 3.66 | 5.08 | 5.40 | 6.09 | 0 | 0 |
| Auto after 24 hours | 4.16 | 5.08 | 5.21 | 6.06 | 0 | 0 |
| Auto after 48 hours | 4.09 | 4.06 | 4.36 | 5.09 | 0 | 0 |
| Auto after 5 days | 3.71 | 3.68 | 4.03 | 4.66 | 14 | 0 |
| Off through pickup | 3.71 | 3.68 | 4.03 | 4.66 | 24 | 9 |

Outpost times are medians. A two-day delay helped on three difficulties and hurt on Calm. Six runs per cell cannot establish that a delay is safe for every player.

## What Lambda collects

Of the 150,000 loan, 147,000 pays for the starting kit and supplies. The other 3,000 goes to the shared Assay account once, with no sale or Fortune credit. For comparison, starting stores have a resource value of 18,750, the Operations Centre 22,000 and the Courier 5,000. These known items total 45,750 before the drill, preparation and delivery. A much larger equipment debt would need a stronger story explanation.

Each week Lambda charges 10% of newly mined metal and crystal at signing prices, plus another 10% up to the outstanding loan balance. Metal counts as 1 and crystal as 1.5. Fuel, imports and moving stock between worlds do not increase the bill. A sale attracts no second royalty.

The figures below count credited notes and the discounted value of delivered ore. With Notes first, one day before pickup Lambda sets aside available notes up to the bill. Ore only keeps the account intact. After billing, fresh notes cannot replace missing ore for that pickup. Arrears can be settled separately with notes.

On Steady, 10,000 metal sold to an approved buyer earns 8,500 notes before flight costs. The same metal on the collection pad covers 7,225 notes. Exporting earns 1,275 more credit if the buyer signs before billing.

## Weekly observations with the advance

Each row shows cumulative median royalties for six expansion runs on seeds 1–6, four sessions per day with active collection management and ×1 game speed. All 24 repaid the full loan on day 14. Figures are rounded to the nearest thousand. Three Calm runs and one Steady run ended sponsorship by day 35 and retain their final totals.

| Difficulty | Royalties by day 14 | By day 28 | By day 35 | Loan plus royalties by day 35 |
| --- | ---: | ---: | ---: | ---: |
| Calm | 911,000 | 5,374,000 | 6,975,000 | 7,125,000 |
| Steady | 670,000 | 3,774,000 | 5,232,000 | 5,382,000 |
| Hard | 480,000 | 3,297,000 | 5,013,000 | 5,163,000 |
| Brutal | 311,000 | 2,308,000 | 4,113,000 | 4,263,000 |

## Final statements

The Steady treaty strategy ran until sponsorship ended or day 63. All six earned their fares on day 14. Three open accounts still owed future royalties.

| Seed | Days elapsed at break | Royalties credited | Loan repaid | Total credited |
| --- | ---: | ---: | ---: | ---: |
| 1 | Still sponsored at 63 | 10,999,179 | 150,000 | 11,149,179 |
| 2 | 52.05 | 8,746,580 | 150,000 | 8,896,580 |
| 3 | 56.59 | 11,914,464 | 150,000 | 12,064,464 |
| 4 | Still sponsored at 63 | 11,379,795 | 150,000 | 11,529,795 |
| 5 | Still sponsored at 63 | 12,491,534 | 150,000 | 12,641,534 |
| 6 | 48.98 | 7,434,516 | 150,000 | 7,584,516 |

For replication, follow the session loop in `packages/tools/src/bot/model.ts` with `activeCollections` true. Record `charterView(state, content).delivered` daily and the first day its loan field reaches the configured principal. Record `campaign.brokeAt` in elapsed days. These figures include make-up payments.

## Earlier principal experiments without the cash advance

Before the advance, the Steady expansion bot paid a median 6.10 million in royalties by day 35. Doubling the loan to 300,000 still allowed all six runs to repay on day 14. A million took until day 21 on Steady and day 21–35 on Brutal. If the fare should come later, a weekly limit on new loan instalments is worth testing first. A 50,000 maximum would require at least three pickups. No cap was added.
