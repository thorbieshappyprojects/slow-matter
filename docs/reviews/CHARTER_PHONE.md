# Lambda collections on a phone

**25 December 2026 · Kit on High · 390 × 844 and 360 × 740**

The first version overwhelmed me. Kit gave useful instructions, but the next tap was hard to find. After the changes below I could handle a routine collection from the first view of Collection Reserve. The most urgent case still needs a short scroll on the smaller phone.

## What I tried

I ran the production web build in Chromium with phone viewports and touch input. Isolated test campaigns covered a new game, a filling pad, a paid bill, a rate increase, a local top-up, two and five possible pickup planets and a delivery after billing. I compared the urgent case at Low and Medium too. These are scripted playtests with constructed saves. Physical devices, larger accessibility fonts, screen readers and first-time human players still need testing.

The resource header and navigation left 590 pixels for the page on the larger phone and 486 on the smaller one. In the first pass, the 390-pixel phone showed a 2,202-pixel Charter for a pad already on track. The urgent case was 2,562 pixels tall. The player reached the forecast only after scrolling past the illustration, Earth passage terms, loan and account figures.

| Task | First pass | Retest |
| --- | --- | --- |
| Read Kit on Home | An absolutely positioned icon left the text in the 32-pixel icon column. | The text gets 219 pixels on the larger phone and 189 on the smaller one. |
| Follow **Show me** | The link opened the top of Charter, about 988 pixels above the forecast on a fixed bill. | The link opens Collection Reserve with the forecast and next step together. The ore table expands on request. |
| Cover 720 metal locally | The button started 2,247 pixels below the top of Charter at width 390. | The button fits in the first view on both phones. Loading changed the forecast from 55% to 100%. |
| Change the reserve | The advice and the control were several screens apart. | The suggested share is beside the advice. Applying it brought the forecast to 100%. |
| Change pickup with five planets | Selecting the best alternative appeared to do nothing. The confirmation was below all five entries. | The confirmation scrolls into view. Confirming moved the pickup and left the ore on its original planet. |
| Cover a serious shortfall | The transport link preceded the suggested reserve action. | I committed stock first, reviewed the draft and launched one Freighter with 1,053 metal. Charter counted the cargo once and stopped recommending another trip. |

## Screens from the test

| Before | Retest |
| --- | --- |
| ![Kit’s lesson wrapping word by word](charter-phone/ready390-home.png) | ![Kit’s lesson and Show me fit on Home](charter-phone/release-ready390-home.png) |
| ![An urgent link landed on Earth passage terms](charter-phone/critical390-entry.png) | ![The same link now leads to the forecast and the first action](charter-phone/release-critical390-entry.png) |
| ![The selected pickup alternative with no confirmation in view](charter-phone/switch360-after-select.png) | ![The two confirmation choices are now visible](charter-phone/release-switch360-after-select.png) |

## What remains

1. **Keep High as the first-game setting.** In the urgent test, changing to Low saved only 74 pixels of Charter after the fixes. Low removes unsolicited lessons, while Medium and High share the same underlying figures. Reduce repeated text in the shared interface first.
2. **Remove competing instructions.** After a rate recommendation, the next line can also suggest switching to 100%. Put the fallback deadline in the breakdown. When starting exactly at the 24-hour boundary in the test, the smallest sufficient preset changed from 50% to 75% within seconds. A small time margin in the advice could prevent that surprise without changing collection rules.
3. **Keep the result visible.** Show one sentence after loading, changing the rate or launching. For example, “The Freighter is on its way. We expect to pay in full.” Distinguish the forecast at pickup from the amount already on the pad. Suppress the disabled load action when there is nothing to load.
4. **Shorten the urgent case.** On the 360-pixel phone, the first urgent action started at y=673 and the bottom bar started at y=676. Keep the fleet risk, amount and recommended action together. Move repeated details about the maximum payment and timing into the breakdown.

| Local top-up | Urgent pickup on the smaller phone | After dispatch |
| --- | --- | --- |
| ![Load from stock is visible on the first screen](charter-phone/release-load360-entry.png) | ![The reserve action just misses the visible area](charter-phone/release-critical360-entry.png) | ![Cargo in flight raises the forecast to full payment](charter-phone/release-critical390-back.png) |
