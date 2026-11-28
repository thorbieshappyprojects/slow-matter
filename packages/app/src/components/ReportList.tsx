import type { Report } from '@slow-matter/core';
import { formatClock } from '../format';
import { reportText } from './reportText';

export function ReportList({ reports }: { reports: readonly Report[] }) {
  return (
    <ol className="reports">
      {reports.map((r) => (
        <li key={r.id}>
          <time>{formatClock(r.time)}</time>
          <span>{reportText(r)}</span>
        </li>
      ))}
    </ol>
  );
}
