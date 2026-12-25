import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { allowed, cycles, inspectSources, packages, root, target } from './architecture';

const read = (file: string) => readFileSync(join(root, file), 'utf8');

const inspection = inspectSources();

it('enforces resolved package boundaries, including relative imports and re-exports', () => {
  const core = 'packages/core/src/commands.ts';
  for (const ref of [
    '../../app/src/game/clock',
    '../../feedback/src/server.ts',
    '../../tools/src/play',
  ]) {
    const path = target(core, ref);
    if (!path) throw new Error('unresolved fixture');
    expect(allowed(core, path)).toBe(false);
  }
  expect(target(core, '@slow-matter/content')).toBe('packages/content/src/index.ts');
  expect(inspection.violations).toEqual([]);
});

it('keeps core runtime imports acyclic', () => {
  const core = new Map(
    [...inspection.graph].filter(([path]) => path.startsWith('packages/core/src/')),
  );
  expect(core.has('packages/core/src/commands.ts')).toBe(true);
  expect(cycles(core)).toEqual([]);
});

it('detects an indirect cycle without flagging a shared leaf', () => {
  const graph = new Map([
    ['a', new Set(['b', 'c'])],
    ['b', new Set(['c'])],
    ['c', new Set<string>()],
  ]);
  expect(cycles(graph)).toEqual([]);
  graph.get('c')?.add('a');
  expect(cycles(graph)).toEqual(['a → b → c → a']);
});

it('lists every workspace package and both native projects in the README', () => {
  const readme = read('README.md');
  for (const name of packages) expect(readme).toContain('`packages/' + name + '`');
  for (const platform of ['ios', 'android'])
    expect(readme).toContain('(packages/app/' + platform + ')');
});

it('declares the website font locally and copies its exact files', () => {
  const site = JSON.parse(read('packages/site/package.json')) as {
    dependencies: Record<string, string>;
  };
  expect(site.dependencies['@fontsource-variable/jost']).toBeTruthy();
  expect(read('packages/site/src/build.ts')).not.toMatch(/app,\s*'node_modules'/);
});

it('pins every deployment image and smoke-tests the production runtime in CI', () => {
  const images = [...read('deploy/compose.yml').matchAll(/^\s*image:\s+(\S+)/gm)].map((m) => m[1]);
  expect(images).toHaveLength(3);
  for (const image of images) expect(image).toMatch(/@sha256:[a-f0-9]{64}$/);
  expect(images.some((i) => i?.startsWith('node:24-alpine@'))).toBe(true);
  expect(read('.github/workflows/ci.yml')).toContain('bash scripts/check-images.sh');
  expect(read('.github/dependabot.yml')).toContain('docker-compose');
});

it('declares both opt-in score data types as linked for app functionality without tracking', () => {
  const manifest = read('packages/app/ios/App/App/PrivacyInfo.xcprivacy');
  expect(manifest).toMatch(/<key>NSPrivacyTracking<\/key>\s*<false\/>/);
  const entries = manifest
    .split('<key>NSPrivacyCollectedDataType</key>')
    .slice(1)
    .map((entry) => entry.split('</dict>')[0] ?? '');
  expect(entries).toHaveLength(2);
  for (const type of ['UserID', 'GameplayContent']) {
    const entry = entries.find((item) =>
      item.includes('<string>NSPrivacyCollectedDataType' + type + '</string>'),
    );
    expect(entry).toMatch(/<key>NSPrivacyCollectedDataTypeLinked<\/key>\s*<true\/>/);
    expect(entry).toMatch(/<key>NSPrivacyCollectedDataTypeTracking<\/key>\s*<false\/>/);
    expect(entry).toContain('<string>NSPrivacyCollectedDataTypePurposeAppFunctionality</string>');
  }
  expect(read('docs/RELEASE.md')).toContain('Data Linked to You');
});
