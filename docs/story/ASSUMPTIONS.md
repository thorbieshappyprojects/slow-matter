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
