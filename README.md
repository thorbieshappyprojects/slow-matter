# Slow Matter

A single-player, real-time space strategy game for iOS and Android. The browser build is for testing. The source is available under the MIT licence. Play offline without an account, ads or in-app purchases. Publishing scores is optional.

- Lore and tone: [docs/story/](docs/story/) (version 1: [docs/archive/v1/](docs/archive/v1/))
- Architecture and rules: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Game design and numbers: [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md)

## Development

Requires Node 22.12 or later and pnpm (version pinned in `package.json`, `corepack enable` picks it up).

```sh
pnpm install
pnpm dev            # web app at http://localhost:5173
pnpm test           # unit and property tests
pnpm play           # play the economy in the terminal (save file: slow-matter-save.json)
pnpm bot -- --runs 10 --difficulty hard   # balance bot: the model player, 30 days, metrics
pnpm run check      # typecheck, lint, formatting, tests, content, web builds and release checks
pnpm native:release # build once, sync both native projects and verify copied assets
bash scripts/check-images.sh # test deployment images locally with Docker
```

| Package             | Purpose                                                             |
| ------------------- | ------------------------------------------------------------------- |
| `packages/core`     | Pure game logic. No I/O, DOM, clock, or `Math.random`.              |
| `packages/content`  | Game data as JSON, locale files, typed loader.                      |
| `packages/app`      | React UI and Capacitor projects for iOS and Android.                |
| `packages/tools`    | Command-line tools: `play`, the balance bot (`bot`), content check. |
| `packages/site`     | Static website, legal pages and font assets.                        |
| `packages/feedback` | Optional score service and public leaderboards.                     |

The native projects live in [packages/app/ios](packages/app/ios) and [packages/app/android](packages/app/android). CI also compiles both platforms and tests the deployed Node runtime. See the [release checklist](docs/RELEASE.md) and [website operations](docs/WEBSITE.md).

## Licence

MIT. See [LICENSE](LICENSE).
