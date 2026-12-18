import { useEffect, useState, useRef } from 'react';
import { type GameState } from '@slow-matter/core';
import { alertsChanged } from '../game/alerts';
import { useGame } from '../game/hooks';
import {
  activeGame,
  freeGame,
  gameLabel,
  gameName,
  markAutoPaused,
  openGame,
  pausesWhileClosed,
  setPausesWhileClosed,
  playedAt,
  renameGame,
  savedGames,
  shelf,
  type SavedGame,
} from '../game/games';
import { charterDay } from '../format';
import { content, t } from '../i18n';

const when = (ms: number) =>
  new Date(ms).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

function detail(state: GameState): string {
  return t('games.detail', {
    day: charterDay(state.time),
    difficulty: t(`difficulty.${state.settings.difficulty}.name`),
    speed: state.settings.gameSpeed,
  });
}

/**
 * The games on this device (games.ts): up to `maxGames`, each with its own save and pause setting. Open one, rename it, delete one that is not open, or start another.
 */
export function GamesPanel() {
  const { state, store } = useGame();
  const [, setTick] = useState(0);
  const max = content.settings.maxGames;
  const active = activeGame();
  const [games, setGames] = useState<SavedGame[] | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [, setNames] = useState(0);
  const switching = useRef(false);
  const [busy, setBusy] = useState(false);
  const run = (action: () => Promise<void>) => {
    if (switching.current) return;
    switching.current = true;
    setBusy(true);
    setMessage(null);
    void action()
      .catch(() => {
        setMessage(t('settings.saves.failed'));
      })
      .finally(() => {
        switching.current = false;
        setBusy(false);
      });
  };

  const refresh = () => {
    void savedGames(max)
      .then(setGames)
      .catch(() => {
        setMessage(t('settings.saves.failed'));
      });
  };
  useEffect(refresh, [max]);

  // The open game from the live state; it may not have reached its save yet.
  const rows: SavedGame[] = [
    ...(games ?? []).filter((g) => g.id !== active),
    { id: active, state, anchor: null },
  ].sort((a, b) => Number(a.id) - Number(b.id));
  const full = rows.length >= max;

  /**
   * Before switching to another game: this one pauses if it is set to, and its save is on disk
   * before the app reloads (2026-12-14).
   */
  const switchTo = async (id: string, back?: string) => {
    if (pausesWhileClosed(active) && !state.settings.paused) {
      store.dispatch({ type: 'pause' });
      markAutoPaused(active, true);
    }
    try {
      await store.flushed();
      openGame(id, back);
    } catch (error) {
      if (pausesWhileClosed(active) && !state.settings.paused) {
        markAutoPaused(active, false);
        store.dispatch({ type: 'unpause' });
      }
      throw error;
    }
  };

  const startNew = async () => {
    const free = await freeGame(max);
    if (free === null) setMessage(t('games.full', { max }));
    else {
      await switchTo(free, active);
    }
  };

  return (
    <section className="panel games">
      <h3>{t('games.title')}</h3>
      <p>{t('games.body', { max })}</p>
      <ul className="games-list">
        {rows.map((g) => {
          const open = g.id === active;
          const last = playedAt(g.id);
          return (
            <li key={g.id} className={open ? 'open' : undefined}>
              <div className="games-row">
                <span className="games-name">
                  {gameLabel(g.id)}
                  {open && <span className="tag">{t('games.open')}</span>}
                </span>
                <span className="hint">
                  {g.state ? detail(g.state) : t('games.unreadable')}
                  {!open && last !== null && ` · ${t('games.lastOpened', { time: when(last) })}`}
                </span>
              </div>
              {renaming === g.id ? (
                <form
                  className="actions"
                  onSubmit={(e) => {
                    e.preventDefault();
                    renameGame(g.id, draft);
                    setRenaming(null);
                    setNames((n) => n + 1);
                  }}
                >
                  <input
                    value={draft}
                    maxLength={40}
                    aria-label={t('games.rename')}
                    placeholder={t('games.defaultName', { number: g.id })}
                    onChange={(e) => {
                      setDraft(e.target.value);
                    }}
                  />
                  <button type="submit">{t('games.save')}</button>
                  <button
                    type="button"
                    className="quiet"
                    onClick={() => {
                      setRenaming(null);
                    }}
                  >
                    {t('games.cancel')}
                  </button>
                </form>
              ) : deleting === g.id ? (
                <div className="actions">
                  <span className="hint">
                    {t('games.deleteConfirm', { name: gameLabel(g.id) })}
                  </span>
                  <button
                    type="button"
                    className="danger"
                    disabled={busy}
                    onClick={() => {
                      run(async () => {
                        await shelf().remove(g.id);
                        alertsChanged();
                        setDeleting(null);
                        setGames(await savedGames(max));
                      });
                    }}
                  >
                    {t('games.deleteYes')}
                  </button>
                  <button
                    type="button"
                    className="quiet"
                    onClick={() => {
                      setDeleting(null);
                    }}
                  >
                    {t('games.cancel')}
                  </button>
                </div>
              ) : (
                <div className="actions">
                  <label className="hint pause-closed">
                    <input
                      type="checkbox"
                      checked={pausesWhileClosed(g.id)}
                      onChange={(e) => {
                        setPausesWhileClosed(g.id, e.target.checked);
                        setTick((n) => n + 1);
                      }}
                    />{' '}
                    {t('games.pauseWhileClosed')}
                  </label>
                  {!open && g.state && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        run(() => switchTo(g.id));
                      }}
                    >
                      {t('games.openAction')}
                    </button>
                  )}
                  <button
                    type="button"
                    className="quiet"
                    onClick={() => {
                      setDraft(gameName(g.id) ?? '');
                      setRenaming(g.id);
                    }}
                  >
                    {t('games.rename')}
                  </button>
                  {!open && (
                    <button
                      type="button"
                      className="quiet"
                      onClick={() => {
                        setDeleting(g.id);
                      }}
                    >
                      {t('games.delete')}
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div className="actions">
        <button
          type="button"
          disabled={full || busy || games === null}
          onClick={() => {
            run(startNew);
          }}
        >
          {t('games.new')}
        </button>
      </div>
      {full && <p className="hint">{t('games.full', { max })}</p>}
      {message && <p className="hint">{message}</p>}
    </section>
  );
}
