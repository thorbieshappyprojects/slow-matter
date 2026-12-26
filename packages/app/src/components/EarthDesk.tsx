import { useState } from 'react';
import {
  campaignOver,
  earthQuote,
  rescueQuote,
  resourcesAt,
  type CommandErrorCode,
} from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { content, t } from '../i18n';
import { formatCoords, formatExact as n, formatMoment as date, formatWhen } from '../format';
import { planetName } from './reportText';

export function RescuePanel() {
  const { state: s, store } = useGame();
  const [error, setError] = useState<CommandErrorCode | null>(null);
  const q = rescueQuote(s, content);
  const call = s.campaign.rescue;
  const f = s.campaign.founding;
  if (!f || !s.campaign.houseName) return null;
  const reserve = n(s.account.reserved ?? 0);
  if (!call)
    return (
      <p>{t('rescue.promise', { reserve, royalty: n(content.notes.founding.royaltyPerWeek) })}</p>
    );
  if (call.status !== 'distress')
    return (
      <p>{t(`rescue.${call.status}`, { when: date(call.arrive ?? call.deadline), reserve })}</p>
    );
  return (
    <section className="impound-notice" id="rescue" tabIndex={-1}>
      <h3>{t('rescue.title')}</h3>
      <p>
        {t('rescue.site', {
          coords: formatCoords(f.site),
          deadline: date(call.deadline),
          latest: date(call.deadline - content.notes.earth.rescueHours * 3600),
          eta: date(q.arrival),
          hours: content.notes.earth.rescueHours,
          reserve,
        })}
      </p>
      <p>
        {q.origin
          ? t('rescue.ship', {
              world: planetName(s, q.origin),
              fuel: n(q.fuel),
              back: date(q.arrival + content.notes.earth.oneWayHours * 7200),
            })
          : t('rescue.away')}
      </p>
      <div className="actions">
        {(['flagship', 'assay'] as const).map((via) => (
          <button
            type="button"
            key={via}
            disabled={s.settings.paused || !q[via]}
            onClick={() => {
              setError(store.dispatch({ type: 'rescueCrew', via }));
            }}
          >
            {t(`rescue.send.${via}`)}
          </button>
        ))}
      </div>
      {error && <p role="alert">{t(`error.${error}`)}</p>}
    </section>
  );
}

export function EarthDesk({ summary = false }: { summary?: boolean }) {
  const { state: s, planet: p, store } = useGame();
  const [metal, setMetal] = useState(0);
  const [crystal, setCrystal] = useState(0);
  const [bulk, setBulk] = useState(false);
  const [returning, setReturning] = useState(false);
  const [error, setError] = useState<CommandErrorCode | null>(null);
  if (campaignOver(s)) return null;
  const trip = s.campaign.earth;
  if (trip)
    return (
      <section className="panel">
        <h3>{t('earth.title')}</h3>
        <p>
          {t(`earth.${trip.kind}`, {
            hulls: t(trip.bulk ? 'earth.both' : 'unit.flagship.name'),
            world: planetName(s, trip.origin),
            amount: n(trip.metal + trip.crystal),
            notes: n(trip.notes),
            arrival: date(trip.arrival),
            back: date(trip.back),
          })}
        </p>
        <p>{formatWhen(s, (trip.phase === 'outbound' ? trip.arrival : trip.back) - s.time)}</p>
        <p>{t(`earth.phase.${trip.phase}`)}</p>
      </section>
    );
  if (summary) return null;
  if (!p.ships.flagship) {
    const other = Object.values(s.planets).find((x) => x.ships.flagship && !x.occupation);
    return other ? (
      <p className="hint">{t('earth.other', { world: planetName(s, other.id) })}</p>
    ) : null;
  }
  const stock = resourcesAt(p, s.time);
  const q = earthQuote(s, p, bulk, metal, crystal, content);
  const fare = earthQuote(s, p, false, 0, 0, content);
  const launch = (personal: boolean) => {
    setError(
      store.dispatch({
        type: 'launchEarth',
        planetId: p.id,
        kind: personal ? 'return' : 'trade',
        confirmed: true,
        bulk: !personal && bulk,
        metal: personal ? 0 : metal,
        crystal: personal ? 0 : crystal,
      }),
    );
  };
  return (
    <section className="panel">
      <h2 className="section-title">{t('earth.title')}</h2>
      <p>{t('earth.route')}</p>
      {s.campaign.houseName && (
        <label>
          <input
            type="checkbox"
            checked={bulk}
            disabled={!p.ships.bulkCarrier && !bulk}
            onChange={(e) => {
              setBulk(e.target.checked);
            }}
          />
          {t('earth.bulk')}
        </label>
      )}
      {(['metal', 'crystal'] as const).map((r) => (
        <label key={r} className="field">
          {t(`resource.${r}`)} ({n(stock[r])})
          <input
            type="number"
            min={0}
            max={Math.min(stock[r], q.hold)}
            value={(r === 'metal' ? metal : crystal) || ''}
            onChange={(e) => {
              (r === 'metal' ? setMetal : setCrystal)(
                Math.max(0, Math.floor(Number(e.target.value))),
              );
            }}
          />
        </label>
      ))}
      <p>
        {t('earth.quote', {
          hold: n(q.hold),
          hours: content.notes.earth.oneWayHours * 2,
          fuel: n(q.fuel),
          stock: n(stock.fuel),
          arrival: date(q.arrival),
          back: date(q.back),
          notes: n(q.notes),
          hulls: t(bulk ? 'earth.both' : 'unit.flagship.name'),
        })}
      </p>
      <p className="warning">{t('earth.absent')}</p>
      <button
        type="button"
        disabled={!q.ready || !q.notes || s.settings.paused}
        onClick={() => {
          launch(false);
        }}
      >
        {t('earth.launch')}
      </button>
      <details
        open={returning}
        onToggle={(e) => {
          setReturning(e.currentTarget.open);
        }}
      >
        <summary>{t('earth.retire')}</summary>
        <p className="warning">
          {t('earth.ending', { arrival: date(fare.arrival), fuel: n(fare.fuel) })}
        </p>
        <button
          type="button"
          disabled={!fare.ready || s.settings.paused || s.campaign.rescue?.status === 'distress'}
          onClick={() => {
            launch(true);
          }}
        >
          {t('earth.confirm')}
        </button>
      </details>
      {error && <p role="alert">{t(`error.${error}`)}</p>}
    </section>
  );
}
