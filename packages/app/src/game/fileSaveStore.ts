import type { SaveStore } from './saveStore';

/** The few file operations a save needs. On a phone this is Capacitor's Filesystem. */
export interface SaveFiles {
  read(name: string): Promise<string | null>;
  write(name: string, text: string): Promise<void>;
  rename(from: string, to: string): Promise<void>;
}

const MAIN = 'save.json';
const BACKUP = 'save.bak.json';
const TEMP = 'save.tmp.json';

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
  ) {}

  static async open(
    files: SaveFiles,
    onError: (error: unknown) => void = () => undefined,
  ): Promise<FileSaveStore> {
    const [current, backup] = await Promise.all([files.read(MAIN), files.read(BACKUP)]);
    return new FileSaveStore(files, current, backup, onError);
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
        if (previous !== null) await this.files.write(BACKUP, previous);
        await this.files.write(TEMP, text);
        await this.files.rename(TEMP, MAIN);
      })
      .catch(this.onError);
  }

  /** Resolves once every save so far is on disk. */
  flushed(): Promise<void> {
    return this.chain;
  }
}
