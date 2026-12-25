# Who gets you home?

## Editorial review of Slow Matter

**What a player can know today.** The signing screen says “Your freight shift on Earth has closed.” It never calls Earth your home. A player can remember the five briefing pages perfectly and still miss this connection. The test bench is on Earth, the claim is on First Light, and Orrel carries passengers “home”. Nobody joins those facts. The first page is also about how a drive works, which makes the player's reason for signing easy to overlook.

**The bigger gap is in the contract.** Lambda lends you equipment. You owe a royalty and loan payments. No current loan event entitles you to a trip. My earlier suggestions about booking, an unspecified Freighter range and Kit checking a clause were proposed dialogue. They implied facts the game never supplies. Discard those lines.

This is a review and a proposed script. The playable rules and text are unchanged. The [line review](COMMUNICATION_LINE_REVIEW.md) gives corrections for the current game. The [catalogue](COMMUNICATION_CATALOGUE.csv) includes every English key, the text reviewed and any linked finding. The [trade review](TRADE_AND_ASSAY_PICKUPS.md) tests the sale, shipment and settlement rules and proposes a Shipyard pickup service. The following story proposal needs a design decision before implementation.

## Where the player meets Earth

| Moment | What the player actually reads | What it establishes |
| --- | --- | --- |
| [Before Sign the charter](../../packages/app/src/screens/NewGame.tsx#L138) | [“Your freight shift on Earth has closed.”](../../packages/content/locales/en.json#L1310) | The founder worked on Earth. The job ended. The stated ambition is a Freighter. |
| [First briefing page](../../packages/content/locales/en.json#L1848) | “Earth. Foundry test bench.” | Earth manufactures slow iron. A replay starts here and omits the pre-signing text. |
| [Signing and chart](../../packages/content/locales/en.json#L1855) | The loan, the two percentages and Orrel carrying passengers home. | No destination, fare, eligibility, departure date or personal guarantee. |
| [First paying Freighter export](../../packages/content/locales/en.json#L1568) | “Your note home” | The founder writes to someone. The recipient and planet remain unnamed. |
| [Mara](../../packages/content/locales/en.json#L1749) | “Lambda offered eleven passages home if I signed the works over before he sailed.” | A particular bargain made under pressure. No evidence that it is a standard right. |
| [Engineer and Assay](../../packages/content/locales/en.json#L1640) | A later crew asks for passage. The player supplies an advance and a reserve. | The promise exists in the charter you issue. [Kit](../../packages/content/locales/en.json#L1951) leaves it unclear which charter Kit has just read. |

Use **Earth** for the founder’s home, **the charter world** or the current planet name for First Light, **Home** for the tab, and **origin**, **return flight** or the planet name for a fleet coming back. “Passage” needs an object. A cargo clearance through Orrel space buys no passenger seat.

## Proposed story, in the order the player needs it

### 1. Before you sign

> Earth is home. The freight depot has cut your shift. Lambda offers to take you to the Seam and lend you the equipment to work a proven claim. You’ll go alone.
>
> Once you repay the equipment loan, Lambda will pay for your passage back to Earth whenever you ask. You can stay and keep mining. As long as Lambda sponsors you, you still owe the royalty and must sell to its approved buyers.

Keep the exact principal, collection cadence, loan share, royalty, and default consequence next to **Sign the charter**. Repeat the personal term on the replayable signing page and the permanent Charter panel. You travel alone. Local workers, ship crews and the engineer’s party have their own arrangements. Kit is supplied with the equipment. A joint “we” is fine for Kit and the founder doing a job together.

**Proposed contract terms.** Repayment earns one return passage. Lambda must arrange and pay for it on request. No sailing is reserved. Breaking sponsorship before repayment forfeits that benefit. An earned passage survives a later break. Mara’s emergency bargain can be negotiated separately. These last conditions are recommendations, since the current code only records debt, sponsorship and receipts. If the trip has no playable action, decide whether it belongs in an epilogue before promising “whenever you ask”.

| State | Suggested text |
| --- | --- |
| Balance outstanding | “You still owe {balance} notes. Once you repay the loan, Lambda must pay for your passage to Earth.” |
| Last instalment credited | “Loan repaid. Lambda now owes you one passage to Earth. No sailing date has been set. The weekly royalty continues while Lambda sponsors you.” |
| Break before payoff, before confirmation | “You still owe {balance} notes. End sponsorship now and you give up your return passage. Lambda will stop collections and try to seize independent exports approaching Registry.” |
| Break after payoff | “You earned your passage when you repaid the loan. Lambda still owes you that trip. Its protection ends when you send this order.” |
| Only if a sailing is actually assigned | “Orrel has reserved a berth for you on the sailing from Registry to Earth on {date}.” |

The trigger for clearing the debt must include arrears payments. Preserve the earned right independently of later sponsorship. Deliver a receipt once and show the current status whenever the player opens Charter. Reuse the wording in the closing statement and Venn’s farewell. Never put a decision consequence exclusively in optional Kit dialogue.

### 2. First view of the Seam

> **Kit** · “The forty systems on this chart are close enough for our Courier. Beyond Registry there’s a gap our drive can’t cross. The Houses and the Assay run ships between the Seam and Earth. The Breakers are stuck out here with us.”

**Proposed physical rule.** Beyond Registry the next usable stop on the Earth route is farther away than ordinary drive rings can run before they must cool. A crossing ship can alternate between complete sets of rings while one set cools. Carrying extra fuel or assembling more ordinary ships cannot extend that limit. The limit concerns sustained operation. Hull weight alone would leave the Dreadnought unexplained. Keep this explanation in the drive glossary and research detail. Kit needs only the practical consequence.

| Who | Can independently cross? | What a player can infer |
| --- | --- | --- |
| Four established Houses | Yes | Each maintains long range ships on the Earth side. Orrel runs scheduled passenger and mail services. |
| Assay | Yes | Its own carriers can honour a funded guarantee even if one House withdraws. Neutrality and the limits of this service need to be explicit. The Assay requires payment or a funded guarantee. |
| Breakers | No | A tug can rescue people and get them to a port in the Seam. A crew must still obtain berths for Earth. Stripping ordinary drive rings does not provide a complete crossing drive. |
| Founder with ordinary ships | No | A Courier or Freighter can sell cargo at Registry. A long range carrier takes it onward. A player can control Registry without owning every ship that uses it. |
| Founder with a Flagship | Yes | The only hull the player can build with its own crossing drive. A founder can also pay a carrier before owning one. |

Registry is a freight terminal and clearance office. The physical crossing must be possible without Registry's permission, or a House that has lost Registry could never attack. Use the same rule for the player. A private crossing does not automatically grant the right to sell independently. A ship that crosses must have a way back.

### 3. First Freighter, first export and first Flagship

> **Kit, first Freighter** · “This Freighter can reach every system in the Seam. It can’t reach Earth. If we sell ore at Registry, the buyer puts it on a ship that can.”

> **Receipt at Registry** · “The buyer signed for your ore at Registry. The Assay credited your account. Your Freighter is returning to {origin}.”

> **Kit, Flagship completed** · “I plotted a course from Registry to Earth. This is the first ship we’ve built that can fly it. You can take yourself home.”

Use the last line only once a crossing is actually available. On a replacement Flagship, acknowledge restored capability. Keep the existing Independent Charter about legal trading rights. Founding a House currently requires [a funded guarantee and a crew’s signature](../../packages/core/src/founding.ts#L209). The Assay can provide the crossing under contract, so neither route needs a new Flagship requirement. An actual Flagship trip should occupy the ship and give a return time before dispatch.

### 4. Mara’s testimony

**Keep the tug, the eleven survivors, two injuries and the sale separate.** A scheduled cargo pickup failed. A local tug took them aboard. They needed somewhere to go by morning. Lambda could pay for onward travel. The player's personal entitlement covers one person. Never turn eleven into the player's crew count.

> **Mara** · “The tug got all eleven of us off the moon. Two were in his infirmary. He could keep us until morning. Lambda offered to pay for eleven passages to Earth if I signed over the works. I signed.”

> **Kit, after the meeting** · “The tug got them off the moon. Lambda paid for the trip to Earth. I checked your charter. It covers one person. You.”

If Kit mentions eligibility, append the actual status from the charter table above. No dangling investigation. If the player broke early, the last two sentences must instead say “Your charter would have covered your fare. You ended it before you repaid the loan.” If the new rule is declined, omit the personal comparison entirely.

**One causal gap remains.** A founder with working colonies could house the crew elsewhere, sell assets or pay a fare. The crossing rule explains reliance on carriers. It does not explain surrendering a productive business. The record establishes neither the extent of Mara’s holdings nor their loss. A possible new piece of evidence is a settlement statement showing the crew’s last habitable site closed after the storm, cash available, the cost of eleven berths and a buyer who would pay only on delivery. Her ore remained unpaid. Give Mara a concrete reason the two injured people could not wait. If those facts are adopted, show the figures before Kit draws a conclusion. Test them against what the player can earn in the four days from storm to rescue. Do not invent a lost empire in Kit’s voice.

### 5. The engineer takes your old role

> **Engineer** · “We have a claim and a survey. We need someone to finance our drill and our ship. We’ll pay you a weekly royalty. If the shaft runs dry, will you pay for all of us to get back to Earth?”

> **Before Send the charter** · “You advance 50,000 notes for the drill and ship. The Assay takes a 1,000 note fee and holds 20,000 notes to pay for the crew’s return to Earth if the mine fails. If they sign, the Assay will register your House. The crew will pay you 2,500 notes a week.”

> **Kit, after acceptance** · “The engineer signed. She’s starting a mine the way you did. Lambda financed your first ship and drill. You’ve just financed hers. The Assay has registered House {house}. Her crew pays you the royalty now. If the mine fails, you owe every one of them a way back to Earth.”

> **First royalty receipt** · “The engineer’s crew paid House {house} its first weekly royalty. The Assay still holds the money for their return.”

These values come from [notes.json](../../packages/content/data/notes.json#L25). Format them from content. The new House is registered on acceptance, currently 24 game hours after the offer, and the first royalty follows seven days later. The fuel guarantee, charter advance, return reserve and weekly royalty are four different transactions. The recurring fuel service implied by the first request does not exist.

## Where the last offensive comes from

[The war check](../../packages/core/src/demands.ts#L251) handles a rival with no remaining colonies, no occupying garrison and no takeover in progress. At a House check it selects a vulnerable former possession. [The force](../../packages/core/src/houses.ts#L255) draws on a one-time reserve. There is no departure port or Earth transit. The [composition](../../packages/content/data/houses.json#L152) is ordinary warships plus Garrison Ships. The game already distinguishes a successful return from exile. Lambda’s debt recovery and its actions after a broken charter are separate cases.

**Recommendation for discussion.** Give the established Houses a deep space carrier that the player cannot build. Keep the Flagship unique to the founder’s industrial achievement. One large carrier bringing an invasion force through the gap explains where the ordinary warships came from. A single enemy warship flying alone would still need a means of bringing its garrison.

| Option | How it gets there | Effect on the existing battle |
| --- | --- | --- |
| Several House Flagships | Each carries a contingent or extends its field around it. Explicitly scope the one Flagship limit to the player. | Recognizable hulls. One current Flagship costs 3.45 million in weighted resources. Two cost 6.9 million before escorts. That already exceeds the 2.4 million minimum attack budget. |
| House deep space carrier | The carrier brings warships and landing craft from Earth, launches them outside Registry and withdraws. | Preserves current combat strength. Show the carrier in the arrival report and explain why it is absent from the battle. |
| Armed deep space carrier | Same crossing, but the ship stays to fight. | A distinctive final opponent. Budget its weapons and durability inside the attack and reduce escorts accordingly. Show it in scans, forecasts, combat and wreckage. Test the smallest assault first. |

The [rule](../GAME_DESIGN.md#L623) sets a base force value of three times House strength with a floor of 2.4 million. The [Flagship cost](../../packages/content/data/ships.json#L351) uses [weights](../../packages/content/data/economy.json) of 1, 1.5 and 3. These compare construction values, not battle odds. Prefer the armed version if the design goal is a visible final enemy. The transport version is the smallest coherent change.

**Timing matters.** A Chair on Earth cannot hear of a defeat and dispatch reinforcements within one local check. Establish an expedition already under way under standing orders while the House is losing ground. The House check detects the landing force. The warning measures time from detection to battle. A surviving House spends this reserve once. Explain why Earth declines another expedition.

> **Before the last port falls** · “An Assay courier passed a military carrier on the Earth route. It belonged to {house}. Its orders allow the captain to land troops if the House loses its last port.”

> **At detection** · “A carrier from Earth has launched a landing force for {planet}. It arrives in {time}. {house} needs that port to resume operations in the Seam. Reinforce the planet. They won’t take payment.”

> **If the House wins** · “{house} has retaken {planet}. The survivors have established a garrison. The war continues.”

> **If the attack fails or draws** · “{house} failed to take {planet}. Its Chair has withdrawn from the Seam. The war is over. Its patrols have stopped and it offers no new licences or military agreements.”

Use “withdrew from the Seam” instead of implying a House headquartered on Earth ceased to exist. Keep the final warning available at every Kit level. Branch the text if no carrier is adopted, if it fights, or if it is destroyed. No story change here settles an open design question.
