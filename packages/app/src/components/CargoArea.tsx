import { RESOURCES, type ResourceId } from '@slow-matter/content';
import {
  staged,
  cargoDeadline,
  cargoLimits,
  cargoLoss,
  receivingRoom,
  resourcesAt,
  stockWithInbound,
  type Planet,
  type ResourceAmounts,
} from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatAmounts, formatDuration, formatExact } from '../format';
import { content, t } from '../i18n';
import { planetName } from './reportText';

export function CargoWarning({ resource }: { resource: ResourceId }) {
  const { state, planet } = useGame();
  const due = cargoDeadline(state, planet, resource);
  if (due === undefined) return null;
  const amount = resourcesAt(planet, state.time)[resource] + staged(state, planet, resource);
  const loss = cargoLoss(planet, resource, amount, content);
  if (!loss) return null;
  return (
    <p className="warning">
      {t('cargoArea.warning', {
        resource: t(`resource.${resource}`),
        over: formatExact(amount - cargoLimits(planet, resource, content).safe),
        time: formatDuration(due - state.time),
        loss: formatExact(loss),
      })}
    </p>
  );
}

export function CargoArea() {
  const { planet } = useGame();
  const rules = content.economy.cargoArea;
  const level = planet.buildings.shipyard ?? 0;
  const lost = Object.fromEntries(RESOURCES.map((r) => [r, planet.stocks[r].cargoLost ?? 0]));
  return (
    <>
      {RESOURCES.map((r) => (
        <CargoWarning key={r} resource={r} />
      ))}
      <details className="cargo-area">
        <summary>{t('cargoArea.title', { level })}</summary>
        <p className="hint">
          {t('cargoArea.explain', { yard: formatExact(level * rules.perShipyardLevel) })}
        </p>
        <table className="production">
          <thead>
            <tr>
              <th scope="col">
                <span className="visually-hidden">{t('overview.stock')}</span>
              </th>
              <th scope="col">{t('cargoArea.routes')}</th>
              <th scope="col">{t('cargoArea.safe')}</th>
            </tr>
          </thead>
          <tbody>
            {RESOURCES.map((r) => {
              const limits = cargoLimits(planet, r, content);
              return (
                <tr key={r}>
                  <th scope="row">{t(`resource.${r}`)}</th>
                  <td>{formatExact(limits.receiving)}</td>
                  <td>{formatExact(limits.safe)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="hint">
          {t('cargoArea.rules', {
            hours: rules.graceHours,
            low: rules.lossPercent,
            high: rules.severeLossPercent,
          })}
        </p>
        {Object.values(lost).some((n) => n > 0) && (
          <p className="hint">{t('cargoArea.lost', { amounts: formatAmounts(lost) })}</p>
        )}
      </details>
    </>
  );
}

export function DeliveryRoom({ planet, cargo }: { planet: Planet; cargo?: ResourceAmounts }) {
  const { state } = useGame();
  const room = Object.fromEntries(
    RESOURCES.map((r) => [r, receivingRoom(state, planet, r, content)]),
  );
  return (
    <>
      <p className="hint">
        {t('fleet.roomAt', { planet: planetName(state, planet.id), room: formatAmounts(room) })}
      </p>
      {cargo &&
        RESOURCES.map((r) => {
          if (!cargo[r]) return null;
          const amount = stockWithInbound(state, planet, r) + cargo[r];
          const loss = cargoLoss(planet, r, amount, content);
          if (!loss) return null;
          const resource = t(`resource.${r}`);
          const safe = cargoLimits(planet, r, content).safe;
          return (
            <p className="warning" key={r}>
              {cargoDeadline(state, planet, r) !== undefined
                ? t('cargoArea.sendActive', { resource })
                : t('cargoArea.send', {
                    resource,
                    safe: formatExact(safe),
                    over: formatExact(amount - safe),
                    loss: formatExact(loss),
                    hours: content.economy.cargoArea.graceHours,
                  })}
            </p>
          );
        })}
    </>
  );
}
