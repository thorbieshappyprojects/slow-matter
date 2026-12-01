import { useState } from 'react';
import { useGame } from '../game/hooks';
import { t } from '../i18n';
import { Icon } from './Icon';
import { planetName } from './reportText';

const MAX = 24;

/** The planet's name as a heading, with a small form to rename it. */
export function PlanetTitle() {
  const { state, planet, store } = useGame();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  if (!editing)
    return (
      <div className="planet-title">
        <h2>{planetName(state, planet.id)}</h2>
        <button
          type="button"
          className="quiet"
          onClick={() => {
            setDraft(planetName(state, planet.id));
            setError(null);
            setEditing(true);
          }}
        >
          {t('planet.rename')}
        </button>
      </div>
    );
  const save = (name: string | null) => {
    const failed = store.dispatch({ type: 'renamePlanet', planetId: planet.id, name });
    if (failed) {
      setError(t(`error.${failed}`));
      return;
    }
    setEditing(false);
  };
  return (
    <form
      className="planet-title"
      onSubmit={(e) => {
        e.preventDefault();
        save(draft);
      }}
    >
      <label>
        <span className="visually-hidden">{t('planet.renameLabel')}</span>
        <input
          value={draft}
          maxLength={MAX}
          autoFocus
          onChange={(e) => {
            setDraft(e.target.value);
          }}
        />
      </label>
      <button type="submit" className="primary">
        <Icon name="ui/confirm" />
        {t('planet.renameSave')}
      </button>
      <button
        type="button"
        className="quiet"
        onClick={() => {
          save(null);
        }}
      >
        {t('planet.renameReset')}
      </button>
      <button
        type="button"
        className="quiet"
        onClick={() => {
          setEditing(false);
        }}
      >
        <Icon name="ui/cancel" />
      </button>
      {error && <p className="blocked">{error}</p>}
    </form>
  );
}
