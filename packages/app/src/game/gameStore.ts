import { loadContent } from '@slow-matter/content';
import {
  SaveError,
  applyCommand,
  markAssisted,
  decodeSave,
  NewerSaveError,
  encodeSave,
  newGame,
  type Command,
  type CommandErrorCode,
  type Content,
  type GameState,
  type NewGameOptions,
  type WallMark,
  awaySummary,
  type AwaySummary,
} from '@slow-matter/core';
import { catchUp, type Clocked } from './clock';
import type { SaveStore } from './saveStore';
import { drifted, realTimeAt, withMark } from './timeline';

/** The real clock and the clock rate (timeRate.ts), for the timeline. The plain wall clock by default. */
export interface RealClock {
  now: () => number;
  rate: () => number;
  acceleratedSince?: (anchor: number) => boolean;
}

export interface Snapshot {
  state: GameState | null;
  /** Set when a save exists but neither it nor its backup could be read. */
  loadError: string | null;
  saveFailed: boolean;
  recovered?: boolean;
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
  /** Fixed points between game time and real time (timeline.ts). Saved with the game. */
  private marks: WallMark[] = [];
  private readonly customQueues: boolean;

  constructor(
    private readonly content: Content,
    private readonly saves: SaveStore,
    private readonly wallNow: () => number = () => Date.now(),
    private readonly randomSeed: () => number = () =>
      crypto.getRandomValues(new Uint32Array(1))[0] ?? 0,
    private readonly real: RealClock = { now: () => Date.now(), rate: () => 1 },
  ) {
    // Compare effective rules. Merely changing the list of offered speeds grants no advantage.
    const defaults = loadContent().economy;
    this.customQueues =
      content.economy.buildQueueBaseSlots !== defaults.buildQueueBaseSlots ||
      content.economy.researchQueueSlots !== defaults.researchQueueSlots;
  }

  /** The real time (ms) at which the game stands, stood, or will stand at `time`. */
  realTimeOf(time: number): number {
    const known = realTimeAt(this.marks, time);
    if (known !== null) return known;
    const now = this.clocked?.state.time ?? time;
    return this.real.now() + ((time - now) * 1000) / this.real.rate();
  }

  /** The clock rate changed: from here the game runs at the new one. Saves. */
  clockRateChanged(): void {
    if (!this.clocked) return;
    if (this.real.rate() > 1 && !this.clocked.state.settings.paused)
      this.clocked.state = markAssisted(this.clocked.state);
    this.clocked = catchUp(this.clocked, this.wallNow(), this.content);
    this.mark();
    this.persist();
    this.emit();
  }

  /** A fixed point at the game's present: from now on it runs at the current rate, or stands. */
  private mark(): void {
    if (!this.clocked) return;
    const { state } = this.clocked;
    this.marks = withMark(this.marks, {
      time: state.time,
      real: this.real.now(),
      rate: state.settings.paused ? 0 : this.real.rate(),
    });
  }

  /**
   * The timeline from a loaded save. Without marks (a client without a timeline), it starts
   * at the save's anchor: the game stood at its time then, as far as this device can tell.
   */
  private loadMarks(file: {
    state: GameState;
    wall?: { anchor: number; marks?: WallMark[] };
  }): void {
    if (file.wall?.marks && file.wall.marks.length > 0) {
      this.marks = file.wall.marks;
      return;
    }
    const anchor = file.wall?.anchor ?? this.wallNow();
    const rate = this.real.rate();
    this.marks = [
      {
        time: file.state.time,
        real: this.real.now() - (this.wallNow() - anchor) / rate,
        rate: file.state.settings.paused ? 0 : rate,
      },
    ];
  }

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
    const versions = [this.saves.load(), this.saves.loadBackup()];
    for (const [i, text] of versions.entries()) {
      if (text === null) continue;
      try {
        const file = decodeSave(text, this.content);
        const anchor = file.wall?.anchor ?? this.wallNow();
        const accelerated =
          !file.state.settings.paused &&
          (this.real.rate() > 1 || this.real.acceleratedSince?.(anchor));
        const recordOverrides = this.customQueues && !file.state.settings.assisted;
        if (recordOverrides || accelerated || file.wall?.marks?.some((m) => m.rate > 1))
          file.state = markAssisted(file.state);
        this.loadMarks(file);
        this.clocked = catchUp({ state: file.state, anchor }, this.wallNow(), this.content);
        if (i > 0) this.saves.recovered?.();
        this.emit({
          loadError: null,
          ...(i > 0 ? { recovered: true } : {}),
          away: this.summarise(file.state, anchor),
        });
        if (recordOverrides) this.persist();
        else this.savedListener?.(this.clocked, false);
        return;
      } catch (err) {
        // Never replace a newer build's primary with an older recovery copy.
        if (err instanceof NewerSaveError) {
          error = 'newerVersion';
          break;
        }
        error ??= err instanceof Error ? err.message : String(err);
      }
    }
    if (error) this.saves.recovered?.();
    this.clocked = null;
    this.emit({ loadError: error });
  }

  selectPlanet(planetId: string): void {
    if (this.clocked?.state.planets[planetId]) this.emit({ planetId });
  }

  newGame(options: NewGameOptions): void {
    this.snapshot = { ...this.snapshot, planetId: 'p1', away: null, recovered: false };
    const state = newGame(this.randomSeed(), this.content, options);
    this.clocked = {
      state: this.customQueues ? markAssisted(state) : state,
      anchor: this.wallNow(),
    };
    this.marks = [];
    this.mark();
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
    if (this.leftAt) return;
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
    if (!Number.isSafeInteger(extraMs)) return;
    const state = this.clocked.state;
    this.clocked = {
      state: markAssisted(state),
      anchor: this.clocked.anchor - extraMs,
    };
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
    const state =
      command.type === 'unpause' && this.real.rate() > 1
        ? markAssisted(result.state)
        : result.state;
    this.clocked = { state, anchor: this.clocked.anchor };
    if (command.type === 'pause' || command.type === 'unpause') this.mark();
    this.persist();
    this.emit();
    return null;
  }

  private revision = 0;
  persist(leaving = false): void {
    if (!this.clocked) return;
    this.clocked = catchUp(this.clocked, this.wallNow(), this.content);
    // A clock set back or forward, or a device asleep longer than it said: start a new fixed point.
    if (
      !this.clocked.state.settings.paused &&
      drifted(this.marks, this.clocked.state.time, this.real.now())
    )
      this.mark();
    const saved = this.clocked;
    const revision = ++this.revision;
    const savedAt = this.wallNow();
    const acknowledge = (ok: boolean) => {
      if (revision !== this.revision) return;
      if (ok) this.snapshot = { ...this.snapshot, savedAt };
      if (this.snapshot.saveFailed === ok || this.saves.flushed) this.emit({ saveFailed: !ok });
      if (ok) this.savedListener?.(saved, leaving);
    };
    try {
      this.saves.save(this.serializedSave());
      if (this.saves.flushed)
        void this.saves.flushed().then(
          () => {
            acknowledge(true);
          },
          () => {
            acknowledge(false);
          },
        );
      else acknowledge(true);
    } catch {
      acknowledge(false);
    }
  }

  /** Resolves once the last save is on disk: before the app reloads into another game. */
  async flushed(): Promise<void> {
    await this.saves.flushed?.();
    if (this.snapshot.saveFailed) throw new SaveError('Save failed');
  }

  /** Snapshot this slot at tap time without writing or rotating its recovery copy. */
  exportSave(): string {
    if (!this.clocked) throw new SaveError('no game to export');
    const now = catchUp(this.clocked, this.wallNow(), this.content);
    return encodeSave(
      {
        format: 'slow-matter-save',
        state: now.state,
        wall: { anchor: now.anchor, marks: this.marks },
      },
      this.content,
    );
  }

  private serializedSave(): string {
    if (!this.clocked) throw new SaveError('no game to export');
    return encodeSave(
      {
        format: 'slow-matter-save',
        state: this.clocked.state,
        wall: { anchor: this.clocked.anchor, marks: this.marks },
      },
      this.content,
    );
  }

  private emit(patch: Partial<Snapshot> = {}): void {
    this.snapshot = { ...this.snapshot, ...patch, state: this.clocked?.state ?? null };
    for (const listener of this.listeners) listener();
  }
}
