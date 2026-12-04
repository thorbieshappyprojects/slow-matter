# Slow Matter 2.0: lore, naming and tone

The reference for player text. The story itself, the sector chart and the mechanics are in `slow-matter-story.md`, and the decisions on open points are in `slow-matter-open-point-proposals.md`. Version 1 is archived in `docs/archive/v1/`.

## Tone

- Noir, plain and concrete. The people involved are crews, clerks, captains and Chairs with businesses to run. There are no mysteries beyond the human ones.
- House style: no exclamation marks, and no dashes in player text.
- Each sender knows only what they could know (A10):
  - Kit: the briefing, probe readings and advice.
  - The collections clerk: manifests and arrears notices.
  - The captain: cargo and operations.
  - The Chair: signs only the impound.
  - The Assay: weights and receipts.
  - Instruments: timestamped observations.
  - Crews: their own dispatches.
- Never in player text: keel, thaw, cold contact, stills, the Vigil, the floor, sinking or surfacing, the return, lien, statute, cure, stay, holding, the Tenured, casts, the Factor.

## The world in one paragraph

Slow matter is iron (or another element) locked into a structure that briefly holds a distortion of space after a field is switched off. Earth foundries make it, and the Seam has it naturally in the ground. Transit drives use rings of it to shorten distances, and every transit costs fuel and needs a braking reserve. Four Houses grew from the firms that built freight between the stars: Lambda (foundries and charters), Quench (shipyards, at Forge), Vale (fuel stops) and Orrel (mail and routes home). Each is run by a Chair appointed by family trusts. The Assay weighs and certifies cargo for everyone. Breakers came from licensed shipbreakers. The founder signs a Lambda charter for a proven claim in system 20, with a loan for the equipment and a royalty on what it mines.

## Names in the game

Internal ids stay as they were. Only the player text changed.

| Player name | Internal id | Kind |
|---|---|---|
| Operations Centre | `anchorStation` | building |
| Shipyard | `shipyard` | building |
| Fusion Plant | `fusionPlant` | building |
| Bonded Warehouse | `coldVault` | building |
| Automated Works | `nanoforge` | building |
| Recovery Dock | `salvageYard` | building |
| Drive Manufacturing | `keelCutting` | research |
| Transit Control | `depth` | research |
| Outpost Logistics | `anchorTheory` | research |
| Weapons Engineering | `heatProjection` | research |
| Shield Systems | `coolingSystems` | research |
| Structural Engineering | `hullCapacity` | research |
| Salvage Engineering | `salvageTechniques` | research |
| Ship Efficiency | `trim` | research |
| Survey Probe | `probe` | ship |
| Outpost Ship | `colonyShip` | ship |
| Armoured Bunker | `thermalSink` | defence |
| Planetary Shield | `coldScreen` | defence |
| Heavy Planetary Shield | `deepScreen` | defence |
| Establish Outpost | `colonise` | mission |
| Icy | `cryogenic` | trait |
| Abandoned Mine | `lapsedWorks` | trait |
| Damage, Hull or Structure, Shields | `heatOutput`, `heatCapacity`, `cooling` | combat stats |

Other buildings, research, ships and defences keep their names. Player worlds beyond the charter world are outposts, and "claim" means the legal mining right. Houses are House Lambda, House Quench, House Vale and House Orrel. The officeholder is the Chair of Lambda, and so on. A House's warning sequence is a takeover warning. The player's answers are Reinforce and Pay for a Delay.

## Places

The forty systems and their claims follow the sector chart in `slow-matter-story.md`. The five regions keep their names: The Outcrop, The Drift, The Gallery, The Dip, The Face.

House places:

- **Lambda:** Registry, Tally, Proof, Seal, Standard.
- **Orrel:** Mailstop, Junction, Long Haul, Terminus.
- **Vale:** Reserve, Tank Farm, Pump Station, Last Stop.
- **Quench:** Scale, Brine, Temper, Anneal, Forge.

Outpost names, drawn in an order set by the seed:

- **General pool:** Red Ridge, West Cut, High Plain, Copper Hill, Split Rock, Dry Creek, New Field, Long Reach, Three Forks, Dust Bay, Round Hill, Crosswind, Second Light, Long Dawn, Far Lamp, Morning Watch, Quiet Harbour, Landfall, Patience, Lantern, Low Sun, Stillwater, Waymark, Good Landing.
- **Icy worlds only:** Rime, Hoarfrost, Firn, Verglas, Sastrugi, Polynya, Graupel, Serac, Nunatak, Cirque, Tarn, Moraine. When these run out, Icy worlds take general names.

## Terms

The Terms list in the Inbox shows every entry of `packages/content/data/glossary.json`, in that order. The text of each entry is `term.<id>.name` and `term.<id>.text` in `en.json`.
