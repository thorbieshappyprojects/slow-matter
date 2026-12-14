# Slow Matter 2.0 — visual asset delivery

This set covers the new-art requirements N1–N24 in `VISUALS.md`: **34 individual PNG artworks and 9 new SVG icons**. It contains 24 headers, 3 structure images, 2 letter papers, 2 portraits (including optional Mara), and 3 ending cards. No app integration has been performed.

## Art direction

Flat, vector-like science-fiction noir: broad geometric planes, restrained gradients, minimal surface detail, quiet industrial scenes and low light. The raster artworks follow this style; they are PNGs, not editable vector illustrations. The nine icons are native, editable SVGs.

| Role              | Hex       |
| ----------------- | --------- |
| Deep space        | `#0B1020` |
| Void blue         | `#0F2A44` |
| Orbit blue        | `#1E5C80` |
| Cream highlights  | `#FFECD9` |
| Cyan accent       | `#6CB7C9` |
| Warm amber accent | `#F4C28B` |

Each artwork uses one accent, cyan or amber, alongside the navy, blue and cream palette. Slow matter remains a state of matter; it is not represented as a crystal, element or glowing substance. The replaced structures remove the obsolete receiver and heat-soak imagery.

## Formats and resolution

The PNG artworks were created with the built-in image generator. The table distinguishes the generated resolution from the technical delivery export. Landscape and portrait exports use proportional resampling with a negligible one-pixel edge trim to reach the exact target ratio. The larger exports are **resampled from the generated originals**. Their proportions are preserved.

| Asset group       | Count | Native generated size | Delivery export size   |
| ----------------- | ----: | --------------------- | ---------------------- |
| Headers           |    24 | 1672 × 941            | 1920 × 1080            |
| Wide ending card  |     1 | 1672 × 941            | 1920 × 1080            |
| Tall ending cards |     2 | 941 × 1672            | 1080 × 1920            |
| Square buildings  |     2 | 1254 × 1254           | 1254 × 1254            |
| Square portraits  |     2 | 1254 × 1254           | 1254 × 1254            |
| Defence structure |     1 | 1536 × 1024           | 1536 × 1024            |
| Letter papers     |     2 | 1086 × 1448           | 1086 × 1448            |
| SVG icons         |     9 | 24 × 24 viewBox       | Resolution-independent |

Headers place the main subject around the central horizontal band. Check the crop anchor in the consuming layout when using a shallow, 180-pixel-high strip; secondary details can fall outside that crop. Letter papers and ending cards leave space for app-owned copy.

## Artwork filenames

Paths are relative to the delivery folder. The specified N1–N3 replacement paths are retained exactly, despite their new 2.0 display names. N4 likewise retains `icons/research/anchor_theory.svg`. The remaining names describe their scene or role.

| Brief ID | Artwork                    | Relative filename                      |
| -------- | -------------------------- | -------------------------------------- |
| N1       | Operations Centre          | `buildings/anchor_station.png`         |
| N2       | Bonded Warehouse           | `buildings/cold_vault.png`             |
| N3       | Armoured Bunker            | `defences/thermal_sink.png`            |
| N5       | Kit sender portrait        | `senders/kit.png`                      |
| N5       | Kit dispatch header        | `headers/kit_dispatch.png`             |
| N7       | House Vale letter paper    | `letters/house_vale.png`               |
| N7       | House Orrel letter paper   | `letters/house_orrel.png`              |
| N8       | The collection ship        | `headers/collection_ship.png`          |
| N9       | The claim listing          | `headers/claim_listing.png`            |
| N10      | The impound order          | `headers/impound_order.png`            |
| N11      | House Vale fuel depot      | `headers/vale_depot.png`               |
| N11      | House Orrel mail terminus  | `headers/orrel_terminus.png`           |
| N12      | Fleet sighting             | `headers/fleet_sighting.png`           |
| N13      | The exit at Registry       | `headers/registry_exit.png`            |
| N14      | Interception               | `headers/interception.png`             |
| N15      | The workshop               | `headers/workshop.png`                 |
| N16      | The pipe from the pad      | `headers/pipe_from_pad.png`            |
| N17      | South Cut                  | `headers/south_cut.png`                |
| N18      | Neri’s Tank Farm           | `headers/neris_tank_farm.png`          |
| N19      | Anik’s harbour orders      | `headers/harbour_orders.png`           |
| N20      | Mara — optional portrait   | `optional/mara.png`                    |
| N21      | The flare                  | `headers/flare.png`                    |
| N22      | Debris crossing            | `headers/debris_crossing.png`          |
| N22      | War closing a route        | `headers/route_closed_by_war.png`      |
| N22      | Pumping mine               | `headers/pumping_mine.png`             |
| N22      | Dead courier               | `headers/dead_courier.png`             |
| N22      | Exposed vein               | `headers/exposed_vein.png`             |
| N22      | Discounted cargo           | `headers/discounted_cargo.png`         |
| N22      | Coolant leak               | `headers/coolant_leak.png`             |
| N22      | Evacuation convoy          | `headers/evacuation_convoy.png`        |
| N22      | Cargo audit                | `headers/cargo_audit.png`              |
| N23      | Independent Charter — wide | `endings/independent_charter_wide.png` |
| N23      | Independent Charter — tall | `endings/independent_charter_tall.png` |
| N24      | Forced sale                | `endings/forced_sale.png`              |

## New SVG icons

All nine use a 24 × 24 viewBox, consistent 1.5-unit strokes and transparent backgrounds. This is the new N4/N6 set only. The original 79 icons previously deferred by request are not included.

| Brief ID | Icon              | Relative filename                     |
| -------- | ----------------- | ------------------------------------- |
| N4       | Outpost Logistics | `icons/research/anchor_theory.svg`    |
| N6       | Kit               | `icons/senders/kit.svg`               |
| N6       | House Lambda      | `icons/senders/house_lambda.svg`      |
| N6       | House Quench      | `icons/senders/house_quench.svg`      |
| N6       | House Vale        | `icons/senders/house_vale.svg`        |
| N6       | House Orrel       | `icons/senders/house_orrel.svg`       |
| N6       | Assay             | `icons/senders/assay.svg`             |
| N6       | Collections Clerk | `icons/senders/collections_clerk.svg` |
| N6       | Instruments       | `icons/senders/instruments.svg`       |

`icons/previews/preview_v2.svg` (not delivered) and `icons/previews/preview_v2.png` show only these nine new SVGs. They do not replace the original full icon sheet.

## Content and integration notes

- **Mara (N20)** is supplied in `optional/`. Use her portrait only if the letter view gains portraits, as specified in the brief.
- **Independent Charter (N23)** leaves a clean hull registration panel for the app to render the founder’s actual registration. No player-specific identifier was invented.
- **Neri’s Tank Farm (N18)** uses partly overpainted stencil fragments to suggest the older name, without inventing a legible name.
- **Harbour orders (N19)** contains two literal `REQUISITIONED` stamps. Other form text, ship names, depth and grade are left as abstract marks for app-owned content.
- Other documents, dockets and boards use blank form lines or abstract marks. They do not contain finished story copy.
- Kit’s portrait and dispatch header share the same compact, non-humanoid guidance-robot design. The Registry gate and Independent Charter endings share coherent rectangular gate geometry.
- The nine N22 event headers are separate files. The existing A22 breaker-yard artwork remains the brief’s distress-call asset; no additional distress-call image is included here.

## Existing icons outside this delivery

Section 1 of the brief reports these four icons as already redrawn: `ui/heat_output`, `ui/heat_capacity`, `ui/cooling`, and `research/cooling_systems`. Their source SVGs were not supplied, so they have not been recreated or included. The low-priority checks for `research/trim`, `research/depth`, and `research/keel_cutting` also remain outside this delivery. Rebuilding the original full `visuals/icons/previews/preview.svg` and `preview.png` requires that complete, updated icon collection.

## Production record

`PROMPTS.md` records all 34 artwork prompts and their reference filenames. `asset_manifest.json` records delivered and native dimensions, checksums and visual-review notes. The SVG icons were drawn directly as vector assets and therefore have no image-generation prompts. This delivery provides assets and production documentation; it does not change application code or wire the assets into the game.
