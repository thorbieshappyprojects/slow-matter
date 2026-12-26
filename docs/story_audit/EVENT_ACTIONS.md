# Can I do this when the message arrives?

This follow-up to the [communication review](COMMUNICATION_LINE_REVIEW.md) checks two moments. The first is when the game issues a notice. The second is when the player opens it, sometimes after hours of production, combat or travel. The evidence comes from reading the English messages alongside their triggers and command checks, plus targeted simulations and rendered screen tests.

## What the player can do

| Message | What to check on receipt | What happens if the situation changes |
| --- | --- | --- |
| Kit suggests a building, research or an Outpost Ship | Check the selected planet’s queue, fields and prerequisites. An unpaid order can wait for stock. | Kit can explain a blocked order. A queued step and a paid step are different states. |
| Kit suggests a survey, first sale or outpost | Check ships, cargo, fuel, destination and fleet availability. The first sale uses a Courier and a Lambda buyer. | The first sale suggestion waits. A missing probe or blocked flight gets an explanation. The nearest flight at full speed is a reference point. Other speeds or ports can work. |
| Kit explains Lambda’s bill | Check the pickup planet, notes, stores, inbound cargo and time left. | Live warnings use the current forecast. Once the player catches up, the original warning stays in the Inbox. |
| The Assay quotes a price or posts a consignment | Posting sets goods aside. The captain’s quote still needs approval. A consignment needs a separate delivery flight. | The Inbox opens a viable delivery plan or points to the requirements. Sending the load removes the duplicate prompt. A dated receipt preserves the original terms. |
| A distress beacon or a derelict appears | A feasible salvage flight is required for these two events. Marking a wreck and launching a Salvager are separate orders. | The plan can become impossible if the ship leaves, fuel runs short, the last slot fills or somebody strips the wreck. An ordinary report about debris can still arrive without a Salvager. |
| A leak, evacuation, local buyer, discounted cargo or audit demands a decision | Check the cost at the affected planet. Paid responses depend on stock at the time of the choice. | An unaffordable response is disabled. A free response remains. The Inbox marks the decision closed after resolution or expiry. |
| A fleet or site decision arrives | The order concerns that flight or unsettled site. | Arrival, recall, settlement or loss of the relevant port can close a choice before its stated deadline. |
| Scouts or an attacking fleet appear | Check Incoming in Fleet. Scouting, demands and launched fleets have different options. A final expedition and Lambda’s recovery fleet refuse payment. | Old stages drop out of live warnings. Only forces in place by the battle can defend the target. |
| Mara, a captain or a clerk supplies evidence | Read the dated record and follow the lead. A past request for a berth or coolant belongs to the people in the record. | Lot eighteen travels with a qualifying Registry export when there is room. Historical correspondence remains available. |
| The engineer requests a guarantee, a charter or a rescue | A guarantee needs the fee, reserve and a feasible fuel delivery. Founding a House also needs a Flagship. | The distress notice checks the ship, fuel and passage reserve again. The decision deadline is the last safe departure. At that point the Assay acts automatically. |

## Pickup indicator

The percentage on Metal or Crystal is the share of **new output** going to the pickup pad. It is independent of the percentage of the bill already covered. The tile’s hourly figure remains the spendable rate. A full depot can still supply the pad. Each label disappears when its own target is met. Tapping either ore tile gives access to the display preference for both. Hiding the labels leaves the Charter settings alone.

## Repeating the checks

The application cases are in `campaignScreens.test.tsx`, `outpostGuide.test.ts` and `playerReports.test.ts`. The simulation cases in `seamEvents.test.ts` cover response costs, defaults, lost prerequisites and real salvage flights. These tests cover representative states. They do not exhaust every port, route, speed and possible order of events.
