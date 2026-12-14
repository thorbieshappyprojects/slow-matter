# Review of the sealed story (version 1) against 2.0

Written 2026-12-14, after the owner lifted the spoiler restriction. It reads the sealed part of version 1 (`docs/archive/v1/STORY.md` Part 2, `STORY_PLAN_SEALED.md`, `CAMPAIGN.md`, `STORY_VISUALS.md` Part B and its art) against the 2.0 story docs in `docs/story/`, `docs/GAME_DESIGN.md` and the game as built (`packages/content/locales/en.json`, `packages/core/src/campaign.ts`, `leads.ts`, `letters.ts`, `seamEvents.ts`). Line numbers are as of today, on branch `usability-wave1` with its uncommitted changes.

## 1. Summary

- The sealed part was the whole back half of version 1: acts 3 to 6, the truth behind the Seam (an older civilisation, the Absent, waiting inside the ore and paying for it in memory), the Vigil as a third opponent, the founder as a blank copy of the Lambda Chair, a finale with three disposal endings and three sandbox rule sets. It was built in 1.0 (STORY_PLAN.md line 3 records waves 1 to 6 built on 2026-12-03 and 04) and removed in 2.0 wave 1 on 2026-12-04 (IMPLEMENTATION_PLAN.md lines 47 to 71). Nothing in the docs records a playtest past act 2.
- Status today: superseded. `slow-matter-story.md` lines 416 to 435 retire every sealed device by name, and 2.0 says there are "no mysteries beyond the human ones" (STORY.md line 7). The supernatural layer and the identity reveal are gone, with no route back.
- It is still reused, in disguise and more than the docs admit. Mara is the previous holder made human. The Leads tab is the open items list. Kit's probe readings are the Factor's lines under their old keys (`factor.assess.*`). Fleet Sighting is the Vigil's strike rule applied to Houses. Registry and Forge are still "the seats" (the aim id is `seats`). The Lambda and Quench place names survive with nothing behind them.
- On integration the verdict is good, with gaps. The removal is clean at the level of ideas: no Absent, Vigil, still, thaw or return reaches player text. Three banned words or images do survive in player text ("holding", "Even Keel", the "pale flashes" of a lost fleet). Two contradictions about the impound signature and the word "holding" sit inside the 2.0 reference itself.
- The bigger loss is structure, not lore. Version 1 had an escalation per act, records that paid out in play, and endings that changed the next ordinary report. 2.0 front-loads its story into the first week (Mara's thread closes by the first convoy after a probe reads a yard) and goes quiet after the Independent Charter. Its mid-campaign has sector mail and aims, but no turn.
- Integration has one real bug. Aim letters are only sent for the aim currently shown, so a player who founds a second outpost before the first collection (the model player does, on day 4.7) never gets Lambda's buyers letter. That is the only letter that introduces exports and notes.
- The Assay notes design (approved 2026-12-14) fits the 2.0 story well and is the strongest new idea. Several docs (ASSUMPTIONS.md, parts of GAME_DESIGN.md 11.2b and 11.2c) still describe the economy before notes.

## 2. What the sealed part contains

| Element | Where in the sealed docs | One line |
|---|---|---|
| The Absent | v1 STORY.md P2 "What is behind the Seam", "Why the Absent are waiting" | An older civilisation flipped into the Seam's ore to wait for a colder universe. The ore is occupied. |
| The bill, proximity costs | P2 "The truth"; S5, S6; CAMPAIGN 12 | Occupied matter stays cold by burning memory, its own and anything ordered nearby: clocks, logs, people. Shown as skipped entry numbers, clock drift, two weights that never close. |
| Keels are people | P2 "Keels"; S13 (`afterProof`) | Every keel is cut from occupied ore; a thaw ends the occupant. Every pale flash the player logged was a death. |
| The Vigil and stills | P2 "The Vigil"; CAMPAIGN 7; S7 | A voiceless watch that answers gathered slow matter, not heat or guns. Arrives as a falling thermal floor. Takes hulls without debris. |
| The Standard and the Still Line | Standard record; CAMPAIGN 7 | Lambda's secret limit on gathered keels per holding, shown in play as a per-planet line. Acts 2 to 4 teach stationing ships; act 5 punishes it. |
| The founder as issue 4 | P2 "The founder"; Tally and Registry records | The charter's pattern is the Lambda Chair's own mind, sent blank. The return is a debt owed to oneself, struck at Registry. |
| Issues 1 to 3 | Tally record; S8 | Two founders raided out on days 6 and 9; issue 3 worked 41 days, found the truth and capped the bore. "Lost" means turned breaker. |
| The previous holder | P2; Key texts; CAMPAIGN 6 | Issue 3, alive as a breaker master. Writes twice on paper: the carried note and the second note. "Stopping is not an answer. I tried it." |
| The meeting and the notebook | Key texts; CAMPAIGN 6 | A fuel consignment with no expiry to an empty slot; returns the first third of a paper notebook. The rest waits at Registry. |
| The Factor (sealed) | P2 "The Factor"; S11 | A 90-day posting, wrong once in public, forgets in exactly three beats, and their relief never comes. |
| Six acts, gates, fallbacks, chapter cards | P2 "The six acts"; CAMPAIGN 2, 3; S1, S12 | One question, goal, escalation and turn per act; a card per act; fallbacks so no gate depends on luck. |
| Open items | P2 "Open items" | Ten one-line questions with leads, struck through as answered. |
| Records with effects | P2 "The records"; CAMPAIGN 5; S14 | Tally, Proof, Seal, Standard, Registry (Lambda) and Scale to Forge (Quench), each won in battle and each changing play (map reveal, 41 research hours, half tribute, the Still Line, the return struck). |
| Statements of the return | CAMPAIGN 4 | Weekly figure of 30 days of current output, never payable; adds "reissue fees" after Tally. |
| The Seal schedule and clause 3 | Seal record; S4 | Four sealed clauses explain blank waking, no Chair in person, 90-day postings; clause 3 (collect what cannot be protected) cuts both ways. |
| Lambda's motive, layer 3 | S2 | The Seam is the one place a keel exists without a Chair's licence. |
| Quench's hoard and the Commitment | S3; CAMPAIGN 8; Anneal, Forge records | 6,400 keels at Forge for one sailing to the Hearth; the finale phase wears down both seats in five steps. |
| The choice and last operations | P2 "The finale"; CAMPAIGN 9 | Cap it, Raise the anchors, Sail it; each played as a different battle, the last at the Floor past system 40. |
| Epilogues | P2 "Epilogues" | Five voices per ending; the Chair's last letter is the only first-person letter in the game. |
| Sandbox rule sets | P2 "After"; CAMPAIGN 11; S10, S17 | Quiet Seam, Open Seam, Third Chair, each with its own modifiers; each ending shows in the next ordinary report. |
| Light Wells burn occupied ore | S10 | The player's own power grid becomes part of the ending's question. |
| Old works and lapsed works | S16 | Rare capped bores of the Absent against common abandoned founder sites. |
| Reveal rules and locked words | P2 "Reveal rules"; S18 | Words unlock only with the record that explains them; a content check enforced it. |
| Part B art | STORY_VISUALS.md Part B; `visuals/story/part_b_sealed` (B01 to B26) | Chapter cards 3 to 6, the carried note, the notebook, record frames and stamps, empty cradles, the thermal floor, the Registry file, Forge. |

## 3. Integration matrix

Status words: Kept as is, Kept changed, Replaced (by what), Dropped, Leftover by mistake.

| Sealed element | 2.0 docs | Shipped game |
|---|---|---|
| The Absent, occupied ore | Dropped (slow-matter-story.md line 420). Replaced by a natural mineral history (lines 121 to 123). | Replaced: Seam Studies findings 1 to 3 (`letter.kit.finding.*`) tell the geology. No leftovers. |
| Memory as coolant, log gaps, clock drift, two weights | Dropped (line 426). | Dropped. No skipped entry numbers. Clean. |
| Keels are people, thaw flashes | Dropped (lines 422, 303). | Leftover by mistake: `dispatch.wiped.body` (en.json line 860) still says "Pale flashes at the coordinates, then nothing ... nobody is left to say what held them". That is the v1 thaw image, written to be reread later. |
| The Vigil, stills, thermal floor | Dropped (line 421). | Dropped as lore. Kept changed as a rule: Fleet Sighting (GAME_DESIGN.md 11.2; ASSUMPTIONS.md line 36) is the Vigil strike almost clause for clause: a line per port, a strike sized on what was counted, called off if the ships disperse by a review an hour before arrival. |
| The Standard and the Still Line | Replaced by Fleet Sighting (slow-matter-story.md line 317). | Kept changed (above). The reversal "station ships, then do not" is still felt but never said. |
| Founder as issue 4, debt to oneself | Dropped (lines 425, 428). Replaced by a knowing signature and a finite loan. | Replaced: the briefing (`intro.sign.*`), the 150,000 loan, `Paid in Full`. |
| Issues 1 to 3 | Replaced by four prior charters (A12): Mara, Neri, Anik, South Cut. | Kept changed. South Cut's day 8 echoes issues 1 and 2; Anik's 42 days echo issue 3's 41. |
| The previous holder | Replaced by Mara (lines 61 to 87), who survived, sold out for passage and books salvage from a Breaker yard. | Kept changed. Mara writes once (`letter.mara.mara.meeting`). The carried note became the Assay's ticket copy and the tug log. |
| The meeting consignment | Replaced by "Request records" under a flag of trade (O9). | Not built: Mara's letter comes with the next convoy (ASSUMPTIONS.md line 64). Lot eighteen is the surviving special consignment. |
| The notebook | Replaced by Mara's maintenance log and shipping instructions. | Kept changed (`letter.kit.mara.pipe`, `letter.assay.mara.ticket`). |
| The Factor | Dropped (A10; IMPLEMENTATION_PLAN.md line 30). Kit takes probe readings. | Kept changed under old ids: `factor.assess.*` (en.json lines 1227 to 1239) are Kit's voice. Fine as ids. Code comments still name the Factor (`packages/app/src/index.css` line 3218, `components/IntelSummary.tsx` line 19); not visible. |
| Acts, chapter cards | Dropped (line 434). Replaced by one aim at a time (A11). | Replaced: `aim.*`, `campaign.ts` lines 18 to 26. Version 1's S1 "aims for acts" idea survives as the aim line. |
| Open items | Replaced by a Leads list. | Kept changed: Leads tab (`leads.ts`, `lead.*`). Any order, no gates, which is right. |
| Records and their effects | Dropped as reveals (line 431). Place names kept for the map. | Dropped. Tally, Proof, Seal, Standard and the four lower Quench places exist on the map with no content. Registry and Forge kept as the seats. |
| Statements of the return | Replaced by collections, manifests, receipts and a closing statement. | Kept changed: `report.collectionReceipt`, `letter.clerk.closingStatement`. |
| Charter Statute, clause 3 | Dropped (line 429). Replaced by recognized and disputed systems. | Replaced. Lambda's v1 phrase "the matter is closed" survives in `letter.lambda.closed` (line 696), harmless. |
| Lambda's motive (licence) | Replaced by royalty and control of buyers (line 135). | Kept changed: `letter.lambda.buyers`, `letter.lambda.ownersCopy`. |
| Quench's hoard, the Commitment | Dropped (line 432). Replaced by Quench needing drive rings for its yards. | Kept changed: `letter.quench.firstRing`, `yardGate`. Quench's v1 vocabulary (under-used, interest, consideration, consolidated) is kept as is in its takeover letters (en.json lines 701 to 711). |
| Three disposal endings | Dropped (line 433). Replaced by Independent Charter, forced sale, total destruction. | Replaced, but not as written: total destruction is not built, and an unplanned fourth, `charterWorldLost`, exists (GAME_DESIGN.md line 599). |
| Epilogues | Dropped. | Replaced by one ending dispatch per ending (`dispatch.ending.*`). No closing voices from the Houses or Mara. |
| Sandbox rule sets, S17 | Dropped (line 433). | Replaced by a plain sandbox after independence (GAME_DESIGN.md line 656). Sector mail stops at any ending (`campaign.ts` line 106). Nothing tells the player the Seam changed. |
| Light Wells | Replaced by Fusion Plants (line 423). | Replaced. Clean. |
| Old works, lapsed works | Replaced by Ruins and Abandoned Mine with human causes (line 427). | Kept changed: Pumping mine and Exposed vein events key on them. |
| Reveal rules | Dropped; `tools/src/reveal.ts` removed in wave 2. | Dropped. Nothing replaced its content check, so the banned word list in STORY.md line 17 is enforced by nobody (see section 6). |
| Part B art | VISUALS.md line 9: "Part B was not opened." | Unused. Some of it fits 2.0 (section 5). |

### Leftover v1 terms in player-visible text

Searched: every en.json value, `packages/site/src` and the built pages in `packages/site/dist`, and string literals in `packages/app/src` and `packages/feedback/src`, for the STORY.md line 17 list plus Absent, anchor, flip, occupancy, issue, pattern, hoard, commitment.

| Term | Where | Verdict |
|---|---|---|
| holding, holdings | en.json line 109 `planet.holding.title` "Holding of {house}"; line 110 body; line 492 `error.colonyLimitReached` "kept as holdings"; line 493 `error.holdingNoBuild`; line 494 `error.notAHolding` | A banned word, added deliberately on 2026-12-11 (GAME_DESIGN.md line 578). The two docs contradict each other. |
| Keel | en.json line 656 `convoy.evenKeel` "Even Keel" (convoy name from the v1 list) | Banned word, though here it is the ordinary idiom. Rename or exempt it explicitly. |
| Thaw flash (image, not word) | en.json line 860 `dispatch.wiped.body` "Pale flashes ... what held them" | v1 imagery the 2.0 table retires (line 422). |
| Everything else | thaw, cold contact, stills, Vigil, the floor, sinking, surfacing, the return, lien, statute, cure, stay, Tenured, casts, the Factor, Absent | No hits in player text. "stay", "return", "surface" and "closed" appear only in their ordinary senses. The site is clean. |

Code identifiers and comments with v1 words are fine and need no change: `keelCutting`, `coldVault`, `thermalSink`, `coldScreen`, `deepScreen`, `cryogenic`, `lapsedWorks`, `factor.assess.*`, the `Holding` component in `screens/Planet.tsx` line 292, the comment "Keel Cutting" in `screens/Research.tsx` line 184.

Retained on purpose and worth knowing: `game.tagline` "One planet, one charter, one debt." (en.json line 3) is the v1 act 1 chapter card line, lightly changed. It still fits.

## 4. Consistency of 2.0 as it stands

### Contradictions

1. **Who signs the impound order.** STORY.md line 13: "The Chair: signs only the impound." STORY.md line 31: "Lambda's captain issues the impound order." The export confirmation is signed "The Chair of Lambda" (en.json line 1420), but the captain's letter after the break says "You have my signature on the old drill-head receipts. You will find the same signature on the impound notice." (line 1658). slow-matter-story.md line 103 has the captain carry a letter bearing the Chair's signature. Pick one: the Chair signs, the captain serves and enforces. Then the captain's line should point to her orders, not her signature.
2. **"Holding".** Banned by STORY.md line 17 and retired as a term (slow-matter-story.md line 391), then reintroduced as a game concept and player label (GAME_DESIGN.md line 578; en.json lines 109, 110 and 492 to 494). One of the two must change.
3. **Aim letters.** GAME_DESIGN.md line 654 says the seats letter is "Kit on what a House is (a yard, an exit and a receipt)". The shipped text (en.json line 1448) correctly no longer mentions a House, because independence does not found one (GAME_DESIGN.md line 656; BACKLOG.md line 87). The doc is stale.
4. **Arrears in notes.** GAME_DESIGN.md line 626 says arrears can be paid in notes; line 629, in the same section, says "Arrears are paid only by a delivery from a world's stock". The game offers `charter.payArrearsNotes` (en.json line 1333), but the clerk's demand (line 1352) still says "arrears paid from any of your worlds".
5. **Orrel's passage.** GAME_DESIGN.md line 636 says passage is 10% of the cargo's value in notes, "no longer taken from the hold"; line 638 still says "10% of the cargo, from the hold".
6. **Assumptions before notes.** ASSUMPTIONS.md line 43 ("There is no money in the game") and line 65 (lot eighteen "earns the founder nothing") are both overturned by the notes design (GAME_DESIGN.md lines 66, 93; en.json `export.carryLot`, line 1417). GAME_DESIGN.md line 62 still heads the notes design "pending implementation" although 2.1 waves 1 to 3 are built.
7. **Endings.** slow-matter-story.md lines 230 to 236 and A7 list Independent Charter, forced sale and total destruction. The game has Independent Charter, forced sale and `charterWorldLost`, and no total destruction. `charterWorldLost` ends the game at once with no relief window (GAME_DESIGN.md line 599), against A7's principle of announced conditions and one visible relief window. Its texts were "not checked against the sealed plan" (ASSUMPTIONS.md line 58). The story file should either adopt it with a relief window or the rule should route through the forced sale.
8. **The charter definition.** slow-matter-story.md line 397 and `term.charter` say the charter is signed with the Assay. The decisions file still has "A House agreement" (slow-matter-open-point-proposals.md line 203). Minor, but it is the file the plan cites.
9. **Kit and the instruments.** STORY.md lines 10 and 15 keep Kit and the instruments as separate voices, and inbox letters honour it (`letter.from.log` "Instruments", line 1522). Dispatches from the instruments are labelled "Kit" (`dispatch.from.instruments`, line 845). The v1 rule that instruments never interpret was a good one; this label blurs it.

### Holes

1. **Aim letters are lost when aims are skipped.** `campaign.ts` lines 77 to 84 send a letter only for the aim being shown. The aim order puts the first collection (day 7) before the second outpost, and the model player founds a second world on day 4.7 (GAME_DESIGN.md line 45). For most players `letter.lambda.buyers` (en.json line 1445) never arrives, and with it the only in-world explanation of the approved buyer list, exports at the Assay quote, and notes. The same can happen to `letter.kit.homeMarket` and `letter.kit.seats`. The test (`records.test.ts` line 55) only covers the in-order path.
2. **Quench has no ore market.** `letter.quench.firstRing` ("Send clean ore and we can make the replacement here", line 1645) and `yardGate` ("If you mean to sell to us", line 1650) promise one. HOUSE_PACTS.md line 15 makes "a receipted ore delivery to its yards" Quench's evidence, and slow-matter-story.md line 190 builds the Quench offer on it. The evidence actions in `state.ts` line 807 have no such entry. The planned Quench pact can only come from a met demand.
3. **The sandbox is silent.** After independence the aims end, sector mail stops (`campaign.ts` line 106), and the guarantee and first charter are release 3.0 (BACKLOG.md line 87). The ending dispatch promises "another founder can book a passage with you" (line 1458) and nothing in play follows. `achievement.houseFounded.text` tells the player "Not yet in the game." (line 1490).
4. **South Cut's lesson has no payoff.** The story makes South Cut the reason Kit can warn about crews crowded at one port (slow-matter-story.md line 97). It is not built (ASSUMPTIONS.md line 66). This is exactly the place where the sealed S7 "reversal said aloud" belonged.
5. **Treaty access.** The story (lines 105, 232), HOUSE_PACTS.md and the aims doc speak of securing Forge "by treaty or occupation"; the game requires occupation (`campaign.ts` line 50; `aim.how.seats`). Known and documented, but STORY.md line 31 describes the pact letters as if they exist. Mark them planned there.
6. **Lambda's four lower places are empty.** Tally, Proof, Seal and Standard sit between the charter world and the exit with no story, no lead and no reason to visit, while their names still describe instruments of record.

### What does hold together

- Signing: the founder and the Assay clerk sign; Lambda is the sponsor on the schedule (slow-matter-story.md line 41; `intro.sign.body`; `letter.assay.twoSignatures`). Consistent everywhere except the decisions file.
- House founding against the Independent Charter: STORY.md line 27, slow-matter-story.md line 115, GAME_DESIGN.md 3 and 11.2d and BACKLOG.md line 87 agree that independence is the victory and the first backed charter founds the House. Only GAME_DESIGN.md line 654 is out of step.
- Mara's lot: story line 87, GAME_DESIGN.md lines 66 and 93 and `export.carryLot` agree on two entries, her crew's proceeds and a 10% freight fee (1,800 notes on 18,000 metal). Only ASSUMPTIONS.md line 65 is stale. `letter.kit.mara.lot` could name the fee to close the story's "two entries".
- Collections in notes: GAME_DESIGN.md line 626, `term.royalty`, `term.collection` and the charter panel agree. Notes pay first, ore covers the rest at 85% of the export price.
- The aim lines match A11 and O6 exactly, and the voices match A10 apart from the impound signature and the dispatch label.

## 5. What from the sealed part is worth bringing back

Each idea below has a human cause, so it fits 2.0's rule of no mysteries beyond the human ones.

1. **Say the reversal aloud.** The v1 Factor's line "For three weeks I told you to station ships. I am telling you the opposite." was the best teaching beat in the sealed plan, and 2.0 already has the rule it taught (Fleet Sighting). Add Kit's South Cut warning on the first Fleet Sighting: "Both shifts are at the pad" in spirit, naming the ships counted and the review hour. One letter, no new mechanic. Fits wave 8's unbuilt item.
2. **Records that pay, at Lambda's empty places.** Give Tally, Proof, Seal and Standard one document each, found when the founder probes or raids them (raiding is the break, which suits the late game). Human content, one play effect each, in the v1 "payoffs pay" spirit:
   - Tally: the register of claim 20. Charters issued on it, each surrendered, and what Lambda earned reselling it, Mara's works included. This is the 2.0 version of "reissue fees carried to the return". Effect: Lambda's places and garrisons shown on the map.
   - Proof: Lambda's own assay of claim 20, matching Kit's fourth finding. Effect: one Seam Studies level at half time, like a licence.
   - Seal: the captain's standing orders. Effect: delay fees against Lambda halved.
   - Standard: the approved buyer list with Lambda's resale margin. Effect: the export desk shows what Lambda's buyers really pay at home.
3. **A mid-campaign turn.** v1 gave every act a turn that changed what earlier acts meant. 2.0 has one turn, the impound. The Tally register above is a cheap second one: the player learns that Lambda took Mara's works for eleven passages and sold the same claim to them "for more than an untouched prospect" (slow-matter-story.md line 33). That reframes the first week without any secret.
4. **Mara writes twice.** The previous holder's second note ("Stopping is not an answer. I tried it.") gave the finale its weight. Give Mara a second, short letter at the impound order: she signed the works over, the founder does not have to. One letter, keyed to `breakCharter`.
5. **Each ending shows in the next ordinary report** (S17). After the Independent Charter, keep one more mail edition per House and change ordinary text: receipts headed under the founder's registration, Orrel's passage desk writing to a carrier rather than a customer, the collection captain's last letter. If pacts land, let the House that sailed with you write first. This fixes the silent sandbox cheaply.
6. **The two weights, made human** (S15). v1 had consignment reports with two weights that never closed. 2.0 already has two prices for the same ore: Lambda's credit at 85% and the Assay quote. Print both on every collection receipt ("Assay weight ... Lambda credit ..."). The gap is the story.
7. **The collection captain as the Factor's successor.** She is the one recurring person in 2.0 and she commands the interception at Registry. Give her one more beat each side of it: a letter after the interception, whichever way it went. The v1 90-day posting could return as her relief date, a dated, human version of the Factor's missed relief.
8. **Kit wrong once, in public** (S11). Kit's knowledge "ends where its records do" (line 127). Let Kit guess wrong about lot eighteen ("Lambda's, probably") and correct itself when the Assay ticket arrives. It teaches the player to weigh Kit's readings, as v1's four channels did.
9. **Leads that pay** (v1 principle 8). Anik's letter gives the vein's depth and grade. Settling her claim near Junction could carry the Exposed vein bonus. Neri's receipt could open a Vale fuel discount. Today leads pay only the achievement.
10. **Part B art.** Several sealed images carry no sealed meaning once the captions change: B16 purchase ledger (the Tally register), B25 registry file (the Independent Charter receipt or Registry place), B10 stamps (receipts), B06 the carried note's paper (letter paper N7 and Mara N20, both waiting for a letter view), B22 sailing order (Orrel's convoy slot in the pacts), B26 Forge. B17 shows empty cradles with a frost rim; it would need the frost removed, as N2 does for the warehouse. Open the folder before commissioning those N items.

### What should stay dropped

- **The Absent, memory as coolant, the Vigil, keels as people.** They contradict 2.0's premise and physics (slow matter is a stable structure that works warm). Even as an easter egg they would make every human cause in the investigation look like a cover story.
- **The founder as the Chair's copy and the debt to oneself.** 2.0's strength is that the player signed knowingly and can count what they owe. A self-owed debt undoes collections, notes and Paid in Full.
- **Log gaps, clock drift and weights that never close as deliberate oddities.** In a game with receipts and an account, a number that skips reads as a bug. The human version (item 6) keeps the theme without the doubt.
- **Three disposal endings with sandbox modifiers.** The 2.0 choice sits earlier and is better integrated: when to break, whom to sail with, whether to take Forge or sign with Quench. Consequences belong to the pacts, not to a menu.
- **Reveal rules and timed acts.** With no secrets there is nothing to lock. Discovery in any order is right for a game opened a few times a day.
- **Keep one thing from that machinery:** the content check. `tools/src/reveal.ts` enforced locked words; nothing enforces the banned list now (see fix M1).

## 6. Recommended fixes

### High

- **H1. Send skipped aims' letters.** In `campaign.ts` `aimLetters`, also send the letter of every earlier aim that was reached without being shown, once, in order. At minimum tie `letter.lambda.buyers` to the first collection receipt. Add a test with a second world founded before day 7.
- **H2. Settle the impound signature.** Decide who signs (STORY.md lines 13 and 31 disagree), then align `letter.lambda.collectorOrders` (en.json line 1658), `export.impoundSign` (line 1420) and slow-matter-story.md line 103.
- **H3. Settle "holding".** Either lift the ban for this one meaning in STORY.md line 17, or rename the label and errors (en.json lines 109, 110, 492 to 494; GAME_DESIGN.md line 578). This is a settled-list decision, so it needs the owner.

### Medium

- **M1. A banned-word check in `pnpm run check`.** A small tool in `packages/tools` that fails on any STORY.md line 17 term in en.json values, with an explicit allow list (ordinary "stay", "return"; "Even Keel" if kept). It replaces what `reveal.ts` did.
- **M2. Bring the docs up to the notes economy.** ASSUMPTIONS.md lines 43 and 65; GAME_DESIGN.md lines 62, 629 and 638; the clerk's demand (en.json line 1352) and `notes.body` (line 1394), which lists licences and passage but not collections, delays, mercenaries, imports or ships.
- **M3. Fix GAME_DESIGN.md line 654** to describe the seats letter as shipped.
- **M4. Reconcile the endings.** Write `charterWorldLost` into slow-matter-story.md and A7, or route it through the forced sale with a relief window. Say plainly that total destruction is not built.
- **M5. Give Quench an ore buyer or rewrite its letters.** Either add Forge as an export destination that records `oreDelivered` evidence for the pacts, or change `letter.quench.firstRing`, `yardGate` and HOUSE_PACTS.md line 15 to what the game can record.
- **M6. Build Kit's South Cut warning** on the first Fleet Sighting (section 5, item 1).
- **M7. Give the sandbox a voice** (section 5, item 5), at least one post-independence edition per House.
- **M8. Remove the thaw image** from `dispatch.wiped.body` (en.json line 860): keep the lost contact, drop "pale flashes" and "what held them".

### Low

- **L1.** Rename or explicitly exempt the convoy "Even Keel" (en.json line 656).
- **L2.** Label instrument dispatches "Instruments", not "Kit" (en.json line 845), or note in STORY.md that dispatches are Kit's.
- **L3.** Clean v1 traces in GAME_DESIGN.md: "Coolant" in the fuel row (line 57), "The start stock is the founder's loan from STORY.md" (line 60), and the "story arc", "house colonies" wording in section 2.
- **L4.** Update the charter definition in slow-matter-open-point-proposals.md line 203.
- **L5.** Mark the pact letters in STORY.md line 31 as planned.
- **L6.** Hide or reword "Not yet in the game." on the House Founded achievement (en.json line 1490).
- **L7.** Update VISUALS.md line 9 now that Part B may be opened, and list the reusable images (section 5, item 10).
- **L8.** Optional: give the Lambda places their records (section 5, items 2 and 3). It is the largest suggestion here and the one with the most payoff, so it belongs in the backlog as its own wave rather than as a fix.

## Status after the owner's decisions (2026-12-14)

- **Decided:** the Chair of Lambda signs the impound order; the collection captain carries it out (STORY.md, `letter.lambda.collectorOrders`). "Holding" is renamed in player text to **annex**; code ids keep `holding`. Quench's ore letters stay as they are (M5 not done).
- **Done:** H1 (skipped aims send their letters, with a test), H2, H3, M1 (banned-word check in `pnpm run check`, `packages/tools/src/bannedWords.ts`), M2, M3, M4 (charter world lost written into the story; total destruction marked not built), M6 (Kit's letter at the first Fleet Sighting), M7 (one letter each from the Assay, Orrel, Vale, Quench and the captain after the Independent Charter), M8, L1 (convoy renamed Even Ballast), L2, L3, L4, L5, L6, L7.
- **Backlog:** L8 and the other ideas of section 5 (`docs/BACKLOG.md`, "Records at Lambda's empty places").
