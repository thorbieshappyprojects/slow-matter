# Slow Matter

Read `docs/ARCHITECTURE.md` (code, rules, milestones), `docs/GAME_DESIGN.md` (game rules and all starting numbers), and the story in `docs/story/` (lore, naming, tone) before changing anything. The version 1 story, plans and campaign are archived in `docs/archive/v1/`; the game text still follows them until the 2.0 story replaces it. `visuals/docs/` holds the mood board, design proposal, and asset prompts (palette and style); `visuals/README.md` describes the folder. Decisions listed there are settled. Ask before deciding anything listed as open.

- Run `pnpm run check` before calling work done. It is what CI runs. Note that `pnpm ci` is a pnpm built-in (clean install), not this script.
- `core` purity (no clock, no `Math.random`, no Node, DOM, or app imports) is enforced by ESLint. Never disable those rules.
- Numbers from `GAME_DESIGN.md` go in `packages/content` as data. Formulas go in `core`.
- Player-facing text goes in `packages/content/locales/en.json`, never hard-coded.
