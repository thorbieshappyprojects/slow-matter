import { useEffect, useRef, useState } from 'react';
import { decodeSave, type GameState } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import {
  activeGame,
  freeGame,
  gameLabel,
  gameName,
  markAutoPaused,
  markImported,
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
import { Icon } from './Icon';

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
 * The games on this device (games.ts): up to `maxGames`, each with its own save, all running on
 * while closed. Open one, rename it, delete one that is not open, start another, or import one.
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
  const fileInput = useRef<HTMLInputElement>(null);

  const refresh = () => {
    void savedGames(max).then(setGames);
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
  const leave = async () => {
    if (pausesWhileClosed(active) && !state.settings.paused) {
      store.dispatch({ type: 'pause' });
      markAutoPaused(active, true);
    }
    await store.flushed();
  };

  const startNew = async () => {
    const free = await freeGame(max);
    if (free === null) setMessage(t('games.full', { max }));
    else {
      await leave();
      openGame(free, active);
    }
  };

  const importFile = async (file: File) => {
    const text = await file.text();
    try {
      decodeSave(text);
    } catch (err) {
      setMessage(
        t('settings.saves.importFailed', {
          reason: err instanceof Error ? err.message : String(err),
        }),
      );
      return;
    }
    const free = await freeGame(max);
    if (free === null) {
      setMessage(t('games.full', { max }));
      return;
    }
    await shelf().write(free, text);
    markImported(free, true);
    await leave();
    openGame(free);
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
                    onClick={() => {
                      void shelf()
                        .remove(g.id)
                        .then(() => {
                          setDeleting(null);
                          refresh();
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
                      onClick={() => {
                        void leave().then(() => {
                          openGame(g.id);
                        });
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
          disabled={full}
          onClick={() => {
            void startNew();
          }}
        >
          {t('games.new')}
        </button>
        <button type="button" disabled={full} onClick={() => fileInput.current?.click()}>
          <Icon name="ui/save_import" />
          {t('settings.saves.import')}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void importFile(file);
          }}
        />
      </div>
      {full && <p className="hint">{t('games.full', { max })}</p>}
      {message && <p className="hint">{message}</p>}
    </section>
  );
}
