# Art needed

**Delivered 2026-12-14** (`visuals/app_ready`, wired into the app by `pnpm --filter @slow-matter/tools assets`): the Accumulator, the star, all seven trait globes (Abandoned Mine included), the charter-world-lost and total-destruction ending cards, the sector-mail and captain headers, distress call and derelict ship events, contract, capture, retake and war-ended headers, licence delivery, import and ship pickup, Registry imports, Quench yards, the scores header and the website Scores picture; new versions of convoy, harbour orders, impound order, interception, ledger, Neri's tank farm, outpost landing and the Registry exit. Waiting for their features (3.0): House Founded cards, pact agreement and forecast, ceasefire terms, Quench escort, Vale reserve tanker, Orrel convoy sailing, Assay supply guarantee, guarantee paid, crew request; not placed yet: closing statement (tall card), capped shaft, total destruction (ending not built). **Icons delivered 2026-12-14** (`visuals/icons`, notes in `visuals/docs/deliveries/icons_2026-12-14.md`): notes, collect, export, the Mara sender mark and the 16 achievement badges, earned and unearned; all wired into the app and the website Scores page. The pact, guarantee and House Founded pictures are now used by the 3.0 features.


List of 2026-12-14. Made by comparing what the app renders (`storyArt.ts`, `globes.ts`, `BuildingImage.tsx`, `UnitImage.tsx`, `Icon.tsx`, `researchIcon.ts`, the Fleet mission icons, the website build) with the ids in `packages/content/data`, `packages/core/src/records.ts` and the `letter.*` keys in `en.json`, and with the art in `packages/app/src/assets` and `visuals/`. The 2.0 brief and delivery are in `docs/story/VISUALS.md` and `visuals/ASSETS_V2.md`; the planned features are in `docs/story/HOUSE_PACTS.md`, the story chapter "A guarantee for the next crew" and `docs/BACKLOG.md`. The sealed story folders (`visuals/story/part_b_sealed/` and its identical copy in `docs/archive/v1/visuals/story/part_b_sealed/`) were opened after the owner's playtest and are reviewed in section 11 against the "Removed from the earlier story" table in `docs/story/slow-matter-story.md`.

Covered today and not listed: every building, ship and defence in content has a picture, except the Accumulator (section 5); every research id has an icon; all four Houses, Kit, the Assay, the collections clerk and Instruments have sender marks; the Independent Charter and forced sale endings have cards (the third ending borrows one, section 9); every 2.0 header in VISUALS.md (N8 to N24) is in `assets/story`.

Counts:

| Section | Items |
|---|---|
| 1. Icons | 8 |
| 2. Senders | 1 |
| 3. System view and planets | 3 |
| 4. Event and dispatch headers | 9 |
| 5. Screens and panels without art | 5 |
| 6. Website | 3 |
| 7. Sector mail and campaign letters | 17 |
| 8. House pacts, the guarantee and the first charter | 10 |
| 9. Endings | 2 |
| Total new art | 58 |
| 10. Art that exists but is not shown | 7 (not new art) |
| 11. Sealed Part B art (version 1) | 37 (14 reusable as is, 7 with changes, 16 obsolete) |

Priority: **High** is seen every session or fills a placeholder today. **Medium** is a screen or moment that shows no art. **Low** is polish.

Conventions found in the repo:

- Line icons: SVG in `visuals/icons/{group}/`, 24 × 24 viewBox, shapes inside 2.5 to 21.5, 1.5 stroke, round caps and joins, `currentColor` line, accents as `accent-cool` (#6CB7C9) or `accent-warm` (#F4C28B) classes, no title.
- Headers: 16:9 PNG at 1920 × 1080 in `visuals/headers/`, shipped as 960 × 540 jpg in `assets/story/`, subject in the middle band so a 180 px strip still reads.
- Planets and star: 627 × 627 PNG in `visuals/planets/`, shipped as 160 × 160 jpg in `assets/planets/`.
- Palette and style: flat vector, restrained gradients, no outlines, no text; #0B1020, #0F2A44, #1E5C80, cream #FFECD9, one accent (cyan or amber). See `visuals/docs/design_proposal.md`.

## 1. Icons

| Group | Item | Where it shows | Size/format | Priority | Notes |
|---|---|---|---|---|---|
| resource | `resource/notes` redraw | Notes tile in the resource bar, Assay account sheet, prices in notes (Trade, tribute, convoy offers) | 24 px line SVG | High | Drawn quickly as a placeholder (a banknote with a circle). Should sit with metal, crystal, fuel and energy as a set. |
| mission | `mission/collect` | Fleet mission picker and fleet rows for the Collect mission | 24 px line SVG | High | Reuses `mission/transport` today. |
| mission | `mission/export` | Fleet mission picker and fleet rows for Export | 24 px line SVG | High | Reuses `nav/trade` today. |
| mission | Mission icon set review | Fleet mission picker | 24 px line SVG | Low | Fleet shows `ui/` icons for transport, station, probe, raid and salvage although `mission/` versions exist. Decide on one set before drawing the two above. |
| ui | Import and Quench yard marks | Trade screen: Registry imports panel, Quench ships at Forge panel | 24 px line SVG | Medium | Both panels are headed by text only. |
| ui | Licence mark | Research screen licence line, licence delivery dispatch | 24 px line SVG | Low | No icon of its own. |
| ui | Board marks for the Scores boards (11) | Scores panel in Settings, website /scores | 24 px line SVG | Low | Ids in `BOARDS` (`records.ts`): independentCharterDays, flagshipDays, metalMine, crystalMine, fuelRefinery, shipyard, seamStudies, worlds, outputPerDay, largestExport, fortune. The mine and shipyard boards could reuse building art. |
| research | Check `trim`, `depth`, `keel_cutting` against their 2.0 names | Research screen | 24 px line SVG | Low | Open since the 2.0 brief (VISUALS.md section 1). |
| sheet | Regenerate `visuals/icons/previews/preview.svg` and `preview.png` | Design reference only | SVG and PNG | Low | Out of date since the 2.0 redraws and the notes and sender icons. |

## 2. Senders

| Group | Item | Where it shows | Size/format | Priority | Notes |
|---|---|---|---|---|---|
| senders | `senders/mara` mark | Inbox rows for letters from `letter.from.mara` | 24 px line SVG | Medium | Not in `SENDER_MARK`, so her letters show no mark. `log` maps to the Instruments mark and is covered. A portrait exists (`visuals/senders/mara.png`) but no line mark. |

## 3. System view and planets

| Group | Item | Where it shows | Size/format | Priority | Notes |
|---|---|---|---|---|---|
| system | Star illustration | Centre of the System view, the screen the game opens on | 627 px PNG source, jpg sized to fit the view | High | The view draws the star as an SVG gradient. `planets/star.jpg` (160 px) is bundled but not used. BACKLOG "System view" asks for a proper star. |
| planets | Planet globe per trait (7) | System view orbits and slot list, fleet target images | 627 px PNG, 160 px jpg | High | Globes are chosen by orbit slot only. Trait overlays exist for oreRich, crystalline, cryogenic, dense, barren and ruins (`trait*.jpg`) but are not drawn. `lapsedWorks` (Abandoned Mine) has no art at all. BACKLOG "System view" asks for planet art per trait. |
| planets | House-held planet treatment | System view, Sites list | Overlay PNG or SVG | Low | Holdings are marked by markers only. Vale and Orrel place headers exist (see section 10) and would need a matching view. |

## 4. Event and dispatch headers

| Group | Item | Where it shows | Size/format | Priority | Notes |
|---|---|---|---|---|---|
| events | `derelictShip` header | Decisions panel on Home and the event dispatch | 16:9 header | High | No picture today (`storyArt.ts`: "the derelict has none of its own yet"). Never briefed in VISUALS.md. Sealed B20 could serve with its running lights put out (section 11). |
| events | `distressCall` header | Decisions panel and dispatch | 16:9 header | Low | Uses the version 1 breaker yard (A22) as a stand-in. |
| dispatch | Licence delivery | `licenceArrived` dispatch | 16:9 header | Medium | New in 2.1, no art. |
| dispatch | Contract offered, fulfilled, missed | Contract dispatches and the contract list | 16:9 header | Medium | No art. |
| dispatch | Import or Quench ship pickup | `collected` dispatch after a Collect mission | 16:9 header | Medium | No art. |
| dispatch | Convoy arrival | `convoyArrived` dispatch, convoy badge | 16:9 header | Low | `story/convoy.jpg` exists but is used only in the Leads tab. |
| dispatch | Outpost founded | `colonyFounded` dispatch | 16:9 header | Low | `story/outpostLanding.jpg` is bundled and unused; may only need wiring. |
| dispatch | Export sold | `exportSold` dispatch | 16:9 header | Low | `registryExit` is used on the export desk only. |
| dispatch | Planet retaken, colony captured, House war ended | Those dispatches | 16:9 header | Low | No art. |

## 5. Screens and panels without art

| Group | Item | Where it shows | Size/format | Priority | Notes |
|---|---|---|---|---|---|
| account | Assay account sheet header | Account sheet opened from the Notes tile | 16:9 header | Medium | Text and the notes icon only. `story/ledger.jpg` (A19) is bundled and unused and might serve; so might sealed B05 (section 11). |
| trade | Registry imports panel header | Trade screen | 16:9 header or 3:2 card | Medium | Text only. Sealed B16 could serve with changes (section 11). |
| trade | Quench yards at Forge panel header | Trade screen | 16:9 header or 3:2 card | Medium | Text only. Ships bought there use the existing ship art. Sealed B26 could serve as is (section 11). |
| records | Achievement badges (16) | Records and achievements in Settings (ScoresPanel), website /scores | 24 px line SVG or a small round badge set, earned and unearned states | Medium | Ids in `ACHIEVEMENTS` (`records.ts`): houseFounded, paidInFull, neverShort, ownBottom, lotEighteen, passagePaid, longHaul, yardAndExit, noQuarter, held, threeHouses, brutalCharter, wide, flagship, flagshipBy30, records. None has a badge. |
| Buildings | Accumulator building picture | Planet and Buildings screens, building cards | Same as the other building pictures in `assets/buildings/` (jpg) and its source in `visuals/buildings/` | High | Added 2026-12-14; uses a copy of the Fusion Plant picture as a placeholder (`assets/buildings/accumulator.jpg`). A bank of charge cells beside the arrays. |

## 6. Website

| Group | Item | Where it shows | Size/format | Priority | Notes |
|---|---|---|---|---|---|
| site | Scores page header | playslowmatter.com/scores | 16:9 jpg like the other site art | Medium | The site copies three story headers (claimListing, workshop, kitDispatch) to its home and briefing pages; /scores has none. |
| site | Social share card | `og:image` for all pages | 1200 × 630 jpg | Low | Uses the claimListing header today, without the name or logo. |
| store | Google Play feature graphic | Play store listing | 1024 × 500 PNG or jpg | Low | Play requires one; `visuals/brand` has the hero and splash images to build from. |

## 7. Sector mail and campaign letters

Letters show a sender mark and no picture: `dispatchArt` in `storyArt.ts` returns nothing for a `letter` report. The rows below matter only if letters gain headers or the letter view is built. Where existing art fits, it is named so it is not ordered twice.

| Group | Item | Where it shows | Size/format | Priority | Notes |
|---|---|---|---|---|---|
| mail | `lambda.packingSlip` | Inbox letter | 16:9 header | Low | The wooden drill case with a brass number plate on the lid, a spare drill head beside it. |
| mail | `orrel.mailbag` | Inbox letter | 16:9 header | Low | A mail sling coming off a pad, the bag closed with Orrel's mail seal. |
| mail | `vale.reserveGauge` | Inbox letter | 16:9 header | Low | A tank sight gauge with two marks near the bottom, the lower one in amber. |
| mail | `assay.twoSignatures` | Inbox letter | 16:9 header | Low | Two different signatures on the first sheet of a claim file. Sealed B07 with the second hand changed (section 11). |
| mail | `quench.firstRing` | Inbox letter | 16:9 header | Low | An old drive ring on a Forge workbench, a stamp visible inside the ring. |
| mail | `lambda.ownersCopy` | Inbox letter | 16:9 header | Low | An old subscription form with a long column of blank signature lines, on Lambda paper (A1). |
| mail | `orrel.junctionRecord` | Inbox letter | 16:9 header | Low | `harbourOrders` (N19) fits as is. |
| mail | `vale.tankFarm` | Inbox letter | 16:9 header | Low | `nerisTankFarm` (N18) fits as is. |
| mail | `assay.openMarket` | Inbox letter | 16:9 header | Low | `registryExit` (N13) fits; a second carrier queuing at the gate would be better. |
| mail | `quench.yardGate` | Inbox letter | 16:9 header | Low | A yard order pinned to a board on Quench stock. Sealed B22 fits as is (section 11). |
| mail | `lambda.captainsCopy` | Inbox letter | 16:9 header | Low | A ship's locker with a sealed envelope beside a stack of drill-head receipts. `collectionShip` (N8) is a stand-in. |
| mail | `orrel.passageBook` | Inbox letter | 16:9 header | Low | A passage desk with a docket being stamped, an Orrel patrol ship through the window. |
| mail | `vale.whoseFuel` | Inbox letter | 16:9 header | Low | A pump crew on an empty pad at dusk, hoses coiled, nothing to fuel. |
| mail | `assay.registryWindow` | Inbox letter | 16:9 header | Low | Two lit windows facing each other across a corridor at Registry, one with a barrier arm, one with a balance mark. |
| mail | `conflictPosition` (Quench, Vale, Orrel) | Inbox letter after the founder takes a House site | 16:9 header, one per House or one shared | Low | A captured site under the founder's flag with House ships gathering at the edge of the frame. `takeoverNotice` is a stand-in. |
| mail | `lambda.collectorOrders` | Inbox letter after the break | 16:9 header | Low | `impoundOrder` (N10) fits as is; sealed B08 (the captain's ship at rest) is an alternative. |
| mail | Campaign letters | `lambda.buyers`, `kit.homeMarket`, `assay.tender`, `kit.seats`, `assay.shipment`, `clerk.repaymentPlan`, `clerk.closingStatement`, `lambda.demand.charterBroken`, the two `interceptNotice` letters | 16:9 header | Low | Turning points of the campaign that show only the sender mark. Existing headers fit most: `registryExit`, `impoundOrder`, `ledger` (A19), `interception`. |

## 8. House pacts, the guarantee and the first charter

Planned for release 3.0 (BACKLOG "Assay notes, guarantees and the founder's first charter", `docs/story/HOUSE_PACTS.md`). Nothing is built, so no screen is waiting yet; the art is listed so it can be ordered with the feature.

| Group | Item | Where it shows | Size/format | Priority | Notes |
|---|---|---|---|---|---|
| pacts | Quench escort and Forge treaty offer | Offer letter and its card in Decisions | 16:9 header | Medium | A freighter at the Forge yard gate with a small Quench escort forming up beside it. Cyan accent. |
| pacts | Vale reserve tanker | Offer letter, and the rendezvous when the fuel is transferred | 16:9 header | Medium | An escorted Vale tanker alongside a freighter at a far stop, a hose between them. Amber accent. |
| pacts | Orrel convoy sailing | Offer letter, and the departure window | 16:9 header | Medium | A line of freighters leaving a terminus on schedule with Orrel escorts. Sealed B30 fits as is (section 11). |
| pacts | Ceasefire terms | Letter from a House at war | 16:9 header | Low | A captured site and a House ship standing off with its guns cold. Sealed B08 fits as is. |
| pacts | Kit's forecast: sailing alone or with pacts | The comparison before confirming an independent dispatch | 16:9 header or 3:2 card | Medium | Three offers laid side by side on a desk with one pen. Sealed B27 fits as is (tall card). |
| pacts | Pact fulfilled, breached, expired | Pact dispatches and the agreement history | 16:9 header | Low | One shared picture is enough: a signed agreement on Assay paper with a balance stamp. |
| assay | Assay supply guarantee | The guarantee offer and the Assay account sheet | 16:9 header | Medium | The Assay clerk writing a crew's name and the covered amount, a reserve of notes set aside under a seal. |
| assay | Guarantee claim paid | Dispatch when a missed delivery is paid from the reserve | 16:9 header | Low | A crew at the Registry Assay window being paid, a carrier booked behind them. |
| charter | The crew's request | First letter of the guarantee chain | 16:9 header | Medium | A small moon with one landing pad and a drill crew waiting beside crates. The engineer can appear from behind. |
| charter | House founded | The first charter signed and the register opened under the founder's House name; also the `houseFounded` badge (section 5) | Full-screen card, 9:16 and 16:9 like the endings | Medium | The clerk handing the first copy across a counter, the register open beside it. Sealed B25 with the ORIGIN stamp removed could serve (section 11). A milestone on the scale of an ending. |

## 9. Endings

| Group | Item | Where it shows | Size/format | Priority | Notes |
|---|---|---|---|---|---|
| ending | Charter world lost | Closing dispatch for `charterWorldLost` | Full-screen card, 9:16 and 16:9 | Medium | `endingArt` gives every ending except Independent Charter the forced sale card. This ending needs its own: the charter world's first buildings under a House's lights, the founder's orders unanswered. |
| ending | Total destruction | Closing dispatch, once built | Full-screen card, 9:16 and 16:9 | Low | Planned in the story file and IMPLEMENTATION_PLAN (open point O4), not in the game. Close on the last confirmed dispatch: an empty pad and a lit console. |

## 10. Art that exists but is not shown

Not new art; listed so it is not ordered twice.

| Item | File | Waiting for |
|---|---|---|
| Kit portrait | `visuals/senders/kit.png` | A letter view with portraits |
| Mara portrait | `visuals/senders/mara.png` | The same |
| Vale and Orrel letter paper | `visuals/letters/` | A letter view |
| Vale depot, Orrel terminus | `assets/story/valeDepot.jpg`, `orrelTerminus.jpg` | A House place view |
| Field dispatch (A05), ledger (A19), outpost landing | `assets/story/fieldDispatch.jpg`, `ledger.jpg`, `outpostLanding.jpg` | Wiring |
| Trait overlays, star | `assets/planets/trait*.jpg`, `star.jpg` | System view (section 3) |
| Planet surfaces by climate | `visuals/surfaces/` | No screen uses them |
| Sealed Part B pictures marked reusable | `visuals/story/part_b_sealed/` | Resizing into `assets/story` and a moment to show them (section 11) |

## 11. Sealed Part B art (version 1)

All files in `visuals/story/part_b_sealed/`; the copy in `docs/archive/v1/visuals/story/part_b_sealed/` is byte for byte the same. Briefs are in `docs/archive/v1/STORY_VISUALS.md` Part B. These pictures belong to the version 1 story (acts 3 to 6 and the three disposal endings). Each is judged against the "Removed from the earlier story" table in `docs/story/slow-matter-story.md`: a picture is obsolete when what it shows only makes sense with a removed element, whatever its quality. None is in the app bundle.

Formats: cards and the B27 to B30 endings are 941 × 1672 (9:16), headers 1672 × 941 (16:9, under the 1920 source size but above the 960 jpg the app ships), pages 1086 × 1448, stamps 1024 × 320 PNG with an SVG each, B24 2048 × 1152 with an SVG, B33 1254 × 1254.

| ID | File | Shows | Verdict | 2.0 use |
|---|---|---|---|---|
| B1 | `B01_chapter_three.png` | A hand on a handwritten page under a desk lamp, a second sheet beside it | Reusable as is | The founder drafting the first charter, or a pact letter arriving (section 8). Tall card. |
| B2 | `B02_chapter_four.png` | A colony from orbit with a tidy formation of trails approaching | Reusable as is | A House fleet launched at an outpost (`conquestLaunched`), or an arriving convoy. Tall; needs a 16:9 crop for a header. |
| B3 | `B03_chapter_five.png` | A starfield with a smooth patch of missing stars | Obsolete | The Vigil and stills. |
| B4 | `B04_chapter_six.png` | A vast cradle hall receding into the dark | Reusable as is | A tall version of the Forge yard hall (see B26), for the Quench treaty or Quench ships at Forge. The brief's hoard of keels does not show. |
| B5 | `B05_after_the_books.png` | A closed ledger on a desk, the lamp switched off | Reusable as is | Lambda's closing statement (`clerk.closingStatement`), the forced sale, or the Assay account sheet (section 5). |
| B6 | `B06_carried_note.png` | A sheet of cheap paper, folded twice, scorched at one edge, blank | Reusable as is | Paper for a handwritten letter in a letter view: Mara's meeting letter, Anik's last letter to the Assay. |
| B7 | `B07_matching_signatures.png` | Two identical signatures under a magnifier, charter paper beside a cheap sheet | Reusable with changes | The identical hand is the removed founder reveal. With two different signatures it serves `assay.twoSignatures` or the guarantee signing. |
| B8 | `B08_meeting.png` | A scarred hull with cold guns, an open lock with a back-lit figure | Reusable as is | A House ship come to talk: ceasefire terms, a pact offer, or the collection captain (`lambda.captainsCopy`, `collectorOrders`). |
| B9 | `B09_notebook.png` | A worn lab notebook open flat, dated pencil entries | Reusable as is | Kit's Seam Studies findings, or the earlier charters' drill logs (`kit.finding.5`). Nothing in the picture is alien. |
| B10 | `B10_record_frame.png` | A file page with a punched edge and a tab, empty | Reusable as is | Frame for Assay records: receipts, the guarantee, the House register. |
| B10 | `B10_stamp_count.png`, `.svg` | Stamp: COUNT | Obsolete | Archive reveal at Tally. |
| B10 | `B10_stamp_verified.png`, `.svg` | Stamp: VERIFIED | Reusable with changes | An Assay certification stamp. The word is drawn in; player text must come from `en.json`, so redraw the frame and set the label in the app. |
| B10 | `B10_stamp_sealed.png`, `.svg` | Stamp: SEALED | Reusable with changes | Sealed sailing orders, a sealed guarantee reserve. Same change as VERIFIED. |
| B10 | `B10_stamp_standard.png`, `.svg` | Stamp: STANDARD | Obsolete | The Standard as a secret limit. |
| B10 | `B10_stamp_origin.png`, `.svg` | Stamp: ORIGIN | Obsolete | The third-Chair identity. |
| B11 | `B11_ancient_bore.png` | An ancient bore far larger than the player's, its cap bolted from below | Reusable with changes | Capped from within is removed. With the bolts facing out and a human scale, it is a previous crew's capped shaft: the Abandoned Mine trait (`lapsedWorks`), `kit.finding.5`. |
| B12 | `B12_after_proof.png` | A pale point of light in an empty field | Obsolete | The flash after Proof. |
| B13 | `B13_missing_hour.png` | A ship's paper log with a blank band where an hour should be | Obsolete | Missing time and memory loss. |
| B14 | `B14_empty_yard.png` | The breaker yard of A22, every cradle empty, lamps still on | Reusable as is | An abandoned site with a human cause: the Abandoned Mine, an evacuated outpost, a planet retaken (section 4). Pairs with `breakerYard`. |
| B15 | `B15_convoy_lost.png` | A planet limb and empty station markers where a convoy was | Obsolete | Vanished convoys without wreckage. Almost nothing in frame. |
| B16 | `B16_purchase_ledger.png` | A long purchase ledger on Quench stock, each line with a struck registration | Reusable with changes | Remove the strikes: the Registry imports panel or Quench ships at Forge (section 5). |
| B17 | `B17_frosted_cradles.png` | A cradle hall with frosted cradles, half empty | Obsolete | Cold lore and the keel hoard. |
| B18 | `B18_thermal_floor.png` | A flat trace on a screen stepping down | Obsolete | The falling thermal floor. |
| B19 | `B19_still_seen.png` | A matte absence over a planet's limb | Obsolete | Stills. |
| B20 | `B20_falling_warship.png` | An intact warship tilting into the dark, running lights on | Reusable with changes | Put the running lights out and it is the `derelictShip` event header, which has no art (section 4, High). |
| B21 | `B21_test_rig.png` | A test rig holding a broken matte fragment, wrecks around it | Obsolete | Stills. |
| B22 | `B22_sailing_order.png` | A sailing order pinned to a board on Quench stock, one long line of ships | Reusable as is | `quench.yardGate` (a yard order from Forge), or Quench ships ordered at Forge. |
| B24 | `B24_commitment.png`, `.svg` | A row of forty points of light with gaps | Obsolete | The Commitment and the forty lights; the briefing draws the chart as SVG. |
| B25 | `B25_registry_file.png` | The B10 frame with an ORIGIN stamp and a handwritten sheet clipped to it | Reusable with changes | Remove the ORIGIN stamp: the issuer's copy of the first charter, the House founded card (section 8). |
| B26 | `B26_forge.png` | A cradle hall from floor level, rows running out of sight | Reusable as is | The Quench yards at Forge panel (section 5), the Quench treaty offer. |
| B27 | `B27_the_choice.png` | A desk in the dark with three unsigned sheets and one pen | Reusable as is | The three disposal endings are removed, but three offers on a desk is the pact choice: Kit's forecast with Quench, Vale and Orrel (section 8). Tall card. |
| B28 | `B28_cap_it.png` | A row of capped bores to the horizon | Obsolete | Ending "Cap it". |
| B29 | `B29_raise_the_anchors.png` | An anchor mast lit along its height, arriving trails above | Obsolete | Ending "Raise the anchors"; casts and receivers. |
| B30 | `B30_sail_it.png` | A convoy leaving in a single line, seen from behind | Reusable as is | The ending "Sail it" is removed, but the picture is a convoy sailing: the Orrel convoy pact (section 8). Tall card. |
| B31 | `B31_the_floor.png` | Massed matte shapes hiding the stars | Obsolete | The Floor beyond system 40. |
| B32 | `B32_last_letter.png` | A single sheet of Lambda paper without letterhead, handwritten | Reusable as is | Paper for a handwritten letter, like B6. The Chair's last letter is removed; the sheet is not tied to it. |
| B33 | `B33_open_seam.png` | A small matte oval, a System view sprite | Obsolete | A still standing off every planet. |

Reusable as is: 14. Reusable with changes: 7. Obsolete: 16. B23 (still silhouettes and Still Line icons) was never delivered and is obsolete with the Vigil.
