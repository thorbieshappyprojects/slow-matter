# Backlog

Features asked for but not yet scheduled in a milestone. Newest last.

## System view: next steps

The first version is in (`packages/app/src/screens/System.tsx`): the game opens on it, one system
at a time, planets on their orbits, markers for holdings, yards, debris, consignments, and inbound
hostiles, a slot list, and the 40-system strip. Still open:

- Fleets in flight: show them as light trails between orbits, or only in the Fleet screen.
- Orbits run on the wall clock and are decorative. Decide whether they should follow game time.
- Art: a proper star illustration and planet art per trait would lift it further.
- A touch gesture (swipe) to switch systems on phones.

## Hide the test speeds and the admin page

The x10 and x20 game speeds are for playtesting. Hide them before a release: build with
`VITE_TEST_MODE=false` or change the default in `packages/app/src/testMode.ts`.

The admin page (`#admin`, linked from Settings) overrides queue sizes, the speeds offered on New Game, and the running game's speed. Remove the Settings link and the route, or gate them behind test mode, before a release.

**2026-12-02:** the admin page, its Settings link and its stored overrides are gated behind test mode. `pnpm ios:release` builds the phone app without test mode; `pnpm ios` keeps it for playtests on the phone, as the user asked. Switch the archive to `ios:release` before the first build for outside testers or the App Store.
