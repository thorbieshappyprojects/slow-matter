import { useState } from 'react';
import { t } from '../i18n';

const key = 'slow-matter.compactView';

/** One display preference for the three catalogues on this device. */
export function useCompactView() {
  const [compact, setCompact] = useState(() => {
    try {
      return localStorage.getItem(key) === '1';
    } catch {
      return false;
    }
  });
  const label = t(compact ? 'catalogue.expand' : 'catalogue.collapse');
  const toggle = (
    <button
      className="quiet compact-toggle"
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        setCompact(!compact);
        try {
          localStorage.setItem(key, compact ? '0' : '1');
        } catch {
          // Private storage may be unavailable. The open screen still responds.
        }
      }}
    >
      <svg
        aria-hidden="true"
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 10h18M3 14h18" />
        <path d={compact ? 'M8 6l4-4 4 4M8 18l4 4 4-4' : 'M8 2l4 4 4-4M8 22l4-4 4 4'} />
      </svg>
    </button>
  );
  return { compact, toggle };
}
