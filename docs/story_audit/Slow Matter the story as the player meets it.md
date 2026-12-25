# Slow Matter: the story as the player meets it

Dec 4, 2026 · @Thorben

## How to read this

This is every piece of story text the game shows, in the order a player receives it, with full spoilers. The wording is copied from the current build (`packages/content/locales/en.json`, commit `5f412e6` plus uncommitted work, read on 4 December 2026), so it includes story waves 1 to 6.

- **Days** are charter days on the Steady preset, where the Chairs' reviews start on day 14. Other presets shift the later acts.
- **Triggers** come from the code, not from a playthrough. Where a player can do things in a different order, the text arrives in that order.
- **Braces** such as `{coords}` or `{return}` are filled in by the game.
- Day-based entries are held at least two hours apart. Entries that answer something the player did arrive at once. Business letters from the Chairs are never dropped.
- From day 3 the instruments' entry numbers skip now and then. That is story, not a bug.

### Where story reaches the player

| Channel | What it is | Voice |
| --- | --- | --- |
| New Game screen and briefing | One line above the button, then four pages | The kit, and the Factor |
| Chapter card | Full screen when an act begins: numeral, title, one line, and what caused it | None |
| Aim | One line under the day counter | The instruments, as a note to self |
| Your instruments | Numbered log entries in the inbox | Measures. Never interprets. |
| Office of the Lambda Chair | Letters and weekly statements | Formal, passive, exact |
| The Quench Chair's desk | Letters | Brisk, friendly, short |
| The Assay | Letters and trade reports | Facts and numbers |
| The Factor | Letters, and a one-line reading on probe reports | First person, tired, sometimes wrong about history |
| Field dispatch | Reports from a ship's master or station watch | First person, plain |
| Carried note | Paper, from the previous holder | Short declaratives |
| Record | Documents recovered at Chair holdings, kept under Records | Office files |
| Open items, Terms | Two lists in the inbox that fill as the story goes | The instruments |
| Signal | Urgent pop-up for raids, reviews and strikes | The instruments |

### The six acts at a glance

| Act | Begins when | Steady day | Card line | Aim line |
| --- | --- | --- | --- | --- |
| I. One World | New game | 0 | One charter. One world. One debt. | Work the charter world. Find out who capped the bore. |
| II. No Friends | First holding founded | 4 to 7 | A second world is a second thing to lose. | Hold a second world. |
| III. Holdings | The carried note arrives | 8 to 12 | Somebody held this before you. | Find the previous holder. See what Tally keeps. |
| IV. Collected | Reviews begin | 14 | An exposed holding is not attacked. It is collected. | Keep what you hold. Read the Seal. |
| V. The Standard | First strike, or a sighting | 21 to 23 | It does not answer heat. | Find out what answers mass. |
| VI. The Commitment | Tally, Proof, Seal and Standard held, day 24 at the earliest | 24 on | Forge sails when it is full. | Reach the Registry. Reach Forge. |
| After. The Books | The last operation is over | open | The matter is closed. | none |

## Before the game

The player signs a charter they know nothing about, then reads four pages. Each page has one or two instrument lines on top, a title and a body.

### New Game screen

Above the difficulty choice:

> Charter issued by the Office of the Lambda Chair. Holder: unnamed. The kit is the loan.

The button reads **Sign the charter**. The screen stays black until page 1.

### Briefing, page 1

Instrument lines:

> Cast received at {coords}.
>
> Body grown. Fit for work.
>
> Memory: partial.
>
> Charter {coords}: issued.

**You wake on someone else's world.**

> The charter of {planet} is in your name, with a debt to the Lambda Chair that began before you woke. You do not remember signing either. Any element can be flipped below absolute zero into the slow state (slow matter), where light speed is a floor. A keel of slow metal carries a ship faster than light. The Seam is forty systems where the ore lies in the ground already flipped: keels are cut from it with no foundry. Every charter out here is a claim on it.

### Briefing, page 2

Instrument line:

> Handover note from the Factor, {factor}. Day 58 of a ninety-day posting. House custom.

**Nobody out here is on your side.**

> Founder. The short version, then.
>
> The Lambda Chair, my employer, holds a lien on everything you build beyond this world. You will not be asked for money. A lien is a claim, not a bill: the return you owe stands against your holdings, and a holding left without defence is not attacked. It is collected.
>
> The Quench Chair wants every world you cannot hold.
>
> Breakers want your stock and your keels. Many of them were founders once.
>
> The Assay will trade with you, take its fee, and forget you the moment you stop paying it.
>
> The polite ones are the ones to watch. That includes me.
>
> {factor}

The Factor's surname is drawn per game from six: Ashe, Tamm, Orrell, Vane, Kessler, Hale.

### Briefing, page 3

Instrument line:

> Charter world: {fields} fields. Protected by statute from the Chairs: this world only.

**One world will not be enough.**

> No return has ever been paid from a single world. Its ground runs out, its stock is one target, and the best sites lie elsewhere: hot worlds for solar, cold ones for fuel, rich ones for ore. So you will reach out and take holdings.
>
> The statute keeps the Chairs off your charter world, and off nothing else. Breakers read no statutes: they raid this world like any other. Every holding you take is one a Chair may collect. Hold it well, or someone else will take it.

### Briefing, page 4

Instrument line:

> Office of the Lambda Chair: “Charter {coords} is recorded. Your kit has been delivered. Work the charter world. Statements follow.”

**Make it worth something.**

> Your instruments log what they notice. Read the log.
>
> Planet: mines, and the power to run them. What you cannot afford yet waits in the queue.
>
> Fleet: probes find what is out there; an Anchor Tender sets an anchor and takes a holding. Every flight burns fuel.
>
> Builds and flights take real hours, and the Seam keeps moving while you are away. Pause freezes everything.

The button reads **Take the charter world**. The briefing opens open item 1: "Who signed charter {home}."

## Act I: One World

The player learns that someone worked this world before, that the Chair is holding back their lab work, and that the ore behaves oddly. The act ends with the first holding.

**Chapter card:** I, One World. "One charter. One world. One debt."

**Aim:** "Work the charter world." After the first building it becomes "Work the charter world. Find out who capped the bore."

| When | From | What the player reads | Opens or teaches |
| --- | --- | --- | --- |
| First minute | Lambda | Charter {coords} is recorded. Your kit has been delivered. Work the charter world. The first statement follows in seven days. | The charter, the kit, statements |
| First building done on the charter world | Instruments | First extraction at {coords}. An older bore lies beside the new one, capped and sealed. Who sank it is not recorded. | Open item 2: who held this world before. Term: the Seam. |
| Same moment | Lambda | The Chair notes that works have begun. | The creditor is watching |
| First research done | Instruments | Laboratory record opened. Forty-one days of earlier work are on file under the closed charter. Access withheld by the Office of the Lambda Chair. | Open item 3: what the Chair is withholding |
| From then, in the research screen | Greyed row | Closed charter file. Forty-one days of work. Access withheld. | A locked door, visible from day 1 |
| First ship built | Instruments | Keel laid and cold at {coords}. Cut from local ore: no foundry, no licence fee. A keel is the slow-matter spine of a hull, and the Seam is the one place they come this cheap. That is what the Seam is for. | Term: keel |
| First exchange or first convoy | The Assay | The Assay weighs, certifies, and exchanges: the office that weighs cargo and runs the only market here. We take our fee from everyone. You will find the rates posted. | Term: the Assay |
| Day 2 | Instruments | Clock drift at {coords}: 0.4 seconds a day, slow. Instruments check out. Logged. | Open item 4: why the clocks disagree |
| Day 3 | Instruments | Entry {entry} follows entry {before}. No fault found. | Entry numbers start to skip |
| First probe that surveys a new system | Instruments | Survey complete at {coords}. The slow matter here holds its state with no measurable cooling. Unattributed thermal stability. A trail crosses the system: Quench Chair registration. No contact. Logged. | Open item 5: why the ore needs no cooling. Terms: slow matter, fuel. First sight of Quench. |
| Same survey | The Factor | First survey back. The ore holds its state with no cooling at all. Nobody I have asked can say why, and nobody seems troubled by it. I have stopped asking. | The Factor interprets |
| A survey finds a breaker yard | Instruments | Survey reading at {coords}: a cold yard. Keel cradles, cutting rigs, no registry beacon. Breakers: crews with no charter, who thaw ships and sell the keels. Some yards keep more guns and hulls than others; a probe tells which. They will have read our survey too. | Term: breaker yard |
| First probe report on a yard, or first raid warning | Instruments | Breaker hulls near {coords}. One keel carries a charter registration under the paint. Status: closed. | Term: breakers |
| Charter world 60% built over | Instruments | Charter world {coords}: more than half its ground is built over. There is no more of it than this. The statute protects this world and nothing else. | Why one world will not do |
| Keel Cutting grade 4 researched | Lambda | The Chair notes keels cut beyond the grade of the charter. The matter is recorded. | The kit licensed grade 1 only |
| First Anchor Tender built | Lambda | An anchor tender is noted. A holding is security. The Statute protects the charter world only. | A warning before the first holding |

### The Factor's reading on probe reports

Every probe report on a yard or a Chair holding carries one line above the figures. It is the battle forecast in words, measured against the player's own fleet. The game picks one of three wordings per band.

| Band | Wordings |
| --- | --- |
| No report | No reading. A probe first. |
| Light | Light. We out-heat it twice over. / Light. I would send what we have and not worry. / Light. It will not see the second round. |
| Even | Even. I would not. / Even. Whoever brings more heat takes it, and that is not us yet. / Even. I would wait for one more hull. |
| Heavy | Heavy. We would hurt it and lose. / Heavy. Not with this fleet. / Heavy. I have watched founders try. Not with this. |
| Beyond us | Beyond us. / Beyond us. Do not send anything. / Beyond us, for now. Count the guns again in a week. |

## Act II: No Friends

The second world brings both Chairs into view. The player learns what the return is, meets breakers in earnest, and finds this world's own closed charter on a breaker keel.

**Chapter card:** II, No Friends. "A second world is a second thing to lose." Under it: "Day {day}, {moment}. Anchor set at {coords}."

**Aim:** "Hold a second world."

| When | From | What the player reads | Opens or teaches |
| --- | --- | --- | --- |
| First holding founded | Instruments | Anchor set at {coords}. Cast link stable. Two worlds to hold now. Only one of them is protected by statute. | Term: holding |
| Same moment | Lambda | A second world. Holdings beyond the charter world secure the return. The Chair observes that they are unsecured until shown otherwise. If the Chair does not secure an unsecured holding, another will. | Why a creditor takes holdings: two Chairs race for them |
| Day 6, or the second holding if earlier | Quench | We see you have been busy. So have we. We are the Quench Chair, at the Face; the Lambda Chair holds your paper, at the other end. We are not your creditor. The third clause of the Statute says any Chair. We would call, but nobody from a Chair calls in person out there. You will work out why. | Open item 7: why no Chair has ever come here. Term: Chair. |
| Day 7 | Quench | Founder. In a week the third clause of the Statute begins to apply to you: holdings stand as security. We have always admired founders who keep theirs. | Reviews are coming |
| Day 7 | Lambda | Statement of return, period 1. Return assessed at current output: {return} metal at Assay weights. Payment called this period: none. The return is what a founder owes the Chair that issued the charter. It stands as a lien on every holding beyond the charter world. No return has been discharged from a charter world alone. | Open item 6: how the return is discharged. Terms: the return, lien. |
| Any raid, 12 hours ahead (from day 3) | Signal | Breakers inbound to {planet}. Breaker signatures surfacing near {planet}. Estimated contact in {time}. {reading} Spend the stock, move it, or put guns over it. | The three ways out of a raid |
| First raid beaten off | Instruments | Wreckage over {coords} sorted. In it, a breaker's target list, half thawed. This world is on it, with two figures beside it: stock, and guns. They read the same numbers we do. | How breakers choose |
| Same raid, if Lambda has not written in 3 days | Lambda | The Chair notes that breakers were repelled at {coords}. The charter world remains in good order. | Flavour. The only letter that can still be dropped. |
| First raid that takes stock | Instruments | They took stock from {coords} and left the ground. The Statute protects a world, not what is stored on it. A Bonded Store keeps a share out of reach. Guns keep them away. | What the Bonded Store is for |
| First fleet lost to the last hull | Instruments | No hulls came back from {coords}. A wreck field there now, and no account of what happened in it. | A total loss sends no battle report |
| Six hours later | The Factor | A probe first, next time. |  |
| First salvage | Instruments | Plate recovered from the field at {coords}: a charter number, struck through. The Assay lists it as closed: withdrawn by the Chair that issued it. | Term: closed |
| First breaker yard broken | Instruments | The yard is cold. In its cradles, a keel with the registration ground off and painted over. Under the paint: charter {coords}. This world. Status: closed. | The act's turn. Starts the clock for the carried note. |
| A broken yard comes back | Instruments | Signatures at {coords} again. A new crew in the old cradles, better armed than the last. Breaking a yard does not end the trade. It raises the price. | Yards return stronger |
| Day 9 | Instruments | Unattributed thermal stability at {coords}. Logged. | Coordinates in the Drift |
| Day 11 | Lambda | Notice under the Charter Statute. Reviews of your holdings begin in three days. A holding found unsecured stands as security. Cure: secure the holding, and the matter ends. A stay postpones collection, at a fee set on the holding's yield. The charter world is not reviewed. | Cure and stay, before the first notice |
| A holding first falls below its line (from day 11) | Lambda | Holding {coords} is recorded as unsecured. The Chair trusts this will be corrected. |  |
| Anchor Network 3 researched | Lambda | Three holdings. The Chair reminds the holder that security is assessed per holding. |  |

### Things found on the way

These depend on where the player goes. They can fall in any act.

| When | From | What the player reads |
| --- | --- | --- |
| A probe surveys a system with old works, or an anchor is set on one | The Factor | The old works at {coords}: an earlier charter's, probably. Someone gave up there before you were issued. |
| An anchor is set on old works | Instruments | Old works under the site at {coords}. Bore diameter matches ours. Capped from the inside. |
| First lapsed works (new games only) | Instruments | Struck plate at {coords}: a charter number filed off, the holding not worked. Some stock was left in the sheds. |
| Same | The Factor | Lapsed works at {coords}. Another founder's holding, given up. There are more of those than anyone writes down. |
| First Light Well built | The Factor | It runs. I have not seen one this far from the Hearth. I did not think they let founders build them. |
| Convoy and consignment reports, from act II | The Assay, in the report | Weighed out: {out}. Weighed in: {in}. Within tolerance. |
| Solar flare, every 3 to 6 days from day 3 | Signal | Solar flare at {planet}. The arrays at {planet} run at {percent}% until {when}. Mines that run short of energy slow down with them. A Light Well does not care. |
| First battle at each Chair holding | The Factor | That was {holding}. The guns there were laid by people with time to lay them. Count what we lost before you count what we took. |

## Act III: Holdings

The previous holder is alive and writes like the founder. The first two Lambda records say how many founders this charter has had, and what the ore is.

The act begins when the carried note arrives: one day after the first broken yard, not before day 8. If no yard has been broken by day 12, the note comes anyway, with a different second line.

**Chapter card:** III, Holdings. "Somebody held this before you." Under it: "Day {day}, {moment}. The Assay delivered a carried note."

**Aim:** "Find the previous holder. See what Tally keeps."

### The carried note

| When | From | What the player reads |
| --- | --- | --- |
| Act begins | The Assay | One item, carried from the Drift. Not cast. Sender paid in keels. No seal. |
| Same moment | Carried note | Carried, not cast. Keep it somewhere warm. I held charter {home} before you. I sank the first bore and I capped it. You have found the cap. They will tell you the charter was closed. It was. I was not. I have forty-one days of work and I am losing the middle of it. Bring fuel to {coords}. Come light. You will know the hand. |
| Day 12 variant, no yard broken | Carried note | The second sentence is replaced by: "Your keels have been seen in the Drift." |
| Same moment | Instruments | Handwriting compared with the signature on charter {home}. They agree. |
| Same moment | Consignments list | A consignment of fuel to a point in the Drift, with no sender, no payment and no expiry |
| The fuel is delivered | Field dispatch | We held at {coords} for an hour. One hull came up, breaker-built, guns cold. They took the fuel and passed a case across. Nobody spoke. Their master stood in the lock and looked at our registration for a long time. The case is aboard. Coming home. |

The meeting answers open item 2 and files the first third of the notebook under Records. Breakers in the Gallery are weaker for five days.

**The notebook, first third**

> Day 1. The kit is short by nothing. Somebody has done this before.
>
> Day 12. Three clocks, three times. I have stopped correcting them.
>
> Day 19. The ore does not warm. I have left a sample on the bench for a week with the coolant off.
>
> Day 27. It is not that the matter is cold. It is being kept cold.
>
> Day 33. Something is doing the keeping.
>
> The rest is gone. Not from the book. From me. The book is at Registry, with my file. Your file. It is one file.

### Tally, the count

Granted at the first won battle at Tally, Lambda's lowest holding. Letter: "Recovered at {coords}: Tally, the count. Filed under Records."

> Charter {home}. Issues: 4.
>
> Issue 1: closed, day 6. Stock stripped. Holding not worked. Holder lost.
>
> Issue 2: closed, day 9. Stock stripped. Holding not worked. Holder lost.
>
> Issue 3: closed, day 41. Holding not worked.
>
> Issue 4: current.
>
> Pattern: one. On file at Registry.
>
> Reissue fees carried to the return: 3.

In play: Lambda's holdings appear on the map. Statements gain the line "Of which reissue fees: 3." Answers open item 2 if the meeting has not.

### Proof, the verification

Granted at the first won battle at Proof. Letter: "Recovered at {coords}: Proof, the verification. Filed under Records."

> Verification of holder's findings, issue 3, days 19 to 41.
>
> Finding: Seam slow matter holds its state without coolant because it is occupied. Verified.
>
> Finding: every keel laid in the Seam is cut from occupied matter. Verified.
>
> Finding: a thaw ends the occupancy. Verified.
>
> Finding: the capped works predate every charter. They were capped from the inside. Verified.
>
> Holder's term for the occupants: the Absent. Office term: prior occupancy.
>
> Disposition of findings: withhold. Disposition of charter: close.
>
> Released to the holder: forty-one hours of forty-one days. The remainder did not survive the file.

In play: 41 hours of research time are credited. The greyed row in the research screen becomes "Closed charter file. Released. Read it under Records". Answers open items 3 and 5. Opens item 10: "What they are waiting for."

### After Proof

| When | From | What the player reads |
| --- | --- | --- |
| At Proof, if the Factor had guessed about old works | The Factor | I told you the old works were an earlier charter's. I was wrong. The file is amended. |
| First battle after Proof in which a hull thaws | Instruments | Hulls thawed: {n}. Keels recoverable: {k}. Occupancy ended: not measured. |
| At Proof if a Light Well stands, or with the first one built after | Instruments | Light Wells in service: {n}. Ore thawed to date: {t} t. Occupancy ended: not measured. |
| First fleet home after day 12 | Field dispatch | We surfaced an hour late. The log has no hour in it. Nobody aboard remembers one. |

## Act IV: Collected

Both Chairs start to review holdings and take the undefended ones. Meanwhile things vanish with no flash and no wreck. The Seal record explains the clocks, the missing memory and the absent Chairs.

**Chapter card:** IV, Collected. "An exposed holding is not attacked. It is collected." Under it: "Day {day}, {moment}. Reviews under the third clause have begun."

**Aim:** "Keep what you hold. Read the Seal."

| When | From | What the player reads | Opens or teaches |
| --- | --- | --- | --- |
| Day 14 | Lambda | Under the Charter Statute, unsecured holdings stand as security. The Chair will begin its reviews. |  |
| Day 14 | Quench | We see you have been busy. So have we. |  |
| Act begins | The Factor | First survey back. The ore holds its state with no cooling at all. Nobody I have asked can say why, and nobody seems troubled by it. I have stopped asking. | The same letter as in act I, word for word. The Factor is starting to forget. |
| Day 14 | Lambda | Statement of return, period 2. Growth is noted. The return has been restated accordingly: {return} metal at Assay weights. Payment called this period: none. Returns are secured by holdings. | The return grows with the player |
| Day 17 | Instruments | Yard at {coords}: cradles empty. No wreck field. No flash on any log. The crew's stores are untouched. | Open item 8: what is taking hulls without a flash |
| Day 19 | The Assay | Convoy Long Patience is not late. It is not anywhere. Convoys resume in three days. |  |
| Soon after | Quench | Weather at the Face. Nothing we cannot handle. Your concern is noted and unnecessary. | Open item 9: what Quench is building at the Face |
| Day 21 | Lambda | Statement of return, period 3. Return assessed at current output: {return} metal at Assay weights. Payment called this period: none. The Chair notes that the previous charter at {coords} was closed at a similar stage. | A charter is closed when its holding is not worked |

After day 19, a yard is emptied or a convoy is lost about every three days.

### A review, stage by stage

A Chair reviews a holding that has stayed below its defence line for 72 hours. On Steady the whole review takes 48 hours. Each stage sends a signal and a letter.

| Stage | Signal | Lambda writes | Quench writes |
| --- | --- | --- | --- |
| Survey | Survey craft of {house} sighted near {planet}. Contact expected in {time}. A Chair does not survey what it does not mean to take. | A survey of holding {coords} is under way. | {coords} looks under-used. We are taking an interest. |
| Terms | {house} has issued terms for {planet}. A stay costs {tribute} and postpones collection. Defended well enough, the holding is cured and they stand down. | Notice of deficiency, holding {coords}. Cure: secure the holding. A stay is available until execution, at a fee set on the holding's yield. | An offer regarding {coords}. Consideration now, and we look elsewhere. |
| Fleet launched | A conquest fleet of {house} is under way to {planet}. Contact in {time}. A stay is available until contact: {tribute}. | Execution at {coords} has commenced. Cure: secure the holding. A stay remains available, at the revised rate. | We have committed to {coords}. The offer stands, at a new price. |
| Ends: cured | {house} has called off the conquest of {planet}. The defences were read and found sufficient. For now. | Holding {coords} is found secured. The deficiency is cured. The matter is closed. | {coords} is well kept. Interest withdrawn. |
| Ends: stay paid | {house} has taken the stay for {planet} and stood down for now. The holding is not cured. | Stay fee for holding {coords} is received. Collection is postponed. The deficiency stands. | Consideration received for {coords}. Interest withdrawn. Thank you. |
| Ends: fleet beaten | The Chair's fleet came for {planet} and did not take it. {rounds} rounds. {losses} They will put it in writing next. | Execution at {coords} was not completed. The matter is closed. | {coords} held. Interest withdrawn, for now. |
| Ends: holding lost | The station at {planet} is silent. The last reading lasted {rounds} rounds. {losses} The Chair holds the anchor now. An Occupy mission can take it back. | Holding {coords} is in receivership. The Chair thanks you for its development. | {coords} has been consolidated. Thank you for developing it. |

- On the threat panel: "Stay from {house}: {tribute}, from the holding's own stock. {days} days. This holding. This Chair only."
- At the first terms ever issued, the Factor writes: "A notice of deficiency. There are two ways out. Cure is guns: raise the holding's defence above the line and the matter ends. A stay is money: it buys a few days and cures nothing. I would cure." This adds the terms cure and stay.
- The next statement adds: "Stay fees received this period: {fees}. Fees are not applied to the return."

### When the player attacks a Chair

| When | From | What the player reads |
| --- | --- | --- |
| A Lambda holding is raided | Lambda | An incident at {coords} is recorded against your charter. |
| The next statement | Lambda | Damages recorded: {damages}, added to the return. |
| For five days after | Rule | Lambda reviews holdings without the 72-hour grace |
| A Quench holding is raided | Quench | We noticed what happened at {coords}. So did everyone. |
| Within a day | Signal | Breakers under a {house} bond inbound to {planet}. Contact {time}. |
| After that raid | Quench | Thank you for your patience at {coords}. We consider the matter settled. |
| A Chair holding is taken | Lambda | The transfer of {coords} from the Chair's accounts is recorded. |
|  | Quench | {coords} was ours. We will discuss it another time. |

### Seal, the sealed schedule

Granted at the first won battle at Seal. Letter: "Recovered at {coords}: Seal, the sealed schedule. Filed under Records."

> 1. Records kept near occupied matter lose entries. This applies to clocks, to logs, to weights, and to persons.
> 2. A cast received on a Seam keel arrives without recollection. This is not a fault. It is a condition of issue.
> 3. No Tenured shall enter the Seam in person or in pattern, save by issue.
> 4. Staff posted to the Seam travel by ship and are relieved within ninety days.

In play: a stay from Lambda costs half. Answers open items 4 and 7.

### Quench's lower records

| Record | Text | In play |
| --- | --- | --- |
| Scale, the purchase ledger | Purchase ledger. Sellers: 214. Chartered: 0. Lots bought from yards, this period: 14. Origin: wrecks and unsecured holdings. Licence fees paid: none. | Quench's holdings appear on the map. Opens item 9. |
| Brine, the cradle hall | Cradles for 40 keels. 9 present. No wreck field. No flash logged. | Story only |

## Act V: The Standard

Something comes for gathered ships and ignores guns. The Standard record names it and shows that the Chairs have always known.

The act begins with the first strike on the player. Strikes are possible from day 21, on a planet whose stationed ships are worth more than the limit. If none has come by day 23, the world shows the player a sighting instead.

**Chapter card:** V, The Standard. "It does not answer heat." Under it: "Day {day}, {moment}. Thermal floor fell at {coords}."

**Aim:** "Find out what answers mass."

| When | From | What the player reads | Opens or teaches |
| --- | --- | --- | --- |
| Act begins | The Factor | Did I send you the reading on Standard? I have it written down twice. | The second sign that the Factor is forgetting |
| A strike is launched, 12 hours ahead | Signal | Thermal floor dropping at {planet}. The floor is falling over {planet}, where the hulls are gathered. No trail on approach. Estimated contact in {time}. Nothing in the kit tables matches. | The warning is a falling floor, not a fleet |
| First strike launched | Instruments | Thermal floor dropping at {planet}. No trail on approach. Contact follows. Nothing in the kit tables matches. | Term: thermal floor |
| The ships are moved away in time | Signal | The floor recovered at {planet}. The thermal floor over {planet} is back where it was. Nothing came. The instruments have nothing to add. | Dispersal works |
| First battle against them | Field dispatch | They came up without a trail. They do not burn. They pull. What went down did not come up. No flash. Nothing to salvage. The crew has a word for them already. Stills. | Term: still |
| Same battle | The Factor | It came for the hulls. It did not look at the batteries. For three weeks I told you to station ships. I am telling you the opposite. | The reversal, said aloud |
| Twelve hours later | Carried note | You have seen them now. I never did. I only worked out that they had to be there. I capped the bore and sat down. They closed me and woke you. Stopping is not an answer. I tried it. |  |
| Day 28 | Lambda | Statement of return, period 4. Return assessed at current output: {return} metal at Assay weights. Payment called this period: none. The Chair advises all holders against concentration. | The office has stopped pretending |

### If the player keeps fleets small

On day 23 with no strike launched, the act opens with a sighting at one of the player's worlds. Nothing is lost.

| From | What the player reads |
| --- | --- |
| Field dispatch | Thermal floor at {coords} fell for forty minutes and recovered. Three contacts crossed the system. No trail. They did not turn. |
| Instruments | Thermal floor dropping at {coords}. No trail on approach. Nothing in the kit tables matches. |
| Field dispatch | They crossed without a trail. They do not burn. Nothing turned toward the hulls at anchor, and nothing came near the guns. The crew has a word for them already. Stills. |

### Standard, the limit

Granted at the first won battle at Standard. Letter: "Recovered at {coords}: Standard, the limit. Filed under Records."

> Occupied matter is watched. The office's name for the watch is the Vigil.
>
> The Vigil answers mass, gathered or moved. It does not answer heat. It does not count guns. A gun has no keel. Ore in the ground does not draw it. Stock does not. Fitted keels, gathered, do.
>
> Limit of gathered keels per holding: the Standard, as scheduled.
>
> Holdings are therefore to be kept small, numerous, and replaceable. Holders likewise.
>
> The founder system satisfies the Standard. No other arrangement has.

In play: every planet shows a panel, "The Still Line", with the ships gathered there against the line. Above it: "Ships gathered here are above the Still Line. The Vigil answers mass." The way out: "Keep the fleet under the line: split it across planets, keep it in flight, or put guns over it." Answers open item 8.

### Quench's upper records

| Record | Text | In play |
| --- | --- | --- |
| Temper, the trial | Trial 9. One taken apart. Cost: 31 hulls. Conclusion: a matter of scale. | The battle forecast works against stills |
| Anneal, the sailing order | Sailing order, draft. One convoy. Everything. Forge sails when it is full. Among the Tenured no seat falls vacant. The youngest house stays the youngest. Keels sold singly are hulls. A reserve landed whole, under one seal, writes its own licences. Hearth order conditional on delivery entire. Transit estimate clears the predicted response by nine hours. | Story only |

## Act VI: The Commitment

Quench moves to sail its hoard, the watch answers along the whole Seam, and both seats are worn down until the founder can take them. At Registry the founder learns who they are.

The act begins when Tally, Proof, Seal and Standard are held, and not before day 24. There is no deadline and no way to lose.

**Chapter card:** VI, The Commitment. "Forge sails when it is full." Under it: "Day {day}, {moment}. Four records held."

**Aim:** "Reach the Registry. Reach Forge."

| When | From | What the player reads |
| --- | --- | --- |
| Act begins | Quench | We are committing. Forge sails when it is full. Stand clear of the Face. |
| Same moment | Lambda | The Chair advises against concentration. This advice has been given before. |
| Same moment | The Assay | Convoys suspended east of system 32. |
| Same moment | Instruments | Thermal floor dropping, Seam-wide. The hoard at Forge lay stripped and apart. It is being fitted now. |
| Step 1 | Instruments | Registry: defence at {figure}%. Forge: {figure}%. The floor has not stopped falling. |
| Step 2, a day later | Instruments | Registry: defence at {figure}%. Forge: {figure}%. Two yards empty overnight. The floor has not stopped falling. |
| Step 3 | Instruments | Registry: defence at {figure}%. Forge: {figure}%. Cradles empty the length of the Seam. The floor has not stopped falling. |
| Step 4 | Instruments | Registry: defence at {figure}%. Forge: {figure}%. No convoy has reached the Face in a day. The floor has not stopped falling. |
| Step 5 | Instruments | Registry: defence at {figure}%. Forge: {figure}%. The floor has stopped falling. It is as low as the instruments read. |
| From day 32 | Instruments | Factor's relief was due on day 32. No ship logged. |

In play: each step wears both seats down, to 35% of their strength at step 5 on Steady. The limit on gathered ships falls with each step. Neither Chair starts a new review.

### Registry, the file

Granted at the first won battle at Registry. Letter: "Recovered at {coords}: Registry, the file. Filed under Records."

> Pattern of origin, charter {home}: the Lambda Chair.
>
> Issues under this charter are the Chair, without tenure.
>
> Return: owed by the holder to the pattern of origin. Basis: thirty days of the holder's current yield, restated weekly.

Attached, in the same hand as the charter and the carried note:

> You will not remember agreeing to this. You agreed. I asked myself first.
>
> I cannot go. I have four hundred years on file and the Seam would have all of it. So you went.
>
> The office will press you. It does not know what you are. It applies the Standard.
>
> Pay nothing. A debt to oneself is a book entry.
>
> If you are reading this at Registry, you have done better than the others, and you will want to know whether you may stop. I do not know. I have too much on file to see it plainly.
>
> That is what you are for.

| With the record | From | What the player reads |
| --- | --- | --- |
| Same moment | The Assay | Pattern weighed against the seat's. They agree. For the purposes of the Statute you are the Lambda Chair in the Seam. Certified. Entries made at {entries}: in order. Clause 3. Fee waived: we have wanted to weigh this for some time. |
| Same moment | Instruments | Return struck from the record. The matter is closed. |

In play: statements stop. Lambda starts no more reviews. Answers open items 1, 6 and 10. The rest of the notebook is filed under Records.

**The notebook, the rest**

> Day 36. They are not hiding and they are not dead. They are waiting for the cold. A thought costs less the colder it gets. Wait long enough and the same energy buys a thousand ages of thinking. So they went under, to wait.
>
> Day 38. Holding still is not free below zero. It is paid in what they know.
>
> Day 39. I have done the sum three times. At the rate the ore forgets, nothing of them is left before the wait is a thousandth done. They cannot see it. Seeing it is a record.
>
> Day 40. They borrowed against a future they will not be there to spend. I know the arrangement.
>
> Day 41. I have capped the bore.

### Forge, the hoard

Forge must be taken and held with an Occupy mission. The instruments and the Forge record say the same:

> The hoard is in the cradles. 6,400 keels. It is the largest mass of slow matter ever gathered. It is yours to hold.

Answers open item 9. The seats can be taken in either order.

## The choice and the three endings

With the Registry record and Forge in hand, the founder disposes of the Seam: one entry out of three, confirmed twice, never changed. Each entry is then played as a different battle.

Just before the choice, a last carried note, the same for every player:

> I capped one bore. You have forty stars. I will not tell you. I am you, and I got it wrong once.

### The choice screen

Heading: "Disposal of the Seam. One entry. It is not reversible." No entry is marked as right. After the first confirmation: "Recorded once, it stands. Confirm a second time."

| Entry | Line on the screen | The last operation | Operation line |
| --- | --- | --- | --- |
| Cap it. | Lower the hoard. Cut no more keels. They sleep, and go on forgetting. | Hold Forge against two strikes while the hoard is lowered in two halves | Lower the hoard at Forge: {done} of 2 halves lowered. |
| Raise the anchors. | Call them out through every anchor you hold. They wake now, as what is left. | Hold the charter world against one strike, the largest of the game | Open the anchors at the charter world: the strike must not win. |
| Sail it. | Take the hoard to the Hearth under your own seal. Break the watch. | Attack the Floor, just past system 40 | Break the watch at the Floor, beyond system 40, at {coords}. Then the way to the Hearth, behind system 1, is clear. |

The strikes of an operation warn with: "The floor is falling over {planet}. It will not turn back this time. Estimated contact in {time}. Whatever is there when it comes up has to hold." A lost attempt is repeated. No operation can be failed for good.

### Epilogues

Five letters after the operation, in this order. The last comes with no letterhead, from the Lambda Chair in person.

| From | Cap it | Raise the anchors | Sail it |
| --- | --- | --- | --- |
| Instruments | Hoard lowered. Bores capped: all. Thermal floor steady. The clocks disagree, as they did. | Anchors open on {figure} worlds. Cast traffic inbound: not counted. It has not stopped arriving. Clocks agree for the first time on record. | The Floor is broken. No thermal anomaly anywhere in the Seam. Hoard under way: 6,400 keels. Occupancy ended: not measured. |
| Quench | Interest withdrawn. You have cost us a century. We will remember it, which is more than you can say. | You have emptied the ore. It is only ore now. Do you know what you have done to the price? | Well. We would have done the same, later and worse. Welcome to the table. |
| The Assay | Keels will now be carried in from the Hearth, foundry-made, at our rate. Weights in the Seam have never closed. We expect they never will. | Arrivals weighed: none. They weigh nothing. We have never had to say that before. | Seal recorded: a third Chair. Fee schedule attached. Congratulations are not something we issue. |
| Carried note | You did what I did, with forty stars instead of one. Perhaps the scale is the difference. I would like to think so. | I met one. It did not know what it had been waiting for. It asked me what day it was. I told it I was not the one to ask. | I capped the bore so that I would not be the one. You are also me. I will be raiding you now. You will understand. |
| A letter without letterhead | I would have kept the Standard and called it restraint. You stopped. I am told it is not an answer. I notice I cannot think of a better one. | I would not have done it. That is why I sent you. | Yes. That is what I would have done. I had hoped to learn something. |

**Chapter card:** The Books. "The matter is closed." Under it: "Day {day}, {moment}. The last operation is over."

### The game after

The save continues as a sandbox. All records stay readable, and statements have stopped.

|  | The Quiet Seam (Cap it) | The Open Seam (Raise the anchors) | The Third Chair (Sail it) |
| --- | --- | --- | --- |
| Stills | None | None. One stands off each of the player's worlds and does nothing. | None |
| Economy | Ships cost 15% more metal and crystal | +10% production everywhere | +5% production, and a one-time payout of 3 days of production |
| Quench | Reviews end | Reviews continue, stronger | Reviews continue, stronger |
| Breakers | Weaker | Unchanged | Stronger |
| Log entry numbers | Keep skipping | Stop skipping | Keep skipping |
| First ordinary sign of the ending | On every ship order: "Fittings, not Seam-cut: +{percent}%." | The next log entry: "Entries {a} to {b}: complete." | Letters now open with "To the Chair." |

## Lists the player can open at any time

The inbox holds three lists that fill as the story goes: Open items, Terms and Records. Seam Studies adds findings to the log, and Lambda writes a statement every seven days.

### Open items

Ten questions kept by the instruments. Each shows its lead until it is answered, then "Answered: {by}."

| # | Question | Lead shown | Opened by | Answered by |
| --- | --- | --- | --- | --- |
| 1 | Who signed charter {home}. | The charter is on file with the Lambda Chair. | The briefing | Registry |
| 2 | Who held this world before. | The capped bore beside the first works at {home}. | First building | The meeting, or Tally |
| 3 | What the Chair is withholding. | Forty-one days of lab work under this charter, held by the Lambda Chair. | First research | Proof |
| 4 | Why the clocks disagree. | Station clock against kit clock, at {home}. | Clock drift, day 2 | Seal |
| 5 | Why the ore here needs no cooling. | Survey readings, wherever a probe goes in the Seam. | First survey | Proof |
| 6 | How the return is discharged. | The weekly statements of the Lambda Chair. | Statement 1, day 7 | Registry |
| 7 | Why no Chair has ever come here. | Neither Chair sends anyone in person. Their holdings are run from a distance. | Quench's introduction | Seal |
| 8 | What is taking hulls without a flash. | Yards and convoys that go missing with nothing left behind. | The empty yard, day 17 | Standard |
| 9 | What the Quench Chair is building at the Face. | The Quench holdings, toward system 40. | Scale, or Quench's "weather" letter | Forge |
| 10 | What they are waiting for. | The rest of the record, wherever the Chair keeps its files. | Proof | Registry |

### Terms, as the game words them

A term is added the first time a letter uses it.

| Term | Text in the game | Added by |
| --- | --- | --- |
| The Seam | forty systems at the edge of the Tenured's reach, where the ore lies in the ground already flipped into the slow state. | First building |
| Keel | the slow-matter spine of every starship. | First ship |
| The Assay | the office that weighs cargo and runs the only market in the Seam. | First exchange or convoy |
| Slow matter | any element in the slow state: flipped below absolute zero, where light speed is a floor instead of a ceiling. Slow iron is iron, in another state. The state is locked: it keeps its energy until heat unlocks it. | First survey |
| Fuel | a light cryogen, hydrogen and helium isotopes. It cools a keel to sink and burns to brake. | First survey |
| Breaker yard | where breakers cradle hulls and cut them down. | First yard surveyed |
| Breakers | crews with no charter who strip wrecks and hulls for their keels. | First yard probed or first raid warning |
| Holding | any world a founder takes beyond the charter world. The Statute does not protect it. | First holding |
| Chair | one of the seats of the Tenured, the immortal few who hold the Hearth; also the one who sits in it. | Quench's introduction |
| The return | what a founder owes the Chair that issued the charter: thirty days of current output, restated each week. No payment is called. It stands as a lien. | Statement 1 |
| Lien | a creditor's claim on what it does not hold. The return stands as a lien on every holding beyond the charter world. | Statement 1 |
| Closed | of a charter: withdrawn by the Chair that issued it. | First salvage, or the meeting |
| Cure | raising a holding's defence above the line a Chair reviews it against. It ends the matter. | The Factor, at the first notice |
| Stay | a fee that postpones a Chair's collection of one holding for a few days. It cures nothing, and it binds only the Chair that took it. | The Factor, at the first notice |
| Thaw | slow matter reverting to ordinary matter, with a flash of light. A thaw is rarely complete: part of a keel flashes, the rest stays slow, in pieces. That is what a wreck is worth. | First battle with a thawed hull after Proof |
| Thermal floor | the lowest temperature the instruments read at a place. It falls before cold contact. | First strike launched |
| Still | the crews' word for what comes up without a trail and does not burn. | First battle against them, or the sighting |

### Seam Studies findings

Each level of the research field Seam Studies adds one log entry. From level 6 the text depends on whether the player holds Proof.

| Level | Without Proof | With Proof, from the closed file |
| --- | --- | --- |
| 1 | Finding: sample held at room temperature for nine days. State unchanged. | same |
| 2 | Finding: heat put in, 400 J. Heat recovered: none. | same |
| 3 | Finding: lab clock and site clock disagree by a second. The lab clock is nearer the sample. | same |
| 4 | Finding: two samples from one vein, stored apart for a week. The one kept nearer the bore weighs a trace less. The scale was checked. | same |
| 5 | Finding: the coolant line to the sample was cut for an hour. Its state did not change. It does not need the line. | same |
| 6 | Finding: the sample under the long lens. No structure at any power. The lens log has a gap where the highest power was. | Finding, from the closed file, day 22: "It holds its state because something holds it. I have stopped calling it a sample." |
| 7 | Finding: a sample from the spoil of the capped bore. Same readings. It has been out of the ground longer than this charter. | Finding, from the closed file, day 29: "Every keel I can trace was cut from the same ore. All of it is occupied." |
| 8 | Finding: readings repeated with the lab empty. The clock drift stopped while nobody was in the room, and started again when the crew came back. | Finding, from the closed file, day 37: "The clocks lose what the occupants need. So do I. I am writing everything down twice." |

### The weekly statement

From period 5 on, until Registry:

> Statement of return, period {period}. Return assessed at current output: {return} metal at Assay weights. Payment called this period: none. The return stands as a lien on holdings.

Lines added when they apply: "Of which reissue fees: 3." (after Tally), "Stay fees received this period: {fees}. Fees are not applied to the return.", "Damages recorded: {damages}, added to the return."

## Glossary

Every story term in alphabetical order, with where the player first meets it. "Terms list" means the game explains it in the inbox. "In passing" means the game uses the word and never defines it.

| Term | Meaning | Where the player meets it |
| --- | --- | --- |
| The Absent | The civilisation that cast itself into the Seam's ore long before humanity, to wait for a colder universe. The previous holder's word. | Proof record. In passing. |
| Aim | The one-line goal under the day counter, one per act | Header, from day 0 |
| Anchor | The physical station that receives a cast. Delivered by ship. | "Anchor set at", first holding. In passing. |
| Anchor Station | Building on every world. Receives cast orders; each level holds one more build order. | Buildings screen |
| Anchor Tender | The ship that carries an anchor to a new world. Formerly Colony Ship. | Briefing page 4 |
| The Assay | The neutral office that weighs cargo and runs the only market: exchange, convoys, consignments | Briefing page 2. Terms list. |
| Bonded escort | Ships hired from an Assay convoy for 48 hours | Convoy offers |
| Bonded Store | Building that keeps stock safe from raids: goods under the Assay's mark cannot be sold on. Formerly Cold Vault. | First raid that takes stock |
| Breakers | Crews with no charter who thaw ships and sell the keels. Many were founders. | Briefing page 2. Terms list. |
| Breaker yard | A breaker base. A broken yard returns stronger. | First yard surveyed. Terms list. |
| Cast | Sending a digitised mind, or an order, almost instantly to an anchor | Briefing page 1, "Cast received". In passing. |
| Chair | One house of the Tenured, or the person who leads it | Briefing page 1. Terms list from Quench's introduction. |
| Chapter card | Full-screen card when an act begins | Day 0 |
| Charter | The licence to settle one world, issued by a Chair with a kit and a debt | New Game screen |
| Charter Statute | The only law on the frontier. Clause 1: the kit is the loan. Clause 2: no Chair may seize the charter world. Clause 3: a holding its founder cannot protect may be taken by any Chair. | Briefing page 3. The clauses are never listed in one place. |
| Charter world | The founder's first world. Raided by breakers, never taken by a Chair. | Briefing page 3 |
| Closed | Of a charter: withdrawn by the issuing Chair, which it may do only when the holding is not worked | First research. Terms list from the first salvage. |
| Cold contact | The instruments' word for a still before it has a name | Thermal floor term |
| The Commitment | Quench's sailing of the hoard, and the finale it starts | Act VI |
| Consideration | Quench's word for a stay | First Quench offer |
| Consignment | An optional Assay delivery contract | Trade screen |
| Cradle Hall | Building that lays keels and builds ships and defences. Formerly Shipyard. | Buildings screen |
| Cure | Raising a holding's defence above the Chair's line. It ends a review. | Lambda's notice, day 11. Terms list. |
| Depth | Research: how deep a keel can be driven. Speed for every ship. | Research screen |
| The Factor | An agent of the Lambda Chair who came with the kit by ship, on a ninety-day posting. Assesses, explains, and slowly forgets. | Briefing page 2 |
| Field dispatch | A first-person report from a ship's master or station watch | Act III |
| The Flip | Putting matter into the slow state | Briefing page 1, "flipped". In passing. |
| The Floor | The root of the Vigil, just past system 40 | The Sail it operation |
| Forge | Quench's seat, at the Face. Holds the hoard. | Act VI |
| Founder | Someone who settles a world under a charter. The player. | Briefing |
| Foundry | A plant that flips matter. Owned by the Chairs, and not needed in the Seam. | Briefing page 1. In passing. |
| Fuel | A light cryogen. Cools a keel to sink and burns to brake. | Terms list from the first survey |
| The Hearth | The old settled worlds behind system 1 | Chair term. In passing. |
| The hoard | The 6,400 keels Quench has gathered at Forge | Act VI |
| Holding | Any world a founder takes beyond the charter world. Stands as security. | Briefing page 2. Terms list. |
| Instruments | The founder's own log. Measures and never interprets. | Briefing page 4 |
| Issue | One waking of a pattern under a charter. The player is issue 4. | Tally record |
| Keel | The slow-matter spine of every ship. In the Seam it is cut straight from the ore. | Briefing page 1. Terms list. |
| Keel Cutting | Research in nine grades: which keels the hall can cut, and so which ships. Grade 1 comes with the kit. | Research screen |
| Kit | The start stock and the licence for the lightest keel. It is the loan. | New Game screen |
| Lambda Chair | The oldest house in the Seam, at the Outcrop. Issued the charter and holds the lien. Holdings: Tally, Proof, Seal, Standard, Registry. | Briefing page 1 |
| Lapsed works | Another founder's abandoned holding, with a small find. New games only. | Survey or first anchor there |
| Lien | A creditor's claim on what it does not hold. The return is one. | Briefing page 2. Terms list from statement 1. |
| Light Well | Building that thaws Seam ore under control for power. Formerly Fusion Plant. | Buildings screen |
| Old works | Ancient bores capped from the inside. The map trait is still labelled "Ruins". | Survey or first anchor there |
| Open items | The instruments' list of ten unanswered questions | Inbox |
| Pattern of origin | The mind an issue is made from. For this charter, the Lambda Chair. | Registry record |
| Previous holder | Issue 3. Worked the charter world for 41 days, capped the bore, was closed, and now leads a breaker crew in the Drift. | The carried note |
| Prior occupancy | The Lambda office's term for the Absent | Proof record |
| Quench Chair | A younger house, at the Face. Takes what the founder cannot hold. Holdings: Scale, Brine, Temper, Anneal, Forge. | Briefing page 2 |
| Receivership; consolidated | Lambda's and Quench's words for a holding they have taken | A lost review |
| Record | A document recovered at a Chair holding on the first won battle | Tally |
| Regions | The Outcrop (systems 1 to 8), the Drift (9 to 16), the Gallery (17 to 24, the player's), the Dip (25 to 32), the Face (33 to 40) | The map |
| Registry | Lambda's seat. Holds the founder's file. | Act VI |
| The return | What a founder owes the issuing Chair: thirty days of current output, restated weekly. Never called. Struck at Registry. | Briefing page 2. Terms list from statement 1. |
| Review | A Chair's staged move on an undefended holding: survey, terms, fleet, arrival | Day 14 |
| The Seam | Forty systems where ore lies in the ground already flipped | Briefing page 1. Terms list. |
| Signal | Urgent pop-up for raids, reviews and strikes | First raid warning |
| Sink; surface | To depart into faster-than-light flight; to return and arrive | Fuel term. In passing. |
| Slow matter | Any element flipped below absolute zero, where light speed is a floor | Briefing page 1. Terms list. |
| The Standard | Lambda's limit on gathered keels per holding, and the holding where it is recorded | Act V |
| Statement | Lambda's weekly account of the return | Day 7 |
| Stay | A fee that postpones one Chair's collection of one holding for five days. Formerly Tribute. | Lambda's notice, day 11. Terms list. |
| Still | One body of the Vigil. It draws a keel down and leaves no wreck. | First strike. Terms list. |
| Still Line | The value of ships gathered at one world above which stills come | Standard record |
| The Tenured | The immortal few who hold the Chairs | Chair term. In passing. |
| Thaw | Slow matter reverting to ordinary matter, with a flash. Rarely complete. | Terms list, after Proof |
| Thermal floor | The lowest temperature read at a place. It falls before stills arrive. | First strike. Terms list. |
| The Vigil | What the Absent left to keep them undisturbed. It answers gathered keels, not heat and not guns. | Standard record |
| Wreck field | What a battle leaves: the keel pieces that did not thaw. Formerly debris field. | First battle |

## Review notes

Twelve places where the text, read in order, may not land as meant. They are observations from compiling this document, not from a playthrough.

### Wording

- **A repeated line.** "We see you have been busy. So have we." opens Quench's introduction on day 6 and is Quench's whole letter on day 14.
- **A repeated letter.** The Factor's act IV letter is the first-survey letter word for word. It is meant as forgetting. Nothing marks it, so it can read as a bug.
- **Two identical texts.** The instruments' entry on taking Forge and the Forge record are the same four sentences.
- **A dense first page.** Briefing page 1 explains the debt, slow matter, keels and the Seam in one paragraph.
- **"Ruins" against "old works".** The map trait is labelled Ruins. Every letter says old works.

### Words used before they are explained

- **"Closed charter"** appears in the first research entry, on day 0 or 1. The briefing no longer mentions an earlier charter, and the term Closed arrives only with the first salvage.
- **"Thaw"** is used from the first yard survey ("who thaw ships", "half thawed"). Its term arrives after Proof.
- **"The third clause"** is cited from day 6. The three clauses of the Statute are never shown in one place.
- **Cast, anchor, foundry, the Hearth, the Tenured** are used and never defined. The Chair term mentions the last two.
- **Cure and stay** are explained in Lambda's notice on day 11, without a price. The terms are added only at the first real notice, by the Factor. The price shows on the signal and the threat panel.

### Order and gaps

- **Records won out of order** show neutral wording: "previous holder" for "issue 3", "Seam matter" for "occupied matter", "The Limit" for "The Still Line". Three record texts are still exempt from the reveal check (`QUESTIONS.md` point 123, open).
- **The struck plate** ("Plate recovered from the field") depends on the player's first salvage. The Derelict hull event that would also trigger it was not built.

### Not verified

- All triggers and days come from the code and content data, on Steady.
- I did not check the label of the meeting consignment, or whether the second carried note also follows the sighting on day 23.
