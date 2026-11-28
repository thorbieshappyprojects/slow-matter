# Slow Matter

Read `docs/ARCHITECTURE.md` (code, rules, milestones), `docs/GAME_DESIGN.md` (game rules and all starting numbers), and `docs/STORY.md` (lore, naming, tone) before changing anything. `visuals/` holds the mood board, design proposal, and asset prompts (palette and style). Decisions listed there are settled. Ask before deciding anything listed as open.

- Run `pnpm run check` before calling work done. It is what CI runs. Note that `pnpm ci` is a pnpm built-in (clean install), not this script.
- `core` purity (no clock, no `Math.random`, no Node, DOM, or app imports) is enforced by ESLint. Never disable those rules.
- Numbers from `GAME_DESIGN.md` go in `packages/content` as data. Formulas go in `core`.
- Player-facing text goes in `packages/content/locales/en.json`, never hard-coded.
