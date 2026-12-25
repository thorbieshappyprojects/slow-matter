# 2.0: assumptions made while building

Decisions I made where the story file, the proposals and the plan left a gap. Each says what I assumed and where it lives, so you can overturn it. Numbers are proposals, to playtest.

## Waves 1 and 2

- Save schema starts at 100, not 1, so an old save can never be mistaken for a new one.
- The Terms list shows the whole glossary at once, in `content/data/glossary.json`, instead of terms unlocking one by one.
- Combat stats keep their data names; the player sees Damage, Hull (Structure on defences) and Shields.
- Probe readings ("light", "even", ...) are Kit's voice.

## Wave 3: the sector chart

- House places sit on their chart system; if that system has no free planet, the nearest system that has one.
- Levels of the new places rise with distance from the charter world. Orrel: Terminus 2, Long Haul 4, Junction 6, Mailstop 8. Vale: Reserve 1, Tank Farm 3, Pump Station 5, Last Stop 7. Lambda and Quench keep their version 1 levels (Registry 9, Forge 10).
- Breaker yards keep the version 1 placement: a fixed number per region, tier by distance from the home region.
- Claim colours on the Seam strip: recognized cyan, Orrel violet, Vale amber, Quench red.

## Wave 4: collections

- The starting kit is the Operations Centre level 1, the start stock and one Courier. The loan is fixed at 150,000 value (decision O1, O2).
- Base income counts as mined (it is the claim producing).
- In good standing Lambda guards the packed loads: breakers cannot take a pad. After two short pickups, or after the break, they can. This is how "suspension of House advances" is felt (decision O7): there are no other advances in the game.
- Arrears are paid royalty first, then loan; the loan part comes off the principal.
- The carried shortfall is due at the charter world, not split across worlds.
- A make-up delivery is one command: top up this world's pad, then pay arrears from what is left.
- "Needs attention" shows a row when a pad is short before pickup.
- The idle freight hint in "Needs attention" now waits for a second world, since the starting Courier has nowhere to go.

## Wave 5: demands and sightings

- Quench's "supplied port" is any outpost; "within one system of a Quench yard" means within 1 system of any Quench place.
- Vale's "first outbound fuel sale" is a fuel sale through the Assay exchange (convoy offers do not count).
- "Withdraw" ends a Quench takeover if the warships are gone by the terms stage. Vale has no withdraw: stopping sales only prevents the next demand.
- The Required Defence is the existing takeover threshold (half a day of the outpost's production at Standard), shown on the takeover warning.
- Fleet Sighting applies to every rival House in its own zone. The line is half a day of empire production, at least 60,000; the strike is 80% of what was counted, capped by house strength, one per House every 3 days. It is called off if the ships have dispersed by the review an hour before arrival.
- Lambda's answer to an attack stays as before (none); every other House answers with a stock raid under bond.
- Waves 3 to 5 went into one commit, because they share the same files (content, locales, House code).

## Wave 6: exports and the break

- An export is a mission to any slot of system 1. It carries metal and crystal only, in Freighters or Couriers.
- Superseded by 2.1 (2026-12-14): buyers pay Assay notes into the founder's account (GAME_DESIGN.md section 3). Before 2.1 there was no money; a buyer paid in a resource the player picked.
- Lambda-buyer exports are never intercepted: they sail under Lambda's arrangement with Orrel. Only independent exports meet Orrel, and Lambda after the break.
- The warning for an interception is the export desk itself (the risk is shown before dispatch) plus the House's letter at dispatch. Exports are short flights, so no warning floor applies.
- Passage can be paid at dispatch or in flight; it costs 10% of the cargo, taken from the hold.
- Contact happens where the cargo enters the House's run of systems, as a share of the flight by system count (decision O3).
- The interception force is the larger of half the cargo value and 1.5 times the escort, capped by house strength.
- The break: an independent dispatch or an attack on a Lambda place, each confirmed in the Fleet form (decision O11). Collections stop and packed loads go back to stock.
- After the break Lambda moves against the founder's worlds in the recognized systems one at a time, every few days, the charter world included. This is what makes a forced sale possible.

## Wave 7: aims and endings

- Aim completion checks follow decision O6. "Secure Forge and Registry" counts Forge and Registry as the founder's worlds by their place names, after an Occupy.
- The Independent Charter does not end the game; play continues, and the aim line shows the ending.
- The forced sale uses the simpler rule of decision O5: no working Shipyard, and every world occupied or under a takeover. The relief window is 24 hours of game time at any difficulty.
- After the forced sale every command but pause and unpause is refused, so the save stays readable. A new game starts from Settings.
- (2026-12-12, at your request) Losing the charter world to Orrel, Vale or Quench is a third ending, `charterWorldLost`: the game is lost at once. It uses the forced sale picture until it has its own. Its texts are mine and were not checked against the sealed plan.
- The urgent warnings stay where they were (the hostile banner and the dispatches) rather than replacing the aim line.

## Wave 8: the investigation

- "Bringing the scales online" is the first Metal Mine level finishing on the charter world; "fitting the new pump" is the next building there.
- The tug's registration turns up at whichever Breaker yard is probed first, and its log arrives from the Assay archive with it. There is no separate "Request records" mission yet (decision O9 asked for one); meeting Mara happens by letter with the next convoy.
- Lot eighteen is 18,000 metal of hold space on an export. It is not part of the founder's stock and is lost if the export is intercepted (the lot stays on offer). Since 2.1 the Assay pays Mara's crew for the ore and the founder a freight fee in notes.
- Kit's warning when crews crowd a port (South Cut's lesson) is not built; the Fleet Sighting report plays that part.
- Seam Studies findings are rewritten as plain geology and charter records, one per level up to 8.
- Lead entries do not count toward the letter interval and need no business or flavour class.

## Wave 9: events

- Every event uses one framework: a decision with a deadline, whose first choice is the default. Answers are given on Home (the Decisions panel), and the inbox and "Needs attention" point there.
- All numbers are mine (`content/data/events.json`), sized in days of empire production so they scale with the game. Recurring events come every 18 hours from day 2, at every difficulty.
- Flare: sheltering takes the arrays fully offline; working through keeps half their output but burns out one Solar Array level. "Use the remaining time to load a ship" is not modelled separately.
- Debris crossing applies to any outbound fleet, not just collections (the collection ship is not a fleet). Going through loses a tenth of each stack, rounded down.
- Distress call: investigating creates a doubled wreck field at the Breaker yard, so salvaging it means facing the yard. Passing on pays a small Assay fee.
- Pumping mine and exposed vein fire once per game, on the first survey that shows such a site; their choice changes the find or the fields when that site is settled.
- Dead courier fires once, on the first salvage that collects anything.
- War closing a route stops convoys for a day either way; the local buyer sells a fifth of one world's metal for fuel at 70% of value.
- Cargo audit: unanswered, the clerk adds 0.05 days of production as metal to the next collection; answering with the receipt closes it at no cost.
- Derelict ship is an announcement with a single "Noted" choice.

## Wave 10: briefing and voices

- The new game screen explains slow matter and slow iron before signing. The five briefing pages cover the foundry test, the charter, the workshop, the sector chart and the first orders. The test shows why a drive ring works and why a mine in the Seam is valuable. Settings replays the same sequence for the original claim.
- Voices: Kit signs readings, dispatches and the investigation's interpretations; "Instruments" sign raw observations (the scale ticket); the collections clerk signs manifests, the repayment demand and the closing statement; the Chair signs only the impound order; the Assay sends copies of records; Mara writes once. Houses sign their own letters as institutions ("House Lambda").
- The signing page identifies Kit as the guidance robot supplied with the charter. The glossary has the longer description.
- The "story as the player meets it" Claude doc and the review viewer were rebuilt from the 2.0 texts after build 2.0 (9). The doc's opening "world in brief" and the section notes are mine; everything quoted is the game's own text.

## The 2.0 art (2026-12-05)

- The delivered files follow the delivery's own folder layout (`visuals/headers`, `senders`, `letters`, `endings`, `icons/senders`; the Mara portrait, first in `optional`, is in `senders` since 2026-12-14). The delivery README and prompts are kept as `visuals/docs/ASSETS_V2.md` and `visuals/docs/ASSET_PROMPTS_V2.md`, whitespace formatted by Prettier.
- The nine new icons were restyled to `currentColor` with accent classes so they recolour like the rest; their shapes are unchanged.
- Placements follow `docs/story/VISUALS.md` section 4. The foundry page uses the drive ring illustration. Kit's header goes on the final briefing page. The Charter panel picture hides once the charter is broken. The export desk shows the impound order only for an independent sale before the break. An interception is any House battle away from a planet.
- The ending dispatch is the "shown once" ending card: it already appears once and waits to be acknowledged, so no separate screen was added.
- Left for later: the Kit portrait, letter paper and Mara (no letter view), the Vale and Orrel places (no House place view).

## Saves

- The save schema is 101: games started on any earlier 2.0 build during these waves are refused ("save is from an earlier 2.0 test build"), as are version 1 saves. The TestFlight build starts a new game.
- Your version 1 playtest save on port 5173 is still copied under the browser key `slow-matter.save.v1-archive`.

## Not built

- Total destruction (decision O4).
- Wave 11: no balance pass or bot targets for the new systems yet; the numbers in `charter.json`, `exports.json`, `events.json` and the House demand and sighting blocks are first guesses.

## House pacts (planned)

The wave 7 ownership check above describes the build prior to pacts. The planned replacement checks Registry control and yard access at dispatch and delivery. A valid Quench treaty supplies the latter. [House pacts and implementation guideline](HOUSE_PACTS.md).
