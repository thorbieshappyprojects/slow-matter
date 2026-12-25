import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const file = join(root, 'packages/app/src/notices/packages.txt');
const read = (path: string) => readFileSync(path, 'utf8').replaceAll('\r\n', '\n').trim();

interface PackageInfo {
  name: string;
  paths: string[];
}

// Use the workspace report. A root-only scan silently misses application dependencies.
function inventory(prod: boolean) {
  const json = execFileSync(
    'pnpm',
    ['-r', 'licenses', 'list', '--json', ...(prod ? ['--prod'] : [])],
    { cwd: root, encoding: 'utf8' },
  );
  return Object.values(JSON.parse(json) as Record<string, PackageInfo[]>).flat();
}

function notices(): string {
  const sections = new Map<string, string[]>();
  function add(name: string, license: string) {
    const labels = sections.get(license) ?? [];
    labels.push(name);
    sections.set(license, labels);
  }
  add('Slow Matter', read(join(root, 'LICENSE')));
  // Vite emits preload code and Rolldown emits a runtime helper.
  const helpers = inventory(false).filter((p) => p.name === 'vite' || p.name === 'rolldown');
  const packages = [...inventory(true), ...helpers].flatMap((p) =>
    p.paths.map((path) => {
      const meta = JSON.parse(read(join(path, 'package.json'))) as {
        name: string;
        version: string;
        license: string;
      };
      const name = meta.name + ' ' + meta.version;
      const filename = readdirSync(path).find((f) => /^licen[cs]e(\.md|\.txt)?$/i.test(f));
      assert(filename, 'Missing license for ' + name);
      let text = read(join(path, filename));
      if (meta.name === 'vite')
        text = text.split('# Licenses of bundled dependencies')[0]?.trim() ?? '';
      if (meta.name === 'rolldown')
        text = text.split('end of terms and conditions')[0]?.trim() ?? '';
      assert(text.length > 100, 'Empty license for ' + name);
      if (meta.name === '@capacitor/synapse') {
        // Retain both notices without claiming a choice of licenses.
        assert(
          name === '@capacitor/synapse 1.0.4' &&
            meta.license === 'ISC' &&
            text.startsWith('MIT License'),
          'Review the updated Synapse grant',
        );
        text =
          'LICENSE.md\n\n' +
          text +
          '\n\npackage.json • ISC\n\n' +
          read(join(root, 'packages/tools/licenses/synapse-isc.txt'));
      }
      return { name, text };
    }),
  );
  for (const p of packages.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)))
    add(p.name, p.text);
  return [...sections].map(([text, names]) => names.join('\n') + '\n\n' + text).join('\n\n') + '\n';
}

export function checkNotices() {
  assert(
    read(file) === notices().trim(),
    'Review licenses and run pnpm --filter @slow-matter/tools licenses:write',
  );
}

if (process.argv.includes('--write-notices')) writeFileSync(file, notices());
