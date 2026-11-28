# Slow Matter: Asset Prompts

Status: draft 1, 2026-11-28. 189 prompts, one per asset. The visual direction comes from the design proposal and mood board (quiet, expansive, hopeful, scientific; flat vector style; six-colour palette). The asset list comes from `GAME_DESIGN.md`, `ARCHITECTURE.md`, and `STORY.md`.

## How to use this file

- Every prompt is complete and can be pasted alone. Each starts with what is unique to the asset, followed by the shared style and the format.
- The prompts are written in plain language and are not tied to one image generator. Add your tool's own options for aspect ratio or style reference where it has them.
- Attach the mood board as a style reference whenever the tool allows it. It does more for consistency than any wording.
- Generate one section in one sitting, and keep the first good result of a section as the reference for the rest of it.
- If the tool supports transparent backgrounds, replace "on a flat solid deep navy #0B1020 background" with "on a transparent background" for icons, ships, planets, and emblems.
- If the tool has a separate field for things to avoid, move the "no ..." phrases there.
- The suggested path under each heading is where the finished file should go, relative to `packages/app/assets/`.

## Rules that apply to every asset

- Palette: Deep Space `#0B1020`, Void Blue `#0F2A44`, Orbit Blue `#1E5C80`, Cyan `#6CB7C9`, Sunlight `#F4C28B`, Starlight `#FFECD9`. Nothing outside it.
- Cyan marks navigation and active things. Amber marks discoveries and warmth. Both are used sparingly.
- Slow matter is never drawn as a material, crystal, ore, or glow. It appears only through what it makes possible: ships, light trails, masts.
- The universe should feel vast, not busy. One focal point per image.
- Conflict is shown from far away. No explosions, fire, or wreckage in close-up.
- No text in any image except the wordmark.
- Where the proposal's mood differs from the tone notes in `STORY.md`, this file follows the proposal.

## Production notes

- **Line icons.** Image generators tend to vary stroke width and corner shapes between icons. The proposal prefers reusable SVG with consistent geometry, so the icon prompts here are best used as a brief: either trace the results to SVG on a shared grid, or have the icons drawn directly as SVG from the same descriptions.
- **Wordmark.** Generated lettering is unreliable. Set the wordmark in a real typeface and use the prompt only for exploring the idea.
- **Sizes.** Generate icons, emblems, planets, and spot illustrations at 1024 x 1024 or larger. Generate tall backgrounds at 1080 x 1920 or larger and wide scenes at 1920 x 1080 or larger.
- **Ships.** All ships are generated at the same frame size. Scale them in the interface to show class: light smallest, capital largest.
- **Not included.** Later-tier content (foundries, officers, covert operations, relics) and animation. Motion is described in the proposal and belongs in code.

## Contents


- 1. Brand (6)
- 2. Main menu icons (10)
- 3. Mood board action icons (8)
- 4. Resource icons (4)
- 5. Interface and status icons (29)
- 6. Mission icons (8)
- 7. Buildings (18)
- 8. Research (16)
- 9. Ships (14)
- 10. Defences (8)
- 11. Planet globes (13)
- 12. Planet surface banners (5)
- 13. Screen backgrounds (9)
- 14. Factions (8)
- 15. Events (8)
- 16. Reports and key moments (14)
- 17. Story panels (7)
- 18. Difficulty badges (4)

## 1. Brand

Key art, app icon, and the logo mark.

### `brand/hero_wide.png`

```text
Subject: the curved limb of a blue planet sweeping across the lower frame with a warm sunrise breaking on the horizon, a sleek spacecraft with two thin light trails crossing the upper right, a large crescent planet and a small moon beyond it, and the left third left empty and dark for a title.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

### `brand/hero_tall.png`

```text
Subject: the curved limb of a blue planet across the bottom third with a warm sunrise on the horizon, a sleek spacecraft with two thin light trails rising diagonally, a large crescent planet high above, and the middle of the frame left empty and dark for a title.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: tall 9:16 for a phone screen.
```

### `brand/app_icon.png`

```text
Subject: a bold, simple planet limb arc filling the lower left with a small warm sunrise spark on its edge and one thin diagonal light trail crossing the upper right, readable at very small sizes, full-bleed with no border and no rounded corners.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: square 1:1.
```

### `brand/logo_mark.png`

```text
Subject: a thin perfect ring crossed by one fine diagonal streak of light running from lower left to upper right, like a letter O with a flare through it.
Style: minimal geometric emblem, thin uniform cream #FFECD9 lines with at most one flat fill in orbit blue #1E5C80, balanced and precise, centred on a flat solid deep navy #0B1020 background with even padding. No text, no letters, no shading.
Format: square 1:1.
```

### `brand/logo_wordmark.png`

```text
Subject: the words SLOW MATTER in a lightweight geometric sans-serif, uppercase, very widely spaced, cream #FFECD9 on flat deep navy #0B1020, with the letter O drawn as a thin ring crossed by one fine diagonal streak of light. Below it, much smaller and equally widely spaced: EXPLORE, MINE, TRAVEL separated by small dots.
Style: clean flat typography only, no illustration, no gradient, no effects, perfectly horizontal and centred.
Format: wide 3:1.
```

### `brand/splash_tall.png`

```text
Subject: a single thin ring crossed by one fine diagonal streak of light, small and centred, on deep space with a few very faint stars and a barely visible planet limb at the very bottom.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: tall 9:16 for a phone screen.
```

## 2. Main menu icons

One per screen listed in `ARCHITECTURE.md`.

### `icons/nav/overview.png`

```text
Subject: a planet circle with one tilted orbit ring and a small satellite dot on the ring. One small detail in cyan #6CB7C9.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/nav/planet.png`

```text
Subject: a half planet dome on a horizon line with two small building blocks and a thin mast standing on it.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/nav/research.png`

```text
Subject: a conical laboratory flask with a small four-point spark above its mouth. One small detail in cyan #6CB7C9.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/nav/shipyard.png`

```text
Subject: a small side-view spacecraft held between two bracket-shaped dock arms.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/nav/defence.png`

```text
Subject: a shield outline with a small planet arc inside its lower half.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/nav/fleet.png`

```text
Subject: three small arrowhead ships flying in a V formation toward the upper right, each with a short trail.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/nav/galaxy.png`

```text
Subject: five dots along one gently curved line, the middle dot larger with a thin ring around it. One small detail in cyan #6CB7C9.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/nav/trade.png`

```text
Subject: a hexagonal crate with two curved arrows circling it in opposite directions.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/nav/inbox.png`

```text
Subject: an envelope with a small round notification dot at its upper right corner. One small detail in warm amber #F4C28B.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/nav/settings.png`

```text
Subject: three horizontal slider tracks, each with a round knob at a different position.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

## 3. Mood board action icons

The eight icons shown on the mood board, kept as the game's action set.

### `icons/action/explore.png`

```text
Subject: a small rocket tilted toward the upper right with two tiny spark marks beside it.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/action/mine.png`

```text
Subject: a pickaxe laid diagonally.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/action/refine.png`

```text
Subject: three stacked rhombus layers seen at an angle.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/action/upgrade.png`

```text
Subject: two upward chevrons stacked, with a short vertical line beneath them.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/action/travel.png`

```text
Subject: a planet circle with one wide tilted ring passing in front and behind it.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/action/discover.png`

```text
Subject: two concentric circles with a small centre dot and one short arc on the outer ring. One small detail in warm amber #F4C28B.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/action/manage.png`

```text
Subject: three horizontal lines, each with a small check mark or dot at its left.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/action/profile.png`

```text
Subject: a simple head circle above a shoulder arc.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

## 4. Resource icons

Shown beside every cost and stockpile.

### `icons/resource/metal.png`

```text
Subject: two trapezoid ingots stacked, the upper one offset to the right.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/resource/crystal.png`

```text
Subject: a cluster of three angular mineral shards of different heights rising from a short base line.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/resource/fuel.png`

```text
Subject: an upright cylindrical canister with a droplet shape on its front. One small detail in cyan #6CB7C9.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/resource/energy.png`

```text
Subject: a lightning bolt inside a circle. One small detail in warm amber #F4C28B.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

## 5. Interface and status icons

Small symbols used across screens.

### `icons/ui/heat_output.png`

```text
Subject: a small circle with eight short rays of alternating length radiating from it. One small detail in warm amber #F4C28B.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/cooling.png`

```text
Subject: a six-armed snowflake with small branch ticks. One small detail in cyan #6CB7C9.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/heat_capacity.png`

```text
Subject: a thermometer with a round bulb and three level ticks.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/speed.png`

```text
Subject: three right-pointing chevrons in a row, growing slightly larger from left to right.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/cargo.png`

```text
Subject: a cube-shaped crate seen from the front with a horizontal band across it.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/fuel_use.png`

```text
Subject: a droplet with a small arrow curving out of its right side. One small detail in cyan #6CB7C9.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/timer.png`

```text
Subject: an hourglass with a short line of sand in the lower half.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/queue.png`

```text
Subject: three stacked horizontal bars, the top one ending in a small play triangle.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/cancel.png`

```text
Subject: a diagonal cross inside a circle.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/confirm.png`

```text
Subject: a check mark inside a circle.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/info.png`

```text
Subject: a circle containing a short vertical bar with a dot above it.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/locked.png`

```text
Subject: a padlock with a closed shackle.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/hostile_incoming.png`

```text
Subject: a triangle with rounded corners and a small arrow inside pointing down toward its base. One small detail in warm amber #F4C28B.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/protected.png`

```text
Subject: a round vault door with four short spokes and a small centre hub.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/fields.png`

```text
Subject: a three by three grid of small squares.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/fleet_slot.png`

```text
Subject: a small arrowhead ship inside a dashed circle.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/colony_limit.png`

```text
Subject: a small flag on a pole standing on a planet arc.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/exposure.png`

```text
Subject: a semicircular gauge dial with five ticks and a needle pointing to the upper right. One small detail in warm amber #F4C28B.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/deterrence.png`

```text
Subject: a shield outline with a check mark inside. One small detail in cyan #6CB7C9.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/debris.png`

```text
Subject: five small irregular polygons scattered along a faint orbit arc.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/tribute.png`

```text
Subject: a short stack of three coins with a small arrow leaving it to the right.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/vacation.png`

```text
Subject: a crescent moon with a small pause symbol beside it.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/notification.png`

```text
Subject: a bell with a small clapper.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/save_export.png`

```text
Subject: an open tray with an arrow rising out of it.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/save_import.png`

```text
Subject: an open tray with an arrow descending into it.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/difficulty.png`

```text
Subject: three vertical bars of rising height.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/game_speed.png`

```text
Subject: two right-pointing triangles side by side.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/probe_report.png`

```text
Subject: a document sheet with a small radar arc and blip in its lower half. One small detail in cyan #6CB7C9.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/ui/forecast.png`

```text
Subject: two small opposing arrowheads with a balance line beneath them.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

## 6. Mission icons

One per fleet mission in `GAME_DESIGN.md` section 10.

### `icons/mission/transport.png`

```text
Subject: a cube-shaped crate with an arrow pointing right beside it.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/mission/station.png`

```text
Subject: a small arrowhead ship resting on a horizontal docking bracket.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/mission/probe.png`

```text
Subject: a small round probe body with two thin antennae and two scan arcs ahead of it. One small detail in cyan #6CB7C9.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/mission/colonise.png`

```text
Subject: a flag planted on a planet arc with a small four-point spark above it. One small detail in warm amber #F4C28B.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/mission/raid.png`

```text
Subject: a small arrowhead ship pointing right at a crosshair circle.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/mission/occupy.png`

```text
Subject: a shield outline containing a small flag.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/mission/salvage.png`

```text
Subject: a three-fingered mechanical claw closing around an irregular polygon.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/mission/deliver.png`

```text
Subject: a cube-shaped crate with a check mark above it.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

## 7. Buildings

One illustration per building in `GAME_DESIGN.md` section 5.

### `buildings/metal_mine.png`

```text
Subject: an open-pit mining excavator with a long lattice boom and bucket, a low conveyor and a small cabin with two warm lit windows.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `buildings/crystal_mine.png`

```text
Subject: a tall drill rig standing over an angular rock outcrop, with a few pale faceted mineral shards catching the light at its foot.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `buildings/fuel_refinery.png`

```text
Subject: a cluster of cylindrical tanks and thin distillation towers linked by pipes, with one pale cold vapour plume drifting sideways.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `buildings/solar_array.png`

```text
Subject: three rows of tilted rectangular solar panels on slim posts, catching warm amber light from a low sun at the edge of the frame.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `buildings/fusion_plant.png`

```text
Subject: a low domed reactor hall wrapped by a wide ring structure, with one soft cyan glow at its centre seam.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `buildings/metal_depot.png`

```text
Subject: a block of stacked rectangular storage containers under a gantry crane.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `buildings/crystal_depot.png`

```text
Subject: three hexagonal storage silos of different heights with narrow vertical window slits.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `buildings/fuel_tank.png`

```text
Subject: one large spherical tank on angled struts with pipes running to a small pump house.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `buildings/cold_vault.png`

```text
Subject: a half-buried bunker with a heavy circular door, a pale frost rim around the door and a single small cyan light above it.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `buildings/assembly_works.png`

```text
Subject: a long factory hall with a sawtooth roof, two robotic arm silhouettes working outside and a gantry overhead.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `buildings/shipyard.png`

```text
Subject: the hull of a spacecraft under construction inside an open scaffold frame, with a few small cyan work lights.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `buildings/research_lab.png`

```text
Subject: an observatory dome with an open slit, a dish antenna beside it and a row of small warm lit windows.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `buildings/nanoforge.png`

```text
Subject: a compact faceted monolith building with a fine lattice surface and a few thin horizontal cyan lines.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `buildings/anchor_station.png`

```text
Subject: a tall slender mast with three rings around its upper section and a receiving dish pointed straight up, with a very faint vertical column of pale light above it.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `buildings/sensor_array.png`

```text
Subject: a field of four dish antennas and thin masts at different angles, with two faint concentric arcs in the sky above them.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `buildings/trade_port.png`

```text
Subject: a round landing pad with a parked cargo ship, stacked crates beside it and a line of small warm guide lights.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `buildings/salvage_yard.png`

```text
Subject: a yard with two large hull fragments resting on supports and a claw crane lifting a smaller piece.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `buildings/terraformer.png`

```text
Subject: a giant tapering atmospheric tower releasing wide horizontal bands of pale mist that soften the horizon.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

## 8. Research

One icon per research field in `GAME_DESIGN.md` section 6.

### `icons/research/energy_systems.png`

```text
Subject: a lightning bolt inside a hexagon. One small detail in warm amber #F4C28B.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/research/shallow_drive.png`

```text
Subject: an engine nozzle seen from the side with one short exhaust line.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/research/deep_drive.png`

```text
Subject: an engine nozzle seen from the side with two longer parallel exhaust lines. One small detail in cyan #6CB7C9.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/research/abyssal_drive.png`

```text
Subject: an engine nozzle seen from the side with three long exhaust lines converging to a single distant point. One small detail in cyan #6CB7C9.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/research/heat_projection.png`

```text
Subject: a lens shape focusing three lines into one point on its right. One small detail in warm amber #F4C28B.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/research/cooling_systems.png`

```text
Subject: a six-armed snowflake inside a ring of short radiator fins. One small detail in cyan #6CB7C9.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/research/hull_capacity.png`

```text
Subject: three nested chevron plates pointing right, like layered armour.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/research/sensors.png`

```text
Subject: a quarter-circle radar sweep with two range arcs, a sweep line and one small blip. One small detail in cyan #6CB7C9.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/research/logistics.png`

```text
Subject: three small arrowhead ships in a vertical column, linked by a thin route line.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/research/anchor_theory.png`

```text
Subject: a vertical mast with two rings around it and a small four-point spark above its tip. One small detail in warm amber #F4C28B.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/research/cargo_engineering.png`

```text
Subject: a cube-shaped crate with four small arrows pointing outward from its corners.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/research/salvage_techniques.png`

```text
Subject: a horseshoe magnet above two small irregular polygons.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/research/extraction.png`

```text
Subject: a spiral drill bit entering three stacked ground layers.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/research/cryogenics.png`

```text
Subject: a droplet with a small snowflake inside it. One small detail in cyan #6CB7C9.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/research/research_network.png`

```text
Subject: three small dome shapes at the corners of a triangle, joined by thin lines. One small detail in cyan #6CB7C9.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/research/fortification.png`

```text
Subject: a shield outline with a crenellated top edge like a wall.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

## 9. Ships

One side view per ship in `GAME_DESIGN.md` section 7. Keep relative sizes when placing them in the interface.

### `ships/probe.png`

```text
Subject: a very small unmanned probe: a round body with a dish on one side and two thin antennae, no cockpit and no wings.
Style: flat vector-style side view facing right, a clean geometric silhouette in orbit blue #1E5C80 and void blue #0F2A44 with thin cream #FFECD9 edge highlights and a short, restrained cyan #6CB7C9 engine trail. Isolated and centred on a flat solid deep navy #0B1020 background, filling about 70 percent of the width. No text, no letters, no logos, no stars, no planet.
Format: wide 3:2.
```

### `ships/courier.png`

```text
Subject: a small slim dart-shaped transport with one cargo pod slung under its belly and a single engine.
Style: flat vector-style side view facing right, a clean geometric silhouette in orbit blue #1E5C80 and void blue #0F2A44 with thin cream #FFECD9 edge highlights and a short, restrained cyan #6CB7C9 engine trail. Isolated and centred on a flat solid deep navy #0B1020 background, filling about 70 percent of the width. No text, no letters, no logos, no stars, no planet.
Format: wide 3:2.
```

### `ships/freighter.png`

```text
Subject: a long cargo hauler: a thin spine carrying a row of six rectangular containers, with a small bridge at the front and a wide engine block at the rear.
Style: flat vector-style side view facing right, a clean geometric silhouette in orbit blue #1E5C80 and void blue #0F2A44 with thin cream #FFECD9 edge highlights and a short, restrained cyan #6CB7C9 engine trail. Isolated and centred on a flat solid deep navy #0B1020 background, filling about 70 percent of the width. No text, no letters, no logos, no stars, no planet.
Format: wide 3:2.
```

### `ships/colony_ship.png`

```text
Subject: a rounded ark-like vessel with many small windows and a large folded mast with rings mounted along its back.
Style: flat vector-style side view facing right, a clean geometric silhouette in orbit blue #1E5C80 and void blue #0F2A44 with thin cream #FFECD9 edge highlights and a short, restrained cyan #6CB7C9 engine trail. Isolated and centred on a flat solid deep navy #0B1020 background, filling about 70 percent of the width. No text, no letters, no logos, no stars, no planet.
Format: wide 3:2.
```

### `ships/salvager.png`

```text
Subject: a stubby utility vessel with two forward claw arms and an open cargo cradle behind them.
Style: flat vector-style side view facing right, a clean geometric silhouette in orbit blue #1E5C80 and void blue #0F2A44 with thin cream #FFECD9 edge highlights and a short, restrained cyan #6CB7C9 engine trail. Isolated and centred on a flat solid deep navy #0B1020 background, filling about 70 percent of the width. No text, no letters, no logos, no stars, no planet.
Format: wide 3:2.
```

### `ships/garrison_ship.png`

```text
Subject: a heavy, blocky carrier with a reinforced blunt prow, two side ramps and thick armour plates.
Style: flat vector-style side view facing right, a clean geometric silhouette in orbit blue #1E5C80 and void blue #0F2A44 with thin cream #FFECD9 edge highlights and a short, restrained cyan #6CB7C9 engine trail. Isolated and centred on a flat solid deep navy #0B1020 background, filling about 70 percent of the width. No text, no letters, no logos, no stars, no planet.
Format: wide 3:2.
```

### `ships/interceptor.png`

```text
Subject: a tiny sharp arrowhead fighter with one engine and no visible weapons.
Style: flat vector-style side view facing right, a clean geometric silhouette in orbit blue #1E5C80 and void blue #0F2A44 with thin cream #FFECD9 edge highlights and a short, restrained cyan #6CB7C9 engine trail. Isolated and centred on a flat solid deep navy #0B1020 background, filling about 70 percent of the width. No text, no letters, no logos, no stars, no planet.
Format: wide 3:2.
```

### `ships/striker.png`

```text
Subject: a compact twin-engine wedge fighter with two forward prongs.
Style: flat vector-style side view facing right, a clean geometric silhouette in orbit blue #1E5C80 and void blue #0F2A44 with thin cream #FFECD9 edge highlights and a short, restrained cyan #6CB7C9 engine trail. Isolated and centred on a flat solid deep navy #0B1020 background, filling about 70 percent of the width. No text, no letters, no logos, no stars, no planet.
Format: wide 3:2.
```

### `ships/cruiser.png`

```text
Subject: a mid-sized sleek warship with layered dorsal fins and several small turret bumps along its hull.
Style: flat vector-style side view facing right, a clean geometric silhouette in orbit blue #1E5C80 and void blue #0F2A44 with thin cream #FFECD9 edge highlights and a short, restrained cyan #6CB7C9 engine trail. Isolated and centred on a flat solid deep navy #0B1020 background, filling about 70 percent of the width. No text, no letters, no logos, no stars, no planet.
Format: wide 3:2.
```

### `ships/battleship.png`

```text
Subject: a long heavy warship with stepped armoured decks, a raised bridge and a broad engine block.
Style: flat vector-style side view facing right, a clean geometric silhouette in orbit blue #1E5C80 and void blue #0F2A44 with thin cream #FFECD9 edge highlights and a short, restrained cyan #6CB7C9 engine trail. Isolated and centred on a flat solid deep navy #0B1020 background, filling about 70 percent of the width. No text, no letters, no logos, no stars, no planet.
Format: wide 3:2.
```

### `ships/lancer.png`

```text
Subject: a long slender needle-shaped warship with a single spinal emitter projecting far ahead of the bow and oversized engines.
Style: flat vector-style side view facing right, a clean geometric silhouette in orbit blue #1E5C80 and void blue #0F2A44 with thin cream #FFECD9 edge highlights and a short, restrained cyan #6CB7C9 engine trail. Isolated and centred on a flat solid deep navy #0B1020 background, filling about 70 percent of the width. No text, no letters, no logos, no stars, no planet.
Format: wide 3:2.
```

### `ships/siege_ship.png`

```text
Subject: a bulky warship built around one oversized emitter dish housed under the bow and angled downward.
Style: flat vector-style side view facing right, a clean geometric silhouette in orbit blue #1E5C80 and void blue #0F2A44 with thin cream #FFECD9 edge highlights and a short, restrained cyan #6CB7C9 engine trail. Isolated and centred on a flat solid deep navy #0B1020 background, filling about 70 percent of the width. No text, no letters, no logos, no stars, no planet.
Format: wide 3:2.
```

### `ships/dreadnought.png`

```text
Subject: a massive layered slab of a warship with a towering superstructure and a wide bank of engines.
Style: flat vector-style side view facing right, a clean geometric silhouette in orbit blue #1E5C80 and void blue #0F2A44 with thin cream #FFECD9 edge highlights and a short, restrained cyan #6CB7C9 engine trail. Isolated and centred on a flat solid deep navy #0B1020 background, filling about 70 percent of the width. No text, no letters, no logos, no stars, no planet.
Format: wide 3:2.
```

### `ships/flagship.png`

```text
Subject: the largest and most elegant vessel: a long sweeping hull with a ring structure around its midsection and a tall command spire.
Style: flat vector-style side view facing right, a clean geometric silhouette in orbit blue #1E5C80 and void blue #0F2A44 with thin cream #FFECD9 edge highlights and a short, restrained cyan #6CB7C9 engine trail. Isolated and centred on a flat solid deep navy #0B1020 background, filling about 70 percent of the width. No text, no letters, no logos, no stars, no planet.
Format: wide 3:2.
```

## 10. Defences

One illustration per defence in `GAME_DESIGN.md` section 8.

### `defences/flak_battery.png`

```text
Subject: a small four-barrel turret on a tripod base, barrels raised toward the sky.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `defences/lance_turret.png`

```text
Subject: a slim single-emitter turret on a narrow pedestal, with one very thin pale beam line rising from it.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `defences/heavy_lance.png`

```text
Subject: a larger twin-emitter turret on a wide armoured base.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `defences/thermal_sink.png`

```text
Subject: a tall tower of stacked radiator fins with a pale vapour haze at its top.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `defences/rail_battery.png`

```text
Subject: a long-barrelled rail gun on a rotating mount, raised at a shallow angle.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `defences/plasma_battery.png`

```text
Subject: a heavy domed emplacement with one wide aperture showing a soft cyan glow.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `defences/cold_screen.png`

```text
Subject: a single emitter pylon projecting a thin translucent dome arc across the horizon.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

### `defences/deep_screen.png`

```text
Subject: three emitter pylons projecting a larger double-layered translucent dome across the horizon.
Style: flat vector-style spot illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture. The subject stands alone on a low strip of dark rocky ground against a deep navy sky with a few faint stars, and fills about 60 percent of the frame. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber only as small accents. Calm and tidy, no people, no text, no letters, no logos.
Format: square 1:1.
```

## 11. Planet globes

Globes for the galaxy map and planet lists: five temperature bands, the homeworld, six traits, and a star.

### `planets/scorched.png`

```text
Subject: a hot inner planet in warm amber and cream tones with a few dark angular continents and a bright sunlit edge.
Style: flat vector-style planet globe built from simple geometric shapes, lit from the upper left with a soft crescent of shadow on the lower right, restrained gradients, no outlines, no texture. Centred, filling about 80 percent of the frame, on a flat solid deep navy #0B1020 background. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9. No text, no stars, no rings unless stated.
Format: square 1:1.
```

### `planets/warm.png`

```text
Subject: a warm planet mixing amber highlands with orbit blue lowlands in broad geometric bands.
Style: flat vector-style planet globe built from simple geometric shapes, lit from the upper left with a soft crescent of shadow on the lower right, restrained gradients, no outlines, no texture. Centred, filling about 80 percent of the frame, on a flat solid deep navy #0B1020 background. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9. No text, no stars, no rings unless stated.
Format: square 1:1.
```

### `planets/temperate.png`

```text
Subject: a temperate blue planet with soft lighter landmasses and two thin pale cloud bands.
Style: flat vector-style planet globe built from simple geometric shapes, lit from the upper left with a soft crescent of shadow on the lower right, restrained gradients, no outlines, no texture. Centred, filling about 80 percent of the frame, on a flat solid deep navy #0B1020 background. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9. No text, no stars, no rings unless stated.
Format: square 1:1.
```

### `planets/cool.png`

```text
Subject: a cool planet in orbit blue and void blue with pale cyan polar caps.
Style: flat vector-style planet globe built from simple geometric shapes, lit from the upper left with a soft crescent of shadow on the lower right, restrained gradients, no outlines, no texture. Centred, filling about 80 percent of the frame, on a flat solid deep navy #0B1020 background. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9. No text, no stars, no rings unless stated.
Format: square 1:1.
```

### `planets/frozen.png`

```text
Subject: a frozen outer planet in pale cyan and cream with long straight fracture lines in slightly darker blue.
Style: flat vector-style planet globe built from simple geometric shapes, lit from the upper left with a soft crescent of shadow on the lower right, restrained gradients, no outlines, no texture. Centred, filling about 80 percent of the frame, on a flat solid deep navy #0B1020 background. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9. No text, no stars, no rings unless stated.
Format: square 1:1.
```

### `planets/homeworld.png`

```text
Subject: a welcoming blue planet with gentle lighter landmasses, one thin cloud band and a small warm glint of sunrise on its upper left edge.
Style: flat vector-style planet globe built from simple geometric shapes, lit from the upper left with a soft crescent of shadow on the lower right, restrained gradients, no outlines, no texture. Centred, filling about 80 percent of the frame, on a flat solid deep navy #0B1020 background. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9. No text, no stars, no rings unless stated.
Format: square 1:1.
```

### `planets/trait_ore_rich.png`

```text
Subject: a planet with dark angular mountain ridges forming broad stripes across an orbit blue surface.
Style: flat vector-style planet globe built from simple geometric shapes, lit from the upper left with a soft crescent of shadow on the lower right, restrained gradients, no outlines, no texture. Centred, filling about 80 percent of the frame, on a flat solid deep navy #0B1020 background. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9. No text, no stars, no rings unless stated.
Format: square 1:1.
```

### `planets/trait_crystalline.png`

```text
Subject: a planet whose surface is divided into large pale faceted plates in cream and cyan, like cut stone.
Style: flat vector-style planet globe built from simple geometric shapes, lit from the upper left with a soft crescent of shadow on the lower right, restrained gradients, no outlines, no texture. Centred, filling about 80 percent of the frame, on a flat solid deep navy #0B1020 background. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9. No text, no stars, no rings unless stated.
Format: square 1:1.
```

### `planets/trait_cryogenic.png`

```text
Subject: a planet with very large pale ice caps and a wide cyan frost band around its middle.
Style: flat vector-style planet globe built from simple geometric shapes, lit from the upper left with a soft crescent of shadow on the lower right, restrained gradients, no outlines, no texture. Centred, filling about 80 percent of the frame, on a flat solid deep navy #0B1020 background. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9. No text, no stars, no rings unless stated.
Format: square 1:1.
```

### `planets/trait_dense.png`

```text
Subject: an unusually large, heavy-looking planet with thick layered horizontal bands in blue tones.
Style: flat vector-style planet globe built from simple geometric shapes, lit from the upper left with a soft crescent of shadow on the lower right, restrained gradients, no outlines, no texture. Centred, filling about 80 percent of the frame, on a flat solid deep navy #0B1020 background. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9. No text, no stars, no rings unless stated.
Format: square 1:1.
```

### `planets/trait_barren.png`

```text
Subject: a bare cratered planet in muted blue-grey tones with a few round impact rings and no atmosphere.
Style: flat vector-style planet globe built from simple geometric shapes, lit from the upper left with a soft crescent of shadow on the lower right, restrained gradients, no outlines, no texture. Centred, filling about 80 percent of the frame, on a flat solid deep navy #0B1020 background. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9. No text, no stars, no rings unless stated.
Format: square 1:1.
```

### `planets/trait_ruins.png`

```text
Subject: a quiet blue planet with a few very thin straight lines and right angles on its surface, suggesting old structures seen from orbit.
Style: flat vector-style planet globe built from simple geometric shapes, lit from the upper left with a soft crescent of shadow on the lower right, restrained gradients, no outlines, no texture. Centred, filling about 80 percent of the frame, on a flat solid deep navy #0B1020 background. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9. No text, no stars, no rings unless stated.
Format: square 1:1.
```

### `planets/star.png`

```text
Subject: a small warm star, a plain disc in amber and cream with a soft even glow around it.
Style: flat vector-style illustration built from simple geometric shapes with restrained soft gradients, no outlines, no texture, no lens flare, no rays. Centred, filling about 50 percent of the frame, on a flat solid deep navy #0B1020 background. No text.
Format: square 1:1.
```

## 12. Planet surface banners

Header image for a planet's own screen, one per temperature band.

### `surfaces/scorched.png`

```text
Subject: a hot rocky plain with layered amber and cream ridges under a huge low sun, with a hazy dark navy sky above.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 3:1 banner, with the subject in the upper two thirds.
```

### `surfaces/warm.png`

```text
Subject: rolling layered hills in amber fading to blue toward a distant horizon, with a large ringed planet low in the sky.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 3:1 banner, with the subject in the upper two thirds.
```

### `surfaces/temperate.png`

```text
Subject: layered blue mountain ridges receding into mist under a calm dawn sky with a thin crescent moon.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 3:1 banner, with the subject in the upper two thirds.
```

### `surfaces/cool.png`

```text
Subject: dark blue highlands with pale cyan snow caps under a deep sky with a few stars.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 3:1 banner, with the subject in the upper two thirds.
```

### `surfaces/frozen.png`

```text
Subject: a flat pale ice plain broken by long straight cracks, with a faint cyan haze on the horizon and a distant small sun.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 3:1 banner, with the subject in the upper two thirds.
```

## 13. Screen backgrounds

Quiet full-screen backgrounds. Interface panels sit on top of them.

### `backgrounds/overview.png`

```text
Subject: a blue planet seen from orbit, its curved limb arcing across the top of the frame with a thin line of sunrise along it and one small moon beside it.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: tall 9:16 for a phone screen. Keep the main elements in the upper third and the rest dark and uncluttered so interface panels stay legible.
```

### `backgrounds/galaxy.png`

```text
Subject: a long, slightly curved line of small star points receding diagonally across deep space, each a different size, with a faint band of pale dust following the line.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: tall 9:16 for a phone screen. Keep the main elements in the upper third and the rest dark and uncluttered so interface panels stay legible.
```

### `backgrounds/research.png`

```text
Subject: a wide sky of sparse stars, a few of them joined by very faint straight lines like a star chart, with the small silhouette of an observatory dome at one upper corner.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: tall 9:16 for a phone screen. Keep the main elements in the upper third and the rest dark and uncluttered so interface panels stay legible.
```

### `backgrounds/shipyard.png`

```text
Subject: the silhouette of a large open dock frame in orbit with the outline of a hull inside it and a few small cyan work lights, seen from a distance.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: tall 9:16 for a phone screen. Keep the main elements in the upper third and the rest dark and uncluttered so interface panels stay legible.
```

### `backgrounds/fleet.png`

```text
Subject: three thin curved light trails arcing across deep space toward a small distant planet.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: tall 9:16 for a phone screen. Keep the main elements in the upper third and the rest dark and uncluttered so interface panels stay legible.
```

### `backgrounds/trade.png`

```text
Subject: a line of four small cargo ships with warm lights approaching a slim ring-shaped station far away.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: tall 9:16 for a phone screen. Keep the main elements in the upper third and the rest dark and uncluttered so interface panels stay legible.
```

### `backgrounds/inbox.png`

```text
Subject: a calm field of sparse stars with one distant point sending out two very faint concentric signal rings.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: tall 9:16 for a phone screen. Keep the main elements in the upper third and the rest dark and uncluttered so interface panels stay legible.
```

### `backgrounds/battle_report.png`

```text
Subject: two small groups of ship silhouettes far apart in deep space, joined by a few very thin pale beam lines.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements. Conflict is shown from far away: no explosions, no fire, no close-up damage.
Format: tall 9:16 for a phone screen. Keep the main elements in the upper third and the rest dark and uncluttered so interface panels stay legible.
```

### `backgrounds/neutral.png`

```text
Subject: a plain deep navy sky with a very gentle gradient toward void blue at the bottom and a handful of tiny stars.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: tall 9:16 for a phone screen. Keep the main elements in the upper third and the rest dark and uncluttered so interface panels stay legible.
```

## 14. Factions

Emblems and one scene each for the groups in `STORY.md`. Houses are unnamed for now.

### `factions/emblem_founder.png`

```text
Subject: a thin ring with a rising arc inside it, like a horizon at dawn, and one small dot above the arc.
Style: minimal geometric emblem, thin uniform cream #FFECD9 lines with at most one flat fill in orbit blue #1E5C80, balanced and precise, centred on a flat solid deep navy #0B1020 background with even padding. No text, no letters, no shading.
Format: square 1:1.
```

### `factions/emblem_breakers.png`

```text
Subject: a ring broken into three unequal segments, with one short diagonal line cutting across the gap.
Style: minimal geometric emblem, thin uniform cream #FFECD9 lines with at most one flat fill in orbit blue #1E5C80, balanced and precise, centred on a flat solid deep navy #0B1020 background with even padding. No text, no letters, no shading.
Format: square 1:1.
```

### `factions/emblem_house_one.png`

```text
Subject: an octagon containing four vertical bars of stepped height, strict and architectural.
Style: minimal geometric emblem, thin uniform cream #FFECD9 lines with at most one flat fill in orbit blue #1E5C80, balanced and precise, centred on a flat solid deep navy #0B1020 background with even padding. No text, no letters, no shading.
Format: square 1:1.
```

### `factions/emblem_house_two.png`

```text
Subject: three concentric squares with one vertical line running through their centre.
Style: minimal geometric emblem, thin uniform cream #FFECD9 lines with at most one flat fill in orbit blue #1E5C80, balanced and precise, centred on a flat solid deep navy #0B1020 background with even padding. No text, no letters, no shading.
Format: square 1:1.
```

### `factions/emblem_traders.png`

```text
Subject: two interlocking open arcs forming a balanced circular knot.
Style: minimal geometric emblem, thin uniform cream #FFECD9 lines with at most one flat fill in orbit blue #1E5C80, balanced and precise, centred on a flat solid deep navy #0B1020 background with even padding. No text, no letters, no shading.
Format: square 1:1.
```

### `factions/scene_breaker_base.png`

```text
Subject: a hollowed asteroid with a few dim amber lights in its openings and three small ships tethered beside it, far away in deep space.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements. Conflict is shown from far away: no explosions, no fire, no close-up damage.
Format: wide 16:9.
```

### `factions/scene_house_colony.png`

```text
Subject: a row of tall, perfectly regular towers on a flat horizon, cold and orderly, with one large formal vessel hanging motionless above them.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

### `factions/scene_trader_convoy.png`

```text
Subject: a line of five cargo ships with warm lit windows crossing in front of a large pale planet.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

## 15. Events

Card art for the events in `GAME_DESIGN.md` section 11.4.

### `events/derelict_hull.png`

```text
Subject: a single silent, unlit spacecraft hull drifting at an angle above a planet limb, with one faint glint on its edge.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

### `events/rock_shower.png`

```text
Subject: a loose stream of small angular rocks crossing in front of a distant sun, a few catching amber light.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

### `events/brokers_discount.png`

```text
Subject: one small cargo ship with warm lit windows waiting beside a slim station arm, with an open docking bay.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

### `events/solar_flare.png`

```text
Subject: a sun at the edge of the frame releasing one long soft arc of amber light toward a small planet.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

### `events/coolant_leak.png`

```text
Subject: a refinery silhouette with one pipe releasing a wide pale cyan vapour cloud that drifts across the ground.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

### `events/distress_call.png`

```text
Subject: a tiny lone ship far away sending out three faint concentric signal rings in an otherwise empty sky.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

### `events/refugee_convoy.png`

```text
Subject: a close cluster of small mismatched ships with warm lights approaching a large welcoming planet.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

### `events/house_audit.png`

```text
Subject: one large formal vessel holding position directly above a small colony, with a single thin vertical beam between them.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

## 16. Reports and key moments

Illustrations for warnings, battle reports, and milestones.

### `moments/raid_warning.png`

```text
Subject: a small cluster of faint light points approaching from the upper right toward a planet limb in the lower left.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements. Conflict is shown from far away: no explosions, no fire, no close-up damage.
Format: wide 16:9.
```

### `moments/raid_called_off.png`

```text
Subject: a small cluster of light trails curving away from a planet and back into deep space.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements. Conflict is shown from far away: no explosions, no fire, no close-up damage.
Format: wide 16:9.
```

### `moments/conquest_scouts.png`

```text
Subject: two tiny ship silhouettes holding still in front of a very large pale planet.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements. Conflict is shown from far away: no explosions, no fire, no close-up damage.
Format: wide 16:9.
```

### `moments/conquest_ultimatum.png`

```text
Subject: one large formal vessel hanging above a colony's lights, with a single thin signal beam reaching down.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements. Conflict is shown from far away: no explosions, no fire, no close-up damage.
Format: wide 16:9.
```

### `moments/conquest_fleet_launched.png`

```text
Subject: many thin light trails leaving a distant station together in one direction.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements. Conflict is shown from far away: no explosions, no fire, no close-up damage.
Format: wide 16:9.
```

### `moments/battle_won.png`

```text
Subject: a small formation of intact ships above a calm planet limb as a warm sunrise breaks on the horizon.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements. Conflict is shown from far away: no explosions, no fire, no close-up damage.
Format: wide 16:9.
```

### `moments/battle_lost.png`

```text
Subject: a few dark hull fragments drifting slowly above a planet limb in cool muted blues, with one faint glint.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements. Conflict is shown from far away: no explosions, no fire, no close-up damage.
Format: wide 16:9.
```

### `moments/battle_draw.png`

```text
Subject: two groups of light trails curving away from each other in opposite arcs above a planet limb.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements. Conflict is shown from far away: no explosions, no fire, no close-up damage.
Format: wide 16:9.
```

### `moments/colony_founded.png`

```text
Subject: a landed ark-like ship on a quiet plain with a tall slender mast raised beside it and the first warm light on the horizon.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

### `moments/planet_occupied.png`

```text
Subject: a colony silhouette with most of its lights out and three unfamiliar ships holding position above it.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements. Conflict is shown from far away: no explosions, no fire, no close-up damage.
Format: wide 16:9.
```

### `moments/planet_retaken.png`

```text
Subject: a colony silhouette with its lights coming back on, under a clearing sky and a warm dawn.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

### `moments/debris_field.png`

```text
Subject: a loose arc of small angular fragments in orbit above a planet limb, a few catching pale light.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

### `moments/vacation_mode.png`

```text
Subject: a planet's night side with a few small steady lights and a thin crescent moon, completely still.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

### `moments/arc_complete.png`

```text
Subject: a grand view along a line of stars leading to a wide warm sunrise over a planet limb, with one small ship heading toward the light.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

## 17. Story panels

Optional introduction panels for the history in `STORY.md`. Slow matter itself is never shown as a substance.

### `story/cold_race.png`

```text
Subject: a quiet laboratory seen from outside at night: a long low building with one lit window and frost on the ground, under a sky of sparse stars.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

### `story/first_flip.png`

```text
Subject: a laboratory wall with one small round hole in it and a single hair-thin line of pale light leaving through the hole toward the sky.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

### `story/keel_era.png`

```text
Subject: the first starship, simple and slender, rising away from a blue planet on a thin light trail.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

### `story/the_cast.png`

```text
Subject: two slender masts on two distant planets on opposite sides of the frame, joined by one hair-thin line of pale light.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

### `story/the_tenured.png`

```text
Subject: an enormous, perfectly regular hall of tall pillars with one very small figure silhouette standing at its centre.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

### `story/the_seam.png`

```text
Subject: a long, slightly curved line of small stars stretching to a vanishing point, with a faint band of pale dust along it.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

### `story/waking.png`

```text
Subject: a lone figure in a suit standing on a ridge with their back to the viewer, looking at a large ringed planet in a warm dawn sky above layered blue mountains.
Style: flat vector-style illustration built from simple geometric shapes and layered silhouettes, with restrained soft gradients, no outlines, no texture, no lens flare. Quiet, vast and hopeful science-fiction mood with one clear focal point and plenty of empty space. Colours limited to deep navy #0B1020, void blue #0F2A44, orbit blue #1E5C80, cyan #6CB7C9, warm amber #F4C28B and cream #FFECD9, with cyan and amber used sparingly as accents. No text, no letters, no logos, no interface elements.
Format: wide 16:9.
```

## 18. Difficulty badges

One per preset in `GAME_DESIGN.md` section 12.

### `icons/difficulty/calm.png`

```text
Subject: a flat horizon line with a small half sun resting on it. One small detail in warm amber #F4C28B.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/difficulty/standard.png`

```text
Subject: a horizon line with one gentle hill and a small half sun beside it.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/difficulty/hard.png`

```text
Subject: a horizon line with two sharp mountain peaks of different heights.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```

### `icons/difficulty/brutal.png`

```text
Subject: a horizon line with three jagged mountain peaks and one short diagonal stroke of lightning above them. One small detail in warm amber #F4C28B.
Style: minimal thin-line icon, one uniform stroke about 4 percent of the image width, rounded caps and joins, geometric construction on a square grid, no fill, no shading, no gradient, no perspective. Cream #FFECD9 line on a flat solid deep navy #0B1020 background, centred, with even padding of about 15 percent on every side. No text, no letters, no extra decoration.
Format: square 1:1.
```
