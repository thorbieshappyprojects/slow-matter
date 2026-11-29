import { useState } from 'react';
import type { Report } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatAmounts, formatClock, formatUnits } from '../format';
import { t } from '../i18n';
import { reportText } from './reportText';

function BattleDetail({ report }: { report: Extract<Report, { kind: 'battle' }> }) {
  const side = (label: string, s: typeof report.attacker) => (
    <div className="battle-side">
      <h4>
        {label}: {t(s.owner === 'player' ? 'battle.player' : 'battle.pirates')}
      </h4>
      <p>
        {t('battle.start')}: {formatUnits(s.start)}
      </p>
      <p>
        {t('battle.lost')}: {formatUnits(s.lost)}
      </p>
    </div>
  );
  return (
    <div className="report-detail">
      {side(t('battle.attacker'), report.attacker)}
      {side(t('battle.defender'), report.defender)}
      {Object.keys(report.rebuilt).length > 0 && (
        <p>{t('battle.rebuilt', { list: formatUnits(report.rebuilt) })}</p>
      )}
    </div>
  );
}

function ProbeDetail({ report }: { report: Extract<Report, { kind: 'probeReport' }> }) {
  const { intel } = report;
  return (
    <div className="report-detail">
      <p>
        {t('intel.stock')}: {intel.stock ? formatAmounts(intel.stock) : t('intel.hidden')}
      </p>
      <p>
        {t('intel.ships')}: {intel.ships ? formatUnits(intel.ships) : t('intel.hidden')}
      </p>
      <p>
        {t('intel.defences')}: {intel.defences ? formatUnits(intel.defences) : t('intel.hidden')}
      </p>
      {intel.research !== null && <p>{t('intel.research', { level: intel.research })}</p>}
    </div>
  );
}

export function ReportList({ reports }: { reports: readonly Report[] }) {
  const { state } = useGame();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ol className="reports">
      {reports.map((r) => {
        const expandable = r.kind === 'battle' || r.kind === 'probeReport';
        const hostile =
          r.kind === 'raidWarning' || (r.kind === 'battle' && r.attacker.owner === 'pirates');
        return (
          <li key={r.id} className={hostile ? 'hostile-report' : undefined}>
            <time>{formatClock(r.time)}</time>
            <div className="report-body">
              {expandable ? (
                <button
                  type="button"
                  className="report-toggle"
                  aria-expanded={open === r.id}
                  onClick={() => {
                    setOpen(open === r.id ? null : r.id);
                  }}
                >
                  {reportText(r, state)}
                </button>
              ) : (
                <span>{reportText(r, state)}</span>
              )}
              {open === r.id && r.kind === 'battle' && <BattleDetail report={r} />}
              {open === r.id && r.kind === 'probeReport' && <ProbeDetail report={r} />}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
