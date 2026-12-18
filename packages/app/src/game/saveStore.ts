/** Where saves live. Browser storage on the web; the device filesystem through Capacitor later. */
export interface SaveStore {
  load(): string | null;
  loadBackup(): string | null;
  /** Keeps the previous save as the backup. */
  save(text: string): void;
  /** Resolves once every save so far is written, where saving is asynchronous. */
  flushed?(): Promise<void>;
  recovered?(): void;
}

type KeyValue = Pick<Storage, 'getItem' | 'setItem'>;

export class StorageSaveStore implements SaveStore {
  private skipRotation = false;
  recovered(): void {
    this.skipRotation = true;
  }
  constructor(
    private readonly storage: KeyValue,
    private readonly key = 'slow-matter.save',
  ) {}

  load(): string | null {
    return this.storage.getItem(this.key);
  }

  loadBackup(): string | null {
    return this.storage.getItem(`${this.key}.bak`);
  }

  save(text: string): void {
    const previous = this.storage.getItem(this.key);
    // Backup first: if the main write fails, both copies still hold a complete save.
    if (!this.skipRotation && previous !== null && previous !== text)
      this.storage.setItem(`${this.key}.bak`, previous);
    this.storage.setItem(this.key, text);
    this.skipRotation = false;
  }
}

/** In-memory storage for tests. */
export class MemoryStorage implements KeyValue {
  private readonly items = new Map<string, string>();
  getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.items.set(key, value);
  }
}
