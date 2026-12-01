import { formatNumber } from '../format';
import { t } from '../i18n';
import { Icon } from './Icon';

export interface ThreatBar {
  /** One sentence: "Defence at 17% of what deters a raid." */
  label: string;
  /** Share of the line, in percent. The mark sits at 100. */
  percent: number;
  /** Whether being over the line is the good side (defence) or the bad side (stock). */
  goodAbove: boolean;
}

export interface ThreatRow {
  label: string;
  value: number;
}

/**
 * One state, two bars, one sentence (USABILITY_PLAN.md 1.1). Percentages lead; the exact figures,
 * which are value and not a currency the player holds, sit in a detail row.
 */
export function ThreatPanel({
  title,
  state,
  warn,
  bars,
  wayOut,
  rows,
}: {
  title: string;
  state: string;
  warn: boolean;
  bars: ThreatBar[];
  wayOut: string | null;
  rows: ThreatRow[];
}) {
  return (
    <section className="threat-panel">
      <h2 className="section-title">{title}</h2>
      <p className={`threat-state ${warn ? 'warning' : ''}`}>
        <Icon name={warn ? 'ui/exposure' : 'ui/deterrence'} />
        {state}
      </p>
      {bars.map((b) => {
        // The track runs from 0 to twice the line, so the mark is in the middle.
        const width = Math.min(200, Math.max(0, b.percent)) / 2;
        const bad = b.goodAbove ? b.percent < 100 : b.percent >= 100;
        return (
          <div key={b.label} className="threat-bar">
            <span>{b.label}</span>
            <div className={`threat-track ${bad ? 'bad' : ''}`} aria-hidden>
              <div className="threat-fill" style={{ width: `${String(width)}%` }} />
              <div className="threat-mark" />
            </div>
          </div>
        );
      })}
      {wayOut && <p className="hint">{wayOut}</p>}
      <details className="threat-details">
        <summary>{t('threat.details')}</summary>
        <dl className="threat">
          {rows.map((r) => (
            <div key={r.label}>
              <dt>{r.label}</dt>
              <dd>{formatNumber(r.value)}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  );
}
