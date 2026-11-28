import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { loadContent } from '@slow-matter/content';

const dir = fileURLToPath(new URL('../../app/src', import.meta.url));

function sources(path: string): string[] {
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
    const full = join(path, entry.name);
    if (entry.isDirectory()) return sources(full);
    return /\.tsx?$/.test(entry.name) && !entry.name.endsWith('.test.ts') ? [full] : [];
  });
}

/** Every literal key passed to t() exists in the English locale. Template keys are covered by content-check. */
it('every literal message key used by the app exists', () => {
  const { locale } = loadContent();
  const used = new Set<string>();
  for (const file of sources(dir)) {
    for (const match of readFileSync(file, 'utf8').matchAll(/\bt\(\s*'([\w.]+)'/g)) {
      if (match[1]) used.add(match[1]);
    }
  }
  expect(used.size).toBeGreaterThan(40);
  expect([...used].filter((key) => !(key in locale))).toEqual([]);
});
