# Slow Matter 2.1 — story and correspondence audit result

**14 December 2026.** Review of the story summary, English player-facing copy and campaign triggers. The timing findings come from the trigger paths. The reading rhythm over a full three-to-four-week run at 1× still needs a playthrough.

## Verdict

The founder’s motive and the mining campaign fit together. A freight dispatcher loses their shift, signs for a proven claim and hopes to buy a ship. Mara’s eighteen tonnes of packed ore show what ownership of a mine is worth when somebody else controls the next sailing. Delivering her cargo gives the founder’s first freighter a purpose the player already understands.

The amount of correspondence is adequate. The main revision is to make letters reflect what the player and sender have experienced together. Background history works on a calendar. An offer, a recollection or an acknowledgement needs the corresponding event in this particular game.

## Priority findings

| Priority | What the player can see | Recommended change |
| --- | --- | --- |
| 1. Obsolete offers after the break | Catch-up delivery of skipped aim letters can make Lambda acknowledge a first collection that never occurred. The Assay can offer continued access to Lambda’s approved buyers after sponsorship has ended. | Check pickup history and current sponsorship when sending. After the break, issue the closing statement and acknowledge the founder’s independent standing. Suppress offers the founder can no longer accept. |
| 2. Weak introduction to the collection captain | Her personal letter is scheduled for day 21. An earlier break can switch her correspondence to enforcement before the player knows her. | Give her a signed operational note at the first actual pickup. When impound follows, the Chair signs the order and the familiar captain carries it out. If sponsorship ended before any pickup, omit references to shared receipts. |
| 3. Letters can spoil exploration | Orrel’s day-13 letter explains Anik’s missing freighters before a visit to Junction. Vale’s day-15 letter can explain Neri’s connection to Tank Farm before the player sees her name there. | Branch on the relevant lead. Before a survey, offer a clue the player can follow. Afterwards, give testimony only this sender could supply. Vale can first point out the strip its fitters paint around, then explain why Neri’s name was preserved. |
| 4. Epilogues can contradict the run | In 2.1 the founder must capture Forge, yet Quench speaks as if the founder’s ships merely visited. Lambda’s captain can praise full payment while principal remains outstanding. | Keep the Assay first and the captain last. Let Quench acknowledge the captured yard; reserve a different letter for future treaty access. Select the captain’s farewell from the actual pickup and repayment record. |

## House voices

- **Lambda.** Keep the clerk, Chair and captain distinct. The clerk’s authority comes through most clearly in an ordinary restriction: “Buyers outside the enclosed list cannot be cleared under our sponsorship.” The captain can respect the founder while enforcing the Chair’s order.
- **Orrel.** Mailbags, berth bookings and requisition signatures give the harbourmaster a recognizable voice. In a dispute, name the affected sailing and the crew left waiting. Repeated timetable jokes lose their force.
- **Vale.** Keep the two marks on the tanker’s fuel gauge. One marks the end of saleable stock; the other is what gets the crew home. Apply that same practical language to disputed depots.
- **Quench.** Keep the drive ring once owned by a school. Give the yardmaster equally concrete language during a confrontation. A hull waiting to leave its cradle explains why the founder’s armed ships on the approach are a threat and what withdrawal would accomplish.
- **The Assay.** Keep the tender factual and the independence letter restrained. “The fee is unchanged. So is the scale.” conveys neutrality after a major political change. Kit can explain the strategic risk, leaving the decision to dispatch with the founder.

## One personal beat

When the founder’s own freighter completes its first paying run, place a short outgoing note beside the receipt. This lets the player recognize that their original reason for leaving Earth has paid off before they risk the business by breaking with Lambda.

> The first load went through today. I used to fill in the carrier’s name at the yard. Today I put mine there.  
>  
> I thought you’d like to know.

## Corrections and verification

In the one-page summary, call the forty systems **the playable sector within the larger Seam**. Use **“Lambda’s sponsorship ends”** for the break. The founder signed with the Assay, which continues to keep the account and settle sales.

For verification, compare an early break before any collection with a run that pays the loan in full. Read the day-13 and day-15 letters both before and after the relevant surveys. At independence, read the five epilogue letters against the actual ownership of Forge and the closing statement. Finally, use a 1× playthrough to judge whether the personal beats remain memorable between sessions.

Reviewed sources in the repository: `docs/STORY_AND_DESIGN_AUDIT.md`, `packages/content/locales/en.json`, `packages/core/src/campaign.ts`, `packages/core/src/leads.ts` and `packages/content/data/correspondence.json`.
