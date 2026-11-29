import {
  SaveError,
  applyCommand,
  decodeSave,
  encodeSave,
  newGame,
  type Command,
  type CommandErrorCode,
  type Content,
  type GameState,
  type NewGameOptions,
} from '@slow-matter/core';
import { catchUp, type Clocked } from './clock';
import type { SaveStore } from './saveStore';

export interface Snapshot {
  state: GameState | null;
  /** Set when a save exists but neither it nor its backup could be read. */
  loadError: string | null;
  saveFailed: boolean;
  /** The planet the screens show and command. A view choice, not game state. */
  planetId: string;
}

/**
 * The one store around the current GameState (ARCHITECTURE.md section 15). It never changes game
 * state itself: it only advances time through `advance` and sends commands through `applyCommand`.
 * Saves after every command and when persist() is called (app going to the background).
 */
export class GameStore {
  private clocked: Clocked | null = null;
  private snapshot: Snapshot = { state: null, loadError: null, saveFailed: false, planetId: 'p1' };
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly content: Content,
    private readonly saves: SaveStore,
    private readonly wallNow: () => number = () => Date.now(),
    private readonly randomSeed: () => number = () =>
      crypto.getRandomValues(new Uint32Array(1))[0] ?? 0,
  ) {}

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): Snapshot => this.snapshot;

  /** Loads the save, or its backup if the save is unreadable, and catches up on the time away. */
  start(): void {
    let error: string | null = null;
    for (const text of [this.saves.load(), this.saves.loadBackup()]) {
      if (text === null) continue;
      try {
        const file = decodeSave(text, this.content);
        this.clocked = catchUp(
          { state: file.state, anchor: file.wall?.anchor ?? this.wallNow() },
          this.wallNow(),
          this.content,
        );
        this.emit({ loadError: null });
        return;
      } catch (err) {
        error ??= err instanceof Error ? err.message : String(err);
      }
    }
    this.emit({ loadError: error });
  }

  selectPlanet(planetId: string): void {
    if (this.clocked?.state.planets[planetId]) this.emit({ planetId });
  }

  newGame(options: NewGameOptions): void {
    this.snapshot = { ...this.snapshot, planetId: 'p1' };
    this.clocked = {
      state: newGame(this.randomSeed(), this.content, options),
      anchor: this.wallNow(),
    };
    this.persist();
    this.emit({ loadError: null });
  }

  /** Called every second. Advances game time; renders only when it moved. */
  tick(): void {
    if (!this.clocked) return;
    const before = this.clocked.state;
    this.clocked = catchUp(this.clocked, this.wallNow(), this.content);
    if (this.clocked.state !== before) this.emit();
  }

  /** Brings the game to now, applies the command, and saves. Returns the error code if it was refused. */
  dispatch(command: Command): CommandErrorCode | null {
    if (!this.clocked) return null;
    this.clocked = catchUp(this.clocked, this.wallNow(), this.content);
    const result = applyCommand(this.clocked.state, command, this.content);
    if (!result.ok) {
      this.emit();
      return result.error;
    }
    // On unpause the anchor is already now (paused catch-up keeps it there), so paused time adds nothing.
    this.clocked = { state: result.state, anchor: this.clocked.anchor };
    this.persist();
    this.emit();
    return null;
  }

  persist(): void {
    if (!this.clocked) return;
    this.clocked = catchUp(this.clocked, this.wallNow(), this.content);
    let saveFailed = false;
    try {
      this.saves.save(this.exportSave());
    } catch {
      saveFailed = true;
    }
    if (saveFailed !== this.snapshot.saveFailed) this.emit({ saveFailed });
  }

  exportSave(): string {
    if (!this.clocked) throw new SaveError('no game to export');
    return encodeSave({
      format: 'slow-matter-save',
      state: this.clocked.state,
      wall: { anchor: this.clocked.anchor },
    });
  }

  /** Replaces the game with an imported save. Throws SaveError if the text is not a save. */
  importSave(text: string): void {
    const file = decodeSave(text, this.content);
    this.snapshot = { ...this.snapshot, planetId: 'p1' };
    this.clocked = catchUp(
      { state: file.state, anchor: file.wall?.anchor ?? this.wallNow() },
      this.wallNow(),
      this.content,
    );
    this.persist();
    this.emit({ loadError: null });
  }

  private emit(patch: Partial<Snapshot> = {}): void {
    this.snapshot = { ...this.snapshot, ...patch, state: this.clocked?.state ?? null };
    for (const listener of this.listeners) listener();
  }
}
