import { useEffect, useRef, useState } from 'react';

export interface Series {
  id: string;
  label: string;
  color: string;
  values: number[];
  /** Dashed lines mark a reference (capacity, demand, potential), not a measurement. */
  dashed?: boolean;
}

/** A span of x indices to shade, with a label, for example an energy shortage. */
export interface Band {
  from: number;
  to: number;
}

interface Props {
  times: string[];
  series: Series[];
  format: (value: number) => string;
  height?: number;
  bands?: Band[];
  bandLabel?: string;
  /** Accessible summary of what the chart shows. */
  label: string;
}

const PAD = { top: 12, right: 12, bottom: 22, left: 52 };

function useWidth(): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(300);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      setWidth(el.clientWidth);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, []);
  return [ref, width];
}

/** Round ticks from 0 to the first round value at or above the maximum, about three steps. */
function ticks(max: number): number[] {
  if (max <= 0) return [0, 1];
  const raw = max / 3;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = 0; v < max + step; v += step) out.push(v);
  return out;
}

/** A thin-line chart with one y axis, recessive grid, and a crosshair tooltip on hover. */
export function LineChart({
  times,
  series,
  format,
  height = 180,
  bands = [],
  bandLabel,
  label,
}: Props) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const n = times.length;
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const yTicks = ticks(max);
  const top = yTicks.at(-1) ?? max;
  const innerW = Math.max(10, width - PAD.left - PAD.right);
  const innerH = height - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (n <= 1 ? innerW : (i / (n - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - (Math.max(0, v) / top) * innerH;
  const path = (values: number[]) =>
    values.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const labelEvery = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(innerW / 90))));

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const i = Math.round(((px - PAD.left) / innerW) * (n - 1));
    setHover(Math.min(n - 1, Math.max(0, i)));
  };

  return (
    <div className="chart" ref={ref}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={label}
        onPointerMove={onMove}
        onPointerLeave={() => {
          setHover(null);
        }}
      >
        {bands.map((b) => (
          <rect
            key={`${String(b.from)}-${String(b.to)}`}
            className="chart-band"
            x={x(b.from)}
            y={PAD.top}
            width={Math.max(2, x(b.to) - x(b.from))}
            height={innerH}
          />
        ))}
        {yTicks.map((v) => (
          <g key={v}>
            <line className="chart-grid" x1={PAD.left} x2={PAD.left + innerW} y1={y(v)} y2={y(v)} />
            <text className="chart-axis" x={PAD.left - 6} y={y(v) + 4} textAnchor="end">
              {format(v)}
            </text>
          </g>
        ))}
        {times.map((tm, i) =>
          i % labelEvery === 0 || i === n - 1 ? (
            <text
              key={tm + String(i)}
              className="chart-axis"
              x={x(i)}
              y={height - 6}
              textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}
            >
              {tm}
            </text>
          ) : null,
        )}
        {series.map((s) => (
          <path
            key={s.id}
            d={path(s.values)}
            fill="none"
            stroke={s.color}
            strokeWidth={s.dashed ? 1.5 : 2}
            strokeDasharray={s.dashed ? '5 4' : undefined}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
        {hover !== null && (
          <g>
            <line
              className="chart-cross"
              x1={x(hover)}
              x2={x(hover)}
              y1={PAD.top}
              y2={PAD.top + innerH}
            />
            {series
              .filter((s) => !s.dashed)
              .map((s) => (
                <circle
                  key={s.id}
                  cx={x(hover)}
                  cy={y(s.values[hover] ?? 0)}
                  r={4}
                  fill={s.color}
                  className="chart-dot"
                />
              ))}
          </g>
        )}
      </svg>
      {hover !== null && (
        <div
          className="chart-tooltip"
          style={{
            left: Math.min(width - 170, Math.max(0, x(hover) + 10)),
          }}
        >
          <strong>{times[hover]}</strong>
          {series.map((s) => (
            <span key={s.id}>
              <i style={{ background: s.color }} className={s.dashed ? 'dashed' : undefined} />
              {s.label}: {format(s.values[hover] ?? 0)}
            </span>
          ))}
          {bandLabel && bands.some((b) => hover >= b.from && hover <= b.to) && (
            <span className="chart-warning">{bandLabel}</span>
          )}
        </div>
      )}
      <ul className="chart-legend">
        {series.map((s) => (
          <li key={s.id}>
            <i style={{ background: s.color }} className={s.dashed ? 'dashed' : undefined} />
            {s.label}
          </li>
        ))}
        {bandLabel && bands.length > 0 && (
          <li>
            <i className="band" />
            {bandLabel}
          </li>
        )}
      </ul>
    </div>
  );
}
