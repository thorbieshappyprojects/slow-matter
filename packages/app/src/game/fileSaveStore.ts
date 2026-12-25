import type { SaveStore } from './saveStore';

/** The few file operations a save needs. On a phone this is Capacitor's Filesystem. */
export interface SaveFiles {
  read(name: string): Promise<string | null>;
  write(name: string, text: string): Promise<void>;
  rename(from: string, to: string): Promise<void>;
}

/** One game's three files. */
export interface SaveNames {
  main: string;
  backup: string;
  temp: string;
}

export function saveFilesOf(id: string): SaveNames {
  return {
    main: `campaign-g${id}.json`,
    backup: `campaign-g${id}.bak.json`,
    temp: `campaign-g${id}.tmp.json`,
  };
}

/**
 * Saves as files on the device (ARCHITECTURE.md section 14). Both files are read once at start, so
 * loading stays synchronous; writes run in order in the background: the previous save becomes the
 * backup, the new one goes to a temporary file, and a rename puts it in place. A crash mid-write
 * leaves either the old save or the new one, never half of one.
 */
export class FileSaveStore implements SaveStore {
  private chain: Promise<void> = Promise.resolve();
  private pending: string | null = null;
  private revision = 0;
  private skipRotation = false;

  recovered(): void {
    this.skipRotation = true;
  }

  private constructor(
    private readonly files: SaveFiles,
    private current: string | null,
    private backup: string | null,
    private readonly onError: (error: unknown) => void,
    private readonly names: SaveNames,
    private recoveryIsTemp: boolean,
  ) {}

  static async open(
    files: SaveFiles,
    onError: (error: unknown) => void = () => undefined,
    names: SaveNames = saveFilesOf('1'),
  ): Promise<FileSaveStore> {
    const [current, backup] = await Promise.all([files.read(names.main), files.read(names.backup)]);
    // A first-ever save may have reached disk just before the app was killed.
    const recovery = backup ?? (current === null ? await files.read(names.temp) : null);
    return new FileSaveStore(
      files,
      current,
      recovery,
      onError,
      names,
      backup === null && recovery !== null,
    );
  }

  load(): string | null {
    return this.pending ?? this.current;
  }

  loadBackup(): string | null {
    return this.backup;
  }

  save(text: string): void {
    if (text === this.pending && !this.skipRotation) return;
    const revision = ++this.revision;
    this.pending = text;
    // Rotate only the last durable revision. A failed operation never becomes a backup.
    this.chain = this.chain
      .catch(() => undefined)
      .then(async () => {
        const { main, backup, temp } = this.names;
        const previous = this.current;
        if (text !== previous || this.skipRotation) {
          if (this.recoveryIsTemp) {
            // Move the sole complete first save out of the way before reusing temp.
            await this.files.rename(temp, backup);
            this.recoveryIsTemp = false;
          }
          await this.files.write(temp, text);
          if (!this.skipRotation && previous !== null) {
            await this.files.write(backup, previous);
            this.backup = previous;
          }
          await this.files.rename(temp, main);
          this.current = text;
          this.skipRotation = false;
        }
      })
      .finally(() => {
        if (this.revision === revision) this.pending = null;
      });
    void this.chain.catch(this.onError);
  }

  /** Resolves once every save so far is on disk. */
  flushed(): Promise<void> {
    return this.chain;
  }
}
