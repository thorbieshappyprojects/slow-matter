/**
 * Test mode offers the x10 and x20 game speeds for playtesting. They are flagged "test" in
 * packages/content/data/settings.json, and the admin page. A build with VITE_TEST_MODE=false has
 * neither. For the phone, `pnpm ios` keeps them for playtests; `pnpm ios:release` builds without.
 */
export const TEST_MODE = import.meta.env.VITE_TEST_MODE !== 'false';
