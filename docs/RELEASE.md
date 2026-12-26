# Release

How a store build is made, and the texts the stores ask for. Store texts follow [the story](story/STORY.md) Part 1 and its tone test: if a line would suit an advertisement, rewrite it.

## Pre-release save cut

For a schema bump, retain previous fixtures and add the new save fixture and migration described in [Architecture](ARCHITECTURE.md). Test opening, advancing and reopening each supported version before release.

Schema 102 starts a fresh campaign list. Tell testers before they install that previous campaigns cannot continue. A device upgrade leaves old files in place. There is no conversion or automatic deletion. New games, their previous copies, interrupted writes, slot names and read marks have a separate set of keys. In a disposable installation, fill slots 1 and 2 before upgrading. Expect an empty list after upgrading. Start two campaigns, switch between them, relaunch and check their individual clocks, Inbox marks and backups.

### Playtest controls in this build

| Access | What a tester can change |
| --- | --- |
| Standard New Game | Choose ×0.5, ×1, ×2 or ×4. These are normal campaign settings. |
| Release and test builds | Tap Game time five times in Settings for a device clock rate up to ×300. It affects elapsed time, including time away. The Admin link also appears. The direct route `#admin` works without the taps. |
| Admin in both builds | Change the running campaign’s speed or enable free construction for subsequent orders. Buildings, research and Shipyard batches finish in seconds. Prerequisites and queue limits still apply. The Changes page is read-only. |
| Test builds | Offer ×10 and ×20 with 20 building slots at the start instead of 10. Fast-forward offers ×100 and ×1,000 on those speeds. Admin can change the building queue base, research slots and the list of speeds offered for new games. |

A test build cannot publish scores. Opening or starting a campaign with modified construction or research queue limits marks that campaign as assisted, even after upgrading to a release build. Using assisted play marks that campaign even after the control is turned off. Before public release, decide whether to keep assisted play. If these are testing tools only, gate both routes, the controls, stored clock rates and test-only commands in release builds. Verify a switch from a test build with assistance already enabled.

## Checks before signing

1. Run `pnpm run check` with release defaults. It includes the static bundle and platform checks. Confirm the scores service tests pass with a mock transport.
2. Run `pnpm native:release` from the workspace root. It builds once with test mode off, syncs both shells, compares each web asset byte for byte and checks the plugin lists. Repeat after any source change. Set `ANDROID_MERGED_MANIFEST` to the absolute path of the actual Gradle release merged XML and rerun `pnpm --filter @slow-matter/tools release:check --native`. Inspect the signed manifest and iOS archive separately.
3. On both platforms test a clean installation and an upgrade from a previous test build with multiple games. Play offline, decline reminders, close during a save, reopen, switch games and restore the previous copy after damaging a disposable primary. Check the original game remains intact after a disk error. Check platform backup and transfer behavior and the iOS private folder exclusion. An uninstall can lose all games.
4. Test alerts allowed, denied and disabled across an app restart and reboot. Take a screenshot in a test build. There must be no app capture, report prompt or upload. Inspect traffic with publishing off, on and then off mid-request. Only voluntary score submissions should reach the scores endpoint. Check persistence of opted-out settings and exclusion of assisted saves.

### Third-party notices

Review dependency changes and run `pnpm --filter @slow-matter/tools licenses:write` to refresh the JavaScript and font texts. Compare `packages/app/src/notices/native.txt` with the pinned Swift packages, the Android release runtime dependencies and any notices in the native sources. Gradle checks resolved Android versions before a release build. The release script verifies Swift versions, the bundled texts and the website’s Jost licence. Synapse 1.0.4 declares ISC in its metadata and supplies MIT in LICENSE.md. Keep both notices pending upstream clarification.

Open Settings → Open source licences offline on both platforms. Check the same texts in the APK, app bundle and iOS archive, and follow the font licence link on the website.

## iOS

App Store Connect app id 6841676481, bundle id `com.playslowmatter.slowmatter`, team K5N2N9W94U.

1. Raise `CURRENT_PROJECT_VERSION` in `packages/app/ios/App/App.xcodeproj/project.pbxproj` (both configurations). A new `MARKETING_VERSION` only for a new store version.
2. `pnpm native:release` (no test speeds, current-game Admin still accessible).
3. Archive and upload, from `packages/app/ios`:

   ```sh
   xcodebuild -project App/App.xcodeproj -scheme App -configuration Release \
     -destination 'generic/platform=iOS' -archivePath build/SlowMatter.xcarchive \
     -allowProvisioningUpdates archive
   xcodebuild -exportArchive -archivePath build/SlowMatter.xcarchive \
     -exportOptionsPlist ExportOptions.plist -exportPath build/export -allowProvisioningUpdates
   ```

   Or in Xcode: Product > Archive, then Distribute App > App Store Connect.

The app declares no encryption beyond the system's (`ITSAppUsesNonExemptEncryption` false) and ships a privacy manifest (`App/PrivacyInfo.xcprivacy`): no tracking, the opt-in published scores (User ID and Gameplay Content, see App Privacy below), UserDefaults and file timestamps for its own settings and saves.

Builds so far: 1.0 (1), 2026-12-02, playtest build with test speeds and the old icon, not for review. 1.0 (2), 2026-12-02, first release build. 1.0 (3), 2026-12-02, phone header fix. 1.0 (4), 2026-12-02, hidden clock rate. 1.0 (5), 2026-12-02, real-time display, trade and research reorder, salvage at home, battle verdicts, Occupy refusal, ×20 and ×50 clock. 1.0 (6), 2026-12-04, story waves 1 to 6, per-world research, payment line. 1.0 (7), 2026-12-04, Pay first. 1.0 (8), 2026-12-04, "build queue empty" label. Version 1 is tagged `v1.0`. 2.0 (9), 2026-12-04, the 2.0 story, waves 1 to 10: sector chart, collections, House demands, exports, endings, investigation, events, new briefing. 2.0 (10), 2026-12-05, story art in the briefing, dispatches and Leads; redrawn Damage, Hull and Shields icons. 2.0 (11), 2026-12-05, the 2.0 art: new structures, scene headers, sender marks, ending cards. 2.0 (12), 2026-12-05, test clock rates x200 and x300. 2.0 (13), 2026-12-11, Games list (up to 5 games), House retakes, cheaper Outpost Logistics, folded raid banner, clock reset on a new game. 2.0 (14), 2026-12-11, holdings: House planets taken by Occupy need no outpost place. 2.0 (15), 2026-12-11, slim raid banner with an Incoming list on Fleet, screenshot feedback in test builds. 2.0 (16), 2026-12-12, House wars after captures, stores on captured planets, charter world loss to a rival, Fleet lists every ship, route fuel and launch bar layout fixes. 2.0 (17), 2026-12-12, screenshot feedback uploads to playslowmatter.com (share sheet as fallback). 2.0 (18), 2026-12-12, own economy curves: mines level off, outposts and captures carry growth; cheaper Outpost Logistics, late drive grades and Shipyard; no cost shown at the last level. 2.0 (19), 2026-12-13, captured planets power their own mines, ships at a glance on Home and the system map, Fleet split into Missions and Trade routes, how-to lines on the last aims. 2.1 (20), 2026-12-14, Assay notes economy (exports in notes, collections in notes or ore, licences, imports, Quench ships, Collect mission, Fortune), records and achievements with the Scores page, House pacts, the Assay guarantee and the first charter, records at Lambda's places, letters that follow the run, the Accumulator, swiping, pause while another game is open, new art and icons, faster export returns. 2.1 (21), 2026-12-14, the briefing card right under the Seam, four resource tiles with energy as a bar beneath them, the admin page with instant building behind the hidden taps in release builds. 2.1 (22), 2026-12-15, flatter mine curve with a larger start stock, smaller planets and stronger traits, breaker Salvagers that strip wrecks after a raid, cheaper fuel for escorts held back by slower ships, an energy icon, no zoom on text fields.

**2.1 (23) · TestFlight candidate, 2026-12-18.** Private save recovery, optional reminders and score publishing, removal of screenshot reports, settlement and campaign fixes, updated story and navigation. Test upgrades from build 22, including saved games, reminder settings and publishing consent.

**2.1 (24) · TestFlight candidate, 2026-12-22.** Sensors determine when Breakers are detected. The local Sensor Array identifies approaching fleets. Fortification improves deterrence and unlocks risk estimates. Hard and Brutal raids can damage civilian buildings. Test a saved game from build 23, a survey and Kit’s site decisions, a shipment above depot capacity, and a raid with and without Sensors. Check the Inbox, Build history, the Settings glossary, probe routes and salvage orders.

**2.1 (25) · Uploaded to Apple, 2026-12-22.** Based on `33d449d`. Check Kit’s explanation of Lambda’s first collection, the Charter link and the emergency power dispatch. Once the Accumulator is empty, the Shipyard and research can slow by up to 20%. Test recovery when power returns. The subsequent spacing fix for a wait involving two queues is outside this archive.

**2.1 (26) · TestFlight candidate, 2026-12-23.** The Collection Reserve starts on Auto under Home → Charter. Check a pickup with notes and ore, a last-minute top-up, and Kit’s warnings. Paying below half sends Lambda’s fleet. Test renaming from the map, Empire and Planet, editing a trade route in flight, the new briefing and the queue spacing fix. Check that saves from build 25 reopen with the correct stock and planet names.

**2.1 (27) · Release candidate, 2026-12-25.** Includes the [Charter phone review](reviews/CHARTER_PHONE.md), Kit's collection guidance, pickup comparisons and editable supply flights. Schema 102 starts a fresh campaign list. Tell testers before installing. Check the first collection with Kit on High, change the pickup planet before billing and cover a shortfall after billing.

**2.1.1 (28) · Uploaded to TestFlight, 2026-12-25.** Apple had already received build 27 and closed version 2.1 to new builds. Xcode confirmed upload and processing for 2.1.1 (28). The packaged game files match the local 2.1 (27) candidate.

**2.1.1 (29) · Internal test candidate, 2026-12-26.** New charters include 3,000 notes within the loan and faster starter construction. Test the signature, queue a prerequisite and its dependent on the same planet, and reopen the campaign. Check Kit's advice and the resource bar during a collection and an active trade route. The save schema stays at 102.

**What to test**

> This update starts a fresh campaign list. You cannot continue campaigns from before the save reset. Start with Kit on High. In Home → Charter, try changing the pickup planet before billing. After billing, use local stock or send a Freighter to cover a shortfall. Check that the forecast counts the shipment once.

## Android

Package `com.playslowmatter.slowmatter`, version name 2.1. Google Play takes an app bundle (`.aab`) signed with an upload key. Play App Signing holds the app signing key.

1. JDK 21 (Homebrew `openjdk@21`; Android Studio's bundled JDK 17 is too old for the Capacitor plugins).
2. Once, the upload key. Run it yourself: keytool asks for the passwords, and they never go into git or chat.

   ```sh
   cd packages/app/android
   keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000
   ```

   Then create `packages/app/android/keystore.properties` (gitignored, like `*.jks`):

   ```properties
   storeFile=upload.jks
   storePassword=...
   keyAlias=upload
   keyPassword=...
   ```

   Keep a copy of `upload.jks` and its passwords outside the repository. If the upload key is lost, Play support can reset it, which takes days.
3. Each build: raise `versionCode` in `packages/app/android/app/build.gradle` by one (Play refuses a code it has seen), then:

   ```sh
   pnpm native:release
   cd packages/app/android
   JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home ./gradlew bundleRelease
   ```

   The bundle is `app/build/outputs/bundle/release/app-release.aab`. Without `keystore.properties` it comes out unsigned, and Play refuses it.
4. Upload it in Play Console to a testing track (internal testing first).

Play Console, once: a developer account (one-time fee, identity check), the app (game, category Strategy, decide the initial price before distribution), Play App Signing on, store listing as below, the content rating questionnaire (answers as for iOS), Data safety (optional, opt-in: user IDs and in-app gameplay data, linked to the player number and chosen name, with top results public by the player’s choice, not required to use the app), privacy policy `https://playslowmatter.com/privacy`, target audience 13 and over. A personal developer account created after November 2023 must run a closed test with at least 12 testers for 14 days before it can apply for production.

Android notifications use inexact alarms and may arrive late. Both platforms use private on-device recovery.

**2.1 (2) · First Android internal test candidate, 2026-12-22.** Code 1 was already used for a local signed bundle. Code 2 uses the same upload certificate and includes the queue message fix. The signed bundle passed `bundletool validate` and the release manifest checks. The APK signature and the packaged game files in both artifacts were verified. No Play upload was made for this candidate.

The local files are in `packages/app/android/build/releases/`. Use `SlowMatter-2.1-2.aab` for Play internal testing and `SlowMatter-2.1-2.apk` for a direct installation on a disposable test device. Check both with `shasum -a 256 -c SlowMatter-2.1-2.sha256` in that directory. The Play signing key may differ from the upload key. Test Play upgrades on a separate installation to protect existing saves.

Before rollout, confirm the Play Console device check and app setup, then run the device checks above. In particular, queue research and a ship before a building while stocks are low. Check that the wait message reads “research and the Shipyard”.

**2.1 (3) · Internal test candidate, 2026-12-23.** Includes the changes in iOS build 26. Use `SlowMatter-2.1-3.aab` for Play internal testing and `SlowMatter-2.1-3.apk` for direct device tests. Check a direct upgrade from the previous APK on a test device with a saved game before wider distribution.

**2.1 (4) · Release candidate, 2026-12-25.** Same gameplay and fresh campaign list as iOS build 27. Use `SlowMatter-2.1-4.aab` for Play and `SlowMatter-2.1-4.apk` for direct device tests.

**2.1 (5) · Internal test candidate, 2026-12-26.** Same gameplay and test focus as iOS build 29. Use `SlowMatter-2.1-5.aab` for the internal track and `SlowMatter-2.1-5.apk` for direct device tests.

**Internal test notes for Play**

> Welcome to Slow Matter on Android. Start a mining colony, survey a nearby system and meet Kit, the guidance robot that came with your charter. Try opening the Charter from your first collection reminder, playing offline and resuming a saved game. Please report missing notifications or text that gets cut off, along with your phone model and Android version.

## Store listing (draft)

**Name:** Slow Matter

**Subtitle** (30 characters at most): Explore. Mine. Travel.

**Category:** Games, Strategy. Secondary: Games, Simulation.

**Promotional text** (170 at most, can change without a new build):
One world, one charter, one debt. A slow strategy game in real time, played a few minutes at a time over weeks.

**Description:**

One world, one charter, one debt.

Slow matter is a state any element can be flipped into, below absolute zero. It made starships possible, it made a few houses rich, and it drew people to the Seam: forty stars in a line, where slow matter behaves in a way nobody can explain.

You are a founder there. Nobody in the Seam is on your side. The Chair that holds your debt wants it paid. Breakers want your stock. The houses send polite statements.

Build mines and refineries on your world. Research, fill the shipyard, and send fleets to survey, trade, salvage and settle. Raise defences before the breakers come, and decide what you can afford to hold.

The game runs in real time, also while it is closed. Buildings take hours, and so do fleets. Open it a few times a day, give your orders, and close it again. Warnings come hours ahead, and the phone tells you when something needs you.

- A story told in acts, through logs, statements and recovered records
- Four difficulties and several game speeds
- Colonies, convoys, contracts and an exchange
- No game accounts, ads, subscriptions or in-app purchases. The game and its saves stay on your device. Recovery copies stay on this device. Removing the app can erase your games.

**Keywords** (100 characters at most, comma separated):
strategy,space,colony,fleet,4x,sci-fi,empire,offline,real time,mining,planets,noir,slow,idle

**Support URL:** (your site)
**Privacy policy URL:** https://playslowmatter.com/privacy
**Terms of Service URL:** https://playslowmatter.com/terms
**Copyright:** 2026 (your name)

**Age rating questionnaire:** violence appears only as battle reports in text, never shown. Suggested answer: Cartoon or Fantasy Violence, Infrequent/Mild. Everything else None. No unrestricted web access, no user-generated content, no chat.

**App Privacy** — In App Store Connect, declare both **User ID** and **Gameplay Content** as **Data Linked to You** for **App Functionality**, with tracking off. Publishing is optional. The server associates scores and achievements with a persistent random player number and chosen name across campaigns. The number stays private. Before submission, update and publish the privacy answers in App Store Connect and compare them with the archived app’s `PrivacyInfo.xcprivacy`. Changing the manifest alone does not update the store listing. See [Apple’s privacy guidance](https://developer.apple.com/app-store/app-privacy-details/).

**TestFlight, what to test:** Start a game, play it for a few days with the phone notifications on. Watch for notifications that arrive late, too often, or not at all, and for anything that looks wrong on your screen size.

**Notes for App Review:** No login. The game runs in real time; building and travel take minutes to hours, so a review session sees the first steps only. Breakers keep away from a new charter for its first days, so raid warnings and battle reports appear within the first week.

## Terms of Service and pricing

Use https://playslowmatter.com/terms for the public terms. Check the Settings links in both mobile builds before release. The terms allow a one-time price set at checkout and leave the store licence and open source rights intact. Keep the in-game charter separate from real purchases.

- Check [Google Play pricing](https://support.google.com/googleplay/android-developer/answer/6334373?hl=en) before offering the app for free. Google does not allow an app already offered for free to switch to paid under the same package name. [Internal testers](https://support.google.com/googleplay/android-developer/answer/9845334?hl=en) can install paid apps for free.
- For a paid App Store release the Account Holder must complete the [Paid Apps Agreement](https://developer.apple.com/help/app-store-connect/manage-agreements/sign-and-update-agreements/). Keep [Apple’s standard licence](https://developer.apple.com/help/app-store-connect/manage-app-information/provide-a-custom-license-agreement/) unless a separate custom EULA is adopted.

## Privacy policy

Use https://playslowmatter.com/privacy in Google Play Console and App Store Connect. The Settings header links directly to the same page. Confirm the link opens on both platforms before a store release. Opening it must work with score publishing disabled.

The policy in `packages/site/src/legal.ts` was revised on 23 December 2026. Compare the live HTML with the production build after deployment. Keep the store disclosures in sync with optional score publishing, and review the retention of earlier test reports separately. The developer contact comes only from the local `site.env`.
