import { gameInfo } from './gameInfo';
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import type { SaveFiles } from './fileSaveStore';

const ios = Capacitor.getPlatform() === 'ios';
const localPath = (name: string) => (ios ? 'PrivateGames/' + name : name);
function missing(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'OS-PLUG-FILE-0008'
  );
}
export async function preparePrivateFiles(): Promise<void> {
  if (ios) await gameInfo.prepare();
  const cached = await Filesystem.readdir({ directory: Directory.Cache, path: '' }).catch(() => ({
    files: [],
  }));
  for (const f of cached.files) {
    if (
      f.type === 'file' &&
      /^slow-matter-(?:day-\d+\.json|feedback-[\w.-]+\.(?:png|json))$/.test(f.name)
    )
      await Filesystem.deleteFile({ directory: Directory.Cache, path: f.name }).catch(
        () => undefined,
      );
  }
}
export const capacitorFiles: SaveFiles = {
  async read(name) {
    try {
      const result = await Filesystem.readFile({
        path: localPath(name),
        directory: Directory.Library,
        encoding: Encoding.UTF8,
      });
      if (typeof result.data !== 'string') throw new Error('Bad save data');
      return result.data;
    } catch (error) {
      if (!missing(error)) throw error;
      return null;
    }
  },
  async write(name, text) {
    await Filesystem.writeFile({
      path: localPath(name),
      data: text,
      directory: Directory.Library,
      encoding: Encoding.UTF8,
    });
  },
  async rename(from, to) {
    await Filesystem.rename({
      from: localPath(from),
      to: localPath(to),
      directory: Directory.Library,
      toDirectory: Directory.Library,
    });
  },
};

/** Removes a save file; one that is not there counts as removed. */
export async function deleteSaveFile(name: string): Promise<void> {
  try {
    await Filesystem.deleteFile({ path: localPath(name), directory: Directory.Library });
  } catch (error) {
    if (!missing(error)) throw error;
  }
}
