import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { activeGame, gameLabel } from './games';
import { clockRate } from './timeRate';

/**
 * Feedback from test builds (ARCHITECTURE.md section 15). When the player takes a screenshot in a
 * TestFlight or Xcode build, the game pictures its own screen (ios/App/App/FeedbackPlugin.swift)
 * and offers to send it with the save, so a report can be replayed rather than guessed at. It goes
 * to the inbox on playslowmatter.com; the share sheet is the fallback when that cannot be reached.
 */

interface FeedbackPlugin {
  info(): Promise<{ beta: boolean; version: string; build: string }>;
  snapshot(): Promise<{ base64: string }>;
  addListener(event: 'screenshot', listener: () => void): Promise<PluginListenerHandle>;
}

const Feedback = registerPlugin<FeedbackPlugin>('Feedback');

export interface BuildInfo {
  version: string;
  build: string;
}

/** The build, if this is a test build on iOS; null anywhere else, where feedback stays off. */
export async function testBuild(): Promise<BuildInfo | null> {
  if (Capacitor.getPlatform() !== 'ios') return null;
  try {
    const info = await Feedback.info();
    return info.beta ? { version: info.version, build: info.build } : null;
  } catch {
    return null;
  }
}

/** The app's version and build on iOS, test build or not; null elsewhere. */
export async function iosBuild(): Promise<BuildInfo | null> {
  if (Capacitor.getPlatform() !== 'ios') return null;
  try {
    const info = await Feedback.info();
    return { version: info.version, build: info.build };
  } catch {
    return null;
  }
}

export function onScreenshot(listener: () => void): () => void {
  const handle = Feedback.addListener('screenshot', listener);
  return () => {
    void handle.then((h) => h.remove());
  };
}

/** The game screen as it is now, as PNG base64. */
export async function snapshot(): Promise<string> {
  return (await Feedback.snapshot()).base64;
}

const pad = (n: number) => String(n).padStart(2, '0');

function stamp(d: Date): string {
  return `${String(d.getFullYear())}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

/** The report as the inbox takes it (packages/feedback/src/server.ts). */
function report(picture: string, note: string, save: string | null, build: BuildInfo, now: Date) {
  return {
    format: 'slow-matter-feedback' as const,
    takenAt: now.toISOString(),
    app: build,
    game: { id: activeGame(), name: gameLabel(activeGame()) },
    screen: window.location.hash || '#home',
    clockRate: clockRate(),
    note: note.trim(),
    device: navigator.userAgent,
    save,
    picture,
  };
}

/** Posts the report to the developer's inbox on playslowmatter.com. Throws when it is not stored. */
export async function uploadFeedback(
  url: string,
  picture: string,
  note: string,
  save: string | null,
  build: BuildInfo,
): Promise<void> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(report(picture, note, save, build, new Date())),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `HTTP ${String(res.status)}`);
  }
}

/** The fallback when the inbox cannot be reached: the same report through the share sheet. */
export async function shareFeedback(
  picture: string,
  note: string,
  save: string | null,
  build: BuildInfo,
): Promise<void> {
  const now = new Date();
  const base = `slow-matter-feedback-${build.version}-${build.build}-${stamp(now)}`;
  // The picture travels as its own file.
  const rest: Partial<ReturnType<typeof report>> = report(picture, note, save, build, now);
  delete rest.picture;
  const png = await Filesystem.writeFile({
    path: `${base}.png`,
    data: picture,
    directory: Directory.Cache,
  });
  const json = await Filesystem.writeFile({
    path: `${base}.json`,
    data: JSON.stringify(rest, null, 2),
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  });
  await Share.share({ title: base, files: [png.uri, json.uri] });
}
