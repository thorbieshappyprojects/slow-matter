# Earth and the Seam · Implementation plan

**Status • P0 through P7 implemented for pre-release.** Checkboxes track implementation. The acceptance paragraphs also describe playtests and balance work. Automated scenarios cover the rules. Uninterrupted human playthroughs and economy tuning remain release checks.

**Pre-release cut.** Start fresh at schema 102. Old campaigns cannot resume. This supersedes the earlier decision about applying a break when loading a sponsored Flagship. Only a confirmed order can enter a sponsored yard in a new game. See [the upgrade checks and playtest control inventory](../RELEASE.md#pre-release-save-cut).

## The player’s journey

| Moment | What the player should understand | What proves it |
| --- | --- | --- |
| Sign | Earth is home. You came alone. Lambda financed equipment, controls the buyer list and collects a continuing royalty. Full repayment earns your fare home. | The signing terms, a replayable briefing and a permanent copy under Charter. |
| Build and expand | First Light is your charter world. Local workers run the sites. Your starting Courier, early outposts and Freighters give you substantial reach within the Seam. | Equipment receipt, power and stock figures, first delivery and return. |
| Investigate | Mara saved eleven people. Getting off the moon, reaching Earth and paying for the journey are separate problems. | The maintenance log, cargo ticket, tug log, Mara’s account, financial evidence and sale of lot eighteen. |
| Trade | Every physical load has a location and a carrier. Every payment has an amount, a payer and a settlement event. | A quote that follows the order through pickup, delivery and final receipt. |
| Earn independence | Launching outside Lambda’s list, attacking Lambda or starting Flagship construction breaks sponsorship. Registering an independent charter also takes control of Registry, access to Forge and a qualifying sale. | The impound confirmation, closing statement, rights checklist and signed receipt. |
| Build a Flagship | You can cross to Earth under your own power. | The actual course, cost, departure, absence and return of the ship. |
| Displace a rival | A House can lose its local bases yet still send one expedition from Earth. | An advance warning, an identifiable arrival and a lasting outcome. |
| Found a House | The engineer is starting her own mine. You finance her equipment and guarantee her crew’s passage. The royalty now comes to you. | The two charters, the crew’s signature, registration, reserve and first royalty receipt. |

These are teaching opportunities. Their order can vary. A player can break sponsorship before the first pickup, find the tug before the ticket, win by treaty, build a Flagship before independence or keep playing after earning a fare. No scripted calendar should override the actual campaign.

## Decisions

| ID | Direction | Package |
| --- | --- | --- |
| D1 | Ordinary rings overheat in the long gap beyond Registry. House and Assay crossing ships alternate two complete sets. Breakers are stranded. Only the player’s Flagship can make an independent crossing. Registry clears commerce and cannot block the physical approach. Kit explains halfway through Drive Manufacturing (5 of 9). Research explains the design at 9. | P0, P1, P5, P6 |
| D2 | Full repayment earns one Lambda-funded fare to Earth. Royalties continue while sponsored. Break early and forfeit the unearned fare. Break later and keep it. Defeat books no sailing. Show the right, a receipt and an optional return-to-Earth ending. | P1, P5 |
| D3 | Day 19 costs Mara her last habitable site. Her ships can evacuate locally. Two patients need care by a documented deadline and the crew cannot pay eleven fares. Preserve the day 23 tug log and day 24 transfer of the works to Lambda for immediate passage for all eleven. | P1 |
| D4 | Start first-time players on High. Remember the last selection for new games, keep each save’s own setting and keep guide history across changes within the campaign. Allow changes at New Game and in Settings. | P2 |
| D5 | Dedicated pickups and compatible convoys offer a binding price and visit for approval. On that visit the captain accepts cargo and credits notes or unloads the agreed goods. | P3, P4 |
| D6 | Shipyard 1 opens remote offers. Allow 10,000 units per level per resource. Move offered stock immediately to a separate sale manifest. Only cancellation returns surviving units to spendable stock. | P3 |
| D7 | Remove emergency purchases. Supply fuel through normal production, freight or trade. Check approved buyers while sponsored. Only completed qualifying commercial fuel sales provoke Vale. Assay pickups earn no personal export or Mara credit. | P4 |
| D8 | A House can maintain Earth travel and trade. Require a Flagship to found one. Keep the existing independence win. Direct trade takes fuel and a round trip away from local defence. The founder can also choose to go home. | P5, P7 |
| D9 | One armed deep space carrier brings escorts and troops, stays and fights. Count it in the budget, identify it in scans and combat and salvage materials only. This warship belongs exclusively to the four established Houses. | P6 |
| D10 | All four Houses, including Lambda, get at most one final expedition each after losing their local holdings and garrisons. Debt collection and broken sponsorship alone do not trigger it. | P6 |
| D11 | After founding, a failing mine can trigger a playable distress call. Send your Flagship to rescue the engineer’s crew or hire the Assay using the funded passage reserve. | P7 |
| D12 | After founding a House, including in sandbox, unlock a civilian bulk carrier powered by the player’s existing Flagship. Both the smaller Flagship run and the bulk voyage bypass Registry. Neither leaves a second drive behind. | P5, P7 |
| D13 | Confirm the break when ordering a Flagship. Sponsorship ends when construction starts, even offline. Cancelling beforehand preserves sponsorship. Cancelling afterwards cannot restore it. An earned fare survives. | P1, P5 |
| D14 | Require scout evidence for a research warning. Lambda can warn about a detected test. Quench watches armed ships near Forge, Orrel challenges direct Earth freight and Vale reacts to fuel sales. A rescue alone triggers none of these. | P5, P6 |

**Balance choices can wait for simulation.** Tune pickup fees, carrier supply, minimum and maximum loads, matching time, expiry, delay compensation, bulk hold capacity, crossing duration and fuel, direct trade prices, convoy size, invasion budget and Kit reminder frequency. Record approved values in the design and content data before release.

## Delivery sequence

| Package | Prerequisites | Outcome |
| --- | --- | --- |
| P0 · Trustworthy information | None | A reliable baseline for every Kit setting. |
| P1 · Charter and evidence | P0, D1–D3 for affected passages | Story, claims and recorded rights agree. |
| P2 · Kit | P0, D4 | Three guidance levels using the same game facts. Can run alongside P1. |
| P3 · Assay inventory | P0, D5–D6 | A staged offer can be created, reserved, cancelled and restored safely. |
| P4 · Assay voyages | P3, D7 | A carrier actually collects, exchanges and settles an order. |
| P5 · Flagship | P1, D8, D12–D14 | A working Earth journey with a clear cost and return. |
| P6 · Last offensive | P0, D1, D9–D10 | A rival’s final attack has a believable origin and a verified outcome. No dependency on the player building a Flagship. |
| P7 · Founding and release | Integrate approved packages, D11 for later events | A complete playthrough, clear endings, save integrity and balance evidence. |

Ship P0 separately if useful. Keep P3 internal until P4 provides an actual handover. Attach Kit guidance and tests to each new feature as it lands. Hold copy that promises an unavailable action until its rule and control ship together.

## P0 · Make the current game tell the truth

- [x] Reproduce the [four priority failures](../story_audit/KIT_CHATTINESS_REVIEW.md#4-fix-at-every-level) on the current branch before changing them. Test an interception wrongly reported as a fallen planet, stale arrival clocks, retake instructions after a terminal defeat and incorrect solar output after sheltering. Preserve any fixes already present.
- [x] Carry actor, target, incident ID, time, report type, player choice or default, and actual outcome through reports. Use the same interpretation in Home, Fleet, dispatches, Inbox, summaries and notifications. Keep historic timestamps separate from live countdowns. A patrol can take cargo even if no ships are destroyed.
- [x] Audit all twelve event types. Before a choice, show the target, deadline, default and cost or effect. After resolution, retain the site and result. A committed flare response stays visible without a second actionable button. Deep-link to the pending decision. Retire instructions when they cease to be possible.
- [x] Correct every trade description against the [transaction table](../story_audit/TRADE_AND_ASSAY_PICKUPS.md#what-the-player-needs-at-each-decision). Distinguish Transport, Station, Deliver, Export, Collect and a recurring route. Show where the reward becomes usable. Label sample cargo, actual hold, net notes, fuel and interception risks separately. Explain the scope of the Trade Port fee.
- [x] Clarify the starting Courier, power shortages, gross and spendable output, local stock, shared research, outpost versus annex, queue priority, protection and warning stages. Teach one pickup planet with collections funded from available notes and discounted ore. Explain exactly half versus below half, carried debt, arrears and the continuing royalty.
- [x] Verify stage-specific verbs. A request can be declined. A guarantee names a duty. A booking has a sailing. A ship can launch without delivering. A payment can be reserved without being credited. An occupation can be reversible. Remove promises that Kit never resolves.
- [x] Track the [82 findings](../story_audit/COMMUNICATION_LINE_REVIEW.md) by group in the implementation changes. Use the [2,013-key audit snapshot](../story_audit/COMMUNICATION_CATALOGUE.csv) to locate keys. Recheck new or changed keys against the current locale. Record each disposition as corrected, already addressed, dependent on a decision or intentionally retained with a reason.

**Verified on Steady, seed 20.** An approved Courier delivering 1,000 Metal earned 850 notes at handover. The same independent launch lost its cargo to Orrel at 16:1 with no combat. At hour 188 the recovery warning gave four hours to defend. Defeat at hour 192 offered no retake order. Shelter shut down the arrays, while working through the flare destroyed the only level. A separate early raid on Tally broke sponsorship with zero exports. See the [replay tests](../../packages/app/src/components/playerReports.test.ts).

**Acceptance.** On Steady, seed 20, compare a first approved Courier sale with the same independent dispatch, read a recovery warning with four hours remaining, play through defeat and allow the first flare to default. Live and historical messages must agree with the resulting game state. Test an early break by attack as well as export.

## P1 · Make the charter and evidence readable in any order

- [x] Before **Sign the charter**, state directly that Earth is home and the founder travels alone. The offer is still unsigned. After signing, switch to past tense. Repeat essential facts in the skippable briefing, permanent Charter panel and a short equipment receipt. Preserve the existing five-page briefing and skip path.
- [x] Show the actual equipment advance, terms and collection dates. Use the current planet name or “charter world” for First Light, “Home” for navigation, “Earth” for origin, and “return to {planet}” for a fleet. Distinguish Orrel’s patrol fee from passenger passage.
- [x] Record return eligibility separately from outstanding principal and sponsorship. Handle final instalments, make-up payments, an early break, a later break and both defeat paths. Show the consequence before dispatch, attack or a Flagship order. A receipt records the transition once. The permanent panel always states who owes what now. Offer a separately confirmed ending on redemption and allow continued play until then. Assigning a sailing needs a real ship and departure time.
- [x] Explain the crossing at the chart and the first Freighter. Keep the ring explanation in Drive Manufacturing and the glossary. Explain why adding fuel, another Freighter or a Dreadnought cannot solve a sustained-drive limit. Establish Assay neutrality, House services, the limits of Breaker tugs and the distinction between port control and physical access.
- [x] Rebuild Mara’s account as observations that connect when evidence is present. The scales establish an unsigned load. The pipe explains the loss of pad cooling. The ticket explains why a scheduled carrier declined the return leg. A tug log counts eleven passengers, two injured. Mara explains the surrender. An early break already supplies the ticket through the closing process. Never ask Kit to find an answer already in Leads.
- [x] Test D3 against a player with several worlds, spare ships and four days to act. Show why another pad, a loan, asset sale, medical transfer or continued mining was unavailable. If the numbers fail, revise the chronology or circumstances. A shortage of interstellar berths alone does not explain surrender. Keep the player’s one fare separate from Mara’s eleven.
- [x] Link the meeting to Export once eligible. Reserve space for 18,000 Metal alongside the player’s paying cargo. Confirm the crew’s sale and player’s freight fee separately. Kit closes the ticket. Tally shows five previous surrenders and a sixth holder. Do not infer the profit on each transaction.
- [x] Give Neri and Anik the same economic plausibility test. Reconcile requisition and booking order, explain their remaining alternatives and show the actual licence or passage saving where charged. Keep South Cut’s unknowns and distinguish observed patterns from universal research claims.

**Acceptance.** A player who skips the intro can still explain their origin, debt, buyer restrictions, ongoing royalty and fare status. Verify ticket first, tug first, attack before pickup, meeting after the break, sale before all evidence, and no investigation. No optional lead gates campaign progress.

## P2 · Give Kit three levels of guidance

Extend the existing [KitGuide](../../packages/app/src/components/KitGuide.tsx) and [readGuide handling](../../packages/core/src/commands.ts#L421). Today the app already offers first visits to systems and Export, keeps history in the game slot and permits reading while paused. Reuse those behaviours.

| Setting | Delivery | Example when a pickup is short |
| --- | --- | --- |
| **Low · Events only** | Speak for a material change, risk, new evidence or explicit request. Routine success stays on the receipt. | “The pad is short 300 Crystal. Pickup in four hours.” |
| **Medium · First encounters** | Add one explanation of a new situation and one useful action. Repeat only when the cause or remedy changes. | “We have the Crystal in stores. Move 300 to the pad before pickup.” |
| **High · Guided play** | Guide one available step at a time, link the control and check the result. After success, fall back to Medium for that job. | “Open Charter and choose Load from stock.” Once verified, “The pad is covered. The captain arrives in four hours.” |

- [x] Keep all evidence, legal terms, deadlines, costs, defaults, warnings, confirmations and endings accessible at every level. Limit only optional coaching. Never reveal hidden targets, future testimony or undetected threats. Keep the original speakers and the engineer’s signature free of tutorial interruptions.
- [x] Start on High. Remember the last selection for new campaigns and restore a save’s own selection when loading. Offer the setting at New Game and in Settings. Provide on-demand explanation, guided action, skip and replay. Persist per-topic completion and dismissal independently of Inbox read state. Switching down removes coaching immediately. Switching up starts at the next unmet condition. Never replay a backlog.
- [x] Select one live instruction. Terminal outcomes outrank threats, expiring commitments, changed plans, optional guidance and ambient mail in that order. Recheck on resume, planet change, action, expiry or setting change. Bundle messages about the same incident. Avoid optional device alerts.
- [x] Build High in small lessons. Cover power and mine output, first collection, Sensors and a probe, settlement and the world switcher, cargo and routes, first sale and return, independent risk, rights at Forge and Registry, Assay pickups, the Earth crossing, war and crew guarantees. Find prerequisites and remaining amounts from the live game. Skip completed steps and adapt to the player’s chosen path.
- [x] Keep optional guidance from consuming sender cooldowns, changing game event order, creating extra economic actions or advancing time. Provide read-only access while paused. Never submit an order or select a sponsor break for the player.

**Acceptance.** Replay identical orders at all three levels. Compare economics, combat, events, discoveries, progression and sender availability after excluding purely presentational state. Check a dismissed lesson, a mid-task level change, a paused game, multiple saves, reload, a skipped briefing and a current save containing system and export guide history.

## P3 · Stage Assay offers without duplicating inventory

- [x] Add a **Trade → Offer goods** flow distinct from Lambda’s collection reserve. Pick a planet, quantity, resource and either notes or requested goods. Preview the estimated price, service fee, net result, earliest handover, expiry, warehouse impact, upcoming collection shortfall and applicable political risk.
- [x] Store order identity, planet, offered amount, requested return, minimum terms, timestamps, state and any matched voyage. Revalidate free stock, ownership, capacity and limits on each command. A posted offer reserves existing inventory. It creates no notes, incoming goods or extra storage.
- [x] Define the order lifecycle. **Posted** holds stock and can expire or be cancelled. **Matched** names a carrier and final terms. **Accepted** commits the visit. **Collected** records the amount signed over. **Settled** records credited notes or delivered resources. One-visit orders collect and settle together. Keep separate cancelled, expired and failed outcomes with a reason.
- [x] Move posted units out of spendable stock immediately. For each resource let D be the depot limit, Y the Shipyard allowance (10,000 × level), S the remaining main stock, P staged goods and I committed incoming cargo. Require Shipyard 1 or higher. Yard use is **P + max(0, S + I − D)**. Cap ordinary commitments at Y. Count S + P once for physical losses. Keep the collection pad separate.
- [x] Keep production capped at D, route receiving at D + Y and the existing extra half depot as overflow tolerance. Staging neither resets the grace period nor protects stock. Allow outbound relief for an existing overage if it does not worsen the overage and P stays within Y. Count confirmed purchases and known return loads alongside inbound transports. Show free, committed and exposed quantities separately.
- [x] Integrate with building and research payment, ship orders, collection packing, manual launches, routes, raids, overflow, disassembly, capture, loss and restoration. Reject removing required yard capacity until the commitment is resolved. A loss reduces what can actually ship. Never credit missing cargo or release the same reservation twice. Treat expiry as cancellation. Return survivors exactly once on cancellation, including after a missed visit. Requote a reduced load for approval. At handover remove it from the manifest permanently and transfer risk to the Assay.

**Acceptance.** With a 10,000 Metal depot, Shipyard 1, 14,000 in stock and 4,000 inbound, staging 6,000 leaves 8,000 spendable and consumes 8,000 of 10,000 yard spaces. Staging 10,000 total still fits. Staging 11,000 fails. Test mixed resources, Shipyard 0, cancellation before billing, raid before pickup, grace expiry, queued spending, storage downgrade and reload at each state. Verify physical stock and spendable stock separately.

## P4 · Make the Assay collect and settle real orders

- [x] Match locally posted offers to named carriers with a source, available hold, inventory, route and pickup time. Let an existing convoy fill an offer only when its cargo and destination fit. Schedule a dedicated pickup if no compatible convoy can serve the order. Show expiry if capacity runs out. An empire-wide random visit every 15 to 21 hours yields roughly 180 hours per port with ten equally likely worlds. Never promise that a random visit will meet a 48-hour deadline.
- [x] Show the final price and timing before acceptance. A player may decline. Require approval before committing to a voyage. Track the voyage in Trade and surface material changes on Home. Include an order ID on the offer, voyage, cargo report and account receipt.
- [x] Settle a notes sale through a locally authorized agent at signed handover. For swaps require the requested goods aboard and room to unload. Perform both transfers in one visit. If either side is short, stop and requote before exchanging anything.
- [x] Preserve immediate swaps with visiting ships, Registry imports and Quench purchases awaiting Collect, player exports, Deliver rewards and automated routes. Audit instant event rewards for a physical source. Show where each resource can be spent. Avoid restoring the retired open Exchange through another command.
- [x] Remove the instant emergency fuel purchase, its command path, prompts and advice. Show normal sources, usable stocks, flight fuel and latest safe launch before the player signs a guarantee. A supply ship must arrive strictly before the crew’s deadline.
- [x] Define how the Assay handles route closure, expired matches, war, occupied sites, player cancellation, disabled trading, break of sponsorship and loss before or after handover. Requote changed terms. Show which stock survived, who now owes delivery and whether the player may cancel. Use exactly one transfer or insured settlement per accepted amount.
- [x] Check the selling port and buyer at offer and handover. Warn before a binding Fuel sale that could provoke Vale or breach its pact. Trigger the consequence once on a qualifying completed commercial sale. Keep transfers between owned worlds exempt. Keep brokered pickups separate from player export achievements, independence, Mara’s lot and the crew’s qualifying delivery count.
- [x] Compare net proceeds for both buyers with current discounts and pacts. On Steady, 10,000 Metal at the original quote pays 8,500 notes approved or 9,350 independent before a 1,000 Orrel fee. The resulting 8,350 is lower despite the premium. Preserve the difference between flight fuel and notes. Display the actual available hold, including a starting Courier’s 6,000.

**Acceptance.** A zero-time remote command cannot turn arbitrary stock into fuel. A visiting convoy can still swap what it carries. Run one notes sale, one resource swap, a shortage at collection, a delayed voyage, a raid, an expired offer and a missed guarantee. Check both player and carrier balances before and after each handover, including a save restored at the same second. Compare player freight, imports and brokerage for repeatable profit loops and time to first useful shipment.

## P5 · Give the Flagship a credible Earth route

- [x] Retain the current single player Flagship, Shipyard 12, Automated Works 1 and Drive Manufacturing 9 unless balance testing changes them. Add a crossing capability to the hull data. Ordinary player ships still reach all forty systems with enough fuel. A fleet of ordinary drives cannot pool range.
- [x] Introduce the requirement through the chart, first Freighter and relevant research. On first Flagship completion, show the actual route once usable. On a replacement, say the capability is restored. Distinguish a missing ship from lost legal rights and from an earned fare.
- [x] Represent Earth as an off-map destination with an explicit departure, journey, arrival and return. Preview duration, required fuel, hold, unavailable fleet strength, sponsor consequences and the next legal recall point. Validate the rule in core and in the fleet form. A private crossing alone should never silently award an independent sale.
- [x] Start with a fuelled, timed direct Earth trade round trip. Track the absent Flagship against the one-ship limit and remove it from local defence and rescue availability until it returns. Define fallback ports and test loss of the origin. Offer a separate, explicitly confirmed personal return ending by earned fare or Flagship.
- [x] Add a post-founding civilian bulk carrier in campaign and sandbox. Bind it to the existing Flagship for the whole voyage. Show both hulls, fuel, Earth buyer, net proceeds, departure and return, and warn that the Assay reserve is the only rescue option while away. Reject an unpowered launch, a second simultaneous crossing, and any attempt to use the armed carrier. Test Registry unavailable, a distress call mid-flight, reload in transit and restoration of both ships on return.
- [x] Preserve the value of Registry, Forge, Orrel and Assay services. Compare receipts per hour and per unit of fuel, travel risk, delays and the opportunity cost of a missing Flagship. Keep ordinary fleet towing outside this scope.

**Acceptance.** Reject ordinary ships, mixed fleets without valid carriage and duplicate Flagships. Test a launch before and after independence, a return while offline, loss of the departure port and a rebuilt Flagship. The player can distinguish being entitled to a ticket, being able to fly there and having authority to sell ore.

### Flagship construction and House reactions

**Charter clause.** Lambda finances regional carriers because they need Lambda’s buyers. A ship capable of trading directly with Earth creates a competing route. Spell this out at signing. Kit’s halfway explanation, the final research grade and the Shipyard confirmation must repeat the consequence, even on Low.

1. **Research is legal.** Finishing Drive Manufacturing 9 records a test of the second ring set at the paying lab. Store the site and time. The current [House checks](../../packages/core/src/demands.ts) count completed warships at outposts. Lambda’s normal checks begin after the break. Add a separate, noncombat inspection opportunity while sponsored. A scout must visit the test site, including the charter world if applicable. Give its report a timestamp and location. A scout can recognize alternating heat signatures. It cannot read the empire’s research level. Deliver the warning locally or by a returning courier. Never replay a stale warning after a break. No scouting evidence means no letter.
2. **The build is public.** Make the yard file a hull declaration with the local Assay clerk when work begins. This gives the charter a locally enforceable trigger even when no scout visited. Lambda need not hear instantly. A sponsored order needs explicit authorization in the Shipyard and in core. Show the fare outcome, released reserves, end of protection and collections, impound risk and the fact that work can start while away. Keep the warning on queued orders. No second mandatory prompt during offline simulation.
3. **Construction trigger implemented in P1.** The [order command](../../packages/core/src/commands.ts) rejects a sponsored Flagship order without confirmation. The queue contains only authorized orders. [The Shipyard](../../packages/core/src/shipyard.ts) ends sponsorship when the order reaches the front and begins work. Earlier payment alone has no effect.
4. **Rivals act on evidence.** Use one warning per observing House. Quench can demand the completed warship move away from Forge under its existing rule. Orrel objects to the first direct Earth freight run that bypasses its service. Vale acts on commercial fuel sales and pact breaches. A private trip or rescue is distinct from freight. Show which pact or demand is affected before launch. Give rivals no knowledge of a concealed project, no simultaneous automatic war and no extra final expedition. Reuse existing local responses and honour truces and exile.
5. **Current campaigns.** Test the order behind a long batch, cancellation on either side of the trigger, lost yard, instant mode, offline catch-up, save and reload, a warning overtaken by a break, a missed inspection, existing pacts and a second hull built after loss.

Proposed Kit warning at the Shipyard, while the loan remains unpaid

> “Lambda lets us build a fleet as long as our ore goes to its buyers. This ship could take it straight to Earth. The yard has to declare the hull when work starts. That ends our charter, and we’d lose the fare home. We can still cancel while the order waits.”

## P6 · Give the final offensive an origin

- [x] Check Orrel, Vale, Quench and Lambda for loss of all local colonies and occupying garrisons, with no takeover underway. Preserve war eligibility for rivals. Add an explicit military expulsion check for Lambda, which has a separate sponsorship path. Keep the weakest eligible former port as target. A missed instalment can never launch an expedition.
- [x] Establish an expedition already in transit from Earth under standing orders. A prior courier sighting can foreshadow it. The first actionable warning starts at local detection. It must still make sense if the player takes every port before hearing any earlier mail. Registry’s loss cannot make the physical approach impossible.
- [x] Include the armed carrier in composition, sensor detail, forecasts, combat, losses and salvage. Give it only material wreckage. Exclude it from player construction, Quench sales, convoy batches and recoverable player ships.
- [x] Give the package a budget. Today’s base is the greater of 2.4 million and three times House strength. One existing Flagship costs 3.45 million by resource weights. Two cost 6.9 million before escort or garrison. Construction value alone does not predict combat. Budget any armed carrier against escorts and retain troops capable of securing a port.
- [x] Track reserve commitment across captures, peace, new declarations, invalid targets, a successful landing and reload. The current declaration path rebuilds the war record. Test that it cannot restore a spent expedition. Handle target loss or a ceasefire without a duplicate fleet or an indefinitely pending war. Recommended handling is recall on ceasefire and redirecting the same force if another former port remains eligible.
- [x] Show origin, actual target, arrival time, reinforcement action and refusal of a delay payment. A successful landing establishes a garrison and the war continues. A repelled attack or draw ends the House’s presence in the Seam. Suppress stale patrols, offers and revenge letters. The Earth-based House still exists. Do not promise another attack.

**Acceptance.** Replay all four Orrel captures, then Vale, Quench and Lambda. Compare a weak, fortified and empty former port with actual day-10 and late-game fleets. Test a draw, successful return, loss of the newly retaken port, truce, no eligible target, saved flight, and Orrel withdrawal with an export underway. Verify a single final commitment per House and the intended change to passage fees, licences, patrols and pacts.

## P7 · Close the circle and ship safely

- [x] Preserve the current Independent Charter win and continuing sandbox. At registration explain the actual qualifying shipment and why the player met the two rights checks. Show the total independent export count already earned. A crew request needs three qualifying deliveries in total and an available site.
- [x] Separate the first fuel guarantee from the charter. On signing, distinguish the fee from the reserve. Release the reserve on timely delivery or pay the crew after a miss. Show how a new request can arise. Require one origin, one full load and a feasible deadline. Keep reminders grounded in current stock and flight times.
- [x] Require a Flagship before offering the engineer a charter. Verify ownership again at registration. Present both charters side by side. The player receives financing in the first and provides it in the second. Show the current 50,000-note advance, 1,000 fee, 20,000 passage reserve and 2,500 weekly royalty from data. Sending the offer does not register a House. The engineer signs after the current 24-hour wait. The first royalty follows seven days later.
- [x] Let the Assay confirm registration. Give Kit one explicit reflection at every level. Proposed meaning follows.

> “The engineer signed your charter. She’s starting a mine the way you did. Lambda financed your drill and ship. Now you’ve financed hers. The Assay has registered House {house}. Her crew pays you a royalty. If the mine fails, you owe them passage back to Earth.”

- [x] On the first royalty, show the payer, amount, available balance and continuing passage reserve. Later, let a failed mine trigger a distress call. Show crew location, deadline, travel time and funding. Commit the Flagship or pay the Assay from the reserve. Test both outcomes, including a Flagship away trading, and prevent duplicate rescues or payouts on reload.
- [x] Keep the two loss paths distinct. Explain the relief window only when it exists. Once control is lost, prioritize the conclusion, preserve the signed records and suppress impossible rescue or trading actions. Do not invent a booked flight.

**Acceptance.** Finish a peaceful Forge treaty run and a military run. Complete one founding after a failed guarantee. Repeat with no Mara leads, all leads, a paid loan and an early sponsor break. A new player should be able to say who owns the drill, who pays whom, who must arrange passage and why their first royalty matters.

## Engineering and release checklist

| Area | Work to coordinate |
| --- | --- |
| Rules and text | Update [game design](../GAME_DESIGN.md), [story reference](STORY.md), [full story](slow-matter-story.md) and [architecture](../ARCHITECTURE.md) as decisions land. Put approved numbers and hull data in [content](../../packages/content/data). Put every player-facing string in [the English locale](../../packages/content/locales/en.json). Keep internal IDs stable. |
| Core | Keep calculations deterministic in [core](../../packages/core/src). Extend state, commands, views and scheduled events. Use integer quantities, ordered timestamps and existing deterministic random streams or a dedicated new stream. No clock reads, system randomness, DOM or app imports. |
| Story and guidance | Coordinate campaign, leads, collection, correspondence, founding, guide history, report formatting, Inbox, Home, Settings, Fleet and notifications. Use speaker knowledge, exact quantities and current verbs. Preserve legacy report rendering. |
| Markets | Coordinate cargo area, stocks, reserve, routes, traders, markets, exports, account, demands, pacts and founding. Recheck the bot and tools for old direct exchange calls. Use the same public commands as the app. |
| War and travel | Coordinate fleets, travel, demands, houses, combat, ship data, mission validation, portraits or ship art, forecast and reports. Plan art after D9. |
| Saves | Initialize new state in a fresh campaign. Validate it on decode. Test round trips, backup recovery, isolation from earlier slots and rejection of incompatible versions. |
| Time | Show real local arrival times and live remaining time using game speed and pause state. Test offline catch-up in one step versus many steps, same-second outcomes, stale notices and app restarts. |
| Balance and usability | Compare Steady seeds 9 and 20 with the current baseline, then multiple seeds and difficulties. Track days to first outpost, first paying flight, debt payoff, Flagship, independence, House and royalty. Track time spent waiting for pickups, cancelled trades, missed guarantees and orbital defence losses. Test on a phone-sized screen and with a skipped briefing. |
| Release | Add targeted unit, integration, save round-trip, formatting and end-to-end tests for each package. Run `pnpm run check` before calling it done. Record approved decisions and playtest results in the corresponding design and backlog entries. |

### P2 through P7 verification and balance notes

The [trade and crossing tests](../../packages/core/src/crossings.test.ts) exercise delayed handover, lost stock, a captured port, a closed route, approval after a break, expiry, replacement quotes, bulk travel, inspection and personal retirement. The [House tests](../../packages/core/src/m7.test.ts) take actual colonies, check the four expedition triggers, change a landing site after reload and accept a ceasefire. The [charter scenarios](../../packages/core/src/pacts.test.ts) start with a controlled Registry position and either a treaty or a held Forge. Each completes qualifying exports, defaults on a guarantee, earns another chance, founds a House and answers the rescue. [Crew tests](../../packages/core/src/founding.test.ts) also cover a lost drive, an absent Flagship and automatic reserve use.

On Steady, seeds 9 and 20 both start in system 20. The table uses an unreduced fee, no pacts, no losses and full direct holds. Local sailing uses two Freighters, full throttle, paid Orrel passage and equal travel times in both directions. The pickup example needs Shipyard 5 and assumes immediate approval of the first dedicated captain. Hourly rates divide the proceeds by time until the ships can run again, or until pickup for an Assay order. Notes per fuel uses only what the player burns.

| Route | Metal sold | Notes | Hours | Fuel | Notes per hour | Notes per fuel |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Assay pickup | 50,000 | 37,500 | 7 | 0 | 5,357 | No flight |
| Registry, independent | 50,000 | 41,750 | 7.58 | 541 | 5,508 | 77.17 |
| Earth, Flagship | 50,000 | 52,500 | 72 | 3,200 | 729 | 16.41 |
| Earth, both ships | 400,000 | 420,000 | 72 | 16,000 | 5,833 | 26.25 |

At three notes per fuel, the first solo trial cost 90,000 in fuel value to earn 52,500. Revised fuel use leaves 42,900 after valuing fuel against 40,127 through Registry. Direct trade ties up the only crossing drive and earns no local delivery credit. The civilian hull uses Freighter art and the armed carrier uses Dreadnought art. The timings, prices and artwork are candidates for the next playtest.

Six 35-day Steady simulations used the model, treaty and conquest policies on both seeds. The first outpost arrived on day 4.03 or 5.03. Under the model policy military value rose from 332,000 and 232,000 on day 10 to 6.5 million and 8.3 million on day 35. The expedition floor of 2.4 million is a serious early threat. A single port may have far less than the total military value. All six runs had two refused movement commands each and no yard-capacity refusals after the bot began checking both sides of the trade. These runs measure progression. They did not demonstrate uninterrupted House founding. Three additional 20-day freight runs used seed 13. First outposts appeared on day 3.66 on Calm, 18.02 on Hard and 6.46 on Brutal. The Brutal run recorded twelve rejected orders for insufficient fuel. These single-seed figures warrant more playtesting before changing progression. Human playthroughs and mobile layout checks remain open.

The [first outpost follow-up](../OUTPOST_PROGRESSION.md) traces the seed 13 reversal and compares 150 paired Hard and Brutal seeds. It covers the bot's research priorities, shared payments, repeated raids and proposed balance tests.

### P0 progress by review group

The audit is a snapshot. This table records changes against its original groups. The [passage tests](../../packages/core/src/passage.test.ts) exercise both payment and construction outcomes. The [campaign screen tests](../../packages/app/src/components/campaignScreens.test.tsx) cover the receipt, ledger and link to Export after loading.

| Findings | Current disposition |
| --- | --- |
| 1–10 | Corrected the founder’s origin, signing, first collection, chart, Courier, Assay and crossing explanations. The signed charter now states the personal fare and its conditions. |
| 11–16 | Corrected single-site pickup, notes reserved versus credited, the half-payment threshold, consecutive shortfalls and closing balance. Retained the existing reserve controls and automatic packing. The final payment by notes, ore or pickup produces one receipt. |
| 17–25 | Corrected power limits, storage, fields, local funding priority, goals, route slots, ship advice and rendering failure claims. Retained current clock, sharing and transfer controls pending a separate platform check. Storage forecasts use the share that reaches spendable stock. |
| 26–41 | Corrected the Trade Port fee scope, mission distinctions, cargo sample, export estimate, swap preview, contract payment timing, buyer risks and account wording. Retained the existing Collect flow and owned-world routes. Physical brokerage and removal of emergency fuel belong to P3–P4. |
| 42–47 | Revised escort, fuel and ceasefire terms. Keep current pact triggers. A Flagship declaration uses the same closing statement and pact process. |
| 48–58 | Corrected the unsigned ticket, Mara’s response to either break, Anik’s requisition order and overstatements in the findings. Keep the original incident dates. The medical deadline and fare ledger are in the meeting and Leads. |
| 59–70 | Corrected interception reports, hired raids, sighting strikes, deadlines, loss claims, occupation, convoy penalties and terminal priority. Further check takeover withdrawals, pacts and occupied ports. Earth expedition mechanics are P6. |
| 71–77 | All twelve choice panels render after reload. Added result details, effect previews, target history, defaults, committed flare state and links. Tests cover each choice and actual effect. Expired and invalid decisions are retired. |
| 78–82 | Clarified the independence receipt, one delivery, strict deadline, expired request and new sponsor’s role. Defer the Flagship requirement and playable rescue to P5–P7. |

### Coverage of the original review

| Review groups | Implementation packages |
| --- | --- |
| 1–10 · Signing, founder and orientation | P0, P1, P5 |
| 11–16 · Collection and debt | P0, P1, P3 |
| 17–25 · Infrastructure, queues and ship advice | P0, P2, P3 |
| 26–47 · Freight, trade and statements | P0, P2, P3, P4 |
| 48–58 · Evidence and history | P1, P2 |
| 59–70 · Threats and endings | P0, P6, P7 |
| 71–77 · Event decisions | P0, P2, P4 |
| 78–82 · Independence and founding | P1, P2, P7 |

Use the [Kit review](../story_audit/KIT_CHATTINESS_REVIEW.md) for lessons and replay cases, [Earth and the charter](../story_audit/EARTH_AND_THE_CHARTER.md) for dialogue and crossing alternatives, and [Trade and Assay pickups](../story_audit/TRADE_AND_ASSAY_PICKUPS.md) for order examples and edge cases. Where earlier sample text refers to multiple pickup pads, a guaranteed booking or a predetermined history, apply the current game rules and the decision register above.
