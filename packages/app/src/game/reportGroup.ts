import type { Report } from '@slow-matter/core';

/** Saves keep a single event log. Only letters and reports belong in the Inbox. */
export function reportGroup(r: Report): 'history' | 'letters' | 'reports' {
  switch (r.kind) {
    case 'buildComplete':
    case 'researchComplete':
    case 'unitsBuilt':
      return 'history';
    case 'letter':
      return 'letters';
    default:
      return 'reports';
  }
}
