import { useState } from 'react';
import { RESOURCES, type ResourceId } from '@slow-matter/content';
import {
  energyBreakdown,
  planetEconomy,
  planetList,
  resourcesAt,
  storageForecast,
  reachesStock,
  type GameState,
  type PlanetSample,
  type Triple,
} from '@slow-matter/core';
import { Icon } from '../components/Icon';
import { LineChart, type Band, type Series } from '../components/LineChart';
import { planetName } from '../components/reportText';
import { useGame } from '../game/hooks';
import { formatCompact, formatDuration, formatNumber } from '../format';
import { buildingName, content, t } from '../i18n';

/** Validated for the dark surface (dataviz validator, all pairs): metal, crystal, fuel. */
const COLOR: Record<ResourceId, string> = {
  metal: '#338ced',
  crystal: '#00a888',
  fuel: '#e76624',
};
const ENERGY = '#9887ef';

interface Point {
  time: number;
  sample: PlanetSample;
}

const add = (a: Triple, b: Triple): Triple => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

function sum(samples: PlanetSample[]): PlanetSample {
  const zero: Triple = [0, 0, 0];
  return samples.reduce<PlanetSample>(
    (acc, s) => ({
      stock: add(acc.stock, s.stock),
      rate: add(acc.rate, s.rate),
      potential: add(acc.potential, s.potential),
      capacity: add(acc.capacity, s.capacity),
      energy: [acc.energy[0] + s.energy[0], acc.energy[1] + s.energy[1]],
    }),
    { stock: zero, rate: zero, potential: zero, capacity: zero, energy: [0, 0] },
  );
}

/** The planet as it is right now, in the sample layout. */
function liveSample(state: GameState, id: string): PlanetSample | null {
  const p = state.planets[id];
  if (!p || p.occupation) return null;
  const e = planetEconomy(state, p, content);
  const s = resourcesAt(p, state.time);
  const tri = (v: Record<ResourceId, number>): Triple => [v.metal, v.crystal, v.fuel];
  return {
    stock: tri(s),
    rate: tri(e.ratePerHour),
    potential: tri(e.potentialPerHour),
    capacity: tri(e.capacity),
    energy: [e.energySupply, e.energyDemand],
  };
}

/** History plus a final point for now, for one planet or the whole empire. */
function points(state: GameState, scope: string, hours: number): Point[] {
  const pick = (planets: Record<string, PlanetSample>) => {
    if (scope !== 'empire') return planets[scope] ?? null;
    const all = Object.values(planets);
    return all.length > 0 ? sum(all) : null;
  };
  const out: Point[] = [];
  for (const h of state.history) {
    const s = pick(h.planets);
    if (s) out.push({ time: h.time, sample: s });
  }
  const live: Record<string, PlanetSample> = {};
  for (const p of planetList(state)) {
    const s = liveSample(state, p.id);
    if (s) live[p.id] = s;
  }
  const now = pick(live);
  if (now && out.at(-1)?.time !== state.time) out.push({ time: state.time, sample: now });
  return out.filter((p) => p.time >= state.time - hours * 3600);
}

function axisTime(seconds: number): string {
  const day = Math.floor(seconds / 86_400);
  const hour = Math.floor((seconds % 86_400) / 3600);
  return `D${String(day)} ${String(hour).padStart(2, '0')}h`;
}

/** Stretches of samples where demand exceeded supply. */
function shortageBands(pts: Point[]): Band[] {
  const bands: Band[] = [];
  let start = -1;
  for (let i = 0; i <= pts.length; i++) {
    const p = pts[i];
    const short = p !== undefined && p.sample.energy[1] > p.sample.energy[0];
    if (short && start < 0) start = i;
    if (!short && start >= 0) {
      bands.push({ from: start, to: i - 1 });
      start = -1;
    }
  }
  return bands;
}

function Trend({ now, before }: { now: number; before: number | undefined }) {
  if (before === undefined || before === 0) return null;
  const change = Math.round(((now - before) / Math.abs(before)) * 100);
  if (change === 0) return <span className="trend flat">{t('dashboard.flat')}</span>;
  return (
    <span className={`trend ${change > 0 ? 'up' : 'down'}`}>
      {change > 0 ? '▲' : '▼'} {Math.abs(change)}% {t('dashboard.vs24h')}
    </span>
  );
}

/** The active planet's stores over the next 24 hours, as a share of capacity (point 69). */
function StorageForecastChart() {
  const { state, planet } = useGame();
  if (planet.occupation) return null;
  const f = storageForecast(state, planet, 24);
  const times = f.hours.map((h) => (h === 0 ? t('forecast.now') : `+${String(h)}h`));
  const first = RESOURCES.map((r) => ({ r, at: f.fullIn[r] }))
    .filter((x): x is { r: ResourceId; at: number } => x.at !== null)
    .sort((a, b) => a.at - b.at)[0];
  return (
    <section>
      <h2 className="section-title">
        {t('forecast.title', { planet: planetName(state, planet.id) })}
      </h2>
      <p className="hint">
        {first === undefined
          ? t('forecast.never')
          : first.at === 0
            ? t('forecast.fullNow', { resource: t(`resource.${first.r}`) })
            : t('forecast.firstFull', {
                resource: t(`resource.${first.r}`),
                time: formatDuration(first.at),
              })}{' '}
        {t('forecast.note')}
      </p>
      <LineChart
        label={t('forecast.label', { planet: planetName(state, planet.id) })}
        times={times}
        format={(v) => `${String(Math.round(v))}%`}
        series={[
          ...RESOURCES.map((r): Series => ({
            id: r,
            label: t(`resource.${r}`),
            color: COLOR[r],
            values: f.percent[r],
          })),
          {
            id: 'full',
            label: t('forecast.full'),
            color: '#8a94a6',
            values: f.hours.map(() => 100),
            dashed: true,
          },
        ]}
      />
    </section>
  );
}

export function Dashboard() {
  const { state, planet } = useGame();
  const [scope, setScope] = useState<'empire' | 'planet'>('empire');
  const [hours, setHours] = useState(24);
  const id = scope === 'empire' ? 'empire' : planet.id;
  const pts = points(state, id, hours);
  const last = pts.at(-1)?.sample;
  const dayAgo = points(state, id, 25).find((p) => p.time >= state.time - 24 * 3600)?.sample;
  const times = pts.map((p) => axisTime(p.time));
  const bands = shortageBands(pts);
  const multi = planetList(state).length > 1;

  if (!last) return <p className="empty">{t('dashboard.noData')}</p>;
  const shortage = last.energy[1] > last.energy[0];
  const factor = shortage ? Math.floor((last.energy[0] * 100) / last.energy[1]) : 100;
  const lost = RESOURCES.map((_, i) => (last.potential[i] ?? 0) - (last.rate[i] ?? 0));

  return (
    <div className="screen dashboard">
      <header className="screen-header">
        <h2>{t('dashboard.title')}</h2>
        <div className="dash-filters">
          {multi && (
            <div className="segmented tabs-inline" role="tablist">
              {(['empire', 'planet'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  role="tab"
                  aria-selected={scope === s}
                  className={scope === s ? 'selected' : undefined}
                  onClick={() => {
                    setScope(s);
                  }}
                >
                  {s === 'empire' ? t('dashboard.empire') : planetName(state, planet.id)}
                </button>
              ))}
            </div>
          )}
          <div className="segmented tabs-inline" role="tablist">
            {[24, 168].map((h) => (
              <button
                key={h}
                type="button"
                role="tab"
                aria-selected={hours === h}
                className={hours === h ? 'selected' : undefined}
                onClick={() => {
                  setHours(h);
                }}
              >
                {t(h === 24 ? 'dashboard.day' : 'dashboard.week')}
              </button>
            ))}
          </div>
        </div>
      </header>

      <section className="tiles">
        {RESOURCES.map((r, i) => {
          const rate = last.rate[i] ?? 0;
          const stock = last.stock[i] ?? 0;
          const cap = last.capacity[i] ?? 0;
          const fullIn = rate > 0 && stock < cap ? Math.ceil(((cap - stock) * 3600) / rate) : null;
          // Storage fills per planet: in empire scope, the first planet to fill is what counts.
          const first =
            scope === 'empire'
              ? planetList(state)
                  .filter((p) => !p.occupation)
                  .map((p) => {
                    const s = p.stocks[r];
                    const have = resourcesAt(p, state.time)[r];
                    return {
                      p,
                      at:
                        have >= s.capacity
                          ? 0
                          : s.ratePerHour > 0
                            ? reachesStock(s, s.capacity) - state.time
                            : null,
                    };
                  })
                  .filter((x): x is { p: (typeof x)['p']; at: number } => x.at !== null)
                  .sort((a, b) => a.at - b.at)[0]
              : undefined;
          return (
            <div key={r} className="tile">
              <span className="tile-label">
                <Icon name={`resource/${r}`} />
                {scope === 'empire'
                  ? t('dashboard.empireOf', { what: t(`resource.${r}`) })
                  : t(`resource.${r}`)}
              </span>
              <span className="tile-value">
                {formatNumber(rate)}
                <small>/h</small>
              </span>
              <Trend now={rate} before={dayAgo?.rate[i]} />
              <span className="tile-note">
                {first
                  ? first.at === 0
                    ? t('dashboard.planetFull', { planet: planetName(state, first.p.id) })
                    : t('dashboard.firstFull', {
                        planet: planetName(state, first.p.id),
                        time: formatDuration(first.at),
                      })
                  : stock >= cap
                    ? t('dashboard.full')
                    : fullIn === null
                      ? t('dashboard.stockOf', {
                          stock: formatCompact(stock),
                          cap: formatCompact(cap),
                        })
                      : t('dashboard.fullIn', {
                          time: formatDuration(fullIn),
                          stock: formatCompact(stock),
                          cap: formatCompact(cap),
                        })}
              </span>
            </div>
          );
        })}
        <div className={`tile ${shortage ? 'warning' : ''}`}>
          <span className="tile-label">
            <Icon name="resource/energy" />
            {scope === 'empire'
              ? t('dashboard.empireOf', { what: t('resource.energy') })
              : t('resource.energy')}
          </span>
          <span className="tile-value">
            {factor}
            <small>%</small>
          </span>
          <span className="tile-note">
            {shortage
              ? t('dashboard.energyShort', {
                  supply: formatNumber(last.energy[0]),
                  demand: formatNumber(last.energy[1]),
                })
              : t('dashboard.energyOk', {
                  spare: formatNumber(last.energy[0] - last.energy[1]),
                })}
          </span>
        </div>
      </section>

      {shortage && (
        <section className="panel energy-loss" role="status">
          <h3>
            <Icon name="ui/exposure" />
            {t('dashboard.shortageTitle', { percent: factor })}
          </h3>
          <p>{t('dashboard.shortageExplain', { percent: factor })}</p>
          <ul className="cost">
            {RESOURCES.map((r, i) =>
              (lost[i] ?? 0) > 0 ? (
                <li key={r}>
                  <Icon name={`resource/${r}`} label={t(`resource.${r}`)} />−
                  {formatNumber(lost[i] ?? 0)}/h
                </li>
              ) : null,
            )}
          </ul>
          <p className="hint">{t('dashboard.shortageFix')}</p>
        </section>
      )}

      <StorageForecastChart />

      <section>
        <h2 className="section-title">{t('dashboard.production')}</h2>
        <LineChart
          label={t('dashboard.production')}
          times={times}
          format={formatCompact}
          bands={bands}
          bandLabel={t('dashboard.shortageBand')}
          series={RESOURCES.flatMap((r, i): Series[] => {
            const rate: Series = {
              id: r,
              label: t(`resource.${r}`),
              color: COLOR[r],
              values: pts.map((p) => p.sample.rate[i] ?? 0),
            };
            const lossy = pts.some((p) => (p.sample.potential[i] ?? 0) !== (p.sample.rate[i] ?? 0));
            return lossy
              ? [
                  rate,
                  {
                    id: `${r}-potential`,
                    label: t('dashboard.potential', { resource: t(`resource.${r}`) }),
                    color: COLOR[r],
                    values: pts.map((p) => p.sample.potential[i] ?? 0),
                    dashed: true,
                  },
                ]
              : [rate];
          })}
        />
      </section>

      <section>
        <h2 className="section-title">{t('dashboard.storage')}</h2>
        <div className="small-multiples">
          {RESOURCES.map((r, i) => (
            <div key={r}>
              <h3 className="chart-title">
                <Icon name={`resource/${r}`} />
                {t(`resource.${r}`)}
              </h3>
              <LineChart
                label={t('dashboard.storageOf', { resource: t(`resource.${r}`) })}
                height={140}
                times={times}
                format={formatCompact}
                series={[
                  {
                    id: 'stock',
                    label: t('dashboard.stock'),
                    color: COLOR[r],
                    values: pts.map((p) => p.sample.stock[i] ?? 0),
                  },
                  {
                    id: 'capacity',
                    label: t('dashboard.capacity'),
                    color: 'rgb(255 236 217 / 45%)',
                    values: pts.map((p) => p.sample.capacity[i] ?? 0),
                    dashed: true,
                  },
                ]}
              />
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="section-title">{t('dashboard.energy')}</h2>
        <LineChart
          label={t('dashboard.energy')}
          times={times}
          format={formatCompact}
          bands={bands}
          bandLabel={t('dashboard.shortageBand')}
          series={[
            {
              id: 'supply',
              label: t('dashboard.supply'),
              color: ENERGY,
              values: pts.map((p) => p.sample.energy[0]),
            },
            {
              id: 'demand',
              label: t('dashboard.demand'),
              color: ENERGY,
              values: pts.map((p) => p.sample.energy[1]),
              dashed: true,
            },
          ]}
        />
        {scope === 'planet' || !multi ? (
          <table className="production energy-table">
            <thead>
              <tr>
                <th scope="col">{t('dashboard.building')}</th>
                <th scope="col">{t('dashboard.supply')}</th>
                <th scope="col">{t('dashboard.demand')}</th>
              </tr>
            </thead>
            <tbody>
              {energyBreakdown(state, planet, content).map((l) => (
                <tr key={l.building}>
                  <th scope="row">
                    {buildingName(l.building)} {l.level}
                  </th>
                  <td>{l.supplied > 0 ? formatNumber(l.supplied) : ''}</td>
                  <td>{l.drawn > 0 ? formatNumber(l.drawn) : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </section>
    </div>
  );
}
