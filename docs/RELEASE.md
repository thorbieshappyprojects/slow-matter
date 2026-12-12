# Release

How a store build is made, and the texts the stores ask for. Store texts follow `STORY.md` Part 1 and its tone test: if a line would suit an advertisement, rewrite it.

## iOS

App Store Connect app id 6841676481, bundle id `com.playslowmatter.slowmatter`, team K5N2N9W94U.

1. Raise `CURRENT_PROJECT_VERSION` in `packages/app/ios/App/App.xcodeproj/project.pbxproj` (both configurations). A new `MARKETING_VERSION` only for a new store version.
2. `pnpm --filter @slow-matter/app ios:release` (no test speeds, no admin page).
3. Archive and upload, from `packages/app/ios`:

   ```sh
   xcodebuild -project App/App.xcodeproj -scheme App -configuration Release \
     -destination 'generic/platform=iOS' -archivePath build/SlowMatter.xcarchive \
     -allowProvisioningUpdates archive
   xcodebuild -exportArchive -archivePath build/SlowMatter.xcarchive \
     -exportOptionsPlist ExportOptions.plist -exportPath build/export -allowProvisioningUpdates
   ```

   Or in Xcode: Product > Archive, then Distribute App > App Store Connect.

The app declares no encryption beyond the system's (`ITSAppUsesNonExemptEncryption` false) and ships a privacy manifest (`App/PrivacyInfo.xcprivacy`): no tracking, no data collected, UserDefaults and file timestamps for its own settings and saves.

Builds so far: 1.0 (1), 2026-12-02, playtest build with test speeds and the old icon, not for review. 1.0 (2), 2026-12-02, first release build. 1.0 (3), 2026-12-02, phone header fix. 1.0 (4), 2026-12-02, hidden clock rate. 1.0 (5), 2026-12-02, real-time display, trade and research reorder, salvage at home, battle verdicts, Occupy refusal, ×20 and ×50 clock. 1.0 (6), 2026-12-04, story waves 1 to 6, per-world research, payment line. 1.0 (7), 2026-12-04, Pay first. 1.0 (8), 2026-12-04, "build queue empty" label. Version 1 is tagged `v1.0`. 2.0 (9), 2026-12-04, the 2.0 story, waves 1 to 10: sector chart, collections, House demands, exports, endings, investigation, events, new briefing. 2.0 (10), 2026-12-05, story art in the briefing, dispatches and Leads; redrawn Damage, Hull and Shields icons. 2.0 (11), 2026-12-05, the 2.0 art: new structures, scene headers, sender marks, ending cards. 2.0 (12), 2026-12-05, test clock rates x200 and x300. 2.0 (13), 2026-12-11, Games list (up to 5 games), House retakes, cheaper Outpost Logistics, folded raid banner, clock reset on a new game. 2.0 (14), 2026-12-11, holdings: House planets taken by Occupy need no outpost place. 2.0 (15), 2026-12-11, slim raid banner with an Incoming list on Fleet, screenshot feedback in test builds. 2.0 (16), 2026-12-12, House wars after captures, stores on captured planets, charter world loss to a rival, Fleet lists every ship, route fuel and launch bar layout fixes. 2.0 (17), 2026-12-12, screenshot feedback uploads to playslowmatter.com (share sheet as fallback). 2.0 (18), 2026-12-12, own economy curves: mines level off, outposts and captures carry growth; cheaper Outpost Logistics, late drive grades and Shipyard; no cost shown at the last level.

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
- No accounts, no ads, no purchases. The game and its saves stay on your device. Export a save to keep a copy or move it to another device.

**Keywords** (100 characters at most, comma separated):
strategy,space,colony,fleet,4x,sci-fi,empire,offline,real time,mining,planets,noir,slow,idle

**Support URL:** (your site)
**Privacy policy URL:** (your site, with the text below)
**Copyright:** 2026 (your name)

**Age rating questionnaire:** violence appears only as battle reports in text, never shown. Suggested answer: Cartoon or Fantasy Violence, Infrequent/Mild. Everything else None. No unrestricted web access, no user-generated content, no chat.

**App Privacy:** Data Not Collected.

**TestFlight, what to test:** Start a game, play it for a few days with the phone notifications on. Watch for notifications that arrive late, too often, or not at all, and for anything that looks wrong on your screen size.

**Notes for App Review:** No login. The game runs in real time; building and travel take minutes to hours, so a review session sees the first steps only. Breakers keep away from a new charter for its first days, so raid warnings and battle reports appear within the first week.

## Privacy policy (draft)

> **Slow Matter: privacy policy**
>
> Slow Matter does not collect, store or share any personal data.
>
> The game has no accounts, no advertising, no analytics and no tracking, and it does not connect to the internet. Your game and its saves are stored only on your device. When you export a save, the file goes where you send it, through your device's share sheet; the game itself sends nothing anywhere.
>
> Notifications are scheduled on your device by the game itself. You can turn them off in the game's settings or in your device's settings.
>
> If this changes, this page will say so before the change reaches the game.
>
> Contact: (your email)
>
> Last updated: 2 December 2026
