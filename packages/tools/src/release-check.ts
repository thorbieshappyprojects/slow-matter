import assert from 'node:assert/strict';
import { checkNotices } from './notices';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Inspect the build output too. A stale copied bundle can retain a removed bridge or transport.
const app = fileURLToPath(new URL('../../app/', import.meta.url));
const read = (file: string) => readFileSync(app + file, 'utf8');
const files = (dir: string) =>
  readdirSync(app + dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => (e.parentPath + '/' + e.name).slice((app + dir).length + 1))
    .sort();
const html = read('dist/index.html');
const scores = 'https://playslowmatter.com/api/scores';
const policy = html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i)?.[1];
assert(policy, 'Missing content security policy');
const rules = policy.split(';').map((rule) => rule.trim());
assert(rules.includes("default-src 'self'"));
assert(rules.includes("connect-src 'self' " + scores));
assert(rules.includes("object-src 'none'") && rules.includes("frame-src 'none'"));
assert.doesNotMatch(policy, /unsafe-eval|script-src/);
for (const script of html.matchAll(/<script\b[^>]*>/gi)) assert.match(script[0], /src="\/(?!\/)/);
const built = files('dist');
const js = built
  .filter((file) => file.endsWith('.js'))
  .map((file) => read('dist/' + file))
  .join('\n');
assert(js.includes(scores), 'Score publishing is missing');
checkNotices();
for (const marker of [
  'The Jost Project Authors',
  'Meta Platforms, Inc.',
  'The Chromium Authors',
  'The Apache Software Foundation',
  '@capacitor/synapse',
  'ion-ios-filesystem',
  'END OF TERMS AND CONDITIONS',
]) {
  assert(js.includes(marker), 'Missing packaged notice for ' + marker);
}
const pins = JSON.parse(
  read('ios/App/App.xcodeproj/project.xcworkspace/xcshareddata/swiftpm/Package.resolved'),
) as { pins: { identity: string; state: { version: string } }[] };
for (const pin of pins.pins)
  assert(
    js.includes(pin.identity + ' ' + pin.state.version),
    'Review native notices for ' + pin.identity,
  );
assert.deepEqual(
  readFileSync(app + '../site/dist/fonts/jost.woff2'),
  readFileSync(
    app + '../site/node_modules/@fontsource-variable/jost/files/jost-latin-wght-normal.woff2',
  ),
  'Website font differs from the declared Jost dependency',
);
assert.equal(
  read('../site/dist/fonts/OFL.txt'),
  read('../site/node_modules/@fontsource-variable/jost/LICENSE'),
);
assert(read('../site/dist/index.html').includes('href="/fonts/OFL.txt"'));
const retired =
  /\/api\/feedback|FeedbackPlugin|userDidTakeScreenshot|@capacitor\/share|UIActivityViewController/;
assert.doesNotMatch(js, retired);
const ios = 'ios/App/App/';
const android = 'android/app/src/main/';
assert.doesNotMatch(
  read(ios + 'Info.plist'),
  /UIFileSharingEnabled|LSSupportsOpeningDocumentsInPlace|NSAllowsArbitraryLoads/,
);
assert.match(read(ios + 'GameInfo.swift'), /isExcludedFromBackup = true/);
for (const file of files('ios/App/App').filter((f) => f.endsWith('.swift')))
  assert.doesNotMatch(read(ios + file), retired);
const plugins = ['@capacitor/filesystem', '@capacitor/local-notifications'];
const classes = ['FilesystemPlugin', 'LocalNotificationsPlugin'];
assert.deepEqual(
  Array.from(
    read('android/capacitor.settings.gradle').matchAll(/include ':([^']+)'/g),
    (m) => m[1],
  ).sort(),
  ['capacitor-android', 'capacitor-filesystem', 'capacitor-local-notifications'],
);
assert.deepEqual(
  Array.from(
    read('ios/App/CapApp-SPM/Package.swift').matchAll(/\.package\(name: "([^"]+)"/g),
    (m) => m[1],
  ).sort(),
  ['CapacitorFilesystem', 'CapacitorLocalNotifications'],
);
function checkManifest(xml: string, merged: boolean) {
  const permissions = Array.from(xml.matchAll(/<uses-permission\b[^>]*>/g), (m) => m[0])
    .filter((tag) => !tag.includes('tools:node="remove"'))
    .map((tag) => tag.match(/android:name="([^"]+)"/)?.[1])
    .sort();
  const allowed = ['android.permission.INTERNET', 'android.permission.POST_NOTIFICATIONS'];
  if (merged)
    allowed.push(
      'android.permission.RECEIVE_BOOT_COMPLETED',
      'android.permission.WAKE_LOCK',
      'com.playslowmatter.slowmatter.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION',
    );
  assert.deepEqual(permissions, allowed.sort(), 'Review changes to the Android permissions');
  for (const setting of [
    'allowBackup="false"',
    'fullBackupContent="false"',
    'dataExtractionRules="@xml/private_games"',
    'usesCleartextTraffic="false"',
  ])
    assert(xml.includes('android:' + setting));
  assert.doesNotMatch(xml, /androidx\.core\.content\.FileProvider/);
}
checkManifest(read(android + 'AndroidManifest.xml'), false);
const manifest = process.env['ANDROID_MERGED_MANIFEST'];
if (manifest) checkManifest(readFileSync(manifest, 'utf8'), true);
const exclusions = read(android + 'res/xml/private_games.xml');
for (const tag of ['cloud-backup', 'device-transfer']) {
  const section = exclusions.split('<' + tag + '>')[1]?.split('</' + tag + '>')[0];
  for (const domain of [
    'root',
    'file',
    'database',
    'sharedpref',
    'external',
    'device_root',
    'device_file',
    'device_database',
    'device_sharedpref',
  ])
    assert(section?.includes('domain="' + domain + '" path="."'));
}
if (process.argv.includes('--native')) {
  const assets = android + 'assets/';
  const installed = JSON.parse(read(assets + 'capacitor.plugins.json')) as { pkg: string }[];
  assert.deepEqual(installed.map((p) => p.pkg).sort(), plugins);
  const swift = JSON.parse(read(ios + 'capacitor.config.json')) as { packageClassList: string[] };
  assert.deepEqual(swift.packageClassList.sort(), classes);
  for (const root of [assets, ios]) {
    const config = JSON.parse(read(root + 'capacitor.config.json')) as {
      server?: unknown;
      includePlugins: string[];
    };
    assert.equal(config.server, undefined);
    assert.deepEqual(config.includePlugins.sort(), plugins);
    const dir = root + 'public';
    const copied = files(dir).filter(
      (path) => !['cordova.js', 'cordova_plugins.js'].includes(path),
    );
    assert.deepEqual(copied, built, 'Unexpected or missing packaged assets in ' + dir);
    for (const file of built)
      assert(
        readFileSync(app + 'dist/' + file).equals(readFileSync(app + dir + '/' + file)),
        'Stale asset in ' + dir + '/' + file,
      );
  }
}
console.log(
  'Release checks passed for web assets and platform configuration' +
    (process.argv.includes('--native') ? ', including both synced native copies' : '') +
    (manifest ? ' and supplied Android manifest' : ''),
);
