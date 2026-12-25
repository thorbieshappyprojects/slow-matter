import { RESOURCES, type ResourceId } from '@slow-matter/content';
import type { ResourceAmounts } from '@slow-matter/core';
import { formatNumber } from '../format';
import { t } from '../i18n';
import { Icon } from './Icon';
import { NumberInput } from './NumberInput';

/**
 * Cargo for a fleet: one field per resource with a Fill button, and a bar of what is loaded against
 * what the chosen ships hold. Used by the Fleet form and the mission sheet on the map.
 */
export function CargoFields({
  cargo,
  onCargo,
  capacity,
  stock,
  flightFuel,
}: {
  cargo: ResourceAmounts;
  onCargo: (cargo: ResourceAmounts) => void;
  /** Cargo space of the chosen ships; 0 when none are chosen or none carry cargo. */
  capacity: number;
  /** What the planet holds now. */
  stock: ResourceAmounts;
  /** Fuel the flight itself burns: it comes out of the same tank. */
  flightFuel: number;
}) {
  const loaded = cargo.metal + cargo.crystal + cargo.fuel;
  const fillable = (r: ResourceId) => {
    const spare = stock[r] - cargo[r] - (r === 'fuel' ? flightFuel : 0);
    return Math.max(0, Math.min(capacity - loaded, Math.floor(spare)));
  };
  return (
    <>
      <div className="inline-fields">
        {RESOURCES.map((r) => (
          <label key={r}>
            <Icon name={`resource/${r}`} label={t(`resource.${r}`)} />
            <NumberInput
              value={cargo[r]}
              onValue={(v) => {
                onCargo({ ...cargo, [r]: v });
              }}
            />
            {capacity > 0 && (
              <button
                type="button"
                className="quiet fill"
                disabled={fillable(r) <= 0}
                title={t('fleet.fillTitle', { resource: t(`resource.${r}`) })}
                onClick={() => {
                  onCargo({ ...cargo, [r]: cargo[r] + fillable(r) });
                }}
              >
                {t('fleet.fill')}
              </button>
            )}
          </label>
        ))}
      </div>
      <div className={`cargo-space ${loaded > capacity ? 'over' : ''}`}>
        <div className="meter" aria-hidden>
          <div
            style={{
              width: `${String(capacity > 0 ? Math.min(100, (loaded / capacity) * 100) : 0)}%`,
            }}
          />
        </div>
        <span>
          {capacity === 0
            ? t('fleet.noCargoSpace')
            : loaded > capacity
              ? t('fleet.cargoOver', {
                  loaded: formatNumber(loaded),
                  capacity: formatNumber(capacity),
                  over: formatNumber(loaded - capacity),
                })
              : t('fleet.cargoSpace', {
                  loaded: formatNumber(loaded),
                  capacity: formatNumber(capacity),
                  left: formatNumber(capacity - loaded),
                })}
        </span>
      </div>
    </>
  );
}
