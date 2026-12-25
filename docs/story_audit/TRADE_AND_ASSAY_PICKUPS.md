# When do I actually get paid?

**Verdict.** A new player gets enough information to attempt a sale. They cannot reliably predict which transactions move goods, which cost a flight, when proceeds become usable or why one trader can supply a remote planet immediately. The clearest teaching device is a single receipt that follows each transaction from offer to settlement.

## What I verified

The working tree changed during review. The [Trade screen](../../packages/app/src/screens/Trade.tsx#L508) now lists Exports, Imports, Quench yards, Convoy and Consignments. The general Exchange is retired in [the design](../GAME_DESIGN.md#L72). The [remaining Trade entry](../../packages/app/src/screens/Trade.tsx#L72) opens for a specific guaranteed fuel shortage. The [underlying exchange](../../packages/core/src/traders.ts#L325) still accepts arbitrary resource pairs without requiring a convoy, a matching guarantee, a ship, or elapsed time. The distinction matters when comparing playtests from different builds.

### Four checks in the running simulation

Fresh seed 20, Steady, x1. The price comparison used a hypothetical 10,000 Metal cargo at First Light, 30,000 hold space, no pacts or investigation discounts. It is a quote, not an actual early sale.

| Check | Result | What it means |
| --- | --- | --- |
| Direct exchange command at time zero | Stock went from 7,500 Metal and 1,500 Fuel to 4,500 Metal and 2,350 Fuel in the same second. No convoy. | The core permits material to appear at a site. This was a direct command, not the current ordinary Trade menu. |
| In a separate fresh run, accept the third offer at hour 18 | A convoy at First Light took 300 Fuel and supplied 600 Crystal in the same second. | A ship is present. Say whose hold contains the goods and limit trades to the offer. |
| Deliver 180 Crystal to system 20, orbit 4, starting at hour 18 | The agent put 361 Metal aboard after 32 min 19 s. The Courier returned after 1 h 4 min 38 s total. | The delivery receipt and the usable stock arrive at different times. The next contract can pay notes instead. |
| Compare buyers and imports | Approved sale 8,500 notes. Independent sale 9,350 before passage, 8,350 after paying Orrel 1,000. Buying 10,000 Metal at Registry costs 12,500 before collection. | A higher offer can leave 150 fewer notes, even before fuel or combat losses. The Trade sample exceeds one starting Courier’s 6,000 capacity. |

[Export quote](../../packages/core/src/exports.ts#L65) · [Payment on delivery](../../packages/core/src/exports.ts#L364) · [Goods and notes on Deliver](../../packages/core/src/traders.ts#L787) · [Import collection](../../packages/core/src/markets.ts#L104)

## What the player needs at each decision

| Situation | What actually happens | What to tell the player |
| --- | --- | --- |
| Lambda collection | The manifest fixes the bill and pickup site. Set-aside notes and collected ore cover the debt and royalty. | “This pays your bill. You earn no sale proceeds. Bring only the missing amount to {planet} and load it before {time}.” |
| Export | You supply a Courier or Freighter, metal or crystal and flight fuel. A buyer at Registry signs for what arrives. The Assay credits notes then. The fleet returns without the ore. | “Trade → Exports → Plan an export. Choose a buyer and ships. Load ore. Check fuel, net notes and interception risk. Launch when ready.” Show both delivery and return times. |
| Independent buyer | The first independent dispatch ends sponsorship as soon as the player confirms and launches. A recall cannot restore it. The price premium precedes passage, pact shares and losses. | “Launching ends Lambda’s protection and collections, even if the ship never arrives. This sale alone may not earn independence.” Preview required control of Registry and access to Forge. |
| Orrel | The passage fee clears Orrel patrols for this cargo. It does not clear Lambda. A pact may reserve 20% of the hold instead. | “Pay {fee} now to pass Orrel patrols on this run. Lambda can still intercept you near Registry.” Suppress the latter when no such interception is possible. |
| Mara | A sale of your own ore carries her separate 18,000 Metal lot if space permits. You earn freight, her crew receives the ore proceeds. | Show free capacity after Orrel’s share and the lot. With a basic Freighter and both reservations, 30,000 × 0.8 − 18,000 leaves 6,000 for the player. A paying load is still required. |
| Registry imports | You spend notes immediately on goods stored at Registry. Your Collect fleet takes what fits. Goods left behind remain available. | “Pay now. Nothing arrives here until your Collect fleet returns.” Show waiting amount, chosen return planet, capacity, fuel, arrival, remaining balance of goods and overflow. Mixed imports load in resource order. Display the actual manifest before launch. |
| Quench ships | Pay notes now. Ships wait at Forge until a Collect fleet reaches it while trade is open. They join the return fleet. | “You can use these ships here after they return from Forge. If Quench closes trade before collection, the ships stay there.” Exclude Flagship. |
| Visiting convoy | One planet receives a visit for six hours. On-site swaps settle there, ship batches join that planet, a hired guard stays there 48 hours. | “This convoy is at {planet}. The swap uses that planet’s stock and puts the goods there now.” Name the site even when another planet is selected. Show both amounts and resulting stock. |
| Consignment | Send one complete load on Deliver. Beat the deadline. Notes credit on delivery. A resource reward returns with the ship. A late or unmatched load returns unsold. | “Deliver {amount} {resource} to {target} before {time}. {reward} will be available {when} at {place}.” Use the account for notes and the actual origin for stock. |
| Guaranteed fuel | A signed guarantee locks money, starts a 48-hour clock and requires one Deliver fleet. Success releases the reserve. Failure pays it to the crew. | Show the last safe launch time including staging. “If the fuel arrives at the deadline, we’re late.” No second sale payment. Explain the source of emergency fuel before signing. |
| Trade route | Player ships shuttle surplus between two owned sites. No buyer, proceeds or royalty on transport. | “Moves your own stock. Each round trip uses fuel. Set what stays here. Ships wait if the destination has no room.” Distinguish this from offering goods to the Assay. |
| Other instant rewards | Survey sales, distress fees, courier rewards and some event swaps add local stock immediately. An evacuation consumes local fuel. | Name the local counterparty and source of goods or issue a claim for later delivery. Call account payments notes and supplies by resource. Show quantity and location for each outcome. |

### Price wording that needs attention today

The existing [Export form](../../packages/app/src/components/ExportDesk.tsx#L63) already calculates a useful breakdown. Keep it. The earlier desk should label its sample “Example for 10,000 Metal, after Assay fees and before route costs.” Make the sample switchable to one available hold. Show the difference in net notes for the same cargo on the same route. Label “Fuel spent” separately from “Net notes”. A Vale refund happens after the ship has fuel to launch.

A [Trade Port](../../packages/core/src/traders.ts#L99) reduces the local exchange fee. [Exports](../../packages/core/src/exports.ts#L42) use the difficulty fee. “Cuts Assay fees down to 5%” invites a costly building decision. The convoy raid penalty also affects the local exchange fee, so explain the reduced scope if the ordinary Exchange stays retired. The consignment comparison still uses a generally unavailable exchange as its baseline. Compare the reward to the Assay value of the goods instead and label the basis.

**Vale has lost a meaningful provocation.** The only call to [fuelSold](../../packages/core/src/demands.ts#L122) I found is selling Fuel through the general exchange. The remaining app order buys Fuel with Metal or Crystal. Convoy swaps accepting Fuel bypass that call. Either count completed commercial Fuel sales at eligible disputed ports, with the warning before confirmation, or update Vale’s demands and pact evidence. Avoid treating fuel moved between the player’s own planets as a sale.

## Proposal for Assay pickups

**Keep the trade choices distinct.** A visiting ship can make a limited immediate swap. A player can pay for a Collect flight or fly an Export for speed and control. A player without a spare fleet can post a smaller, slower pickup order. The Assay matches buyers and dispatches a ship. No general conversion of remote stock.

### The first order, from the player’s perspective

1. **Offer goods.** Select planet, resource, amount and either notes or a requested resource. Show the buyer, tariff, expected net, earliest possible exchange, expiry, free yard space and any political consequence. The price is an estimate until accepted. “Offer 4,000 Metal” is the action.
2. **Await a carrier.** The stock stays on that planet and is unavailable for orders or Lambda’s reserve. It is still physical stock, exposed to loss. “4,000 Metal set aside at First Light. No carrier has accepted. Cancel to use it again.” An expiry releases the stock without a fee.
3. **Accept a specific match.** Show the final price and the carrier’s route and times. Allow automatic acceptance only within the floor price and deadline the player set. “Fair Weight will collect 4,000 Metal here in 3 hours. It carries the 1,200 Fuel you requested. Confirm exchange.” These are illustrative figures, not balance settings.
4. **Transfer on arrival.** A carrier already bringing the requested resource can unload it at pickup. For a notes sale the Assay credits the account when its agent weighs and accepts the cargo. A two-leg order must instead show “Collected. Your Fuel is still aboard {ship}. Delivery due {when}.” Release outgoing space when cargo actually leaves. Never award ordinary goods from a ledger entry alone.
5. **Issue a receipt.** “Fair Weight collected 4,000 Metal at First Light and unloaded 1,200 Fuel. Both stock totals have been updated.” For notes, give the net deposit, fee and new available balance. If further delivery is due, keep it under Incoming and let the player track it.

**Start with a carrier bringing both sides of a swap.** It gives the player a meaningful wait, one visit and a clear point of settlement. Add a second leg only if contracts really require a return voyage. Use “booked” only once the ship, place and time exist.

### Give Shipyard space one physical meaning

The current [cargo limits](../../packages/core/src/cargoArea.ts#L6) use depot capacity D and yard space Y = 5,000 × Shipyard level **for each resource**. Automated receiving stops at D + Y. The existing extra half depot is overflow tolerance. Keep the 12-hour grace and production ceiling.

Proposed rule per resource, using the existing area as shared space.

- Staged offers occupy the yard. Stock above D already uses the yard. Reserve for incoming cargo as well. A unit already on the apron and selected for sale must be counted once.
- Let S be all physical stock including staged sale goods, P the staged quantity included in S, and I inbound cargo already promised. Space committed is **P + max(0, S − P + I − D)**. Accept staging or a new guaranteed delivery only while this stays ≤ Y. Available stock for spending is S − P, excluding any other commitments once. Production still stops at D. The trade area creates no second inventory.
- Show a breakdown per resource. “Shipyard 2 · 10,000 Metal spaces. 6,000 for sale. 2,000 for incoming loads above depot capacity. 2,000 free.” Display which order uses the room. Base the meter on the formula rather than summing overlapping quantities.
- **Worked check.** D = 10,000, Y = 10,000, S = 14,000 and I = 4,000. Staging 6,000 leaves 8,000 unstaged plus 4,000 inbound, of which 2,000 need the yard. Total yard use is 8,000. Staging 10,000 instead still fits, leaving 4,000 unstaged and 4,000 inbound inside the depot. A further 1,000 staged would fail. At Shipyard 0 there is no remote pickup capacity. A visiting convoy and the starting Courier remain useful.
- Existing stock above D + Y should be movable **out** to solve overflow. Allow an offer that does not worsen an existing overage, capped by Y. No promise of additional incoming room. Staging never resets losses or protects against raids. Keep the existing separate timers and show the expected loss before the ship arrives.
- Revise [inbound accounting](../../packages/core/src/cargoArea.ts#L47) to include accepted incoming purchases alongside Transport and Station. Reserve return space for known Collect and Deliver cargo. A manual overfill should warn that the order can overflow. Block disassembly of a required Shipyard level until commitments are cleared or cancelled.

### Who makes the journey?

Ordinary [convoys](../../packages/core/src/traders.ts#L454) arrive at one randomly chosen world about every 15 to 21 hours across the empire. With ten equally likely worlds, a given port would wait roughly 180 hours on average, even before matching cargo. A 48-hour guarantee could expire several times over. **Give accepted orders a specific voyage.** Existing convoys may fill offers if they are headed there and have room. Otherwise give a visible expiry and offer a dedicated pickup quote with a named ship, origin, capacity, fee and travel time. The Shipyard determines what can wait. The carrier determines how much leaves on one visit. A Trade Port can improve price or service frequency.

An Assay agent physically present can sign a receipt. To reconcile ship-carried messages with immediate account updates, make a terminal’s credit against pre-authorized funds available at handover. The player’s UI can show several agents’ actions as they happen. No story character should claim to have received a distant letter before a courier could bring it. For orders sent to a distant carrier, allow courier time before confirmation or have the next arriving captain review a locally posted offer. A signed guarantee might instead cover a finite emergency fuel cache already at that site. Show its balance, replenishment and cost. If none exists, require a real delivery and revise the deadline preview before removing the current shortcut.

### Keep the economy and story consistent

| Test | Required behaviour under this proposal |
| --- | --- |
| Founder is still sponsored | Route sales through approved buyers. Show Lambda’s price. A local pickup never silently breaks sponsorship or earns independent delivery credit. |
| Pickup competes with the next collection | Forecast the resulting shortfall before offering the ore. Use one reservation per unit. Permit cancellation until a binding match. |
| Posted trade expires, carrier delayed by war, claim occupied or Shipyard damaged | Inform the player which order changed. Return uncollected surviving stock to availability, or suspend with a new ETA and a cancellation option. No automatic payout. |
| Raid or overflow removes cargo before loading | Reduce or cancel the order and tell the player the shortfall. No payment for missing goods. Waiting should never function as a free warehouse. |
| Carrier accepts cargo then fails to deliver | Specify who bears risk at signing. Recommend the Assay honours accepted freight, replaces it or pays the agreed insured value once. A pirate attack cannot erase posted notes. |
| Emergency order without enough time | Show earliest receipt against latest launch, offer alternatives and warn before the player commits reserve money. No imaginary instant stock. |
| Repeated orders, pause, offline return, save reload | Resolve each transfer once, in chronological order. Recompute room, available stock, collection risk and fleet ETAs. No duplicated stock or credit. |
| Same world trades repeatedly | Include fees, deadlines, actual carrier capacity and a lower convenience payout. Do not let pickup bypass the export premium, break decision, import premium, Mara’s ticket or player freight achievements. |

### Kit’s three levels

| Level | First time a sale is offered | When the carrier is delayed |
| --- | --- | --- |
| Low | Show stock held, quote, timing and cancellation in the order. Kit stays quiet. | “The Assay ship will miss pickup. Your Metal is still here.” |
| Medium | “They pay when they collect. While we wait, the yard holds that Metal for them. We can’t use it for Lambda’s bill.” | “The carrier is late. Cancel the offer to free the Metal for Lambda’s pickup.” Only suggest cancellation when available and useful. |
| High | “Open Trade, choose Offer goods, then select what you want in return. Check the Shipyard space and Lambda’s next bill. Once a captain accepts, compare the price and pickup time before confirming.” | Show **View order**, **Cancel offer** if allowed, and a comparison of pickup, collection and earliest personal flight. Explain the consequence of each choice. |

For a current Export, Low always sees net proceeds, risk, ETA and the break warning. Medium adds “Your ship takes the ore to Registry. You get notes when the buyer signs. Fuel is a separate cost.” High offers a guided first load using the actual Courier, available surplus, buyer comparison, return time and receipt. Never preselect an action that breaks the charter.
