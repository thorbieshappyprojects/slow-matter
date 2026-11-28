/**
 * Validates everything under packages/content.
 * For now: every JSON file parses, and every locale value is a non-empty string.
 * Schema validation is added once the first content types exist (milestone 2).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const contentRoot = fileURLToPath(new URL('../../content', import.meta.url));

function jsonFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return jsonFiles(path);
    return entry.name.endsWith('.json') ? [path] : [];
  });
}

const errors: string[] = [];
const files = ['locales', 'data'].flatMap((dir) => jsonFiles(join(contentRoot, dir))).sort();

for (const file of files) {
  const name = relative(contentRoot, file);
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    errors.push(`${name}: invalid JSON (${err instanceof Error ? err.message : String(err)})`);
    continue;
  }
  if (name.startsWith('locales')) {
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      errors.push(`${name}: a locale must be a flat object of strings`);
      continue;
    }
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value !== 'string' || value.trim() === '') {
        errors.push(`${name}: "${key}" must be a non-empty string`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`Content check passed: ${String(files.length)} file(s).`);
