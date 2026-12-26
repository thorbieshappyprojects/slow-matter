import { useRef, useState, type PointerEvent } from 'react';
import { t } from '../i18n';

// Only the decision to start leaves this component. Never put ink in a save or score.
export function CharterSignature({ onSign }: { onSign: () => void }) {
  const [ink, setInk] = useState('');
  const [stroke, setStroke] = useState('');
  const pen = useRef<{ id: number; x: number; y: number; path: string } | null>(null);

  function draw(event: PointerEvent<SVGSVGElement>) {
    const active = pen.current;
    if (!active || active.id !== event.pointerId) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = Math.round(((event.clientX - box.left) * 320) / box.width);
    const y = Math.round(((event.clientY - box.top) * 112) / box.height);
    if (!active.path) {
      active.x = x;
      active.y = y;
      active.path = `M${String(x)} ${String(y)}`;
    } else if (active.x !== x || active.y !== y) {
      active.path += ` L${String(x)} ${String(y)}`;
      active.x = x;
      active.y = y;
      setStroke(active.path);
    }
  }

  function cancel() {
    pen.current = null;
    setStroke('');
  }

  return (
    <div className="charter-signature">
      <div className="signature-tools">
        <span>{t('newGame.signature')}</span>
        <button
          type="button"
          className="link"
          onClick={() => {
            cancel();
            setInk(ink ? '' : 'M132 28 L188 82 M188 28 L132 82');
          }}
        >
          {t(ink ? 'newGame.clear' : 'newGame.mark')}
        </button>
      </div>
      <svg
        viewBox="0 0 320 112"
        preserveAspectRatio="none"
        role="img"
        aria-label={t(ink ? 'newGame.signed' : 'newGame.draw')}
        onPointerDown={(event) => {
          if (pen.current || !event.isPrimary || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          pen.current = { id: event.pointerId, x: 0, y: 0, path: '' };
          draw(event);
        }}
        onPointerMove={draw}
        onPointerUp={(event) => {
          const active = pen.current;
          if (active?.id !== event.pointerId) return;
          draw(event);
          if (active.path.includes('L')) setInk(ink + active.path);
          cancel();
        }}
        onLostPointerCapture={(event) => {
          if (pen.current?.id === event.pointerId) cancel();
        }}
      >
        <line x1="16" y1="86" x2="304" y2="86" stroke="var(--line-strong)" />
        {!ink && !stroke && (
          <text x="160" y="58" textAnchor="middle" fill="var(--text-muted)">
            {t('newGame.draw')}
          </text>
        )}
        <path
          d={ink + stroke}
          fill="none"
          stroke="var(--sunlight)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <button type="button" className="primary" disabled={!ink || !!stroke} onClick={onSign}>
        {t('newGame.start')}
      </button>
    </div>
  );
}
