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
  awaySummary,
  type AwaySummary,
} from '@slow-matter/core';
import { catchUp, type Clocked } from './clock';
import type { SaveStore } from './saveStore';

export interface Snapshot {
  state: GameState | null;
  /** Set when a save exists but neither it nor its backup could be read. */
  loadError: string | null;
  saveFailed: boolean;
  /** Wall time of the last good save on this device. */
  savedAt: number | null;
  /** The planet the screens show and command. A view choice, not game state. */
  planetId: string;
  /** What happened while the player was away long enough to be told, until dismissed. */
  away: AwaySummary | null;
}

/**
 * The one store around the current GameState (ARCHITECTURE.md section 15). It never changes game
 * state itself: it only advances time through `advance` and sends commands through `applyCommand`.
 * Saves after every command and when persist() is called (app going to the background).
 */
export class GameStore {
  private clocked: Clocked | null = null;
  private snapshot: Snapshot = {
    state: null,
    loadError: null,
    saveFailed: false,
    savedAt: null,
    planetId: 'p1',
    away: null,
  };
  /** The game as it was when the page went to the background, and the wall time then. */
  private leftAt: { state: GameState; wall: number } | null = null;
  private readonly listeners = new Set<() => void>();
  /** Told after every save, with the game and its anchor: the notification schedule follows it. */
  private savedListener: ((clocked: Clocked, leaving: boolean) => void) | null = null;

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

  /** One listener for saves. `leaving` is true when the app goes to the background. */
  onSaved(listener: ((clocked: Clocked, leaving: boolean) => void) | null): void {
    this.savedListener = listener;
  }

  /** The game and its anchor now, for a schedule made outside a save. */
  current(): Clocked | null {
    if (!this.clocked) return null;
    this.clocked = catchUp(this.clocked, this.wallNow(), this.content);
    return this.clocked;
  }

  /** Loads the save, or its backup if the save is unreadable, and catches up on the time away. */
  start(): void {
    let error: string | null = null;
    for (const text of [this.saves.load(), this.saves.loadBackup()]) {
      if (text === null) continue;
      try {
        const file = decodeSave(text, this.content);
        const anchor = file.wall?.anchor ?? this.wallNow();
        this.clocked = catchUp({ state: file.state, anchor }, this.wallNow(), this.content);
        this.emit({ loadError: null, away: this.summarise(file.state, anchor) });
        this.savedListener?.(this.clocked, false);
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
    this.snapshot = { ...this.snapshot, planetId: 'p1', away: null };
    this.clocked = {
      state: newGame(this.randomSeed(), this.content, options),
      anchor: this.wallNow(),
    };
    this.persist();
    this.emit({ loadError: null });
  }

  /** A summary of the time since `before`, if the player was gone long enough and time moved. */
  private summarise(before: GameState, since: number): AwaySummary | null {
    const after = this.clocked?.state;
    if (!after || after.time <= before.time) return null;
    if (this.wallNow() - since < this.content.settings.awaySummaryMinutes * 60_000) return null;
    return awaySummary(before, after);
  }

  /** The page went to the background: remember where the game stood. */
  leave(): void {
    if (this.clocked) this.leftAt = { state: this.clocked.state, wall: this.wallNow() };
    this.persist(true);
  }

  /** The page is back: catch up, and summarise if the player was gone long enough. */
  comeBack(): void {
    const left = this.leftAt;
    this.leftAt = null;
    this.tick();
    if (!left) return;
    const away = this.summarise(left.state, left.wall);
    if (away) this.emit({ away });
  }

  dismissAway(): void {
    this.emit({ away: null });
  }

  /**
   * Test mode: let `extraMs` more wall time pass than really did, by moving the anchor back, then
   * catch up. Everything runs off the one clock, so builds, flights, and warnings all speed up.
   */
  fastForward(extraMs: number): void {
    if (!this.clocked || this.clocked.state.settings.paused || extraMs <= 0) return;
    this.clocked = { ...this.clocked, anchor: this.clocked.anchor - extraMs };
    this.tick();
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

  persist(leaving = false): void {
    if (!this.clocked) return;
    this.clocked = catchUp(this.clocked, this.wallNow(), this.content);
    let saveFailed = false;
    try {
      this.saves.save(this.exportSave());
      // Carried by the next emit; a save alone does not need a render.
      this.snapshot = { ...this.snapshot, savedAt: this.wallNow() };
    } catch {
      saveFailed = true;
    }
    this.savedListener?.(this.clocked, leaving);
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
    this.snapshot = { ...this.snapshot, planetId: 'p1', away: null };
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
