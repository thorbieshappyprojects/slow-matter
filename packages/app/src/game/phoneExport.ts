import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

/**
 * On a phone a download link does nothing, so the copy is written to the app's cache and handed to
 * the share sheet: Files, iCloud Drive, AirDrop, mail. Resolves to false if the player closed the
 * sheet without sending it anywhere.
 */
export async function shareSave(text: string, fileName: string): Promise<boolean> {
  const written = await Filesystem.writeFile({
    path: fileName,
    data: text,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  });
  try {
    await Share.share({ files: [written.uri] });
    return true;
  } catch {
    // Closing the sheet rejects: nothing was exported.
    return false;
  }
}
