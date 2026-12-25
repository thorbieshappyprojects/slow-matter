# Slow Matter: Architecture

Status: draft 2, 2026-11-28. Written for Claude Code. Lore, naming, and tone are in [the story](story/STORY.md). Game rules in detail and all starting numbers are in `GAME_DESIGN.md`.

## 1. What is being built

A single-player, real-time space strategy game for phones, in the style of early-2000s browser games: mine resources, construct buildings, research, build a fleet, colonise planets, trade, and survive raids.

- Platforms: iOS first, Android second. It also runs in a plain browser, which is the main development and testing surface.
- Open source under the MIT licence. Offline play, optional score publishing, no game accounts, ads, in-app purchases or premium currency. Any one-time download price is handled by the store.
- Repository name: `slow-matter`.

## 2. Decisions already made

Do not reopen these without asking.

| Topic | Decision |
|---|---|
| Players | Single player only. All opponents are simulated. |
| Time | Real time. The game progresses while the app is closed. |
| Offline attacks | Attacks progress while closed. Sensors determine when the player detects Breakers. |
| Raid types | Pirate raids (loot) and conquest raids (take the planet, longer staged warning). |
| Conquest trigger | A planet whose economy has outgrown its defence for a sustained period. The exposure rating is visible to the player. |
| Raid losses | Stock above protection, ships and defences are at risk. On Hard and Brutal a victorious enemy fleet may destroy one civilian building level. |
| Conquest result | The planet is occupied, not deleted. Buildings stay mostly intact. The player can retake it. |
| Homeworld | Can be raided. The charter exceptions in section 11 allow conquest. |
| Player raiding | The player can probe and raid pirate bases, rival colonies, and trader convoys under the same combat rules. |
| Traders | Resource exchange with moving rates, visiting merchant convoys, delivery contracts. |
| Resources | Metal, crystal, fuel, plus energy as a capacity. No moons. A further resource layer comes after version 1. |
| Rivals | Abstract in version 1: growth curves and generated fleets, not a full simulation. |
| Ending | A winnable story arc, then endless play or a new sector with modifiers. |
| Pause | No vacation mode. Pause is a freeze that halts everything: no production, no timers, no fleet movement, no raids. It is allowed at any time, including while a hostile fleet is inbound. On unpausing, everything continues as if no time had passed, with every countdown where it stopped. See section 6. |
| Visual style | Noir, matching the story. Dark palette from the mood board in `visuals/`. Not hopeful or bright. |
| Licence | MIT. Permissive, so it is compatible with App Store distribution. |
| Language | English only. Text still lives in locale files. |
| Out of scope | Multiplayer, open alliances, moons (the story may mention one; it is a planet slot in play), in-game monetisation. Written House pacts after the break are in scope (`docs/story/HOUSE_PACTS.md`). |

Exact numbers (costs, timings, combat values, difficulty presets) are not in this file. Starting values are in `GAME_DESIGN.md`. They belong in content data and will be tuned with the balance bot.

## 3. Stack

- TypeScript in strict mode for everything.
- React with Vite for the UI, built as a normal web app.
- Capacitor to package the web app for iOS and Android.
- Vitest for tests, with a property-testing library (fast-check) for invariants.
- A workspaces monorepo (npm or pnpm).

Use the current stable version of each tool at setup time and check the official documentation. Do not take version numbers from this file.

Known constraint (2026-11-28): TypeScript is pinned to 6.0.x because typescript-eslint does not yet support TypeScript 7. Lift the pin when it does.

## 4. Repository layout

```
slow-matter/
  packages/
    core/       Pure game logic. No I/O, no DOM, no device APIs.
    content/    Game data as JSON, with schemas and a typed loader.
    app/        React UI, Capacitor config, ios/ and android/ projects.
    tools/      Command-line tools, architecture tests and release checks.
    site/       Static website and its font assets.
    feedback/   Optional score publishing and leaderboard service.
  docs/
    story/
    ARCHITECTURE.md
    GAME_DESIGN.md
  visuals/
    docs/        mood board, design proposal, asset prompts, delivery notes
    brand/ buildings/ ships/ defences/ planets/ surfaces/ headers/ endings/ senders/ letters/
    icons/       line icons by group, previews/
    app_ready/   art delivered at app size (story, endings, buildings, planets, website)
    archive/     superseded sources
    story/part_a/ story/part_b_sealed/   (see visuals/README.md)
```

ESLint enforces purity in `core` and `content`. The `core` tsconfig has no DOM or Node types. The architecture tests in `packages/tools/src/architecture.test.ts` resolve package imports and re-exports, including relative paths. Packages consume each other through their public entry points. The app also shares the standalone score name validator in `feedback/src/scoreName.ts`.

## 5. Layer rules

1. `core` imports nothing from `app`, the DOM, Node built-ins, or Capacitor. It can import types and data from `content`.
2. `core` never reads the clock and never calls `Math.random`. Time and randomness are passed in or derived from state.
3. `app` never changes game state directly. It sends commands to `core` and renders what comes back.
4. `tools` uses `core` and `content` exactly as `app` does. If the bot needs a back door, the design is wrong.
5. All player-facing text lives in locale files in `content`, English first. No strings hard-coded in `core`.
6. Runtime imports within `core` must stay acyclic. Keep shared calculations below command and event handlers. For example, `payments.ts` determines who pays next and `queues.ts` coordinates payment across construction, research and shipbuilding.

## 6. Time model

The game does not tick. It jumps.

- **Game time** is an integer number of seconds since the save was created.
- The state holds a **queue of timestamped events**: build complete, research complete, fleet arrival, raid warning, raid arrival, trader visit, threat evaluation, and so on.
- `advance(state, t)` processes every event with time at or before `t`, in order, and returns the new state. Handlers can schedule further events, never in the past. When no event is due, only the time changes. The app requests read-only snapshots that share unchanged data until the next event or command takes a private copy. Mutable simulation trials use independent copies by default.
- Opening the app after a week calls `advance` once. It must finish in well under a second.

### Wall clock to game time

This mapping lives in `app`, not in `core`.

- On resume, `delta = max(0, wallNow - lastWall)`. Game time advances by `delta`, unless the game is paused.
- **Pause is a freeze.** While paused, game time does not advance, so nothing happens in `core` at all. On unpausing, `lastWall` is reset to the current wall clock, so the paused period adds nothing to game time. A hostile fleet that was inbound is still inbound with the same countdown, and its warning floor is unaffected.
- While paused, only unpausing and reading a guide are allowed. Screens stay readable, but nothing can be built, queued, cancelled, sent, or traded. `applyCommand` rejects every other command with a typed error.
- A clock that moves backwards therefore adds nothing. A clock moved forwards is accepted. Clock cheating is not defended against beyond this.
- **Game time to real time.** The player sees real clock times, not game time: the header shows the day of the charter (day 1 is the founding day, counted in game time, so a pause does not count) and the local time now; reports, dispatches and intel show the local time they happened. Because pauses and the clock rate make game time and real time drift apart, the save keeps a timeline of fixed points (`wall.marks`, `WallMark` in `core/src/save.ts`): one at every pause, unpause, and clock-rate change, and one whenever the real clock strays more than a minute from it. `app/src/game/timeline.ts` turns any game time into its real time. A save without marks starts its timeline at its anchor.
- **Clock rate.** A hidden setting (five taps on "Game time" in Settings) lets this device's game clock run at x2 up to x300 of the wall clock (`clockRates` in `settings.json`) (`app/src/game/timeRate.ts`). `wallNow` above is that game clock, so everything comes sooner by the same factor, warnings and raids included, also while the app is closed. The rate is a device setting, not part of the save, and a change keeps the clock continuous. Notifications are planned on the game clock and scheduled at the real time it reaches them; clock times shown to the player are real times. The header shows the rate while it is above x1. Starting a new game sets it back to x1, so the new game runs at the game speed chosen for it; the new-game screen says so while the rate is above x1.

## 7. Core API

```ts
type GameTime = number; // integer seconds

interface GameState {
  schemaVersion: number;
  seed: number;
  time: GameTime;
  nextEventSeq: number;
  events: ScheduledEvent[];        // ordered by (time, seq)
  rngCounters: Record<string, number>;
  planets: Record<PlanetId, Planet>;
  fleets: Record<FleetId, Fleet>;
  research: ResearchState;
  factions: FactionState;          // pirates, houses, traders
  inbox: Report[];
  settings: GameSettings;          // includes paused flag
}

function newGame(seed: number, content: Content): GameState;
function advance(state: GameState, t: GameTime, content: Content): GameState;
function applyCommand(state: GameState, cmd: Command, content: Content): CommandResult;
function forecast(state: GameState, horizon: number, content: Content): ForecastItem[];
```

- `advance` and `applyCommand` never mutate their input.
- `applyCommand` assumes the state is already advanced to now. It validates, then returns either a new state or a typed error. It never throws for a rule violation.
- Reading values for display uses pure view functions such as `resourcesAt(planet, t)`. Views never change state.

Commands include: start or cancel construction, start or cancel research, build ships or defences, send a fleet on a mission, recall a fleet, trade, accept a contract, pay tribute, hire mercenaries, pause or unpause.

## 8. Determinism rules

Determinism is what makes offline warnings possible, so these are strict.

1. **Same seed and same commands at the same times give the same state**, on every device.
2. **Composition:** `advance(advance(s, t1), t2)` equals `advance(s, t2)` for any `t1 <= t2`.
3. **Event order** is by time, then by a sequence number assigned when the event was scheduled.
4. **Randomness** is counter-based: a value is a hash of the save seed, a stream name (for example `combat` or `pirate-raids`), and that stream's counter. Adding a new random draw in one system must not change results in another.
5. **Integer arithmetic** for all game quantities and times. No floating-point accumulation in state.
6. **No iteration over unordered collections** where order affects the result. Sort keys first.

## 9. Resource arithmetic

Resources are not incremented over time. Each stockpile is stored as a segment:

```ts
interface Stock {
  amount: number;   // integer units at `since`
  since: GameTime;
  ratePerHour: number; // integer
  capacity: number;
}
// amount at t = min(capacity, amount + floor(ratePerHour * (t - since) / 3600))
```

A segment is rewritten only when its rate or capacity changes, or when resources are spent or added. That happens at events and commands, never merely because time passed. This is what keeps the composition rule exact.

## 10. Forecast and notifications

There is no server, so the phone must be told in advance what will happen.

- `forecast(state, horizon)` copies the state, advances the copy by `horizon` seconds as if the player did nothing, and returns the notable events it met on the way: raid warnings, hostile arrivals, completed builds, returning fleets, trader visits.
- Because of the determinism rules, the forecast is exactly what will happen unless the player acts.
- `alertSteps` advances a single private copy through groups of simultaneous events. It reads queue state after each group and retains predicted storage fill times between reports. The app yields between groups after roughly 6 ms of foreground work. A newer save invalidates unfinished work. On backgrounding, the open game finishes a fresh forecast immediately without waiting for a UI timer. Other games share the scheduling limit and can join a completed forecast without simulating the open slot again.
- After every command and whenever the app goes to the background, `app` cancels all pending local notifications and schedules new ones from a fresh forecast. Suggested horizon: 14 days.
- Up to 60 notifications across games prioritize actionable raid, conquest, sale and decision warnings over completed battle reports. The planner uses a 14-day horizon.
- Notifications use Capacitor's local notifications plugin. Timing does not need to be exact to the second. On Android they are inexact alarms that still fire while the phone idles and may arrive up to about an hour late, so the app needs no exact-alarm permission and never sends the player to the alarm settings.
- Offer alerts from the first dispatch or Settings. Permission is requested only after a player action. Denial leaves the in-game inbox and dispatches available.
- While paused, schedule nothing.
- Several games (section 14): the games not open are forecast once at start from their saves, over the same horizon from where each was saved, and their notifications carry the game's name. They share the one limit of 60 with the open game, hostile warnings first. Renaming a game refreshes pending reminders. If storing a notification preference fails, honor the choice in memory and offer a retry in Settings.
- In the browser, urgent reports (battles, raid warnings and call-offs, conquest stages, planets changing hands) appear as a dispatch pop-up to acknowledge, and as a browser notification while the tab is hidden and the player has allowed it. The web cannot schedule notifications without a server, so these arrive only while the page is open. Permission is asked from a click: the first dispatch offers it, and Settings can turn alerts on or off.

## 11. Hostile-action invariants

Enforce these in one place in `core` and cover each with property tests.

1. Breaker flights last at least 36,000 seconds. Sensors determine the detection event, including for bonded fleets. Level 0 produces no advance notice. House conquests give at least 24 hours of staged notice.
2. Create all hostile arrivals through `createHostileArrival`. Keep launch and arrival fixed when research changes. Store a warning only when the fleet becomes visible. Existing saves without an undetected flag keep their announced fleets visible.
3. The charter world is protected except for Lambda recovery, the broken charter and a rival’s endless war. A rival may target it only after other available worlds.
4. Raids only loot unprotected stock. On Hard and Brutal a winning fleet can cost one economy building level, reported in the battle record. A dedicated collateral stream keeps other random draws stable.
5. A conquered planet keeps its record and surviving buildings. Occupation hides it from management until retaken.
6. Threat is evaluated on recurring events: every 4 hours per region for pirates, every 12 hours per house for conquest. Pirate raids key on stock above protected storage and on the deterrence line. Conquest raids key on a colony staying exposed for a sustained period. The exact rules are in section 11 of `GAME_DESIGN.md`.
7. The harder the difficulty, the shorter each Sensors level’s advance warning. Finishing Sensors can reveal a raid in flight. Undetected fleets leave no call-off report.
8. The third opponent's strikes (`CAMPAIGN.md` section 7) obey points 1 and 2 with a 10-hour floor, never change a planet's owner, never take stock, and leave no debris. Strikes are evaluated every 12 hours and key on the value of ships gathered at one planet.
9. Rival Houses answer raids with contracted Breakers. They use the normal flight and detection rules. Once commissioned they carry through even against empty stores. Capture starts a separate war. Rival takeovers can reach the charter world last in an endless war. A displaced rival commits its final reserve once. See GAME_DESIGN.md section 11.2.

## 12. Rivals in version 1

- A house is a record with a strength level that follows a growth curve over game time, shaped by the seed and by what the player does to it.
- Its colonies are map entries with a level. Their defences, stock, and fleets are generated from the level and the random stream at the moment they are probed, raided, or sent against the player.
- Generated values must be stable: probing the same colony twice without a change in level gives the same answer.
- Pirate bases and trader convoys follow the same pattern.

## 13. Content data

- Buildings, ships, defences, research, planet types, events, factions, and text live in JSON under `packages/content`.
- Every file is validated against a schema at build time and in CI. The loader produces typed objects.
- Formulas (cost by level, build time, production, speed) are named functions in `core`. Their parameters come from content. Changing a number never requires changing code.
- Lore terms must match the glossary in [the story](story/STORY.md).

## 14. Persistence

- One save is one JSON document: the `GameState` plus wall-clock bookkeeping.
- `app` defines a `SaveStore` interface with two implementations: the device filesystem through Capacitor on phones, and browser storage on the web.
- Save after every command and when the app goes to the background.
- Write to a temporary file and rename it. Keep the previous save as a backup.
- Kit stores the guidance level and lesson history in campaign settings. Contextual hints use read-only views. The app remembers the last preference for New Game. Coaching commands bypass the event and campaign checks.
- Assay pickup events in packages/core/src/broker.ts match, visit and expire sale manifests. Cargo area accounting includes physical staged stock and committed inbound goods. Captain and order IDs bind approval to a single visit.
- The Earth trip in packages/core/src/earth.ts owns the hulls until they return. Save the departure, arrival, return, cargo, proceeds and phase. Registration, distress and rescue use the same event queue. A House record retains its expedition commitment across wars.
- The app validates `schemaVersion`, save structure, event ordering, stock, fleet origins, clock fields and current content settings before catch-up. Every scheduled event and historical Inbox report needs a known kind and valid payload. Historical reports can refer to planets, fleets and contracts that no longer exist. Validate every queued job against the content catalogue, including levels, costs, unit kinds and batch progress. Running construction, research and shipyard orders each need exactly one matching completion. Apply the same state checks before rotating either backup. The pre-release cut accepts schema 102 only. Create the account, records, pacts, salvage register and fare status at campaign start. Loading never infers missing history, awards passage or reconstructs timers. A newer primary blocks automatic rollback. Unreadable slots stay occupied.
- Keep the campaign storage keys stable across compatible releases. For each schema change, add a pure one-step conversion in `packages/core/src/saveMigrations.ts` keyed by the input version. The loader applies every step in sequence to the parsed state before validation and catch-up. A missing step fails the load. Keep a frozen save under `packages/core/src/fixtures/` for each supported schema and exercise it in `saveMigrations.test.ts`. Schema 102 is the oldest supported version.
- Native files stay in the app sandbox. On iOS, `GameInfo.prepare` creates `Library/PrivateGames` and excludes the directory from backup. Android disables backup and excludes files from cloud and device transfer. Settings can export the open game to a separate JSON document. The player chooses its destination in the system document picker. The browser downloads it. No import or automatic upload is involved. Losing the device or clearing the app can remove all progress.
- Writes are serialized. A successful flush confirms the rename. After recovery the next save preserves the good copy. Retry failed saves before switching. An interrupted first rename can also recover from its temporary file. Browser games use separate local storage keys for the main and previous saves. A Web Lock allows one tab per origin because all slots share the same selection and clock. Before rotating a backup, the browser checks that the primary still matches the last value it read or wrote.
- Games in Settings uses `maxGames` slots. All slots use `campaign-gN.json` on device and `slow-matter.save.campaign.gN` on the web. Separate slot metadata, read marks and fleet drafts keep a fresh campaign independent of earlier installations. Switching pauses the old game by default. A player can keep a game running and it catches up on reopening. Manual pauses persist.

## 15. App shell

- React, mobile-first, dark theme, safe-area aware. Lists, forms, and reports. No canvas or game engine is needed for version 1.
- One store wraps the current `GameState`. A one-second UI timer re-renders time-dependent views (resource counters, countdowns) through view functions. It does not change state.
- Screens: Overview, Planet (buildings), Research, Shipyard, Defence, Fleet and missions, Galaxy map, Trade, Inbox (reports and warnings), Settings (pause, private recovery, games, alerts and Records).
- Settings includes an expandable Glossary and Build history. Building, research and unit completions remain in the shared save log for history, forecasts and the away summary. They do not appear in the Inbox, its unread counts or Home's latest reports.
- An incoming hostile fleet is always visible from every screen, with its countdown. The header banner stays small: the soonest as one line, the rest as one count line. Both lead to the Incoming list at the top of Fleet, which shows each in full, with strength, terms and the delay.
- Neither build observes screenshots or sends saves to a service. Export uses a user-initiated local copy. Native bridges cover private files, optional local reminders and the iOS version and private folder setup.
- Publishing is optional and disabled by default. Only opting in creates a random score identifier. The score endpoint receives the chosen name, identifier, slot number, game settings for the board, build, record values and achievements. Games marked assisted stay local, including after resetting the clock or turning off instant builds. Creating or opening a campaign with custom construction or research queue limits permanently marks that campaign as assisted. Filtering the speed menu alone leaves eligibility unchanged. At ×1 the stored virtual clock records when acceleration last ended. A running slot with an older save anchor is marked assisted before catch-up. Paused slots accrue no time. See [the release checklist](RELEASE.md) and [the audit](GAME_AUDIT_BACKLOG.md).

## 16. Testing and the balance bot

- Unit tests for every formula and every command.
- Property tests for the determinism rules in section 8 and the invariants in section 11, plus: resources never go negative, and a save survives a round trip unchanged.
- **Balance bot** in `tools`: scripted player policies (for example builder, turtle, raider) that play through `applyCommand` and `advance`. A run of 30 simulated days should take seconds and output metrics as JSON or CSV: resources over time, fleet size, raids suffered, losses.
- CI runs type checking, linting, tests, content validation, the web build, native asset and licence checks, and unsigned Android and iOS compilation.

## 17. Milestones

1. **Skeleton.** Monorepo, tooling, CI, empty packages.
2. **Economy core.** One planet, three resources and energy, buildings with levels and timers, `advance`, view functions, tests. Playable from the command line.
3. **Web UI** for milestone 2, with saves in browser storage.
4. **Research, shipyard, fleets, missions.** Transport and exploration first.
5. **Combat and pirates.** Probes, battle resolution, debris and salvage, pirate raids with warnings, forecast.
6. **Colonies and traders.** Colonisation, multiple planets, exchange, convoys, contracts.
7. **Houses and conquest raids.** Exposure rating, staged warnings, occupation and retaking, tribute. Then the campaign in three steps (`CAMPAIGN.md` section 13): 7a story layer and records, 7b the third opponent, 7c the finale and the sandbox rule sets. Done.
8. **iOS.** Capacitor packaging, local notifications, device saves, TestFlight. Needs a Mac with Xcode and an Apple developer account. Release steps and store texts in `RELEASE.md`.
9. **Android.** Same shell, Android project, store build.
10. **Later.** Slow-state foundries, officers, covert operatives, new sectors.

## 18. Open questions

Ask before deciding any of these.

- Whether any art beyond icons is needed for version 1. The asset list is in `visuals/docs/ASSET_PROMPTS.md`.
- The open points listed at the end of `GAME_DESIGN.md`.
