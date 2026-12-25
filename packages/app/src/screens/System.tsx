import { useEffect, useRef, useState } from 'react';
import {
  hostileViews,
  randomUint32,
  regionOf,
  systemView,
  type Fleet,
  type GameState,
  type Planet,
  type SlotView,
} from '@slow-matter/core';
import { KitGuide } from '../components/KitGuide';
import { Icon } from '../components/Icon';
import { SlotActions, SlotHints } from '../components/SlotInfo';
import { slotLabel } from '../components/slotLabel';
import { globeUrl, starUrl } from '../components/globes';
import { placeLabel } from '../components/reportText';
import { useGame } from '../game/hooks';
import { formatDuration, formatNumber } from '../format';
import { stationedCounts } from '../components/stationed';
import { content, t } from '../i18n';
import { hashFor } from './screens';
import { claimText } from '../components/claimText';

/**
 * The opening view: one star system with its planets on their orbits. The motion is decorative,
 * on the wall clock, and stops while the game is paused or the reader prefers reduced motion.
 */

const W = 1000;
const H = 450;
const CX = W / 2;
const CY = H / 2;
const TILT = 0.4;

const orbitRx = (slot: number) => 78 + slot * 45;

/** Seconds per orbit: inner planets run faster, as they would. */
const period = (slot: number) => 40 * slot ** 1.5;

function phase(seed: number, system: number, slot: number): number {
  return (randomUint32(seed, `orbit:${String(system)}:${String(slot)}`, 0) / 2 ** 32) * Math.PI * 2;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => {
      setReduced(mq.matches);
    };
    mq.addEventListener('change', on);
    return () => {
      mq.removeEventListener('change', on);
    };
  }, []);
  return reduced;
}

/** Seconds on the wall clock, advancing about 30 times a second while `running`. */
function useOrbitClock(running: boolean): number {
  // While not running, the last value simply stays: the orbits hold still.
  const [seconds, setSeconds] = useState(() => performance.now() / 1000);
  useEffect(() => {
    if (!running) return;
    let id = 0;
    let last = 0;
    const tick = (now: number) => {
      if (now - last > 33) {
        last = now;
        setSeconds(now / 1000);
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(id);
    };
  }, [running]);
  return seconds;
}

interface Body {
  slot: SlotView;
  x: number;
  y: number;
  r: number;
  /** Angle from the planet to the star, for the lit side. */
  light: number;
  kind: 'own' | 'occupied' | 'house' | 'yard' | 'planet' | 'empty';
}

function bodies(
  view: { slots: SlotView[] },
  state: GameState,
  system: number,
  time: number,
): Body[] {
  return view.slots.map((s) => {
    const angle = phase(state.seed, system, s.slot) + (time / period(s.slot)) * Math.PI * 2;
    const rx = orbitRx(s.slot);
    const x = CX + rx * Math.cos(angle);
    const y = CY + rx * TILT * Math.sin(angle);
    const fields = s.content.kind === 'planet' ? s.content.fields : 0;
    const kind: Body['kind'] = s.occupiedBy
      ? 'occupied'
      : s.planetId
        ? 'own'
        : s.houseColony
          ? 'house'
          : s.base && !s.base.destroyed
            ? 'yard'
            : s.content.kind === 'planet'
              ? 'planet'
              : 'empty';
    // Depth: nearer the viewer (lower on screen) reads a little larger.
    const depth = 0.85 + 0.15 * ((y - (CY - rx * TILT)) / (2 * rx * TILT || 1));
    const base = s.planetId && state.planets[s.planetId]?.homeworld ? 26 : 11 + fields / 14;
    return {
      slot: s,
      x,
      y,
      r: (kind === 'empty' || kind === 'yard' ? 0 : base) * depth,
      light: (Math.atan2(CY - y, CX - x) * 180) / Math.PI,
      kind,
    };
  });
}

interface Point {
  x: number;
  y: number;
}

/** Where a slot's planet stands on its orbit at this moment of the wall clock. */
function slotPoint(state: GameState, system: number, slot: number, time: number): Point {
  const angle = phase(state.seed, system, slot) + (time / period(slot)) * Math.PI * 2;
  const rx = orbitRx(slot);
  return { x: CX + rx * Math.cos(angle), y: CY + rx * TILT * Math.sin(angle) };
}

/**
 * How far along the line from origin to target a fleet is, 0 to 1. A recalled fleet turns where it
 * was: its return takes as long as it had flown, so it turned halfway between departure and return.
 */
function flightProgress(f: Fleet, now: number): { along: number; returning: boolean } {
  const out = Math.max(1, f.arriveAt - f.departAt);
  if (f.phase === 'outbound') {
    return { along: Math.min(1, Math.max(0, (now - f.departAt) / out)), returning: false };
  }
  const returnAt = f.returnAt ?? f.arriveAt;
  const turnAt = (returnAt + f.departAt) / 2;
  const reach = Math.min(1, (turnAt - f.departAt) / out);
  const left = Math.max(0, Math.min(1, (returnAt - now) / Math.max(1, returnAt - turnAt)));
  return { along: reach * left, returning: true };
}

interface Flight {
  fleet: Fleet;
  from: Point;
  to: Point;
  ctrl: Point;
  /** Set when one end lies in another system. */
  elsewhere: number | null;
}

/** Transfers bow away from the star. A survey flies straight towards it. */
function arc(from: Point, to: Point): Point {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  if (to.x === CX && to.y === CY) return { x: mx, y: my };
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  // Of the two perpendiculars, take the one pointing away from the star.
  let nx = -dy / len;
  let ny = dx / len;
  if (nx * (mx - CX) + ny * (my - CY) < 0) {
    nx = -nx;
    ny = -ny;
  }
  const bow = 30 + len * 0.28;
  return { x: mx + nx * bow, y: my + ny * bow };
}

const bezier = (a: Point, c: Point, b: Point, u: number): Point => ({
  x: (1 - u) ** 2 * a.x + 2 * (1 - u) * u * c.x + u ** 2 * b.x,
  y: (1 - u) ** 2 * a.y + 2 * (1 - u) * u * c.y + u ** 2 * b.y,
});
const tangent = (a: Point, c: Point, b: Point, u: number): number =>
  Math.atan2(
    2 * (1 - u) * (c.y - a.y) + 2 * u * (b.y - c.y),
    2 * (1 - u) * (c.x - a.x) + 2 * u * (b.x - c.x),
  );

/** Own fleets that start or end in this system, with their paths for this frame. */
function flights(state: GameState, system: number, time: number): Flight[] {
  const out: Flight[] = [];
  for (const f of Object.values(state.fleets)) {
    // A trade route's shuttle waiting at home is not in flight.
    if (f.phase === 'docked') continue;
    const origin = state.planets[f.origin];
    if (!origin) continue;
    const here = origin.system === system;
    const there = f.target.system === system;
    if (!here && !there) continue;
    // Other systems lie off the edge of the view, lower numbers to the left.
    const edge = (other: number): Point => ({
      x: other < system ? -30 : W + 30,
      y: CY - 150,
    });
    const from = here ? slotPoint(state, system, origin.slot, time) : edge(origin.system);
    const to = !there
      ? edge(f.target.system)
      : f.survey
        ? { x: CX, y: CY }
        : slotPoint(state, system, f.target.slot, time);
    out.push({
      fleet: f,
      from,
      to,
      ctrl: arc(from, to),
      elsewhere: here && there ? null : here ? f.target.system : origin.system,
    });
  }
  return out;
}

function FlightPaths({ list, now }: { list: Flight[]; now: number }) {
  const placed = list
    .map((fl) => {
      const f = fl.fleet;
      const { along, returning } = flightProgress(f, now);
      const ends = returning ? (f.returnAt ?? f.arriveAt) : f.arriveAt;
      return { ...fl, along, returning, ends, at: bezier(fl.from, fl.ctrl, fl.to, along) };
    })
    .sort((a, b) => a.ends - b.ends);
  // Markers close together share one label, led by the fleet due first.
  const leaders: { at: Point; count: number; ends: number; label: string }[] = [];
  const labelOf = new Map<string, (typeof leaders)[number]>();
  for (const p of placed) {
    const near = leaders.find((l) => Math.hypot(l.at.x - p.at.x, l.at.y - p.at.y) < 40);
    if (near) {
      near.count++;
      continue;
    }
    const leader = {
      at: p.at,
      count: 1,
      ends: p.ends,
      label: t(`mission.${p.fleet.mission}.name`),
    };
    leaders.push(leader);
    labelOf.set(p.fleet.id, leader);
  }
  return (
    <g className="flights">
      {placed.map(({ fleet: f, from, to, ctrl, elsewhere, along, returning, ends, at }) => {
        // Pointing the way it flies: back along the arc when returning.
        const heading = (tangent(from, ctrl, to, along) * 180) / Math.PI + (returning ? 180 : 0);
        // The leg still to fly, brighter than the path already flown.
        const [u0, u1] = returning ? [0, along] : [along, 1];
        const ahead = Array.from({ length: 25 }, (_, i) => {
          const p = bezier(from, ctrl, to, u0 + ((u1 - u0) * i) / 24);
          return `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        }).join('');
        const leader = labelOf.get(f.id);
        const time = formatDuration(Math.max(0, ends - now));
        return (
          <g key={f.id} className={`flight ${f.mission} ${returning ? 'returning' : ''}`}>
            <path
              d={`M${from.x.toFixed(1)},${from.y.toFixed(1)} Q${ctrl.x.toFixed(1)},${ctrl.y.toFixed(1)} ${to.x.toFixed(1)},${to.y.toFixed(1)}`}
              className="trajectory"
            />
            <path d={ahead} className="trajectory ahead" />
            <a href="#fleet">
              <title>
                {[
                  t(`mission.${f.mission}.name`),
                  elsewhere === null ? null : t('galaxy.system', { system: elsewhere }),
                  t(returning ? 'fleet.returnsIn' : 'fleet.arrivesIn', { time }),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </title>
              <circle cx={at.x} cy={at.y} r={14} className="hit" />
              <path
                d="M7,0 L-5,-4.5 L-2.5,0 L-5,4.5 Z"
                transform={`translate(${at.x.toFixed(1)} ${at.y.toFixed(1)}) rotate(${heading.toFixed(1)})`}
                className="ship-mark"
              />
              {leader && (
                <text x={at.x} y={at.y - 14} textAnchor="middle" className="flight-label">
                  {leader.count > 1
                    ? t('system.fleetsHere', { count: leader.count, time })
                    : `${leader.label} · ${time}`}
                </text>
              )}
            </a>
          </g>
        );
      })}
    </g>
  );
}

function SystemStrip({ current, onPick }: { current: number; onPick: (s: number) => void }) {
  const { state } = useGame();
  const { planets } = content;
  const own = new Set(Object.values(state.planets).map((p) => p.system));
  const house = new Set(Object.values(state.houses.colonies).map((c) => c.system));
  const regions = planets.systems / planets.systemsPerRegion;
  return (
    <div className="system-strip" role="group" aria-label={t('system.strip')}>
      {Array.from({ length: regions }, (_, r) => (
        <div key={r} className="strip-region">
          <span className="strip-name">{t(`region.${String(r + 1)}.name`)}</span>
          <div className="strip-systems">
            {Array.from({ length: planets.systemsPerRegion }, (_, i) => {
              const n = r * planets.systemsPerRegion + i + 1;
              const surveyed = state.discovered.includes(n);
              const cls = [
                n === current ? 'current' : '',
                own.has(n) ? 'own' : '',
                surveyed && house.has(n) ? 'house' : '',
                surveyed ? 'surveyed' : '',
              ]
                .filter(Boolean)
                .join(' ');
              return (
                <button
                  key={n}
                  type="button"
                  className={cls}
                  aria-label={t('galaxy.system', { system: n })}
                  aria-current={n === current}
                  title={t('galaxy.system', { system: n })}
                  onClick={() => {
                    onPick(n);
                  }}
                />
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * A small mark beside an own planet with ships stationed: the number of armed ships, or a dim mark
 * with the count when only unarmed ships are there. The types are on the slot's info line.
 */
function FleetMark({ planet, x, y }: { planet: Planet | undefined; x: number; y: number }) {
  if (!planet) return null;
  const { armed, unarmed } = stationedCounts(planet);
  if (armed + unarmed === 0) return null;
  return (
    <g className={`fleet-mark ${armed > 0 ? 'armed' : 'unarmed'}`} aria-hidden="true">
      <path d={`M${String(x)},${String(y + 3)} l5,-6 l5,6`} />
      <text x={x + 13} y={y + 3}>
        {formatNumber(armed > 0 ? armed : unarmed)}
      </text>
    </g>
  );
}

export function System({ params }: { params: URLSearchParams }) {
  const { state, planet, store } = useGame();
  const { planets } = content;
  const requested = Number(params.get('system'));
  const [system, setSystem] = useState(
    Number.isInteger(requested) && requested >= 1 && requested <= planets.systems
      ? requested
      : planet.system,
  );
  const [selected, setSelected] = useState<number | null>(
    planet.system === system ? planet.slot : null,
  );
  const reduced = usePrefersReducedMotion();
  const time = useOrbitClock(!reduced && !state.settings.paused);
  const view = systemView(state, system, content);
  const list = bodies(view, state, system, time);
  const hostileTargets = new Set(hostileViews(state, content).map((h) => h.target));
  const contracts = new Set(
    state.traders.contracts.filter((c) => c.target.system === system).map((c) => c.target.slot),
  );
  const region = regionOf(system, content);

  const go = (n: number) => {
    const next = ((n - 1 + planets.systems) % planets.systems) + 1;
    setSystem(next);
    setSelected(null);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === 'ArrowLeft') go(system - 1);
      if (e.key === 'ArrowRight') go(system + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  });

  // A horizontal swipe on the scene goes to the next or previous system (phones, 2026-12-14). A
  // tap or a mostly vertical drag (scrolling) does nothing here.
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const t0 = e.touches[0];
    swipe.current = e.touches.length === 1 && t0 ? { x: t0.clientX, y: t0.clientY } : null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = swipe.current;
    const t1 = e.changedTouches[0];
    swipe.current = null;
    if (!start || !t1) return;
    const dx = t1.clientX - start.x;
    const dy = t1.clientY - start.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    go(dx < 0 ? system + 1 : system - 1);
  };

  const behind = list.filter((b) => b.y < CY).sort((a, b) => a.y - b.y);
  const front = list.filter((b) => b.y >= CY).sort((a, b) => a.y - b.y);
  const chosen = list.find((b) => b.slot.slot === selected);
  const trait = chosen?.slot.content.kind === 'planet' ? chosen.slot.content.trait : null;
  const subject =
    chosen?.kind === 'yard'
      ? 'breakers'
      : chosen?.kind === 'planet' && (trait === 'ruins' || trait === 'lapsedWorks')
        ? trait
        : null;

  const drawBody = (b: Body) => {
    const s = b.slot;
    const isSelected = selected === s.slot;
    const label = s.planetId || s.houseColony ? placeLabel(state, { system, slot: s.slot }) : null;
    const pick = () => {
      setSelected(isSelected ? null : s.slot);
    };
    if (b.kind === 'empty') {
      return s.debris ? (
        <g key={s.slot} className="body debris" onClick={pick}>
          <circle cx={b.x} cy={b.y} r={12} className="hit" />
          {[0, 1, 2, 3, 4].map((i) => (
            <circle
              key={i}
              cx={b.x + Math.cos(i * 1.3) * 6}
              cy={b.y + Math.sin(i * 1.7) * 4}
              r={1.4}
              className="debris-dot"
            />
          ))}
        </g>
      ) : null;
    }
    if (b.kind === 'yard') {
      return (
        <g key={s.slot} className={`body yard ${isSelected ? 'selected' : ''}`} onClick={pick}>
          <circle cx={b.x} cy={b.y} r={14} className="hit" />
          <path
            d={`M${String(b.x)},${String(b.y - 7)} l7,7 l-7,7 l-7,-7 z`}
            className="yard-mark"
          />
        </g>
      );
    }
    const own = s.planetId !== null ? state.planets[s.planetId] : undefined;
    const trait =
      own?.trait ?? (view.discovered && s.content.kind === 'planet' ? s.content.trait : null);
    const url = globeUrl(s.slot, own?.homeworld === true, trait);
    return (
      <g
        key={s.slot}
        className={`body ${b.kind} ${s.planetId && state.planets[s.planetId]?.holding ? 'annex' : ''} ${isSelected ? 'selected' : ''}`}
        onClick={pick}
        role="button"
        aria-label={
          view.discovered || s.planetId ? slotLabel(s, state, system) : t('galaxy.unsurveyed')
        }
      >
        <circle cx={b.x} cy={b.y} r={b.r + 10} className="hit" />
        {url && (
          <image
            href={url}
            x={b.x - b.r}
            y={b.y - b.r}
            width={b.r * 2}
            height={b.r * 2}
            clipPath="url(#globe-clip)"
            preserveAspectRatio="xMidYMid slice"
            className="globe-image"
          />
        )}
        <circle
          cx={b.x}
          cy={b.y}
          r={b.r}
          fill="url(#night-side)"
          transform={`rotate(${b.light.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)})`}
        />
        {(b.kind === 'own' || b.kind === 'house' || b.kind === 'occupied' || isSelected) && (
          <circle cx={b.x} cy={b.y} r={b.r + 5} className="ring" />
        )}
        {s.planetId && hostileTargets.has(s.planetId) && (
          <circle cx={b.x} cy={b.y} r={b.r + 9} className="ring hostile" />
        )}
        {contracts.has(s.slot) && (
          <circle cx={b.x + b.r} cy={b.y - b.r} r={3.5} className="agent" />
        )}
        {b.kind === 'own' && s.planetId && (
          <FleetMark planet={state.planets[s.planetId]} x={b.x + b.r + 4} y={b.y - b.r} />
        )}
        {label && (
          <text
            x={b.x}
            y={b.y + b.r + 18 > H - 6 ? b.y - b.r - 10 : b.y + b.r + 18}
            className="body-label"
            textAnchor={b.x < 160 ? 'start' : b.x > W - 160 ? 'end' : 'middle'}
          >
            {label}
          </text>
        )}
      </g>
    );
  };

  return (
    <div className="screen system-screen">
      <header className="screen-header">
        <div>
          <h2>{t('galaxy.system', { system })}</h2>
          <p className="hint">
            {t('system.region', { region: t(`region.${String(region)}.name`) })}
            {` · ${claimText(system)}`}
            {!view.discovered && ` · ${t('galaxy.unsurveyed')}`}
          </p>
        </div>
        <div className="system-nav">
          <button
            type="button"
            className="quiet"
            aria-label={t('system.previous')}
            onClick={() => {
              go(system - 1);
            }}
          >
            ‹ {t('system.prevShort')}
          </button>
          <button
            type="button"
            className="quiet"
            onClick={() => {
              go(planet.system);
            }}
          >
            {t('system.home')}
          </button>
          <button
            type="button"
            className="quiet"
            aria-label={t('system.next')}
            onClick={() => {
              go(system + 1);
            }}
          >
            {t('system.nextShort')} ›
          </button>
        </div>
      </header>
      <KitGuide key={system} topic={system} />

      <div
        className={`orrery ${view.discovered ? '' : 'unsurveyed'}`}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <svg
          viewBox={`0 0 ${String(W)} ${String(H)}`}
          role="img"
          aria-label={t('system.sceneLabel', { system })}
        >
          <defs>
            <radialGradient id="star-glow">
              <stop offset="0%" stopColor="#ffecd9" />
              <stop offset="18%" stopColor="#f4c28b" />
              <stop offset="45%" stopColor="rgb(244 194 139 / 22%)" />
              <stop offset="100%" stopColor="rgb(244 194 139 / 0%)" />
            </radialGradient>
            <clipPath id="globe-clip" clipPathUnits="objectBoundingBox">
              <circle cx="0.5" cy="0.5" r="0.5" />
            </clipPath>
            {/* The star picture has a dark margin: crop to its disc. */}
            <clipPath id="star-clip" clipPathUnits="objectBoundingBox">
              <circle cx="0.5" cy="0.5" r="0.37" />
            </clipPath>
            {/* Dark on the side away from the star. Rotated per planet towards the star. */}
            <linearGradient id="night-side" x1="1" y1="0" x2="0" y2="0">
              <stop offset="0%" stopColor="rgb(11 16 32 / 0%)" />
              <stop offset="55%" stopColor="rgb(11 16 32 / 10%)" />
              <stop offset="100%" stopColor="rgb(11 16 32 / 85%)" />
            </linearGradient>
          </defs>
          {view.slots.map((s) => (
            <g key={s.slot}>
              {/* Every orbit is drawn: empty ones faint, unsurveyed ones as unknown (D13). */}
              <ellipse
                cx={CX}
                cy={CY}
                rx={orbitRx(s.slot)}
                ry={orbitRx(s.slot) * TILT}
                className={`orbit ${selected === s.slot ? 'selected' : ''} ${s.content.kind === 'planet' || s.planetId ? 'held' : ''} ${!view.discovered && !s.planetId ? 'unknown' : ''}`}
              />
              <text x={CX + orbitRx(s.slot) + 6} y={CY + 4} className="orbit-number">
                {s.slot}
              </text>
            </g>
          ))}
          {behind.map(drawBody)}
          <circle cx={CX} cy={CY} r={110} fill="url(#star-glow)" className="star" />
          {starUrl ? (
            <image
              href={starUrl}
              x={CX - 40}
              y={CY - 40}
              width={80}
              height={80}
              clipPath="url(#star-clip)"
              className="star-image"
            />
          ) : (
            <circle cx={CX} cy={CY} r={26} className="star-core" />
          )}
          {front.map(drawBody)}
          <FlightPaths list={flights(state, system, time)} now={state.time} />
        </svg>
        {!view.discovered && (
          <div className="orrery-note">
            <p>{t('system.unsurveyedNote')}</p>
            <a className="button" href={hashFor('fleet', { mission: 'probe', system, slot: 1 })}>
              <Icon name="mission/probe" />
              {t('galaxy.probe')}
            </a>
          </div>
        )}
      </div>

      {view.discovered && (
        <p className="hint orbit-guide">{t('system.orbits', { count: planets.slotsPerSystem })}</p>
      )}
      <ol className="slot-chips" aria-label={t('system.slots')}>
        {list
          .filter((b) => b.kind !== 'empty' || b.slot.debris)
          .map((b) => (
            <li key={b.slot.slot}>
              <button
                type="button"
                className={`${b.kind} ${b.slot.planetId && state.planets[b.slot.planetId]?.holding ? 'annex' : ''} ${selected === b.slot.slot ? 'selected' : ''}`}
                aria-pressed={selected === b.slot.slot}
                onClick={() => {
                  setSelected(selected === b.slot.slot ? null : b.slot.slot);
                }}
              >
                <span className="slot-number">{b.slot.slot}</span>
                {b.kind === 'empty'
                  ? t('system.debrisField')
                  : view.discovered || b.slot.planetId
                    ? slotLabel(b.slot, state, system)
                    : t('galaxy.unsurveyed')}
              </button>
            </li>
          ))}
      </ol>

      {chosen && (
        <section className="panel slot-panel">
          <h3>
            <span className="slot-number">{chosen.slot.slot}</span>
            {view.discovered || chosen.slot.planetId
              ? slotLabel(chosen.slot, state, system)
              : t('galaxy.unsurveyed')}
          </h3>
          <div className="slot-body">
            {(chosen.slot.houseColony || subject) && (
              <p className="hint">
                <Icon name="senders/kit" />{' '}
                {chosen.slot.houseColony
                  ? t(`kit.house.${chosen.slot.houseColony.house}`)
                  : t(`kit.site.${subject ?? 'drive'}`)}
              </p>
            )}
            <SlotHints system={system} s={chosen.slot} />
          </div>
          <div className="slot-actions">
            {chosen.slot.planetId && !chosen.slot.occupiedBy && (
              <a
                className="button primary"
                href="#planet"
                onClick={() => {
                  if (chosen.slot.planetId) store.selectPlanet(chosen.slot.planetId);
                }}
              >
                <Icon name="nav/planet" />
                {t('system.openPlanet')}
              </a>
            )}
            <SlotActions system={system} s={chosen.slot} discovered={view.discovered} />
          </div>
        </section>
      )}
      {!chosen && <p className="hint">{t('system.pickHint')}</p>}

      <SystemStrip current={system} onPick={go} />
    </div>
  );
}
