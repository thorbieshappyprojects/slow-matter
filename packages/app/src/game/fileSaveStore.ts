import type { SaveStore } from './saveStore';

/** The few file operations a save needs. On a phone this is Capacitor's Filesystem. */
export interface SaveFiles {
  read(name: string): Promise<string | null>;
  write(name: string, text: string): Promise<void>;
  rename(from: string, to: string): Promise<void>;
}

/** One game's three files. The first game keeps the names from before the Games list. */
export interface SaveNames {
  main: string;
  backup: string;
  temp: string;
}

export const FIRST_GAME_FILES: SaveNames = {
  main: 'save.json',
  backup: 'save.bak.json',
  temp: 'save.tmp.json',
};

/**
 * Saves as files on the device (ARCHITECTURE.md section 14). Both files are read once at start, so
 * loading stays synchronous; writes run in order in the background: the previous save becomes the
 * backup, the new one goes to a temporary file, and a rename puts it in place. A crash mid-write
 * leaves either the old save or the new one, never half of one.
 */
export class FileSaveStore implements SaveStore {
  private chain: Promise<void> = Promise.resolve();

  private constructor(
    private readonly files: SaveFiles,
    private current: string | null,
    private backup: string | null,
    private readonly onError: (error: unknown) => void,
    private readonly names: SaveNames,
  ) {}

  static async open(
    files: SaveFiles,
    onError: (error: unknown) => void = () => undefined,
    names: SaveNames = FIRST_GAME_FILES,
  ): Promise<FileSaveStore> {
    const [current, backup] = await Promise.all([files.read(names.main), files.read(names.backup)]);
    return new FileSaveStore(files, current, backup, onError, names);
  }

  load(): string | null {
    return this.current;
  }

  loadBackup(): string | null {
    return this.backup;
  }

  save(text: string): void {
    if (text === this.current) return;
    const previous = this.current;
    this.current = text;
    if (previous !== null) this.backup = previous;
    this.chain = this.chain
      .then(async () => {
        const { main, backup, temp } = this.names;
        if (previous !== null) await this.files.write(backup, previous);
        await this.files.write(temp, text);
        await this.files.rename(temp, main);
      })
      .catch(this.onError);
  }

  /** Resolves once every save so far is on disk. */
  flushed(): Promise<void> {
    return this.chain;
  }
}
