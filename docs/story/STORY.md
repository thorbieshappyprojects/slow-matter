# Slow Matter 2.0: lore, naming and tone

The reference for player text. The story itself, the sector chart and the mechanics are in `slow-matter-story.md`, and the decisions on open points are in `slow-matter-open-point-proposals.md`. Version 1 is archived in `docs/archive/v1/`.

## Who knows what

Kit can read local orders, manifests and survey evidence. Coaching level changes how often Kit volunteers help. Every level preserves the charter consequences, the halfway drive explanation, hazards, evidence and endings. A Lambda scout can report alternating heat signatures only after reaching the lab. Quench sees armed hulls near Forge. Orrel learns about bypassed freight through a signed sale. Vale cares about fuel changing hands at a disputed port.

The Assay clerk records a posted offer, a captain’s quote and a completed handover separately. Goods on the apron remain at risk. Only the handover earns payment. A House carrier from Earth travels under standing orders. A lost port can change its destination, never create another ship.

## Tone

- Noir, plain and concrete. The people involved are crews, clerks, captains and Chairs with businesses to run. There are no mysteries beyond the human ones.
- House style: no exclamation marks, and no dashes in player text.
- Each sender knows only what they could know (A10):
  - Kit: the briefing, probe readings and advice.
  - The collections clerk: manifests and arrears notices.
  - The captain: cargo and operations.
  - The Chair: signs only the impound.
  - The Assay: weights, signed receipts, account settlements and guarantees.
  - Instruments: timestamped observations.
  - Crews: their own dispatches.
- Never in player text: keel, thaw, cold contact, stills, the Vigil, the floor, sinking or surfacing, the return, lien, statute, cure, stay, holding, the Tenured, casts, the Factor.

## People the founder hears from

Captain Iona Venn flies Lambda’s collections and later carries its impound orders. Eli Sato runs the harbour at Junction for Orrel. Tala Mensah is Vale’s chief engineer at Last Stop. Ren Vos runs Quench’s yard at Forge. They sign their own letters. Keep formal orders with the Chairs and the accounts with the clerk.

Kit starts by explaining what comes off the pad and when. Give the founder a chance to act before the risk comes due. Once another crew relies on the founder, Kit asks who will bring that crew home. Let a familiar document or a real missed delivery carry the change in their relationship.

## The world in one paragraph

Slow matter is iron (or another element) locked into a structure that briefly holds a distortion of space after a field is switched off. Earth foundries make it, and the Seam has it naturally in the ground. Transit drives use rings of it to shorten distances, and every transit costs fuel and needs a braking reserve. Four Houses grew from the firms that built freight between the stars: Lambda (foundries and charters), Quench (shipyards, at Forge), Vale (fuel stops) and Orrel (mail and routes home). Each is run by a Chair appointed by family trusts. The Assay weighs and certifies cargo for everyone. Breakers came from licensed shipbreakers. The founder signs a charter with the Assay for a proven claim in system 20, with Lambda supplying the claim rights, equipment loan and protection in exchange for royalties and exclusive sales.

Earth is home. Registry handles export clearance. Ships can approach the Seam from Earth even if the port has fallen. Beyond Registry the gap between stops is so long that a single set of drive rings would overheat. The Houses and the Assay keep ships with two complete sets, alternating them so each can cool. Breaker crews can travel throughout the Seam but cannot get home on their own ships. For the founder, only the Flagship has that drive. A House must be able to sustain trade across the gap. Its civilian bulk carrier needs the Flagship to cross. The four established Houses can also send armed carriers from Earth.

Under the revised charter, Lambda finances local freight because the founder must sell to its buyers. Studying the drive is permitted. Beginning work on an Earth-capable hull ends that arrangement, even if the yard never finishes it. The founder must understand this before placing the order. The equipment loan earns the founder one fare home on full repayment. Breaking earlier forfeits that right. A fare already earned survives the break. A fare carries no fixed sailing date.

See the [implementation plan](EARTH_AND_SEAM_IMPLEMENTATION_PLAN.md) for the charter and crossing rollout. The research explanation appears first.

## Assay notes and the first House charter

Use **Assay notes** on first mention and **notes** thereafter. The resource bar says **Notes**. A delivery receipt names the owner of the goods and the carrier. On Mara’s shipment, her crew receives the ore proceeds and the founder earns the freight fee. The Assay keeps settled notes safe even after Lambda issues its impound order.

The Assay acts as a neutral banking house. Independence earns the founder the right to trade under their own registration. Later, notes in reserve and a record of honoured agreements earn the Assay’s backing. A founder with a Flagship can maintain an Earth route, write a first mining charter for another crew and fund its promised passage home. The clerk signs the guarantee. The crew’s acceptance founds the player’s House. Give the founder the issuer’s copy of the agreement they once read as a borrower. If the mine fails, the founder must send the Flagship or pay for Assay passage from the reserve.

## Letters after the sponsor break (planned with the House pacts)

The Chair of Lambda signs the impound order; the collection captain carries it out. Each other House cites a docket, warning or grievance it can actually know. Quench’s yardmaster offers a loaned escort and working access to Forge for future ore. Vale’s dispatcher offers an escorted tanker for a fuel commitment. Orrel’s harbourmaster offers a convoy berth and escort to Registry for freight space and a punctual sailing. A hostile House names its ceasefire terms. A stranger gets a qualifying job. Kit compares the routes and the Assay records the agreements. Use “Secure a yard and an exit” wherever treaty access counts.

## Names in the game

A House planet taken by Occupy and kept as it was is an **annex** in player text (decided 2026-12-14; code ids keep `holding`).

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

## Glossary

The Glossary in Settings previews the first three names. Expanding it shows every entry of `packages/content/data/glossary.json`, in that order. The text of each entry is `term.<id>.name` and `term.<id>.text` in `en.json`.
