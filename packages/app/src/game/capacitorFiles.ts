import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import type { SaveFiles } from './fileSaveStore';

/** Save files in the app's Library folder: kept by device backups, not shown in the Files app. */
export const capacitorFiles: SaveFiles = {
  async read(name) {
    try {
      const result = await Filesystem.readFile({
        path: name,
        directory: Directory.Library,
        encoding: Encoding.UTF8,
      });
      return typeof result.data === 'string' ? result.data : null;
    } catch {
      // No such file yet: a first start.
      return null;
    }
  },
  async write(name, text) {
    await Filesystem.writeFile({
      path: name,
      data: text,
      directory: Directory.Library,
      encoding: Encoding.UTF8,
    });
  },
  async rename(from, to) {
    await Filesystem.rename({
      from,
      to,
      directory: Directory.Library,
      toDirectory: Directory.Library,
    });
  },
};

/** Removes a save file; one that is not there counts as removed. */
export async function deleteSaveFile(name: string): Promise<void> {
  try {
    await Filesystem.deleteFile({ path: name, directory: Directory.Library });
  } catch {
    // Not there: nothing to remove.
  }
}
