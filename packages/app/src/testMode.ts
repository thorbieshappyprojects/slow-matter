/**
 * Test mode offers the x10 and x20 game speeds for playtesting. They are flagged "test" in
 * packages/content/data/settings.json, the admin page in full and the admin link in Settings. A build
 * with VITE_TEST_MODE=false has none of it on show: the admin page is reached through the hidden
 * taps on "Game time" in Settings, with the current game's controls only. For the phone, `pnpm ios` keeps them for playtests; `pnpm ios:release` builds without.
 */
export const TEST_MODE =
  import.meta.env.VITE_TEST_MODE === 'true' ||
  (import.meta.env.DEV && import.meta.env.VITE_TEST_MODE !== 'false');
