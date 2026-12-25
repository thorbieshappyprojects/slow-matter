# Slow Matter · Game and code audit

**18 December 2026 · app 2.1.0 · usability-wave1 · audit baseline `2424aec`**

**Release status** · The fixes are in the working tree. Hold the store release for the signed build, upgrade, traffic and device checks below. No upload, remote deployment or deletion of historical reports has been performed.

The first priority was to make a promise on the screen match what happens in the game. The audited version could collect another 64,604 against a one-note loan, grant independence to a Survey Probe for a sale worth zero and deny it on the last voyage covered by a Quench treaty. The new rules protect the last payment and the last qualifying shipment.

Preserve the strongest connection between the story and the work. The player measures ore on someone else’s scales, discovers why the pad failed, ships the missing cargo and eventually decides what another crew can expect from them. The physical letters, ordinary voices, navy and amber illustrations and distinction between independence and founding a House carry that story.

## Local-only release

The owner chose private on-device recovery, voluntary local reminders and voluntary score publishing. Normal play, catch-up, Records and recovery require no account, network or permission grant. **This is an offline game with two optional features.** Enabling notifications can invoke the OS prompt. Publishing needs network access. Neither option is required for play.

| ID | Change in this working tree | Verification still needed |
|---|---|---|
| C01, C07 | Bundled assets, explicit plugin list, release defaults and a content security policy restricting connections to packaged content and the score endpoint. | Inspect signed WebView behavior and traffic on a fresh install and upgrade. |
| C02 | Keep public scores. Opt-in generates the random player number. Disabling cancels pending requests. Only the chosen name, random identifier, game slot, board settings, build, records and achievements are submitted. Assisted and previously imported games stay local. | Confirm consent survives real upgrades and score changes retry safely offline. No real score was sent during the audit. |
| C03 | Removed the screenshot observer, report form, capture bridge, client transport, server intake, share fallback and report retrieval script. The revised service returns 404 for the retired route. Older test reports retain the historical policy. | Deploy the service and site through the normal release process. Existing installations and server data have not been changed. |
| C04 | Keep optional local notifications and in-game dispatches. Use inexact Android alarms. Prefer current threats, deadlines and decisions over completed battles. | Exercise permission denied, allowed and revoked, including reboot and switching games. |
| C05, C06 | No external file import, export, share plugin or Android file provider. Private recovery uses the last successful revision. iOS migrates known files to a directory marked excluded from backup. Android disables backup and excludes cloud and device transfer. | Verify migration and platform backup behavior on real devices. **Uninstalling or losing the device can lose every game.** |
| C08 | CI and `pnpm run check` inspect the built JavaScript, policy, platform declarations, data exclusions and native dependency lists. The additional `--native` check compares copied assets and generated plugin lists. | Run it with the actual Gradle merged manifest and inspect the signed packages. See [RELEASE.md](RELEASE.md). |

### Remaining work in dependency order

Each row names the earlier work it relies on. The labels C01–C11 cover engineering and 01–29 cover gameplay, story, visuals and balance. The numbered findings below are retained as regression cases, including observations that the patches have already corrected.

| Priority | After | Remaining work and acceptance |
|---|---|---|
| P0 · Device release | C01–C09, 01 | Build and inspect both signed apps. On clean installs and upgrades, play offline, deny notifications, switch five slots, simulate write failure, reopen and restore. Verify no report UI, sharing route, automatic score request or unexpected permission. Exercise the one allowed endpoint with consent in a test environment. |
| P0 · Service rollout | C02, C03 | Release the score service and policy together. Confirm the retired route rejects uploads and the public board keeps existing legitimate records. Respect the separate retention process for older submissions. |
| P1 · Phone review | 08–17, 24–26 | Test 320, 390, 430 and 768 px layouts, enlarged text, screen readers and reduced motion. Verify each warning reaches a live control. Review the close-up evidence, cropped scenes and heavy ship silhouettes with players. |
| P1 · Reliability | C09–C11, 12, 27 | Repeat the host measurements on a lower-end phone with five games. Interrupt resume, test repeated background transitions, full storage, clock changes and recovery from actual filesystem errors. Expand nested save validation and component coverage using any failed cases. |
| P2 · Campaign and balance | 01–16, 18–23, 28 | Repeat conquest, treaty and sponsored campaigns across more seeds and attendance patterns. Measure missed windows, rebuilding time and the first useful action between pickups. Complete mixed-force combat trials and human walkthroughs before tuning the four owner decisions below. |
| P2 · Story and artwork | 15–17, 24–26 | Test clue order and ending comprehension with new players. Review the source export margins and small ship recognition against the existing mood board. Keep the fixed charter terms until the owner decides to extend them. |
| P3 · Release record | All above, 29 | Record device models, OS versions, actual signed build numbers and campaign outcomes alongside this source-level baseline. |

### Implementation ledger

| Audit items | Implemented and checked in source |
|---|---|
| 01, C09, C10 | Serialized writes, failure and retry handling, preservation of good recovery copies, interrupted first save, newer-version protection, occupied unreadable slots, guarded switching, structural validation and suspended hidden ticks. |
| 02, 08 | Count arrears, open claims and notes once against principal. Reconcile legacy overbilling, release excess reserves and pads, use the same discounted shortfall on Home and Charter, and show each pad’s actual and required load. |
| 03–05, 07, 09, 19, C11 | Require paid freight, reserve lot eighteen once, bind pact obligations to dispatch, honor the last eligible load, block redundant passage, reschedule delayed encounters and cap surviving cargo. The desk and order use the same hold calculation. The receipt shows actual deductions and the departure estimate if changed. |
| 06, 10, 11 | Restore missing offer deadlines, allow a fresh request after expiry or default, protect contract identity and calculate a legal fleet, cargo, fuel, berth and arrival plan. Show the fee, reserve and hold space before signing. Include round-trip fuel once the ships are available, prefill a swap for review and show the reserve release on delivery. Suppress duplicate dispatch prompts while an adequately loaded flight is on time. |
| 12–17 | Preserve endings through a busy inbox. Retire resolved pop-ups and avoid marking unrelated mail read. Expand Home actions, remove impossible prompts, include earlier orders in previews, distinguish interceptions from lost worlds and explain treaty victory. Improve contrast, focus behavior, zoom and number presentation. |
| 18, 20–23 | Add treaty, conquest and separate export and licence policies. Track campaign events and attacker types. Correct the neutral mine payback figures. Explain draws and Garrison Ship survival separately from losses. No open balance setting was changed. |
| 24–26 | Supply alternate records when a pickup or probe is lost to the story, revise the ticket and ending, explain fixed House terms and passage reserve, map letter art, allow larger clue views and mask bright thumbnail edges. |
| 27–29 | Reuse a single draft during a forecast, avoid deep copying immutable report bodies, keep a local best Fortune after independence and subtract imported stock once at purchase. Update [rules](GAME_DESIGN.md), [architecture](ARCHITECTURE.md), [website](WEBSITE.md) and [release steps](RELEASE.md). |

### Verification after the fixes

- **Automated checks.** `pnpm run check` passed all 455 tests across 53 files, type checking, lint, formatting, content checks for 19 buildings and 1,815 messages, both production builds and the release check. The scores service ran in memory without a listening socket. No real server requests or device consent actions were used. The production build separates the simulation, rules and language data, UI runtime and application. All modules are packaged locally. The largest JavaScript module was 332.81 kB before compression.
- **Screen behavior.** React rendering tests cover the opening bill and Records, a fuel swap without automatic payment, and a signed guarantee from Home through Trade and Fleet to the receipt. A loaded flight suppresses the duplicate order. Core tests cover missing ships, delays and short cargo. Rendering markup does not measure layout, taps or screen reader behavior.
- **Native limits.** Capacitor sync and `release:check --native` passed for Android and iOS. Both copied asset trees matched the production build byte for byte. The Swift bridge type-checked against the cached iOS libraries. A reconstructed Android merge with 43 dependency inputs retained Internet, notification, boot and wake-lock declarations plus the app’s signature-protected receiver permission. It excluded storage, phone state and exact alarms. Gradle could not acquire its local lock socket. Xcode’s package sandbox could not start. No signed native run or packet capture was possible here.
- **Save and return.** Six saved campaigns spanning the opening through independence decoded successfully. On the original day-14 save, the notification planner selected all 47 actionable warnings among 109 candidates within its budget of 60. The dispatch history remains available without OS permission.
- **Victory.** The owner confirmed that the local route is valid. In a guided replay from seed 9’s day-36 checkpoint, a paying Freighter sailing from Registry qualified for the Quench job. A second paid local delivery with yard rights secured independence at game second 3,581,799. A third enabled the guarantee. The founder financed and delivered the fuel, registered Shift Eleven, retained 20,000 in passage reserve and earned 2,500 after a week. Probe-only orders were refused. This is a feasibility demonstration and does not establish a typical finish time.

### Automated campaign routes

Both 85-day Steady campaigns on seed 9 reached independence, founded a House and received a royalty through ordinary commands. Earlier runs had stalled at the guarantee. The automated player now uses the same planner as the crew panel to stage one full load, pay for the flight and wait for delivery. Times are elapsed game days.

| Route | Independence | House founded | First royalty |
|---|---:|---:|---:|
| Treaty | 42.02 | 59.625 | 66.625 |
| Conquest | 49.23 | 69.625 | 76.625 |

The treaty run founded its House ten days earlier on this seed. Each route also made different economic choices. One pair demonstrates feasibility and verifies the seven-day payment interval. More seeds and human playtests are needed to estimate typical pacing.

Reproduce from `packages/tools` with `node --import tsx src/bot.ts --difficulty standard --policy treaty --seed 9 --days 85 --json` and repeat with `--policy conquest`. The JSON includes rejected commands, first contacts and threat categories.

### Growth after settlement fixes

The seven configurations below used the same 12 seeds and four daily visits as the original audit, for 84 runs of 36 days. Figures are separate medians. Output is the theoretical daily value at current positive rates before storage caps and downtime. No game tuning changed. The pre-change tables remain in [evidence and reproduction](#evidence-and-reproduction) for comparison.

| Difficulty and policy | First colony, day | Worlds on day 28 | Daily output on day 28 |
|---|---:|---:|---:|
| Steady · model | 4.03 | 9.5 | 5,477,184 |
| Steady · freight | 3.865 | 9.5 | 5,622,972 |
| Steady · turtle | 4.03 | 8.5 | 5,182,776 |
| Steady · raider | 4.03 | 8.5 | 5,182,776 |
| Calm · model | 3.53 | 13 | 8,829,072 |
| Hard · model | 4.085 | 8 | 4,370,688 |
| Brutal · model | 5.03 | 8.5 | 3,676,896 |

An additional 24 Steady runs separated exports and licences on the same seeds through day 28. The net earnings column measures current eligible earnings before the board opens. The combined policy earned the most, while the licence-only policy had the highest median output. Different contract and combat outcomes still affect these samples. There is no basis here for increasing licence prices.

| Policy | Exports | Licences | Net earnings | Research levels | Daily output |
|---|---:|---:|---:|---:|---:|
| `model` | 0 | 0 | 226,906 | 122 | 5,477,184 |
| `exportsOnly` | 6.5 | 0 | 564,862.5 | 122.5 | 5,044,272 |
| `licencesOnly` | 0 | 13 | 400,529 | 121.5 | 5,775,504 |
| `freight` | 3.5 | 13 | 818,346 | 121.5 | 5,622,972 |

### Long campaign measurements

Seed 1, Steady model, one local Node process on the audit host. Timings are single observations in milliseconds, rounded. At each checkpoint the state after one 14-day advance was deeply equal to the state after two seven-day advances. This checks simulation equivalence. Mobile storage and UI latency still need measurement.

| Day | Reports | Save characters | Encode | Decode and repair | Advance 14 days | Plan 14 days of alerts |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 36 | 19,263 | <1 | <1 | 27 | 27 |
| 28 | 2,731 | 638,182 | 2 | 3 | 111 | 213 |
| 90 | 6,191 | 1,489,212 | 6 | 7 | 198 | 397 |
| 180 | 8,647 | 1,994,305 | 7 | 8 | 173 | 349 |

## Original audit and regression scenarios

The remaining sections describe the **pre-fix build** at `2424aec`. “Current” and “today” below refer to that snapshot. The owner decisions and implementation ledger above take precedence. The detailed findings are test scenarios, not a second list of open defects.

[Game blockers](#game-blockers) · [Next playable build](#next-playable-build) · [Balance, story and art](#balance-story-and-art) · [Long campaigns](#long-campaigns) · [Evidence and reproduction](#evidence-and-reproduction) · [Owner decisions](#decisions-reserved-for-the-owner)

### What the checks established

| Check | Result | Interpretation |
|---|---|---|
| Source and release bundle | Built Vite with `VITE_TEST_MODE=false`. The score endpoint, feedback endpoint and scores page are present in release JS. Jost, game data and art are bundled. | Code can be removed without replacing a runtime content service. A URL string alone does not demonstrate traffic. |
| Isolated network test | Real score functions, release flag, empty mock storage and an in-memory replacement for `fetch`. A fresh call created `slow-matter.scores` and issued zero requests. Enabling publication and calling again produced one POST. | Opt-in works for the tested path. A saved opt-in still allows an automatic upload. No real request or score was sent. |
| Feedback test | Called the upload function with dummy values and the same mock. Captured picture, optional save, device, game, screen, clock rate, note, timestamp and build fields. | The transport exists. The UI requires an eligible build and a user action to send. This test did not simulate an iOS screenshot. |
| Android | Reconstructed the merge from the current app manifest, application ID, SDK 24/36, version 2.1 and 45 cached dependency manifests identified in the last release merger report. Tested two changes in scratch copies. | Direct Android Manifest Merger output is evidence about declarations. A clean packaged application still needs verification. |
| iOS | Read the target settings, Swift plugins, `Info.plist`, `PrivacyInfo.xcprivacy`, Swift package dependencies and locally staged web assets. | No native runtime capture or signed entitlement inspection. The notification and screenshot code is present. |

**Android permissions experiment**

| Manifest inputs | Android system permissions requested |
|---|---|
| Current app plus cached libraries | `INTERNET`, `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK` |
| Omit the app's two permission lines, turn backup off and remove its file provider, retaining all libraries | `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK` |
| Same scratch changes, also omit the Local Notifications, Share and Preferences plugin manifests | None in this merge |

The app's `tools:node="remove"` directive excludes `SCHEDULE_EXACT_ALARM`. AndroidX also declares a package-specific `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` with signature protection. This guards the app's own receivers and grants no Android system privilege. Keep the protection. Check the final package for every platform permission and exported component.

## Game blockers

**P0** · Protect progress, account balances and campaign outcomes.

### 01 · Keep a recoverable save through a failed write

**After — none · Fixture and trace · Storage**

`game/fileSaveStore.ts` changes the in-memory current save before the disk write finishes. A failing writer followed by two identical saves produced one write attempt, one error callback and two resolved `flushed()` calls. Loading returned the new text. A second risk is rotating an unreadable primary over the last good backup after recovery. `core/src/save.ts` accepted a save envelope containing only `schemaVersion: 101` inside `state`.

Separate pending and durable revisions. Only rotate a validated previous version. Surface failed writes, retry unchanged content and show a clear recovery state when only volatile memory is available. Validate required state and references before replacing a game. Respect the existing save-version boundary.

**Pass** — Fail backup write, temporary write and rename separately. Kill and reopen after each step. A valid version survives, the last-saved indicator is truthful, retry succeeds and a malformed import leaves the active game intact.

### 02 · Cap the equipment loan across every payment channel

**After — none · Replay · Economy**

Steady seed 1 on day 36 had 149,999 paid, 1 outstanding and loan arrears of 6,221 metal plus 38,922 crystal. One `makeUpDelivery` from `p1` raised the paid total to **214,603**. The excess was **64,603**, or 43% of the original principal. Separate royalty arrears were also present.

`collection.ts` counts live manifest lines and carried debt in `pendingLoanValue` but omits overdue loan claims. Clamping principal after taking payment does not protect the player's stock. Reconcile overdue, carried, pledged and settled amounts before assessing a new instalment. Cap the debit at settlement too. Handle rounding of the final unit explicitly. Prepare a reconciliation policy for affected current-version games, preserving independent royalty obligations.

**Pass** — Replay five pickups, then pay with ore, notes and both in either order. Include raided pads, occupation, suspension, a charter break and a reload between steps. Before closure, settled principal plus remaining principal always equals 150,000. Combined collectible claims never exceed the outstanding balance. Document any residual balance at closure.

### 03 · Give each shipment an owner and a single economic outcome

**After — none · Replay and fixture · Fleet and account**

The seed 9 replay in the appendix earned independence on the second one-metal probe trip and a guarantee offer on the third. All three paid zero. `fleets.ts` accepts any positive hold. `exports.ts` advances jobs and counters even on a zero settlement. Omitting `buyer` also passed the core validator after the break and defaulted to Lambda. Separately, dispatching two Freighters with `carryLot` before either returned paid Mara's 1,800 fee twice. `leads.ts` checks completion but has no in-flight reservation.

Normalize the buyer before validation. Require an eligible carrier and a paying sale for commercial progress. Use one qualification result for milestones, jobs, Records, founding and victory. Reserve lot eighteen on dispatch, then settle it once or restore eligibility on a failed trip. Record both beneficiaries together and credit only the founder's share to Fortune.

**Pass** — Test probe-only, a freighter with a probe escort, a zero quote, the smallest paying load, a missing buyer after the break, two simultaneous bookings, recall, impound and reload. Two ordinary 10,000-metal approved loads plus one lot yield 17,000 in own sales and exactly 1,800 in freight. Keep the separate route-length decision in 19 open.

### 04 · Honor Quench's last load and settle the terms the player accepted

**After — 03 · Replay · Campaign and diplomacy**

Two independent loads sent before signing were charged against the new pact when they arrived. A subsequent load departed with Registry, an escort and valid access to Forge. `pactsOnDelivery` marked the treaty fulfilled before `independenceCheck` ran. The founder ended with four delivered exports, no victory and the aim back on seats.

Use one yard-and-Registry check in `campaign.ts` and `fleets.ts`. Record which agreement, charges and access applied at departure. Reserve finite obligations across simultaneous flights. At arrival recheck real control and intervening breaches, evaluate that shipment's entitlement, then discharge the obligation atomically. Separate access from ownership. A selling receipt should explain any missed qualification.

**Pass** — The first and final eligible treaty loads can each win. Earlier sailings retain their original terms. A genuine breach or loss of Registry en route blocks victory while a valid sale still settles. Check conquest of both seats, replacement yard access, same-time arrivals, a pending forced sale, reload and a week of sandbox play. There is only one campaign ending.

### 05 · Preserve interception risk when a voyage changes

**After — 03 · Fixture · Flight and events**

In a controlled independent run from system 20 to 1 with 10,000 metal, checks were due at 2,878 and 10,764 seconds. Taking the six-hour wait at a debris crossing removed both. The baseline was impounded. The delayed load sold. `seamEvents.ts` removes the interception events alongside arrival and restores only arrival.

Reschedule outstanding encounters from the remaining journey. Preserve completed encounters, paid passage, convoy cover and the original terms. Recheck remaining hold capacity after losses. Suppress decisions that could first be answered after the fleet has landed.

**Pass** — Exercise wait, detour and risk before the first stop, between stops and near arrival. Repeat with recall and reload. Each applicable stop happens once, the ETA agrees with the order and destroyed holds cannot deliver their original full cargo.

### 06 · Make an unanswered supply guarantee recoverable

**After — 03 · Replay and fixture · Founding**

The unsigned request still showed `guaranteeOffered` ten days later. Signing returned `nothingToSign`. More exports in a fixture could not reopen it. `foundingCheck` allows replacement only after default. `FoundingPanel.tsx` shows the 48-hour delivery period but omits the three-day answer deadline. This can permanently block House Founded after a successful campaign.

The reverse error also occurs. I made three more exports while preparing to sign, signed and let the delivery fail. At the 48-hour deadline the reserve was paid out and a fresh offer appeared immediately, before any new delivery. The counter still used the export total at the original offer. Record the count at default so a new delivery proves recovery.

Give the unsigned offer an expiration transition, including on load. Show answer-by and deliver-by separately. Allow a fresh opportunity without charging a default. Revalidate or reserve the site on signing and bind the delivery to its contract ID. `traders.ts` currently resolves by coordinates, which can be reused between offer and signature.

**Pass** — Wait four days, reload, make another eligible export and accept a valid replacement. Test a competing contract at the site, exact deadline, delivery, default and retry. Every signed reserve is released or paid once. An unsigned lapse costs nothing.

### 07 · Prevent charges for passage or support that no longer applies

**After — 04, 05 · Fixture and trace · Diplomacy**

An Orrel convoy and paid passage together debited 1,000 on 10,000 metal and set the paid flag. A route wholly inside system 1 can buy passage with no Orrel stop. An unused window still showed active after 49 hours with convoy support already false. An outdated Quench offer could be accepted after war began.

Derive the service from actual remaining stops. Disable redundant purchase, expire spent windows, revalidate war and ceasefire status when answering, and limit a follow-up courier to the House whose job was completed. Check the in-flight `payPassage` command against the available Fleet controls.

**Pass** — No payment, achievement or false encounter notice for a bypassed stop. The same offer cannot grant incompatible war and escort states. Declined unrelated offers stay declined. The panel, flight order and final receipt agree after expiry, recall and a reload.

## Next playable build

**P1** · Make saving, resuming and deciding what to do next reliable.

### C09 · Bound save validation, recovery and local deletion

**After — C05, C06, 01 · Storage and lifecycle**

`capacitorFiles.ts` maps every read error to a missing file and every delete error to success. `games.ts:freeGame` can consequently mistake an unreadable slot for a free one. `GamesPanel.tsx` currently reads an entire file before validation. A valid version number alone cannot establish that the graph of fleets, planets, events and obligations is consistent.

**Pass** — Distinguish missing, inaccessible, corrupt and incompatible data. Validate size, finite numbers, ID references, event order and bounded clock values before loading. Preserve unknown saves for recovery. Test full disk, temporarily unavailable device files, invalid save shapes, a backup-only slot and rapid switch/delete. A failed operation cannot silently free a slot or report successful erasure.

### C10 · Make suspend and resume cheap, deterministic and reversible

**After — C04, C09 · Runtime**

`game/context.tsx` starts a one-second interval and listens for visibility and page-hide changes. `game/clock.ts` already handles backward clocks and pause. Use that foundation to stop redundant ticks when hidden, checkpoint pending changes and handle large catch-up work without freezing the first screen. Avoid requiring a persistent timer while the app is closed.

**Pass** — Compare a continuous run with pause, app termination, consecutive hide events, reboot, a time-zone change, a clock correction and a long offline interval. Check equality of event order, charges and inventory. Test interruption partway through catch-up. No duplicate command, endless reload or silent loss of elapsed time.

### C11 · Give screens a smaller, testable interface

**After — C02, C04, C09 · Architecture and tests**

Keep strict TypeScript, the core purity lint rules, explicit seeded randomness, content validation and the test suite. Concentrate further work where the audit exposed disagreements. `Fleet.tsx` spans 852 lines, `System.tsx` 694 and `Trade.tsx` 632. Fleet validation, quote presentation and arrival accounting currently disagree in concrete cases.

**Pass** — Extract one typed order preview shared by the UI and command validation. Keep formulas in core and platform access behind app adapters. Add property tests for conservation and one-time settlement, component tests for toggling a buyer and origin, and integration tests from preview through reload to receipt. Make legacy online imports and native permission calls fail CI in the installed app. Keep server-side tooling out of its runtime dependency graph.

### 08 · Give the captain, the pad and the account one bill

**After — 02 · Fixture and trace · Economy and UI**

On seed 1's day-6 manifest, set the home pad to the face amount of 61,490 metal and cover crystal. `charterView` reported 23,618 metal missing. `attentionList` reported no shortfall. One compares discounted ore, the other face units. The signing page already gives the principal and percentages. It needs one worked example of what counts as mined metal and crystal and how payment changes the load.

**Pass** — Use one quote for signing, Charter, Attention, payment and receipt. Show new dues, carried amount, arrears, notes set aside, ore required and outstanding principal in their own units. Include mixed payment, storage boundaries and a break between manifest and pickup. Released pads preserve accrued production and wake eligible queues.

### 09 · Put the real margin and risk on the Export desk

**After — 07, 08 · Trace and calculation · Trade UI**

`ExportDesk.tsx` shows proceeds and separate terms. The 10% premium can become a loss before the first shot. `PactsPanel.tsx` describes a share without the actual Quench and Vale deductions. Give both buyers a comparable quote before the irreversible break and keep the consequences visible on an attack against Lambda.

**Pass** — One view shows sale value, fee, passage, named shares, cargo room reserved, own fuel, remaining encounters, final notes and whether this load could qualify for independence. State whether fuel is reimbursed at departure, as in `pactsOnDispatch`, or at a Vale stop, as described in the decision log. Resolve the discrepancy with the owner before changing the rule. Repeat the quote on the receipt and explain any difference. Check the worked example below.

### 10 · Make delivery readiness executable

**After — 06 · Fixture and trace · Logistics**

`traders.ts:contractView` picks the world with the highest stock and estimates travel using all its carriers. A world with exactly 10,000 fuel, one Freighter and a 10,000-fuel contract to system 19 showed ready with 5,788 seconds to arrival. The actual order failed `insufficientFuel`. A smaller stockpile elsewhere may have the only feasible fleet.

**Pass** — Evaluate a legal origin, available ships, fleet slots, cargo, round-trip fuel and arrival deadline using the same planner as Send. Prefill that fleet from Trade. Distinguish consolidation needed, missing fuel, no berth and too late. For every ready result, dispatch the suggested command successfully from the unchanged state.

### 11 · Show how to finance and stage the first guarantee

**After — 09, 10 · Replay and study · Progression**

The first real offer needed **5,922,919 notes** against **25,246 available** and a single load bigger than the largest tank. The guarantee scales with all production. The founder must assemble one specific resource at one origin. The Exchange can take stock above its production cap. I used that rule to complete the delivery, register a House and collect a royalty. The missing piece is a way for the player to discover and plan this route.

Show the reserve target, available notes, fuel to assemble, best staging world, ships short and latest departure before signing. Explain that deliveries and swaps can exceed production capacity. Compare the present fixed request with delayed qualification only if testing shows that informed players still cannot prepare in time.

**Pass** — Replay a cash-poor miner, an active exporter and a widely dispersed empire. A founder can see a legal plan or an achievable next preparation step. Complete the guarantee, default and recover, sign a charter and receive the first weekly royalty through normal commands. Preserve independence throughout.

### 12 · Protect warnings and endings when the player returns

**After — C04 · Replay and trace · In-game warnings and inbox**

Using the app's two-week planner on seed 1, day 14, **79 urgent reports competed for 60 slots**. Six incoming raid warnings at +288 and +324 hours fell outside the schedule. `game/notifications.ts` assigns the same priority to urgent reports including battle results. `Dispatches.tsx` shows only the latest three, and acknowledging the first files earlier items. A campaign ending can disappear from the presentation. `screens/Inbox.tsx` can advance read state beyond the filter being viewed.

**Pass** — Keep local alerts optional under C04. Place live risks ahead of concluded battles. On return distinguish outstanding threats from events already resolved, combine related outcomes and keep unique endings until acknowledged. Verify the six warnings are traceable in the history. Check an ending followed by four reports, filtered mail, pause, multiple slots, clock changes and a return after two weeks without any notification permission.

### 13 · Turn Home into a list of actions the founder can take

**After — 06, 07, 08, 12 · Replay and trace · Navigation**

`views.ts:attentionList` produced 29 rows on day 14 and 62 just after independence, including four idle construction prompts at holdings that cannot build. `Attention.tsx` shows seven and a count. The tribute action targets the first matching Home banner while payment lives with Incoming on Fleet. New games already flag idle research before a lab exists.

**Pass** — Rank actual deadlines first, including pacts and the engineer's request. Expand the remaining rows by category and world. Suppress impossible actions. Link by event and planet ID to the actual answer, including tribute and stationing help at an annex. Check two simultaneous takeovers, a disappearing event and a 20-world save. Every row leads to a usable control or explains what changed.

### 14 · Make the build preview match the queue

**After — none · Replay · Production UI**

Queue a Solar Array on a new world, then inspect the Metal Mine. `views.ts:buildingOutcome` showed 60 metal/hour, −16 energy and no payback. Queue both and advance an hour. Output is 140 metal/hour. The estimate misses another building already ahead of the selected level.

**Pass** — Project the whole committed queue and separate today, immediately before, and after the proposed build. Mark unpaid or uncertain completion times. Check mixed levels, queue reordering, a blocked research payment, full storage, a flare, a planet trait and a new field from terraforming against `advance`.

### 15 · Teach the two ways to win and tell the correct story after combat

**After — 04, 05, 07 · Replay and trace · Narrative and combat UI**

`aim.how.seats`, `letter.kit.seats`, `aim.how.shipment` and `letter.assay.shipment` all imply ownership of Forge. The treaty replay left Forge with Quench. The victory copy promises no aims while `App.tsx` immediately offers founding. Separately, `components/dispatch.ts` treats a House attacker as a planetary conquest even when `planetId` is null. A lost cargo can produce a fallen-outpost message. `exports.ts` records the enemy research level for both sides.

**Pass** — Show actual Registry control, yard rights, agreement expiry and the next qualifying action. Use separate occupation, treaty and missed-condition text. Describe founding as optional. Render impound, draw, escort loss and successful interception from their event facts, including actual combat technology, location and cargo. Verify forced sale with relief, rival seizure of the charter world, independence and House registration each have distinct instructions and endings.

### 16 · Make the first week useful between pickups

**After — 08, 13, 14 · Replay and study · Onboarding**

On seed 1 the main aim stayed at first collection on days 1–6, by which point the founder had four worlds. Day 7 delivered Mara's ticket, the captain's first pickup, buyer instructions, Kit's home-market letter and the Assay tender at the same instant. An export in the player's own Freighter can earn the first-run letter while leaving `ownFreighter` incomplete. The latter is marked on Transport or Station.

**Pass** — Keep the weekly collection. Pair it with a current action such as restoring power, preparing a pad or surveying a viable site. Collapse explanations for milestones already passed. Align the Freighter aim with the missions it accepts. Test a slow start, a founder who exports first and one who builds several worlds before pickup. Each can identify what to do now, the next bill and the risk of breaking sponsorship.

### 17 · Make essential figures and controls readable on a phone

**After — none · CSS calculation and trace · Accessibility**

At 560 px and below, `index.css` sets rates to 0.68 rem, about 10.9 px at the default root size. The faint text token composites to about **3.46∶1** on deep space and **3.40∶1** on the panel over that background. The energy strip's 14 px icon and 2 px vertical padding suggest an 18 px target. `index.html` limits zoom. The dispatch focus effect depends on a newly built object and can move focus again on clock ticks.

**Pass** — Meet the project's 4.5∶1 target for secondary figures and 44 px hit targets. Keep the thin visual gauge inside a larger tap area. Allow zoom, format long Notes balances consistently and make full amounts available. Focus once per dialog, trap and return focus, and avoid announcing every second. Test at 320, 390 and 430 px, large type, keyboard open, reduced motion, VoiceOver and TalkBack. Record measured results before signing off.

## Balance, story and art

**P2** · Measure the campaign, then refine the journey.

### 18 · Give the balance bot a campaign objective

**After — 02, 04, 05, 06, 07, 10 · Trace and replay · Tools**

`packages/tools/src/bot/model.ts` surveys up to two regions either side of home, normally systems 4–36. Its occupation branch waits for a colony slot even for a seat or holding. It does not confirm the break. Freight only sells to Lambda. The 12 Steady model runs together logged 593 `holdingNoBuild` rejections alongside 42,815 successful commands. A growth benchmark alone cannot establish time to independence.

**Pass** — Keep the present model as a baseline. Add campaigns for conquest, treaty and a player who stays sponsored. Use normal commands, actual seat coordinates, account funding and guarantee delivery. Record first contact, rejection reasons, flagship completion from `records.flagshipAt`, charter break, decisive sale, defeat and first royalty from events. Count unfinished runs explicitly. Make seed 9 a replay fixture for both success and failure.

### 19 · Test whether the final shipment proves the route works

**After — 15, 18 · Replay and study · Campaign design**

In seed 9 the meaningful achievement was taking Registry. From there the buyer was five slots away. No patrol check was scheduled, so the escort promised at the climax never had to fight. The same shortcut works with a real Freighter and a paying load. In 37 of 1,000 map seeds at least one House site moved from its listed system. Registry was in system 2 for seed 2 and Forge in 39 for seed 387. The exit stays in 1.

**Pass** — Compare a local receipt with an inbound working route and record the time, exposure, losses and player interpretation. Decide with the owner whether local delivery proves independence. Avoid an arbitrary minimum tonnage that a single extra unit would defeat. In either version use actual holdings and the fixed exit consistently in the map, letters, target picker, quote and settlement. Include Registry at the exit coordinate itself, where self-targeting is blocked.

### 20 · Reconcile the mine curve, space pressure and research gates

**After — 14, 18 · Calculation and study · Economy**

The current neutral Metal Mine crosses the bot's 72-hour threshold at level 28. The design text still quotes much faster repayments. In every cohort the median home mine was 27 by day 28. That common stopping point partly measures the policy. Drive Manufacturing grade 5 costs twice grade 6 at the same lab requirement. That concentrates the wait immediately before a comparatively easy follow-up.

**Pass** — Generate marginal cost, energy, occupied fields and payback by level from content. Compare neutral, Ore-rich, Barren and Dense worlds with their actual deposits, power and storage, and the next outpost as an alternative. Log unused fields and first Terraformer use. Compare the grade 5 and 6 waits at equal total cost before changing their split. Refresh the figures in sections 2, 5 and 11.5 together.

### 21 · Separate freight income, contract luck and time saved by licences

**After — 09, 10, 18 · Replay and study · Trade and research**

By day 14 the median freight run had bought eleven licences and made zero exports. Contract notes can fund the experiment before a freighter earns anything. `traders.ts:contractOffer` uses global ID parity for reward type. With no commands for ten days seed 1 yielded `RNNNNNRNNNNRNNNNNRRR` (R goods, N notes), despite the decision log describing alternating contracts.

**Pass** — Tie the intended alternation to a contract counter. Run the same seeds with exports off/on crossed with licences off/on. Report cash, paid queue delays, foregone transport, licence arrival, effective hours saved, time to each key hull and charter day. Show the player finish time with and without a purchase, including a 12-hour courier, a level that finishes in transit and a capped field.

### 22 · Calibrate attack pressure against real absences and lost time

**After — C04, 12, 18, 20 · Study · Difficulty and recovery**

The median Steady run faced 23 defensive battles by day 28. Hard saw 47. The Steady model first observed a conquest in only eight runs by day 36, at a median day 31.1 among those eight. Sampling after payment can hide a takeover. A median of zero destroyed Breaker yards at day 28 also weakens the comparison with the intended base-raiding phase.

**Pass** — Separate Breaker raids, House stock attacks, takeovers and interceptions. Record launch, warning, available counterplay, stock and ship losses, salvage recovered by either side and hours to rebuild. Run all public speeds at four visits daily, morning/evening, a missed day and a missed weekend. Test the sensor warning and race to a home wreck. Report the worst decile as well as the median. Take the four open tuning decisions below to the owner.

### 23 · Teach attrition and mission success separately

**After — 15, 18 · Fixture and study · Combat**

An equal-value Interceptor force usually cost Lancers more than it lost, yet 971 of 1,000 trials were draws. Battleships against Dreadnoughts drew every time in the tested setup. A favorable exchange can still fail an occupation. `views.ts:unitMatchups` and the design counter table need context.

**Pass** — For each displayed counter distinguish forcing a win, trading efficiently and clearing the target within six rounds. Test real fleet sizes, mixed escorts, tech gaps, garrison survival, batteries, rebuilds and debris. Compare the forecast to actual engagements and explain decisive losses using the same information. Review Dreadnought efficiency only after those checks.

### 24 · Let the recovered records make sense in any order

**After — 03, 16, 19 · Replay and trace · Story**

The scales, improvised coolant pipe, delayed reply and tug's chessboard tell a specific human story. On seed 1 the tug appeared on day 4.65 and Mara on 5.25. Kit corrected the ownership assumption on day 7, after Mara had asked for the sale. An early break removes pickups, the only path to her ticket. Capturing Junction or Tank Farm before probing can remove the source of Anik's or Neri's record. `records.ts` requires every lead step for The Records.

**Pass** — Offer a credible filed copy at the Assay or captured site when the usual source disappears. Vary Kit's wording according to what the player knows. Keep the recovered ticket's two dates and link it to the freight receipt. Test pickup first, tug first, sale first, early break and capture before probe. All intended records and their economic effects remain reachable exactly once.

### 25 · Make the ending answer the opening contract

**After — 11, 15, 24 · Trace and study · Writing and founding**

At South Cut the door held open at the local control is the evidence. The sentence about the absence of a final speech sounds like an author's instruction. End on the door or the Assay's list. Preserve the difference between Kit inferring, the captain enforcing and the clerk recording. Give Neri's wages, Anik's requisition and Tally's repeated sales prominence when the corresponding price or choice changes.

The founding illustration and the engineer rereading the passage clause bring the story back to Mara. Today `crewAnswer` always accepts after 24 hours. The reserve remains held, and the current loop has no passage claim. The longer proposal describes refusal and enforcement. The later as-built section describes a fixed agreement.

**Pass** — Put the original and new terms within reach at signature. State who gets the first copy, who owes passage, how much is held and when royalties begin. Reconcile copy with the delivered scope. Seek a separate decision before adding refusal or a new claim loop. Test a reader's ability to explain why this charter matters and what promise they actually made.

### 26 · Repair the art edges and preserve the focal point at game size

**After — 15, 17, 24 · Asset inspection and trace · Visual design**

The cool night exteriors, warm task lamps and repeated papers make the sector feel inhabited. The different planet surfaces read well. In the runtime set, bright vertical seams are visible at the left of `assemblyWorks.jpg`, `nanoforge.jpg`, `sensorArray.jpg` and `shipyard.jpg`. Similar amber-striped side profiles make the heavier ships harder to distinguish at thumbnail size.

| Surface | Suggested change | Evidence to collect |
|---|---|---|
| Building and ship lists | Fix edge padding in the source export process. Keep a readable hull class and name beside the image. | A contact sheet at actual list size, with a bright-edge check on all four sides. Identify Cruiser, Battleship and Dreadnought without relying on color. |
| Leads and dispatches | The 56 × 40 thumbnail cannot carry a clue on its own. Offer a larger view of the pipe, door and ticket, with the evidence in text. | Verify the clue survives the crop and a screen reader receives the same information. |
| Intro, sale and victory | Set focal points per image. Keep the lit vessel, handover and signatures above the text card. | Inspect portrait and wide layouts at large type. Compare the 120 px panels, 160 px intro and 180 px report cap. |
| Letters and map | Map `junctionClue`, `tankFarmClue`, `collectorOrdersEarly` and `openMarketIndependent` deliberately in `storyArt.ts`. Use existing art or a deliberate blank to avoid spoilers. Pair ownership, danger and occupation colors with different shapes. | Preview unread and discovered variants, long planet names and two simultaneous threats. Preserve reduced motion and the list alternative to orbits. |

**Pass** — Review the same scenes at 320, 390, 430 and 768 px against `visuals/docs/` and `docs/story/VISUALS.md`. No white seams, cropped decisive action, obscured controls or clues revealed early. Start with the existing illustrations.

## Long campaigns

**P3** · Keep the game dependable over months.

### 27 · Profile saves, forecasts and the return from a long absence

**After — 01, 12, 18 · Replay and trace · Performance**

Seed 1 grew from 2,044 inbox entries on day 28 to 2,747 on day 36. Serialized state grew from about 476k to 660k characters. The extended seed 9 state exceeded a million. `forecast.ts:alertsAhead` advances repeatedly across report times and `advance` clones state. One day-36 forecast took about 0.9 seconds on the audit host under competing load. Device profiling is still needed. Measure the optional schedule separately from gameplay.

**Pass** — Measure tick, command, save, 14-day forecast and resume at days 1, 28, 90 and 180 on a slower phone, including five games. Profile before optimizing. Compare repeated advances with one large advance. Preserve unread decisions, original letters, Records, balances and replay determinism through any indexing or archival work.

### 28 · Reconcile Fortune with the personal record

**After — C02, 01, 03, 07, 21 · Replay and trace · Account and records**

Buying 10,000 imported metal reduced internal Fortune from 779,250 to 766,750 immediately. `markets.ts` subtracts the full cost at purchase. The decision log calls for netting imports while the lifetime description suggests only the gain on resale counts. Keep the calculation local. If assisted and ordinary bests have different labels, record whether assistance was ever used in this save. The old publisher checks only current settings.

**Pass** — Agree and document how to treat purchased stock that is consumed, lost, moved, mixed or resold. Test a partial resale, a losing round trip, refunded guarantees and Mara's share. Prevent artificial earnings. Preserve any assisted-run labels across toggles and reloads. A personal best remains visible locally without opting in to publishing.

### 29 · Publish one versioned set of rules and a release checklist

**After — C08, C10, C11, 19–28 · Trace · Documentation and QA**

`GAME_DESIGN.md` mixes proposed, built and obsolete behavior. Section 11 still describes Forge ownership as mandatory. Its Steady scaling table uses 8.6M daily production at day 28 while section 2 reports about 5.2M for a newer sample. The checkout already executes features labeled 3.0 in the plans.

**Pass** — Label current behavior, target, proposal and historical baseline. Cross-link `BACKLOG.md`, `ARCHITECTURE.md`, the current story and the app help. Date generated tables with commit, content, policy, seed range and cadence. Keep design values in `packages/content`, formulas in pure core and player text in locale data. Run `pnpm run check` and the additional campaigns and device cases listed here before release.

## Evidence and reproduction

### Scope and limits

I reviewed the current architecture and rules, the 2.0 story and House pact documents, decisions in `docs/BACKLOG.md`, previous audit and usability material, the mood board and design proposal. I traced core simulation, content, locale strings, app components, styling, saves, notifications and scoring. I inspected the shipped building, unit, world, story and ending illustrations. The report treats the current executable behavior as the baseline and flags conflicts with proposals separately.

The loopback server could not start in this environment and a local browser preview was unavailable. Visual findings come from the images, components and CSS. Cropping, touch comfort, absence of permission prompts and screen reader behavior still need a working browser or device. No human playtest, public score submission, native build or live service test was performed. The replay reached independence, financed a guaranteed run and continued through House registration and the first weekly royalty. I also ran a separate default branch.

### Verification status and platform references

- `pnpm run check` passed type checking, lint and formatting. Vitest reported 418 passing and 11 failing tests out of 429. Both failing files were in `packages/feedback`. The environment denied server listeners with `EPERM` and the affected suites also reported timeout and teardown failures. This baseline failure is resolved in the implementation ledger above.
- A separate run excluding the feedback package passed all 404 tests in 49 files. The content check passed for 19 buildings and 1,787 messages. Both app and site built separately. I invoked the content and site entry points with `node --import tsx` because the standalone `tsx` launcher could not open its IPC socket. The release-mode Vite build also succeeded, with a large-chunk warning.
- Gradle could not acquire its normal cache lock or open its local lock-management socket with a temporary cache. I ran Android Manifest Merger 31.13.0 directly for the three comparisons above. A fresh Android package, a signed iOS build, device testing and traffic capture remain unverified. Network tests used mocks only. No game, permission, signing, deployment or server settings were changed.
- Platform references for implementation and verification include [Android manifest merging](https://developer.android.com/build/manage-manifests), [Android app-private storage](https://developer.android.com/training/data-storage/app-specific), [Android backup and transfer controls](https://developer.android.com/identity/data/autobackup), [Apple's backup exclusions and limitations](https://developer.apple.com/documentation/foundation/optimizing-your-app-s-data-for-icloud-backup) and [Apple privacy manifests](https://developer.apple.com/documentation/bundleresources/privacy-manifest-files).

### Growth across 84 runs

Each row below uses the same 12 seeds, 1–12, for 36 days at ×1. That is **3,024 simulated days** across seven configurations. Each day had sessions at 0, 5, 10.5 and 15 hours. Use this command from the repository root, changing difficulty and policy as listed. The displayed Steady preset is `standard`.

```sh
cd packages/tools
node --import tsx src/bot.ts --difficulty standard --policy model --seed 1 --runs 12 --days 36 --json
```

| Preset and policy | First colony, day | Worlds at day 28 | ≥10 worlds at day 28 | Output/day at day 28 | Defensive battles / lost by day 28 | Flagship seen by day 36 |
|---|---:|---:|---:|---:|---:|---:|
| Calm · model | 3.53 | 12.5 | 11/12 | 8,019,108 | 12.5 / 3.5 | 12/12 |
| Steady · model | 4.06 | 9 | 3/12 | 5,295,648 | 23 / 8.5 | 7/12 |
| Hard · model | 4.31 | 9.5 | 6/12 | 4,932,264 | 47 / 18.5 | 0/12 |
| Brutal · model | 5.03 | 9 | 1/12 | 3,956,664 | 51 / 21 | 0/12 |
| Steady · freight | 4.03 | 9.5 | 6/12 | 5,502,864 | 25 / 8 | 6/12 |
| Steady · turtle | 4.06 | 9.5 | 6/12 | 5,747,316 | 24 / 8 | 8/12 |
| Steady · raider | 4.06 | 9.5 | 6/12 | 5,747,316 | 24 / 8 | 8/12 |

Figures are separate medians unless a count is shown. Worlds are unoccupied player worlds including holdings. Output is the theoretical positive hourly rate valued at 1 per metal, 1.5 per crystal and 3 per fuel, rounded per world and multiplied by 24. Storage caps, taxes and travel reduce the usable surplus. Battle counts cover all non-player attackers against the player. Inbox counters can lag the last nine hours. A flagship is observed when stationed at a sample. Twelve seeds describe these policies only.

| Steady model | Day 7 | Day 14 | Day 21 | Day 28 | Day 36 |
|---|---:|---:|---:|---:|---:|
| Worlds | 4 | 6.5 | 7.5 | 9 | 15 |
| Home Metal Mine | 20.5 | 27 | 27 | 27 | 27 |
| Daily output value | 616,824 | 2,640,408 | 4,317,072 | 5,295,648 | 6,688,188 |
| Research levels | 23 | 87 | 109 | 124.5 | 132 |
| Defensive losses, battles | 0 | 3 | 7 | 8.5 | 16.5 |

The first-colony goal of days 4–5 is plausible for this policy. At day 14 the median just exceeds the four-to-six-world aim. Day 28 ranges from 7 to 13 worlds and 4.16M to 6.03M daily output. The ten-world goal is much more common by day 36 (10/12). The four-week campaign target remains unverified. A model that buys tribute and never intentionally breaks sponsorship cannot measure human victory rates.

**Paired comparison** · On day 28 the freight policy had a median four sales and thirteen licence purchases. Against the model on the same seeds it finished ahead in research five times, tied once and behind six times. The median paired difference was −0.5 levels. Internal Fortune was higher in nine pairs, with a median difference of +406,206 notes. The difference between two cohort medians need not equal the median of the paired differences. These runs combine exporting and licensing.

### What the next mine buys

For an unmodified, fully powered Metal Mine at level `L`, the mine contributes `10L² + 70L` per hour. Subtract the previous level to get `20L + 60`. Divide `valueOf(levelCost)` by that gain. These neutral figures exclude any extra generator, storage, field, construction delay and royalty costs.

| New level | Value spent | Extra metal/hour | Simple payback in hours |
|---:|---:|---:|---:|
| 10 | 1,739 | 260 | 6.69 |
| 20 | 10,782 | 460 | 23.44 |
| 25 | 26,829 | 560 | 47.91 |
| 27 | 38,633 | 600 | 64.39 |
| 28 | 46,361 | 620 | 74.78 |
| 30 | 66,762 | 660 | 101.15 |
| 35 | 166,124 | 760 | 218.58 |

The app rounds up to whole hours. Section 5 quotes 32 and 67 hours for levels 25 and 30. A founder deciding what to build in the final week faces roughly two and four days respectively, before the other costs above.

### What one 10,000-metal load buys on Steady

| Use of the ore | Calculation | Notes or credit |
|---|---|---:|
| Pay on the pad | 10,000 × 0.85 × 0.85 | 7,225 |
| Approved sale | 10,000 × 0.85 | 8,500 |
| Independent sale before additional terms | 8,500 × 1.10 | 9,350 |
| Independent with ordinary Orrel passage | 9,350 − 1,000 | 8,350 |
| Independent with Anik's passage rate | 9,350 − 500 | 8,850 |
| Independent with ordinary passage and both load shares | 9,350 − 1,000 − 1,402 Quench − 467 Vale | 6,481 |

The last row uses the current 15% and 5% cuts rounded down separately. Compare the alternatives before the break. The ordinary passage fee consumes the premium and another 150 notes. Passage is charged at dispatch. A lost shipment pays no sale proceeds. The value of escorts, tanker support and yard access depends on the route.

At full throttle with no research, home to 1:1 is distance 2,005 and takes 13,643 seconds outbound in a Freighter. Its export costs 181 fuel out and 90 back, worth 813 at signing prices. Adding ten Cruisers raises the one-way cost to 557 and leaves the travel time unchanged. The slower ship holds the escort back. Show this alongside the note margin so a founder can judge the value of the protection.

### Controlled combat sample

Each pairing used the smallest equal-value integer ratio, scaled to at least one million value per side, zero research and `resolveBattle`. For each pairing reset `s = 1` and supply each successive spread draw as `s = (16807 × s) mod 2147483647`, then `900 + (s mod 201)`. There were 1,000 battles per pairing and nine pairings. These synthetic draws probe the resolver's sensitivity. They do not predict the fleet mix a player will meet.

| Attacker | Defender | Attacker wins / draws / defender wins | Mean loss, attacker / defender |
|---|---|---:|---:|
| 305 Interceptors | 9 Lancers | 29 / 971 / 0 | 66% / 83% |
| 138 Strikers | 47 Cruisers | 1,000 / 0 / 0 | 28% / 100% |
| 413 Lancers | 244 Dreadnoughts | 1,000 / 0 / 0 | 52% / 100% |
| 413 Battleships | 132 Dreadnoughts | 0 / 1,000 / 0 | 77% / 48% |
| 160 Siege Ships | 129 Plasma Batteries | 0 / 0 / 1,000 | 100% / 56% |
| 77 Siege Ships | 258 Arc Batteries | 1,000 / 0 / 0 | 43% / 100% |
| 6 Dreadnoughts | 826 Scatter Batteries | 0 / 1,000 / 0 | 42% / 84% |
| 36 Cruisers | 345 Interceptors | 1,000 / 0 / 0 | 28% / 100% |
| 16 Battleships | 16 Battleships | 0 / 1,000 / 0 | 61% / 61% |

The Lancer trade against Dreadnoughts and the distinction between Arc and Plasma defences are strong. A draw at the mission limit and a favorable attrition result should each be visible in the report.

### Recreate the account and campaign failures

Use `Bot` from `packages/tools/src/bot/model.ts`, normal content, `advance` and `applyCommand`. Start time at zero, advance to each session above and call `bot.session()`, then advance to the day boundary. Keep game speed at ×1. The steps below require no admin boosts, imported resources or edits to state.

1. **Loan** · Use seed 1, `standard`, `model`. Stop at 36 complete days. Inspect `charter.principal`, `delivered.loan` and `arrears.loan`. Apply `makeUpDelivery` at `p1`. The overdue face value is 6,221 + 38,922 × 1.5 = 64,604.
2. **Campaign setup** · Use seed 9 with the same settings. Stop immediately before the session at 38 days + 15 hours. From home send one probe to 1:1, exchange 280,000 metal for fuel and order ten Siege Ships then two Garrison Ships.
3. **Consolidate** · For each row below station 20 Freighters from home at the listed planet, wait 2.6 hours, then station them back with the indicated maximums. Take what is available up to each maximum, leaving at least 2,000 fuel behind. Wait another 2.6 hours and perform the action in the final column. Use full throttle throughout.

| Origin for return | Metal | Crystal | Fuel | After the return |
|---|---:|---:|---:|---|
| p2 | 200,000 | 190,000 | 248,000 | Probe Registry with four probes and order 14 Siege Ships |
| p3 | 240,000 | 190,000 | 240,000 | Order 14 Siege Ships |
| p4 | 330,000 | 190,000 | 120,000 | Exchange 170,000 metal for fuel and order 13 Siege Ships |
| p6 | 310,000 | 180,000 | 155,000 | Order 12 Siege Ships |
| p9 | 340,000 | 140,000 | 165,000 | No further order |
| p2 | 300,000 | 230,000 | 70,000 | No further order |
| p3 | 310,000 | 250,000 | 50,000 | Wait another five hours |

4. **Take Registry** · Send Occupy to 1:6 from home with one Flagship, eleven Battleships, nine Dreadnoughts, 63 Siege Ships, three Garrison Ships and three Freighters. Confirm the break. Wait 13 hours and accept Quench's qualifying job. Forge stays with Quench.
5. **Working path** · From Registry send one Freighter carrying 10,000 metal to the independent buyer at 1:1. Wait 13 hours. Accept Quench's pact and repeat the shipment. The campaign ended at 3,581,799 seconds, around day 41.46. Three hours after the second dispatch, send the third identical load. Advance another two hours to the starting point for the guarantee example below. This illustrates one reachable route. It gives no estimate of the earliest possible win.
6. **False positive** · Include one extra Survey Probe in the occupation fleet and use it alone with one metal for each of the three exports. Observe the zero proceeds, job, victory and guarantee. Wait four days and try signing.
7. **False negative** · Restart from step 4 with the ordinary Freighters. After the job shipment wait 12.6 hours, then send two more loads before accepting the pact while both are airborne. Wait two hours. One load remains due. Send the final 10,000 with valid access. Observe the completed pact and missing victory.

### What the first House asks of that founder

The request was for 1,880,292 fuel. At 3 per fuel the reserve was 5,640,876 notes and the 5% fee was 282,043. The signing shortfall was **5,897,673 notes**. The highest tank capacity was 1,101,996. Trim level 8 allowed 42,000 per Freighter, so a Freighter-only delivery needed 45 ships together. From home to the requested 1:8 at full throttle that fleet needed another 12,338 flight fuel.

**A working financing route** · Continue from step 5. This worked without a storage upgrade. Capacity limits production. The Exchange and arriving transports can put stocks above it.

1. Order 112 Freighters at home. Three hours later station 68 of them at Registry with 1,200,000 metal and 1,650,000 crystal. Wait three hours. There are now 71 Freighters at Registry and 45 at home.
2. Sell from Registry to 1:1, waiting two hours after each dispatch. Use 71 Freighters for 2,982,000 metal, then 71 for 305,000 metal plus 2,670,000 crystal, then ten for 420,000 metal. The account now has 6,817,741 notes, including the deduction for Quench's last share.
3. Wait eight more hours. Exchange 4,200,000 metal for fuel at home. This raises fuel from 995,253 to **2,185,253**, above the tank's 1,101,996 production cap. Sign and dispatch the requested fuel from home in 45 Freighters. Three hours later the agreement is honoured, the reserve is back and 6,535,698 notes are available.
4. Offer the charter. The crew accepted 24 hours later and the first 2,500 royalty arrived seven days after that. The passage reserve remained 20,000. For the default branch, omit the delivery and advance exactly 48 hours after signing. The new offer appears immediately as described in 06.

This route moves the ore by Station to Registry, then sells locally. It bypasses the risks that apply to a long independent Export. Include this profitable alternative in 19 before balancing freight or pricing an escort.

The later first charter costs a 50,000 advance, 1,000 fee and 20,000 passage reserve. At 2,500 per week the non-reserved outlay equals 20.4 weeks of royalties, or 28.4 weeks including tied-up cash. These are nominal ratios before supply costs and opportunity cost. The present emotional reward is handing the engineer a fair agreement. Put that outcome and the financial commitment on the same screen.

## Decisions reserved for the owner

Section 14 of `GAME_DESIGN.md` leaves four questions open. No tuning change is assumed here.

| Decision | Bring this evidence |
|---|---|
| Keep Steady pirate strength at 0.35 days of output? | Item 22, separated by attacker and attendance, with recovery time and unanswerable losses |
| Preserve the Dreadnought's value advantage over Battleships? | Item 23, mixed-force results after travel, debris and rebuilding |
| Move the first colony earlier than days 4–5? | Items 16 and 18, time to the first useful decision and to a sustainable colony in human play |
| Start with Assembly Works and Research Lab level 1? | Item 16, paired first-session walkthroughs measuring comprehension, idle time and first meaningful choice |

Keep the P0 fixes independent of those decisions. Rerun the same seeds after settlement and victory changes before accepting a revised balance baseline.
