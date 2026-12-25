# What the player can infer from the words

Reviewed all 2,013 entries in the English in-game catalogue. The 82 grouped findings below reference 384 entries, including context and messages that need to agree. They are editorial recommendations. A referenced line is not necessarily a defect. The [full index](COMMUNICATION_CATALOGUE.csv) includes short labels and entries that may be dormant. This was a source review with targeted simulation checks, not a claim that every string appeared in a live playthrough.

Read [Earth and the charter](EARTH_AND_THE_CHARTER.md) for the proposed crossing rules, Mara and the last offensive. Read [Trade and Assay pickups](TRADE_AND_ASSAY_PICKUPS.md) for worked gameplay tests, prices and a pickup proposal. No proposed entitlement, route, order or hull is currently promised by this review as a playable feature.

## Five edits I would make first

1. **Tell the founder what they signed.** Earth, the single founder, the equipment advance and continuing royalty belong on the signing screen. If a return fare is adopted, say exactly how it is earned and what happens at a break.
2. **Tell the player what happens when they press Launch.** An independent dispatch ends sponsorship before a sale. Net proceeds depend on the route. Delivery, receipt and return can be three separate events.
3. **Give every material transfer a location and a clock.** The player should be able to point to a store, ship, terminal, pad or account at every step.
4. **Ensure Kit answers every question Kit raises.** A statement of intent needs a reachable follow-up. If a branch skips the answer, state the known facts now. Keep the distinction between an observation, an inference and a forecast.
5. **Make the final reversal explicit.** The engineer receives the charter. The founder becomes the sponsor. The Assay registers the new House. The reserve secures the crew’s fare if its mine fails.

## Verb choices

| Say | When the player can rely on it |
| --- | --- |
| Offer, request | Terms proposed. Nobody has accepted or moved stock. |
| Promise, guarantee | A responsible party owes a defined outcome under stated conditions. Say what happens on default. |
| Set aside, reserve | A specific balance or amount is unavailable to spend. Identify whose stock or account. |
| Book a berth | A carrier has accepted a passenger or cargo on a particular sailing. Give the sailing or date. |
| Pack, load, collect | Cargo moves to a pad, aboard a ship, or into the visiting carrier’s custody respectively. State where it is. |
| Launch, arrive, unload | An order has left, reached its target, or placed goods into stock. The first event cannot certify the other two. |
| Credit, release, refund | Money adds to an account, becomes available from a reserve, or is returned after a charge. State the amount and timing. |
| Seize, occupy, surrender | An attacker takes cargo, holds territory, or an owner signs over rights voluntarily under pressure. Say who did what. |
| Register, sponsor, sign | The Assay records rights. A sponsor supplies financing and undertakes obligations. The parties accept terms. |

## Reading the findings

**Rule** means a player could act on the wrong interpretation. **State** means the wording depends on what actually happened. **Story** means a fact is missing, unearned or proposed. **Copy** means the existing thought can be clearer. Quoted wording is a draft. New placeholders, conditional paragraphs and new messages require the corresponding data and trigger. No text was put into the running game.

The in-game [admin change log](../../packages/app/src/screens/Changes.tsx) also renders [historical release notes](../CHANGELOG.md). Mark those as historical. The top entries still describe two endings, resource payment for exports, pads on each world and two Houses in an older wave. They should never act as current instructions. The ordinary game catalogue is the scope of the index. It excludes historical patch text, website copy, store listings and platform dialogs.

## Evidence checked alongside the text

[Opening](../../packages/app/src/components/Intro.tsx) · [conditional correspondence](../../packages/core/src/campaign.ts) · [investigation](../../packages/core/src/leads.ts) · [collection](../../packages/core/src/collection.ts) · [receipts](../../packages/app/src/components/reportText.ts) · [signals](../../packages/app/src/components/dispatch.ts) · [notifications](../../packages/app/src/game/notifications.ts) · [mission eligibility](../../packages/core/src/fleets.ts) · [decisions](../../packages/core/src/seamEvents.ts) · [settlement bonuses](../../packages/core/src/colonies.ts) · [pacts](../../packages/core/src/pacts.ts) · [threats](../../packages/core/src/houses.ts) · [House registration](../../packages/core/src/founding.ts) · [achievements](../../packages/core/src/records.ts)


## Signing, orientation and the founder

**1 · Rule**\
[`newGame.charter`](../../packages/content/locales/en.json#L1310)

“Your freight shift on Earth has closed” establishes employment. Use “Earth is your home. When the depot cut your shift, you applied for a mining charter in the Seam.” State the advance, the Courier, who buys the output, and that royalty continues after payoff. No return entitlement exists in the current rules.

**2 · Rule**\
[`intro.sign.log3`](../../packages/content/locales/en.json#L1853) · [`intro.sign.body`](../../packages/content/locales/en.json#L1855)

Separate estimates from obligations. “Lambda lends you equipment worth {loan} notes. Every {days} days you owe {royalty}% of the value of the Metal and Crystal you mined, plus {share}% towards the loan until it’s repaid. The royalty continues.” Show the discounted ore credit before signing.

**3 · Story**\
[`intro.matter.log1`](../../packages/content/locales/en.json#L1848) · [`intro.matter.body`](../../packages/content/locales/en.json#L1850) · [`intro.chart.body`](../../packages/content/locales/en.json#L1862)

On replay say “You came here from Earth.” The chart should say “Orrel carries passengers and mail between Registry and Earth.” An explicit physical limit on ships is a proposed rule.

**4 · Rule**\
[`intro.chart.log1`](../../packages/content/locales/en.json#L1860) · [`term.recognizedSystem.text`](../../packages/content/locales/en.json#L1375) · [`term.disputedSystem.text`](../../packages/content/locales/en.json#L1377)

“Recognized” concerns rival claims. “Rival Houses recognize Lambda’s claim here. Breakers can still raid you.” Keep the loss of sponsorship visible on the map.

**5 · Copy**\
[`intro.begin.build`](../../packages/content/locales/en.json#L1866) · [`intro.begin.reach`](../../packages/content/locales/en.json#L1868) · [`intro.begin`](../../packages/content/locales/en.json#L1870)

Use “Begin work” once the user already pressed Sign the charter. Tutorial orders should name the actual Home and Planet controls. Do not imply the signature happens again.

**6 · Copy**\
[`letter.lambda.packingSlip`](../../packages/content/locales/en.json#L1871) · [`letter.assay.twoSignatures`](../../packages/content/locales/en.json#L1874)

Good evidence of who issued the equipment. Add “The equipment account records the loan. The Assay keeps the signed charter.” Only promise access to a document if available.

**7 · State**\
[`letter.orrel.mailbag`](../../packages/content/locales/en.json#L1872) · [`letter.lambda.captainsCopy`](../../packages/content/locales/en.json#L1881) · [`letter.lambda.captainFirstPickup`](../../packages/content/locales/en.json#L1562) · [`letter.lambda.collectorOrders`](../../packages/content/locales/en.json#L1888)

The mailbag story works. Avoid “I have eaten at your table”, delivered drill heads and shared receipts unless a visit actually happened. Paying the first bill entirely in notes is possible. Venn can say “I signed your collection receipt.” Check that it exists.

**8 · Copy**\
[`seam.exit`](../../packages/content/locales/en.json#L1243) · [`territory.exit`](../../packages/content/locales/en.json#L1436) · [`report.routeEnded.originLost`](../../packages/content/locales/en.json#L1074) · [`mission.export.description`](../../packages/content/locales/en.json#L1490) · [`letter.from.founder`](../../packages/content/locales/en.json#L1568) · [`letter.founder.firstRun`](../../packages/content/locales/en.json#L1569)

Use “Exit at Registry”, “charter world”, “return to the launch planet” and “Your letter to Earth” respectively. Home in navigation is a screen. A player can rename First Light.

**9 · Rule**\
[`term.assay.text`](../../packages/content/locales/en.json#L1303) · [`term.charter.text`](../../packages/content/locales/en.json#L1365) · [`term.assayNotes.text`](../../packages/content/locales/en.json#L1384)

“The Assay registers claims, certifies cargo and keeps accounts in notes. It holds reserves for guarantees.” Explain available versus reserved notes. Keep the sender of a commercial offer distinct from the office recording it.

**10 · Story**\
[`unit.flagship.description`](../../packages/content/locales/en.json#L326) · [`research.keelCutting.description`](../../packages/content/locales/en.json#L1317) · [`term.transitDrive.text`](../../packages/content/locales/en.json#L1357)

Current Flagship description covers command and the one per empire limit. Only add “The only ship you can build that can cross to Earth” after adopting a crossing rule. Research grade and travel speed alone do not imply range.


## Collection and debt

**11 · Rule**\
[`aim.how.firstCollection`](../../packages/content/locales/en.json#L2) · [`aim.how.collectionShort`](../../packages/content/locales/en.json#L5) · [`aim.how.collectionReady`](../../packages/content/locales/en.json#L7) · [`letter.kit.firstCollection`](../../packages/content/locales/en.json#L10) · [`intro.begin.collect`](../../packages/content/locales/en.json#L1867) · [`reserve.portHint`](../../packages/content/locales/en.json#L2008)

One pickup planet serves all worlds. Tell the player to bring the missing Metal and Crystal there. “Auto sets aside local production. After billing, use Load from stock to put delivered ore on the pad.” Avoid “bring the ore for all your worlds” if notes cover part or all.

**12 · Rule**\
[`charter.escrow`](../../packages/content/locales/en.json#L18) · [`charter.payFromNotes`](../../packages/content/locales/en.json#L1439) · [`report.collectionManifest.prices`](../../packages/content/locales/en.json#L1456) · [`report.collectionManifest`](../../packages/content/locales/en.json#L1457) · [`reserve.expected`](../../packages/content/locales/en.json#L1915) · [`reserve.paid`](../../packages/content/locales/en.json#L1916)

“Set aside from your account” at manifest. “Credited” at pickup. The manifest can be unwound by a break. Use the actual pickup planet and one pad for new games. Retain plural wording for legacy manifests with several sites.

**13 · Rule**\
[`report.collectionReceipt`](../../packages/content/locales/en.json#L1458) · [`term.loan.text`](../../packages/content/locales/en.json#L1369) · [`term.collection.text`](../../packages/content/locales/en.json#L1373) · [`charter.standing.suspended`](../../packages/content/locales/en.json#L1443) · [`letter.clerk.repaymentPlan`](../../packages/content/locales/en.json#L1460) · [`letter.clerk.shortPayment`](../../packages/content/locales/en.json#L2009)

“This shortfall is due at the next pickup. Two consecutive short payments suspend pad protection. Use Pay arrears to settle overdue amounts.” The clerk’s request for a repayment plan implies negotiation. Name the available payment controls. Separate carried amounts from arrears.

**14 · State**\
[`charter.standing.good`](../../packages/content/locales/en.json#L1442) · [`reserve.penalty`](../../packages/content/locales/en.json#L1930) · [`reserve.confirmHint`](../../packages/content/locales/en.json#L1935) · [`dispatch.collectionDefault.body`](../../packages/content/locales/en.json#L1941) · [`letter.kit.collectionDefault`](../../packages/content/locales/en.json#L1948)

Distinguish a guarded pad from protection against losing the charter. “Below half, Lambda sends a fleet to seize the charter world. Exactly half avoids that attack. The shortfall remains due.” Before refusal show what is released and how to reverse it. Replace “Bring our ships home” with “Station defenders at {planet} before arrival.”

**15 · Copy**\
[`reserve.how`](../../packages/content/locales/en.json#L1923) · [`reserve.after`](../../packages/content/locales/en.json#L1924) · [`reserve.kitStock`](../../packages/content/locales/en.json#L1926) · [`reserve.kitLate`](../../packages/content/locales/en.json#L1927) · [`reserve.fillHint`](../../packages/content/locales/en.json#L1929) · [`letter.kit.collectionLastCall`](../../packages/content/locales/en.json#L1945) · [`letter.kit.collectionStock`](../../packages/content/locales/en.json#L1946) · [`letter.kit.collectionLate`](../../packages/content/locales/en.json#L1947)

“Set aside” means unavailable for spending. “Pack” means move to the pad. “Load from stock” is a player action. “Use stock and save 100%” uses available ore toward this bill. State what remains short afterwards. Replace “every shift left” with the time and predicted deficit.

**16 · State**\
[`letter.clerk.closingStatement`](../../packages/content/locales/en.json#L1539) · [`letter.lambda.captainLast`](../../packages/content/locales/en.json#L1558) · [`letter.lambda.captainLastOwed`](../../packages/content/locales/en.json#L1566) · [`letter.lambda.captainLastNoPickup`](../../packages/content/locales/en.json#L1567)

“Collections have stopped. The loan balance on record is {figure} notes.” A closing statement alone never clears debt. Match Venn’s farewell to her actual pickup history and balance. Present any future right to travel separately.


## Infrastructure, queue and ship advice

**17 · Copy**\
[`letter.kit.emergencyPower`](../../packages/content/locales/en.json#L11) · [`building.fusionPlant.description`](../../packages/content/locales/en.json#L69) · [`building.accumulator.description`](../../packages/content/locales/en.json#L71) · [`energy.workShortage`](../../packages/content/locales/en.json#L798) · [`overview.energyShortageLoss`](../../packages/content/locales/en.json#L805) · [`dashboard.shortageExplain`](../../packages/content/locales/en.json#L819)

A Fusion Plant needs fuel. An Accumulator supplies a shortfall only while charge and output suffice. Say “On this planet, low power slows mining, refining, shipbuilding and research.” Avoid implying all worlds share one power supply.

**18 · Rule**\
[`building.metalDepot.description`](../../packages/content/locales/en.json#L73) · [`building.crystalDepot.description`](../../packages/content/locales/en.json#L75) · [`building.fuelTank.description`](../../packages/content/locales/en.json#L77) · [`cargoArea.explain`](../../packages/content/locales/en.json#L86) · [`cargoArea.rules`](../../packages/content/locales/en.json#L87) · [`cargoArea.tile`](../../packages/content/locales/en.json#L92) · [`dashboard.planetFull`](../../packages/content/locales/en.json#L1120) · [`attention.storageFull`](../../packages/content/locales/en.json#L1217)

“Production stops when this resource’s store fills. Deliveries can still arrive.” Label route receiving limit, safe storage and loss time separately. “Production is wasted” implies continuing production. Show loss amounts for the affected resource only.

**19 · Copy**\
[`building.anchorStation.description`](../../packages/content/locales/en.json#L102) · [`error.fieldsInUse`](../../packages/content/locales/en.json#L121)

Use the actual building name Groundworks in the fields error. Explain that only the starting Operations Centre provides the collection reserve. A new one on each planet does not create a pickup network.

**20 · Rule**\
[`planet.affordableIn`](../../packages/content/locales/en.json#L202) · [`planet.exceedsStorage`](../../packages/content/locales/en.json#L203) · [`planet.notProduced`](../../packages/content/locales/en.json#L204) · [`queue.payFirstHint`](../../packages/content/locales/en.json#L223) · [`payLine.body`](../../packages/content/locales/en.json#L857) · [`waiting.hint`](../../packages/content/locales/en.json#L896) · [`queue.passedOver`](../../packages/content/locales/en.json#L925)

“Paid”, “started” and “finished” are different events. Pay first changes funding priority. It need not start construction. Avoid promising that a depot upgrade is the only way to fund an oversized item when incoming stock can exceed storage.

**21 · Rule**\
[`planet.holding.body`](../../packages/content/locales/en.json#L180) · [`planet.holding.full`](../../packages/content/locales/en.json#L183) · [`error.colonyLimitReached`](../../packages/content/locales/en.json#L568) · [`error.holdingNoBuild`](../../packages/content/locales/en.json#L569) · [`aim.secondOutpost`](../../packages/content/locales/en.json#L1544)

Use “Control a second world” for the current goal. The code counts owned planet records, including annexes. Outpost Logistics adds a place. Developing an annex uses one. A captured annex cannot build until developed.

**22 · Copy**\
[`settings.clockRate.body`](../../packages/content/locales/en.json#L240) · [`newGame.speedNote`](../../packages/content/locales/en.json#L268) · [`admin.currentSpeedHint`](../../packages/content/locales/en.json#L872)

Call the administrator override “Test clock”. It accelerates the entire local clock. The New Game speed is a separate setting. Avoid telling players their device clock is wrong.

**23 · Copy**\
[`research.logistics.description`](../../packages/content/locales/en.json#L279) · [`fleet.slotsFullUntil`](../../packages/content/locales/en.json#L476) · [`fleet.slotsHeldByRoutes`](../../packages/content/locales/en.json#L1042) · [`fleet.route.auto`](../../packages/content/locales/en.json#L2004) · [`fleet.route.autoAt`](../../packages/content/locales/en.json#L2005)

“End a route, or reach Standing Orders 6 to free all route slots.” Earlier levels add a slot. An ending route can still be in flight.

**24 · Copy**\
[`unit.colonyShip.description`](../../packages/content/locales/en.json#L296) · [`unit.siegeShip.description`](../../packages/content/locales/en.json#L320) · [`unit.dreadnought.description`](../../packages/content/locales/en.json#L323) · [`verdict.narrow`](../../packages/content/locales/en.json#L540)

An Outpost Ship is dismantled after successful settlement. Siege Ships are designed for fixed targets. Replace guaranteed losses, immunity and an invented next-round outcome with a matchup tendency or measured loss margin.

**25 · State**\
[`games.full`](../../packages/content/locales/en.json#L263) · [`app.renderError`](../../packages/content/locales/en.json#L555) · [`scores.publish.body`](../../packages/content/locales/en.json#L1698) · [`scores.publish.sent`](../../packages/content/locales/en.json#L1705) · [`scores.publish.notSent`](../../packages/content/locales/en.json#L1706) · [`saveExport.saved`](../../packages/content/locales/en.json#L1984) · [`saveExport.download`](../../packages/content/locales/en.json#L1985)

Offer import only if available on this build. A rendering error cannot certify save integrity. Distinguish “Save confirmed”, “Download requested” and “Score submitted”. Promise publication or retry timing only when verified. Retain the existing explicit opt-in disclosure.


## Freight, trading and the earnings statement

**26 · Rule**\
[`building.tradePort.description`](../../packages/content/locales/en.json#L106) · [`trade.feeRaised`](../../packages/content/locales/en.json#L630) · [`trade.raidWarning`](../../packages/content/locales/en.json#L659)

“Reduces the local exchange fee down to 5%. Adds convoy offers at levels 3, 6 and 9.” Raiding doubles the exchange fee even on defeat. It does not double every Assay fee. Name the suspended service and duration.

**27 · Rule**\
[`mission.transport.description`](../../packages/content/locales/en.json#L393) · [`mission.station.description`](../../packages/content/locales/en.json#L395) · [`mission.deliver.description`](../../packages/content/locales/en.json#L564) · [`mission.export.description`](../../packages/content/locales/en.json#L1490)

Transport unloads at your other world and returns. Station leaves the ships there. Deliver fulfils a consignment or guarantee. Export sells ore at Registry. Use those four verbs consistently in guides and reports.

**28 · Copy**\
[`report.warWreck`](../../packages/content/locales/en.json#L411) · [`trade.offer.wreckChartText`](../../packages/content/locales/en.json#L649) · [`event.derelictShip.body`](../../packages/content/locales/en.json#L1822)

“The chart marks a wreck field. Send Salvagers to recover the materials.” A survey reveals debris. It never brings cargo into stores. State where a chart purchase is paid from.

**29 · Rule**\
[`mission.deliver.description`](../../packages/content/locales/en.json#L564) · [`report.contractFulfilled`](../../packages/content/locales/en.json#L672) · [`report.contractMissed`](../../packages/content/locales/en.json#L673) · [`trade.wholeOnly`](../../packages/content/locales/en.json#L1186) · [`error.contractTooLate`](../../packages/content/locales/en.json#L45)

“Deliver one complete load before the deadline. Notes go to your account on delivery. A resource reward returns with the fleet.” A failed delivery may be late, already filled or unmatched. Say “Delivery failed. Your cargo is returning.” Do not always blame a missing agent.

**30 · Rule**\
[`mission.collect.description`](../../packages/content/locales/en.json#L591) · [`trade.imports.body`](../../packages/content/locales/en.json#L593) · [`trade.quench.body`](../../packages/content/locales/en.json#L600) · [`trade.quench.closed`](../../packages/content/locales/en.json#L601) · [`report.collected`](../../packages/content/locales/en.json#L607)

Purchase reserves goods at Registry or ships at Forge. Collect brings them back. “Collected” means aboard. “Available on {planet}” waits for return. Display what remains at Registry. Distinguish a closed Quench market from insufficient research.

**31 · Rule**\
[`trade.exports.body`](../../packages/content/locales/en.json#L617) · [`trade.exports.bodyBroken`](../../packages/content/locales/en.json#L618) · [`trade.exports.sample`](../../packages/content/locales/en.json#L623) · [`trade.exports.risk`](../../packages/content/locales/en.json#L624) · [`trade.exports.riskBroken`](../../packages/content/locales/en.json#L625) · [`export.terms.lambda`](../../packages/content/locales/en.json#L1520) · [`export.terms.independent`](../../packages/content/locales/en.json#L1521)

“Sample proceeds after the Assay fee, before passage and pact charges.” Use a route-specific warning on Fleet. A local export within system 1 can avoid both patrols. An independent buyer offers a higher gross price. A higher net return is conditional.

**32 · Rule**\
[`export.net`](../../packages/content/locales/en.json#L23) · [`export.room`](../../packages/content/locales/en.json#L22) · [`export.quote`](../../packages/content/locales/en.json#L24) · [`export.settled`](../../packages/content/locales/en.json#L16) · [`export.revised`](../../packages/content/locales/en.json#L17) · [`report.exportSold.lambda`](../../packages/content/locales/en.json#L1536) · [`report.exportSold.independent`](../../packages/content/locales/en.json#L1537) · [`report.exportSold.lot`](../../packages/content/locales/en.json#L1538)

“Estimated net notes if delivered” before launch. Show passage already paid separately from the later account credit. Report actual sale, deductions, freight fee and net for the run. Show fuel in units outside the notes total. Lost escorts can reduce cargo capacity.

**33 · Rule**\
[`export.qualifies`](../../packages/content/locales/en.json#L19) · [`term.independentCharter.text`](../../packages/content/locales/en.json#L1382) · [`aim.seats`](../../packages/content/locales/en.json#L1547) · [`aim.shipment`](../../packages/content/locales/en.json#L1548) · [`aim.how.seats`](../../packages/content/locales/en.json#L1550) · [`aim.how.shipment`](../../packages/content/locales/en.json#L1551) · [`letter.kit.seats`](../../packages/content/locales/en.json#L1668) · [`letter.assay.shipment`](../../packages/content/locales/en.json#L1669)

“Control Registry and own Forge or have an active Quench treaty both when you launch and when the buyer accepts an independent export.” A local Registry sale can count. Continuous control between those checks is not tested.

**34 · Copy**\
[`export.risk`](../../packages/content/locales/en.json#L1522) · [`export.risk.broken`](../../packages/content/locales/en.json#L1523) · [`export.passage`](../../packages/content/locales/en.json#L1524) · [`notes.receipt.passage`](../../packages/content/locales/en.json#L1506) · [`letter.orrel.pact.evidence.passagePaid`](../../packages/content/locales/en.json#L1607) · [`achievement.passagePaid.text`](../../packages/content/locales/en.json#L1721) · [`letter.orrel.passageBook`](../../packages/content/locales/en.json#L1882)

Use “Orrel transit fee” on bills and “Pay for safe passage through Orrel space” in orders. One payment covers one cargo. Earth tickets and the Assay return reserve are separate.

**35 · Rule**\
[`export.carryLot`](../../packages/content/locales/en.json#L1525) · [`letter.log.mara.scales`](../../packages/content/locales/en.json#L1745) · [`letter.kit.mara.lot`](../../packages/content/locales/en.json#L1750) · [`lead.mara.lot`](../../packages/content/locales/en.json#L1768)

“Leave 18,000 cargo space for Mara’s Metal and load some ore of your own. Her crew gets the sale proceeds. You earn {fee} notes for carrying it.” Link to Export after the meeting. Kit’s receipt should confirm both payees once.

**36 · Rule**\
[`export.impound`](../../packages/content/locales/en.json#L1526) · [`export.attackLambda`](../../packages/content/locales/en.json#L1527) · [`error.wouldBreakCharter`](../../packages/content/locales/en.json#L1533) · [`aim.tender`](../../packages/content/locales/en.json#L1546) · [`aim.how.tender`](../../packages/content/locales/en.json#L1549) · [`letter.assay.tender`](../../packages/content/locales/en.json#L1667) · [`letter.kit.guideExport`](../../packages/content/locales/en.json#L2001) · [`letter.kit.guideExportFree`](../../packages/content/locales/en.json#L2012) · [`letter.kit.guideCharterHouse`](../../packages/content/locales/en.json#L2013)

Use “Launching this order ends Lambda’s sponsorship.” Selling or winning the fight happens later. At the confirmation show what stops immediately, the unpaid balance and which cargo risks impound. Post-break advice must omit the choice of a Lambda buyer.

**37 · Copy**\
[`notes.noReceipts`](../../packages/content/locales/en.json#L1501) · [`notes.body`](../../packages/content/locales/en.json#L1502) · [`licence.offer`](../../packages/content/locales/en.json#L1511)

An empty account history can gain receipts from contracts and spending. “No transactions yet.” Notes pay the bill first only if enabled. A licence halves the specified research time once the designs arrive, not all later levels.

**38 · Rule**\
[`trade.offer.swapText`](../../packages/content/locales/en.json#L651) · [`trade.offer.batchText`](../../packages/content/locales/en.json#L653) · [`trade.offer.mercenariesText`](../../packages/content/locales/en.json#L655) · [`trade.noConvoy`](../../packages/content/locales/en.json#L643) · [`trade.convoyAt`](../../packages/content/locales/en.json#L645) · [`report.convoyArrived`](../../packages/content/locales/en.json#L669)

Name the convoy planet even on a different selected world. “Swap now at {planet}” with the actual amounts. “Hire for {hours} hours” for temporary guards. State that the next visit may be elsewhere.

**39 · Rule**\
[`trade.pays`](../../packages/content/locales/en.json#L1185) · [`founding.swap`](../../packages/content/locales/en.json#L36) · [`trade.guaranteeFuel`](../../packages/content/locales/en.json#L2006)

The old exchange comparison implies a generally available alternative. Label it a reference rate. A fuel review must say how much comes from which local supplier, for how much and when. Review does not execute the swap.

**40 · State**\
[`fleet.routes.none`](../../packages/content/locales/en.json#L1047) · [`fleet.route.explain`](../../packages/content/locales/en.json#L1049) · [`fleet.route.nextTrip`](../../packages/content/locales/en.json#L1057) · [`fleet.route.docked`](../../packages/content/locales/en.json#L1065) · [`report.routeEnded.ended`](../../packages/content/locales/en.json#L1072) · [`report.routeEnded.destinationLost`](../../packages/content/locales/en.json#L1073) · [`report.routeEnded.originLost`](../../packages/content/locales/en.json#L1074) · [`fleet.route.alreadyHome`](../../packages/content/locales/en.json#L2002) · [`fleet.route.homeAt`](../../packages/content/locales/en.json#L2003)

Call routes shuttles between owned planets. Distinguish waiting for cargo, fuel or room from an active flight. Show the real return destination if the origin falls. Say “returned” only once the ship is stationed.

**41 · Rule**\
[`aim.ownFreighter`](../../packages/content/locales/en.json#L1545) · [`letter.lambda.buyers`](../../packages/content/locales/en.json#L1665) · [`letter.kit.homeMarket`](../../packages/content/locales/en.json#L1666) · [`achievement.ownBottom.text`](../../packages/content/locales/en.json#L1717)

“Take cargo to another world with Transport or Station, or sell ore with Export. Include a Freighter.” Credit arrives on delivery. Couriers can earn notes earlier. A scheduled route or Deliver mission does not earn this milestone.

**42 · Story**\
[`letter.assay.ownRegistration`](../../packages/content/locales/en.json#L1554) · [`letter.orrel.carrierDesk`](../../packages/content/locales/en.json#L1555) · [`letter.assay.openMarketIndependent`](../../packages/content/locales/en.json#L1560) · [`letter.assay.openMarket`](../../packages/content/locales/en.json#L1879)

A registered independent carrier can deliver to Registry. It does not follow that this founder can fly passengers to Earth. “Another carrier gives miners another way to get ore to Registry.” Reserve claims about Earth travel for established service.

**43 · Copy**\
[`letter.assay.lambda.seal`](../../packages/content/locales/en.json#L1572) · [`letter.assay.lambda.standard`](../../packages/content/locales/en.json#L1573) · [`trade.exports.standard`](../../packages/content/locales/en.json#L619)

Identify which payment changed. “Lambda’s delay demand is halved.” Standard’s file compares Lambda’s resale price with the producer quote. It never increases the player’s own payout.

**44 · Rule**\
[`letter.quench.pact.pact`](../../packages/content/locales/en.json#L1577) · [`letter.quench.pact.accepted.pact`](../../packages/content/locales/en.json#L1580) · [`letter.quench.pact.fulfilled`](../../packages/content/locales/en.json#L1583) · [`pacts.terms.quench`](../../packages/content/locales/en.json#L1623) · [`export.pacts.treaty`](../../packages/content/locales/en.json#L1636)

“One escort. Access to Forge while the treaty lasts. Quench gets 15% of each of the next three qualifying sales.” Display the operative percentage and remaining count from data. Clarify that the final qualifying delivery counts before access expires.

**45 · Rule**\
[`letter.vale.pact.pact`](../../packages/content/locales/en.json#L1589) · [`letter.vale.pact.accepted.pact`](../../packages/content/locales/en.json#L1592) · [`letter.vale.pact.fulfilled`](../../packages/content/locales/en.json#L1595) · [`pacts.terms.vale`](../../packages/content/locales/en.json#L1624) · [`export.pacts.fuel`](../../packages/content/locales/en.json#L1635) · [`letter.vale.whoseFuel`](../../packages/content/locales/en.json#L1883)

“Have the full flight fuel at launch. Vale refunds it once at departure. Vale takes 5% of each of the next three qualifying sales.” Avoid implying three refunds or refuelling on the return leg. Explain what counts as a prohibited Fuel sale.

**46 · Rule**\
[`letter.orrel.pact.pact`](../../packages/content/locales/en.json#L1601) · [`letter.orrel.pact.accepted.pact`](../../packages/content/locales/en.json#L1604) · [`pacts.terms.orrel`](../../packages/content/locales/en.json#L1625) · [`export.pacts.convoy`](../../packages/content/locales/en.json#L1634)

The escort is composed from a budget, so remove “two armed ships” unless the fleet contains exactly two. “Launch within 48 hours of acceptance. We reserve one fifth of the hold and clear our patrol.” Show absolute expiry and effective free capacity.

**47 · Copy**\
[`letter.orrel.pact.ceasefire`](../../packages/content/locales/en.json#L1602) · [`letter.orrel.pact.accepted.ceasefire`](../../packages/content/locales/en.json#L1605) · [`pacts.body`](../../packages/content/locales/en.json#L1612) · [`pacts.terms.ceasefire`](../../packages/content/locales/en.json#L1626)

“Pay {figure} notes to end the war. We’ll recall the forces sent to occupy your worlds.” Taking a port off a timetable sounds like cancelling a passenger service. A ceasefire, qualifying job and trade pact are different offers.


## Evidence, leads and claims about the past

**48 · State**\
[`letter.log.mara.scales`](../../packages/content/locales/en.json#L1745) · [`letter.assay.mara.ticket`](../../packages/content/locales/en.json#L1747) · [`lead.mara.scales`](../../packages/content/locales/en.json#L1763) · [`lead.mara.ticket`](../../packages/content/locales/en.json#L1765)

The scales show an unsigned load. Kit can promise a check only if a result follows. “The ticket lists eighteen tonnes. The carrier never signed.” On the Assay copy, “The carrier had already taken on fuel when Mara’s message arrived. They needed coolant from the pad for the return.” If the charter breaks before pickup, ensure the ticket can still surface or drop the promise.

**49 · Copy**\
[`letter.kit.mara.pipe`](../../packages/content/locales/en.json#L1746) · [`lead.mara.pipe`](../../packages/content/locales/en.json#L1764)

Use “Mara’s crew moved the coolant pipe from the pad to the shelter pump. Eleven people were sheltering there.” The log cannot yet tell us they survived. If the tug log is already known, connect them.

**50 · Story**\
[`letter.assay.mara.tug`](../../packages/content/locales/en.json#L1748) · [`letter.mara.mara.meeting`](../../packages/content/locales/en.json#L1749) · [`lead.mara.tug`](../../packages/content/locales/en.json#L1766) · [`lead.mara.meeting`](../../packages/content/locales/en.json#L1767)

A tug evacuated eleven people. The subsequent offer paid for eleven onward journeys. Replace the ambiguous “he” with “the tug captain”. Name Earth. Do not conclude that Mara owned no ships or that the founder has eleven companions. The next convoy after the tug record brings the letter, so refer to it as correspondence.

**51 · State**\
[`letter.mara.atBreak`](../../packages/content/locales/en.json#L1574)

The charter can break through an attack. “I heard Lambda withdrew your sponsorship. When they offered to get us home, they wanted the works in return. I signed. Get clear of the pad if they come for it. Ore keeps.” Avoid promising an evacuation command.

**52 · Story**\
[`letter.kit.southCut.panel`](../../packages/content/locales/en.json#L1751) · [`lead.southCut.panel`](../../packages/content/locales/en.json#L1770)

The launch panel shows engines ready and a door held open. The record lists no survivors. “A raid during a shift change” and who failed to reach the ship require evidence in the source letter. Leave the cause uncertain unless added.

**53 · Rule**\
[`letter.kit.neri.receipt`](../../packages/content/locales/en.json#L1752) · [`lead.neri.receipt`](../../packages/content/locales/en.json#L1772) · [`letter.vale.tankFarmClue`](../../packages/content/locales/en.json#L1564) · [`letter.vale.tankFarm`](../../packages/content/locales/en.json#L1878)

Neri sold the mine to pay wages. Her last tanker was taken. Keep the distinction between that record and a claim that the mine failed. Add “Vale now charges you 25% less for licences” when the evidence is found.

**54 · State**\
[`letter.orrel.junctionClue`](../../packages/content/locales/en.json#L1563) · [`letter.kit.anik.orders`](../../packages/content/locales/en.json#L1753) · [`lead.anik.orders`](../../packages/content/locales/en.json#L1774) · [`letter.orrel.junctionRecord`](../../packages/content/locales/en.json#L1877) · [`dispatch.kit.missedRun`](../../packages/content/locales/en.json#L1905)

One letter says there were two bookings. Another says the requisition arrived first. Use “Anik could afford both ships. The harbour requisitioned them before it confirmed her request.” Call them ships she tried to hire. Add “Orrel has halved your transit fee.” Rename the missed guarantee “The delivery we missed”, a separate event.

**55 · Copy**\
[`letter.assay.lambda.tally`](../../packages/content/locales/en.json#L1570) · [`lead.lambda.tally`](../../packages/content/locales/en.json#L1776)

“Five holders surrendered claim 20. Lambda charged each new holder for the equipment again. You’re the sixth holder.” Surrender returns equipment. Resale generates income. The register does not prove a profit on each transaction.

**56 · Rule**\
[`letter.assay.lambda.proof`](../../packages/content/locales/en.json#L1571) · [`lead.lambda.proof`](../../packages/content/locales/en.json#L1777)

“The old survey was accurate. Lambda had the results when it reacquired the works.” A match alone does not establish fraud or explain every surrender. Announce the next eligible Seam Studies discount only if available.

**57 · Copy**\
[`letter.kit.finding.4`](../../packages/content/locales/en.json#L1757) · [`letter.kit.finding.5`](../../packages/content/locales/en.json#L1758) · [`letter.kit.finding.6`](../../packages/content/locales/en.json#L1759) · [`letter.kit.finding.7`](../../packages/content/locales/en.json#L1760) · [`letter.kit.finding.8`](../../packages/content/locales/en.json#L1761) · [`lead.finding.5`](../../packages/content/locales/en.json#L1785) · [`lead.finding.6`](../../packages/content/locales/en.json#L1786) · [`lead.finding.7`](../../packages/content/locales/en.json#L1787) · [`lead.finding.8`](../../packages/content/locales/en.json#L1788)

Use measured findings. “The shafts we checked stopped above known veins.” “The ore was ready before payday. The ship sailed four days after it.” “In the records Kit could match, claims with ships and fuel lasted longer.” Remove the universal rule from the summary. Preserve the difference between correlation and cause.

**58 · State**\
[`kit.site.lapsedWorks`](../../packages/content/locales/en.json#L1350) · [`letter.kit.guideMine`](../../packages/content/locales/en.json#L1998) · [`letter.kit.guideRuins`](../../packages/content/locales/en.json#L1999)

A survey can discover ruins, abandoned works, orbital debris and a working pump under different conditions. Mention a pump only for a matching unresolved decision. Check remaining debris before recommending a Salvager. Distinguish gear in orbit from supplies recovered on settlement.


## Threats, battles and end states

**59 · Rule**\
[`mission.raid.description`](../../packages/content/locales/en.json#L399) · [`mission.occupy.description`](../../packages/content/locales/en.json#L679) · [`error.missionNeedsGarrisonShip`](../../packages/content/locales/en.json#L681) · [`dispatch.stationed.body`](../../packages/content/locales/en.json#L1963)

“Raid takes loot. Occupy takes the planet if you win and a Garrison Ship survives. One Garrison Ship establishes the garrison. The survivors stay.” A won battle without a surviving Garrison Ship cannot produce a captured-port message.

**60 · State**\
[`hostile.tribute`](../../packages/content/locales/en.json#L687) · [`hostile.tributeShort`](../../packages/content/locales/en.json#L688) · [`hostile.notLaunched.scouts`](../../packages/content/locales/en.json#L708) · [`hostile.notLaunched.ultimatum`](../../packages/content/locales/en.json#L709) · [`letter.lambda.ultimatum`](../../packages/content/locales/en.json#L774) · [`letter.quench.ultimatum`](../../packages/content/locales/en.json#L783) · [`dispatch.conquestUltimatum.body`](../../packages/content/locales/en.json#L990) · [`letter.vale.ultimatum`](../../packages/content/locales/en.json#L1413) · [`letter.orrel.ultimatum`](../../packages/content/locales/en.json#L1423)

Before terms, sufficient defence can stop an ordinary demand. War and retake orders bypass that check. Once the ultimatum is issued, “Defend the planet in battle or pay for a delay before arrival.” Offer stock or notes if eligible. “Consideration” obscures payment. Never offer delay for final offensives or debt seizure.

**61 · State**\
[`hostile.demand.warships`](../../packages/content/locales/en.json#L1465) · [`hostile.demand.fuelSales`](../../packages/content/locales/en.json#L1466) · [`report.conquestStoodDown.withdrawn`](../../packages/content/locales/en.json#L1476) · [`dispatch.conquestStoodDown.withdrawn.body`](../../packages/content/locales/en.json#L1478) · [`letter.orrel.demand.war`](../../packages/content/locales/en.json#L1486) · [`letter.quench.conflictPosition`](../../packages/content/locales/en.json#L1885)

“You withdrew your ships” or “You stopped selling fuel” only when the recorded cause matches. An occupation does not prove ships currently blockade Forge. Do not imply moving the fleet ends a war.

**62 · State**\
[`dispatch.wiped.body`](../../packages/content/locales/en.json#L944) · [`dispatch.raid.defender.body`](../../packages/content/locales/en.json#L948) · [`dispatch.defence.attacker.body`](../../packages/content/locales/en.json#L954) · [`dispatch.conquest.defender.body`](../../packages/content/locales/en.json#L970) · [`dispatch.conquest.draw.body`](../../packages/content/locales/en.json#L974) · [`dispatch.fleetSighting.body`](../../packages/content/locales/en.json#L1682)

A lost fleet proves lost contact and ship losses. It does not certify every death, remaining gun count, future letter or inevitable return. “No ships returned. Send a Survey Probe for a new reading.” After the final attack, suppress “It will not be the last attempt.”

**63 · Rule**\
[`dispatch.convoy.attacker.body`](../../packages/content/locales/en.json#L958) · [`dispatch.convoy.defender.body`](../../packages/content/locales/en.json#L960) · [`dispatch.convoy.draw.body`](../../packages/content/locales/en.json#L962) · [`report.battle.convoy.attacker`](../../packages/content/locales/en.json#L675) · [`report.battle.convoy.defender`](../../packages/content/locales/en.json#L676) · [`report.battle.convoy.draw`](../../packages/content/locales/en.json#L677)

Replace “seal struck” as the only consequence with “The Assay has suspended convoy visits for three days and doubled the local exchange fee for five.” Include the effect on a draw or defeat.

**64 · State**\
[`dispatch.salvageSighted.body`](../../packages/content/locales/en.json#L982) · [`dispatch.wreckStripped.body`](../../packages/content/locales/en.json#L984) · [`dispatch.wreckStripped.empty.body`](../../packages/content/locales/en.json#L986) · [`report.wreckStripped.empty`](../../packages/content/locales/en.json#L425)

“Breaker Salvagers are heading for the debris. Recover it first.” If the field is empty, the report proves no salvage remained. Do not assign the recovery to our ships without evidence.

**65 · State**\
[`threat.state.early`](../../packages/content/locales/en.json#L1090) · [`threat.state.quiet`](../../packages/content/locales/en.json#L1091) · [`threat.state.deterred`](../../packages/content/locales/en.json#L1092) · [`threat.wayOut.raid`](../../packages/content/locales/en.json#L1096) · [`attention.exposed.breakers`](../../packages/content/locales/en.json#L1216) · [`report.raidWarning.bonded`](../../packages/content/locales/en.json#L1340) · [`hostile.bannerBonded`](../../packages/content/locales/en.json#L1341) · [`dispatch.raidWarning.bondedTitle`](../../packages/content/locales/en.json#L1342)

Scope stock-based safety to ordinary Breaker raids. A commissioned reprisal can still arrive at empty stores. “{house} hired these Breakers. Moving stock limits what they can steal. It won’t turn them back.”

**66 · Rule**\
[`dispatch.planetOccupied.body`](../../packages/content/locales/en.json#L998) · [`report.planetOccupied`](../../packages/content/locales/en.json#L699) · [`dispatch.planetRetaken.body`](../../packages/content/locales/en.json#L1000)

Occupation clears local stock, defences and queues. Buildings remain. Name the lost stock when the world falls, while a response is still meaningful. On recovery tell the player to resupply it and restart orders.

**67 · Rule**\
[`dispatch.colonyCaptured.war`](../../packages/content/locales/en.json#L1003) · [`dispatch.colonyCaptured.warEndless`](../../packages/content/locales/en.json#L1004) · [`letter.kit.guideHouse`](../../packages/content/locales/en.json#L1996) · [`letter.kit.guideHouseFree`](../../packages/content/locales/en.json#L2014)

A successful capture starts war. Launching an Occupy mission alone is insufficient. Name the difference between a limited response and war from the third loss. “They can attack the charter world last.” Gate ultimate defeat text on campaign state.

**68 · State**\
[`letter.lambda.interceptHeld`](../../packages/content/locales/en.json#L1575) · [`letter.lambda.interceptTaken`](../../packages/content/locales/en.json#L1576)

The impound letter currently guarantees survivors even when every hull was lost. “We seized your cargo. I’ve filed the weights with the Chair.” Add surviving ships only from battle data. “Your shipment got through” also works without an escort.

**69 · Rule**\
[`dispatch.saleWarning.body`](../../packages/content/locales/en.json#L1674) · [`dispatch.saleCancelled.body`](../../packages/content/locales/en.json#L1676) · [`dispatch.ending.forcedSale.body`](../../packages/content/locales/en.json#L1680) · [`error.campaignOver`](../../packages/content/locales/en.json#L1535) · [`dispatch.ending.charterWorldLost.body`](../../packages/content/locales/en.json#L1006)

“A House holds every Shipyard you have. Each other world is occupied or under takeover. Restore a working yard or clear one world before {when}.” Forced sale and charter-world loss are separate. Remove “booked home” and any unverified crew outcome. Use a neutral order-blocked message after either defeat.

**70 · Story**\
[`dispatch.lastStand.title`](../../packages/content/locales/en.json#L1964) · [`dispatch.lastStand.body`](../../packages/content/locales/en.json#L1965) · [`report.lastStand`](../../packages/content/locales/en.json#L1966) · [`hostile.demand.lastStand`](../../packages/content/locales/en.json#L1967) · [`pinned.lastStand`](../../packages/content/locales/en.json#L1968) · [`dispatch.exile.title`](../../packages/content/locales/en.json#L1969) · [`dispatch.exile.body`](../../packages/content/locales/en.json#L1970) · [`report.exile`](../../packages/content/locales/en.json#L1971) · [`letter.orrel.regrouped`](../../packages/content/locales/en.json#L1978) · [`letter.vale.regrouped`](../../packages/content/locales/en.json#L1979) · [`letter.quench.regrouped`](../../packages/content/locales/en.json#L1980)

“{house} is sending its reserve to retake {planet}. Reinforce before {time}. It will refuse payment.” A reserve committed once is not proof this is its last fleet anywhere. After defeat or draw, name withdrawal from the Seam. On a successful landing the war continues. Earth origin and carrier require the proposed rule.


## Time-sensitive decisions

**71 · State**\
[`event.flare.body`](../../packages/content/locales/en.json#L1792) · [`event.flare.choice.shelter`](../../packages/content/locales/en.json#L1793) · [`event.flare.choice.workThrough`](../../packages/content/locales/en.json#L1794) · [`decisions.deadline`](../../packages/content/locales/en.json#L1841) · [`decisions.made`](../../packages/content/locales/en.json#L1842) · [`attention.decision`](../../packages/content/locales/en.json#L1844)

“If you do nothing, {choice} at {when}.” Once the flare choice is locked, show the selected outcome and impact time instead of the default prompt. Distinguish a temporary outage from loss of one permanent Solar Array level.

**72 · Rule**\
[`event.debrisCrossing.body`](../../packages/content/locales/en.json#L1796) · [`event.debrisCrossing.choice.longerApproach`](../../packages/content/locales/en.json#L1797) · [`event.debrisCrossing.choice.wait`](../../packages/content/locales/en.json#L1798) · [`event.debrisCrossing.choice.risk`](../../packages/content/locales/en.json#L1799)

“Detour adds 25% of the original flight time.” “Wait six hours.” “Fly through. Lose 10% of each ship type, rounded down.” Show exact counts, revised arrival, affected patrol contacts and any missed contract. Never describe loss as a probability.

**73 · Rule**\
[`event.distressCall.body`](../../packages/content/locales/en.json#L1801) · [`event.distressCall.choice.passOn`](../../packages/content/locales/en.json#L1802) · [`event.distressCall.choice.investigate`](../../packages/content/locales/en.json#L1803)

“Relay the coordinates and receive supplies at your charter world.” “Investigate and locate more wreckage near the Breaker yard.” The latter creates debris to salvage. Selecting it does not dispatch a fleet. Name the source of the immediate supplies.

**74 · Rule**\
[`event.warClosesRoute.body`](../../packages/content/locales/en.json#L1805) · [`event.warClosesRoute.choice.ownShips`](../../packages/content/locales/en.json#L1807) · [`event.warClosesRoute.choice.localBuyer`](../../packages/content/locales/en.json#L1808)

“New convoy visits stop for 24 hours.” Replace “Move freight in your own ships” with “Keep the Metal and arrange transport yourself.” The choice launches nothing. Show exact local Metal exchanged and Fuel received before selling.

**75 · Rule**\
[`event.pumpingMine.body`](../../packages/content/locales/en.json#L1810) · [`event.pumpingMine.choice.divert`](../../packages/content/locales/en.json#L1811) · [`event.pumpingMine.choice.keepPowered`](../../packages/content/locales/en.json#L1812)

“Divert power. Recover half the usual stores if you settle here.” “Keep the pump running. Recover twice the usual stores.” Offer no implied energy bonus on the current world unless one is actually granted.

**76 · Rule**\
[`event.deadCourier.body`](../../packages/content/locales/en.json#L1814) · [`event.deadCourier.choice.viaAssay`](../../packages/content/locales/en.json#L1815) · [`event.deadCourier.choice.followSurvivor`](../../packages/content/locales/en.json#L1816) · [`event.exposedVein.body`](../../packages/content/locales/en.json#L1818) · [`event.exposedVein.choice.sellSurvey`](../../packages/content/locales/en.json#L1819) · [`event.exposedVein.choice.reopen`](../../packages/content/locales/en.json#L1820)

A “forwarding fee” could be a cost. Say who receives the reward, where and how much. Replace “a grateful reward” with the supplies awarded. Reopening the shaft adds 20 building fields at settlement. Selling the survey pays supplies now.

**77 · Rule**\
[`event.discountedCargo.body`](../../packages/content/locales/en.json#L1825) · [`event.discountedCargo.choice.decline`](../../packages/content/locales/en.json#L1826) · [`event.discountedCargo.choice.buy`](../../packages/content/locales/en.json#L1827) · [`event.coolantLeak.choice.divert`](../../packages/content/locales/en.json#L1830) · [`event.coolantLeak.choice.repair`](../../packages/content/locales/en.json#L1831) · [`event.evacuationConvoy.body`](../../packages/content/locales/en.json#L1833) · [`event.evacuationConvoy.choice.carry`](../../packages/content/locales/en.json#L1835) · [`event.cargoAudit.choice.ignore`](../../packages/content/locales/en.json#L1838) · [`event.cargoAudit.choice.presentReceipt`](../../packages/content/locales/en.json#L1839)

Give amount, payer and place before accepting. A discounted swap spends Metal for Crystal. Leak repair consumes Metal now. Evacuation spends local Fuel and adds 5% output for three days. An ignored audit adds a charge to the next bill. Show actual calculated amounts and whether a ship is present.


## Independence and the new House

**78 · State**\
[`dispatch.ending.independent.body`](../../packages/content/locales/en.json#L1678) · [`aim.how.found`](../../packages/content/locales/en.json#L1647) · [`founding.waiting`](../../packages/content/locales/en.json#L1649)

“The Assay has registered you as an independent carrier. A crew can ask you to guarantee a delivery once you have three independent sales in total.” Count earlier sales and the qualifying sale. Show remaining progress. Founding is a later choice.

**79 · Rule**\
[`letter.crew.request`](../../packages/content/locales/en.json#L1639) · [`letter.assay.guaranteePaid`](../../packages/content/locales/en.json#L1641) · [`founding.guarantee`](../../packages/content/locales/en.json#L1650) · [`founding.active`](../../packages/content/locales/en.json#L1652) · [`founding.defaulted`](../../packages/content/locales/en.json#L1653) · [`founding.kitOffer`](../../packages/content/locales/en.json#L1949) · [`founding.kitActive`](../../packages/content/locales/en.json#L1950) · [`letter.kit.missedRun`](../../packages/content/locales/en.json#L1952) · [`fleet.guaranteed`](../../packages/content/locales/en.json#L31) · [`report.guaranteeDelivered`](../../packages/content/locales/en.json#L32)

The crew requests one guaranteed delivery. “Get {amount} Fuel to {target} before {when}. If it arrives late, the Assay pays us from your reserve.” Explicitly say the fee is spent and the reserve is released on success. A missed run never guarantees another ship. A later export can trigger a new request.

**80 · State**\
[`founding.expired`](../../packages/content/locales/en.json#L42) · [`founding.sent`](../../packages/content/locales/en.json#L1657)

“This offer has expired. Complete another independent export to receive a new request.” The code can also retire a request because its site is taken. Avoid inventing another booking. After sending a charter, say “Awaiting the crew’s signature” until acceptance.

**81 · Rule**\
[`letter.crew.charterAsk`](../../packages/content/locales/en.json#L1640) · [`founding.charter`](../../packages/content/locales/en.json#L1654) · [`founding.kitHouse`](../../packages/content/locales/en.json#L1951)

“You’ll advance the money for their drill and ship. They’ll pay you a weekly royalty. If the mine fails, you must pay for their passage to Earth.” Show the amount spent and the separate amount held. Kit should point to the crew’s proposed contract. The original does not contain this clause.

**82 · Copy**\
[`letter.assay.houseRegistered`](../../packages/content/locales/en.json#L1642) · [`dispatch.houseFounded.body`](../../packages/content/locales/en.json#L1644) · [`report.houseFounded`](../../packages/content/locales/en.json#L1645) · [`letter.kit.firstHouse`](../../packages/content/locales/en.json#L1953)

“The engineer signed your charter. The Assay has registered House {house}. You’re her sponsor now, as Lambda was yours. Her crew pays you a weekly royalty. You guarantee their return to Earth.” Split legal registration and Kit’s reflection across the two senders. Use the actual House name where available.
