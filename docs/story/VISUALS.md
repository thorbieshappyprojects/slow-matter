# Slow Matter 2.0: visuals

What the game shows today, which version 1 art still fits the 2.0 story, and the requirements for new art. Style for all new art follows `visuals/docs/ASSET_PROMPTS.md` and `visuals/docs/design_proposal.md`:

- Flat vector style, restrained gradients, no outlines, no text.
- Deep space #0B1020 and void blue #0F2A44, with orbit blue #1E5C80.
- Cream #FFECD9 highlights, one accent in cyan #6CB7C9 or warm amber #F4C28B.

Part B (`visuals/story/part_b_sealed`) may be opened since 2026-12-14; which images 2.0 can reuse is listed in `docs/ART_NEEDED.md`, section 11.

## 1. Checked and in use

### Building, ship and defence art

| Asset | 2.0 name | Verdict |
|---|---|---|
| `buildings/anchor_station.png` | Operations Centre | **Replace.** A mast with rings casting a column of light: the version 1 cast receiver. See N1. |
| `buildings/cold_vault.png` | Bonded Warehouse | **Adjust.** A half-buried bunker is right; the frost rim belongs to the old cold lore. See N2. |
| `defences/thermal_sink.png` | Armoured Bunker | **Replace.** A tower of radiator fins with vapour: the version 1 heat soak. See N3. |
| `buildings/fusion_plant.png` | Fusion Plant | Fits: a domed reactor hall. |
| `buildings/shipyard.png` | Shipyard | Fits: a hull in an open scaffold. |
| `ships/colony_ship.png` | Outpost Ship | Fits: an ark with a folded mast. The rings read as drive rings. |
| `defences/cold_screen.png`, `deep_screen.png` | Planetary Shield, Heavy Planetary Shield | Fit: emitter pylons and a dome. |
| All other buildings, ships, defences, planets | Same names | Fit. |

### Icons

| Icon | Shows | 2.0 meaning | Verdict |
|---|---|---|---|
| `ui/heat_output` | a sun with rays | Damage | **Redrawn** (2026-12-04): a crosshair, amber centre. |
| `ui/heat_capacity` | a thermometer | Hull / Structure | **Redrawn**: three layered plates. |
| `ui/cooling` | a snowflake | Shields | **Redrawn**: a shield, cyan arc. |
| `research/cooling_systems` | a snowflake in fins | Shield Systems | **Redrawn**: a shield in a dashed ring. |
| `research/anchor_theory` | a mast with two rings | Outpost Logistics | Replace later: see N4. |
| `research/trim`, `depth`, `keel_cutting` | version 1 drawings | Ship Efficiency, Transit Control, Drive Manufacturing | Check against the new names. Low priority. |
| `ui/tribute` | coins leaving a stack | Pay for a Delay | Fits. |
| `visuals/icons/previews/preview.svg`, `preview.png` | the icon sheet | | Out of date after the redraw: regenerate. |

### Story art (part A) now shown in the game

The version 1 chapter cards are no longer used and have left the app bundle. The part A pictures that fit 2.0 moments are resized into `packages/app/src/assets/story` by `pnpm --filter @slow-matter/tools assets`.

| Picture | Shown at |
|---|---|
| A12 crates and a folded drill under a work lamp | Briefing page 2, "Someone else's workshop" |
| A23 trails low on a horizon past a gun mount | Dispatch: breaker raid warning |
| A31 a notice on a lock door | Dispatch: takeover survey, terms and fleet launched |
| A28 an outpost dark but for one foreign light | Dispatch: an outpost taken by a House |
| A27 an empty depot floor | Dispatch: a raid that broke through |
| A22 a breaker yard | Dispatch: the distress-call event |
| A04 an instrument strip | Leads tab: the scale ticket |
| A03 an Assay weigh ticket | Leads tab: the ticket copy, lot eighteen delivered |
| A25 a registration plate struck through | Leads tab: the tug's log |
| A26 an Assay convoy | Leads tab: Mara's letter |
| A18 a probe's view of an ore face | Leads tab: Seam Studies findings |

Built into the bundle, not shown yet: A05 field dispatch (for a "from Kit" header), A19 a ledger column (for the collection receipt), A21 a landing (for an outpost established).

### Part A pictures retired for 2.0

These pictures show version 1 lore and are not used:

- A09 waking, A15 the withheld index, A16 a keel in a frosted cradle, A17 clock drift.
- A06 and A13 to A20, the chapter cards and their frame.
- A10 the forty lights, with two bright end points (the two-Chair order). The briefing draws the sector chart as SVG instead.

A14 (a new bore head beside a capped one) could return for the investigation if a capped bore is written in; today nothing calls for it.

## 2. New art needed

Each entry is a requirement for a generated image unless marked SVG. P1 means it fills a moment the player meets in the first hours; P2 later; P3 nice to have. "Header" art is 16:9, at least 1920 × 1080, readable when cropped to a 180 px high strip.

### Buildings, defences, icons

**N1, P1: Operations Centre** (`buildings/anchor_station.png`, square, same framing as the other buildings).
- Shows: a low, practical site office on rock. A flat-roofed control building with a lit window band, a short antenna, a cargo board or crane arm beside it.
- Must not show: a beam or column of light, rings on a mast, anything that receives.

**N2, P2: Bonded Warehouse** (`buildings/cold_vault.png`, square).
- Shows: the same half-buried bunker with a heavy circular door. Replace the frost rim with an Assay seal: a small balance mark stamped on the door, and a cyan strip light.

**N3, P1: Armoured Bunker** (`defences/thermal_sink.png`, 3:2 like the other defences).
- Shows: a squat armoured casemate with sloped plates, one short gun barrel, scorch marks on the plates. It draws and survives fire.
- Must not show: radiator fins or vapour.

**N4, P3: Outpost Logistics icon** (SVG, `icons/research/anchor_theory.svg`, 24 × 24 line style).
- Shows: three small flags on a route line, the middle one with an amber accent.

### Senders and voices

**N5, P1: Kit** (square portrait for a sender mark, plus a 16:9 header).
- Shows: Kit, the guidance robot. Compact and practical, sized to ride on a lander: a sensor head on a jointed neck, worn paint, a Lambda equipment stencil.
- Must not look like a person or a combat machine.
- Used for: Kit's dispatches, the probe reading line, the investigation's interpretations.

**N6, P2: Sender marks** (SVG set, 24 × 24, for inbox rows).
- Kit (a sensor eye), House Lambda (the level mark from A1), House Quench (the edge mark from A2), House Vale (a fuel nozzle), House Orrel (a mail seal), the Assay (a balance), the collections clerk (a ledger tick), Instruments (a dial).

**N7, P2: House Vale and House Orrel letter paper** (pages like A1 and A2).
- Vale: practical tanker stock, a fuel-stain ring in one corner, the nozzle mark.
- Orrel: a timetable form with a mail seal and a perforated stub.

### The charter and Lambda

**N8, P1: The collection ship** (header).
- Shows: a Lambda freighter on a landing pad at night. A woman in a captain's coat signs a tablet at the ramp while crates are loaded under work lamps.
- Used for: the manifest and receipt entries, the Charter panel.

**N9, P1: The claim listing** (header, for briefing page 1 "What you sign").
- Shows: a desk lamp over a survey printout and a loan schedule side by side, one line on the survey circled.

**N10, P2: The impound order** (header).
- Shows: a single sheet on Lambda paper under a hard light, a signature line at the foot, an export manifest pinned beneath it.
- Used for: the confirmation box in the Fleet form, the closing statement.

### The Houses and the map

**N11, P2: A Vale place and an Orrel place** (header, matching A29 and A30).
- Vale: a fuel depot at a far stop, tank farm and pumps under flood light.
- Orrel: a mail terminus, a berth gantry with a timetable board, a passenger ship docked.

**N12, P2: Fleet sighting** (header).
- Shows: from a ridge, a small scout ship slipping away low over an outpost port full of docked warships.
- Used for: the sighting report and the strike warning.

**N13, P2: The exit at Registry** (header).
- Shows: a clearance station at the edge of the chart, a line of freighters waiting at a lit gate, the last star of the sector behind.
- Used for: the export desk and the sale report.

**N14, P2: Interception** (header).
- Shows: a convoy of freighters with a thin escort, met head-on by a line of House warships; no explosions yet.

### The investigation

**N15, P1: The workshop** (header, replaces A12 on briefing page 2 once made).
- Shows: an underground workshop under dust. A lathe with its jaws wrapped in cloth, five work jackets on hooks by a door, a list sticking out of one pocket. A lander's foot is visible through a hatch above.

**N16, P1: The pipe from the pad** (header).
- Shows: a shelter pump fed by a long pipe with a mismatched part tag, the cut ends of the pad's coolant connection outside a small window. A handwritten log on a clipboard.

**N17, P2: South Cut** (header).
- Shows: a small ship on a pad, its outer door open. A broken enclosed walkway leads to it, and blast marks run across a tank farm. Quiet and long after; no people.

**N18, P2: Neri's Tank Farm** (header).
- Shows: fuel tanks freshly painted in Vale's colours, an older name showing through on one tank.

**N19, P2: Anik's harbour orders** (header).
- Shows: a harbour notice board, two freighter names stamped REQUISITIONED, a letter with a vein depth and grade written in the margin.

**N20, P3: Mara** (square portrait).
- Shows: a shift lead in her forties, salvage-company overalls, a chessboard under her arm.
- Only if the letter view gains portraits.

### Events

**N21, P1: The flare** (header).
- Shows: a planet's arrays at dusk with a bright flare on the star's limb, crews walking to a shelter hatch.

**N22, P2: One header each** for debris crossing, war closing a route, pumping mine, dead courier, exposed vein, discounted cargo, coolant leak, evacuation convoy and cargo audit.
- Small, quiet scenes in the same style.
- The distress call uses A22 until one is made.

### Endings

**N23, P1: Independent Charter** (full-screen card, 9:16 and 16:9).
- Shows: a freighter clearing the exit gate with the founder's own registration on its hull. Forge's yards light the distance, and Registry's gate is open.

**N24, P1: Forced sale** (full-screen card).
- Shows: the charter world at night with a House's lights on every building. A passenger ship lifts off, carrying the crews home.

## 3. Where new art would go in the game

| New art | Place in the app |
|---|---|
| N5, N6, N7 | Inbox letter rows and dispatch headers (a sender mark before the sender's name) |
| N8 | Charter panel header and collection entries in the inbox |
| N9, N15 | Briefing pages 1 and 2 |
| N10, N13, N14 | The export desk in the Fleet form, the sale report, interception dispatches |
| N11 | System view, beside a House place; Seam strip tooltip |
| N12, N21, N22 | The Decisions panel on Home and the event dispatches |
| N16 to N19 | Leads tab entries |
| N23, N24 | A full-screen ending card, shown once (the version 1 chapter card component can return for this) |

## 4. Delivered and in the game (2026-12-05)

The 2.0 art arrived as 34 pictures and 9 icons (`visuals/docs/ASSETS_V2.md`, prompts in `visuals/docs/ASSET_PROMPTS_V2.md`). Each was checked against its brief above. The icons were brought to the house SVG style: `currentColor` line, `accent-cool` and `accent-warm` classes, no built-in title.

| Art | Where the game shows it |
|---|---|
| N1, N2, N3 | Operations Centre, Bonded Warehouse, Armoured Bunker cards (replacing the version 1 art) |
| N4 | Outpost Logistics research icon |
| Foundry lab | Two iron samples at the Earth laboratory in the game and website briefing |
| Quench first drive ring | Quench’s letter about the school that bought a share in a furnace |
| N5 header | Final briefing page with the first orders |
| N6 | Sender mark before each letter, manifest and receipt in the inbox |
| N8 | Charter panel on Home, while Lambda still collects |
| N9, N15 | Charter and workshop pages of the briefing (N15 replaces A12) |
| N10 | Export desk, an independent sale before the break |
| N12 | Fleet sighting report and the strike warning |
| N13 | Export desk, otherwise |
| N14 | An interception dispatch |
| N16 to N19 | Leads tab: the pipe, South Cut's panel, Neri's receipt, Anik's orders |
| N21, N22 | The event's dispatch and its card in the Decisions panel; the flare also on the solar flare dispatch |
| N23, N24 | The closing dispatch, full screen over the ending card (wide card on wide screens) |

Not used yet: N5 portrait (`senders/kit.png`), N7 letter paper and N20 Mara wait for a letter view; N11 Vale and Orrel places wait for a House place view. The derelict ship event has no picture. A12 (landing) is still bundled, unused since N15.
