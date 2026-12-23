import { useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PLANET_NAME_MAX, type Planet, type PlanetId } from '@slow-matter/core';
import { formatCoords } from '../format';
import { useGame, useStore } from '../game/hooks';
import { t } from '../i18n';
import { Icon } from './Icon';
import { editablePlanetName, planetName } from './reportText';

/** A map slot or empire row can refer to a different world from the active planet. */
export function RenamePlanet({ planetId }: { planetId: PlanetId }) {
  const { state } = useGame();
  const [editing, setEditing] = useState<PlanetId | null>(null);
  const target = state.planets[planetId];
  if (!target || target.occupation) return null;
  const name = planetName(state, planetId);
  return (
    <>
      <button
        type="button"
        className="rename-planet"
        aria-haspopup="dialog"
        aria-label={t('planet.renameTarget', { planet: name })}
        onClick={() => {
          setEditing(planetId);
        }}
      >
        {t('planet.rename')}
      </button>
      {editing === planetId &&
        createPortal(
          <RenameForm
            planet={target}
            onClose={() => {
              setEditing(null);
            }}
          />,
          document.body,
        )}
    </>
  );
}

function RenameForm({ planet, onClose }: { planet: Planet; onClose: () => void }) {
  const store = useStore();
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const title = useId();
  const hint = useId();
  const [draft, setDraft] = useState(() => editablePlanetName(planet));
  const [error, setError] = useState<string | null>(null);
  const coords = formatCoords(planet);
  const original = planet.nameKey ? t(planet.nameKey) : t('planet.colony', { coords });
  useLayoutEffect(() => {
    dialog.current?.showModal();
    field.current?.select();
  }, []);
  const save = (name: string | null) => {
    const failed = store.dispatch({ type: 'renamePlanet', planetId: planet.id, name });
    if (failed) {
      setError(t(`error.${failed}`));
      field.current?.focus();
      return;
    }
    dialog.current?.close();
  };
  return (
    <dialog className="rename-dialog" ref={dialog} aria-labelledby={title} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(draft);
        }}
      >
        <h2 id={title}>{t('planet.renameTitle', { coords })}</h2>
        <label>
          {t('planet.renameLabel')}
          <input
            ref={field}
            value={draft}
            placeholder={original}
            maxLength={PLANET_NAME_MAX}
            autoComplete="off"
            aria-invalid={!!error}
            aria-describedby={hint}
            onChange={(e) => {
              setDraft(e.target.value);
              setError(null);
            }}
          />
        </label>
        <div id={hint} className="rename-hint hint">
          <span>{t('planet.renameFixed')}</span>
          <span>
            {draft.length} / {PLANET_NAME_MAX}
          </span>
        </div>
        {error && (
          <p className="blocked" role="alert">
            {error}
          </p>
        )}
        <div className="actions">
          <button type="submit" className="primary">
            <Icon name="ui/confirm" />
            {t('planet.renameSave')}
          </button>
          <button
            type="button"
            className="quiet"
            onClick={() => {
              dialog.current?.close();
            }}
          >
            {t('planet.renameCancel')}
          </button>
        </div>
        {planet.name && (
          <button
            type="button"
            className="link"
            onClick={() => {
              save(null);
            }}
          >
            {t('planet.renameReset', { name: original })}
          </button>
        )}
      </form>
    </dialog>
  );
}

export function PlanetTitle() {
  const { state, planet } = useGame();
  return (
    <div className="planet-title">
      <h2>{planetName(state, planet.id)}</h2>
      <RenamePlanet key={planet.id} planetId={planet.id} />
    </div>
  );
}
