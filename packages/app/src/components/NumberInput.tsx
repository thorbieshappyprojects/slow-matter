import { useState, type InputHTMLAttributes } from 'react';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  value: number;
  onValue: (value: number) => void;
  min?: number;
  max?: number;
  /** The value an emptied field stands for. Defaults to `min`. */
  empty?: number;
};

/**
 * A whole-number field that may be emptied while typing. The field shows what was typed (or
 * nothing) until it loses focus; the value it reports is always a clamped whole number.
 */
export function NumberInput({ value, onValue, min = 0, max, empty, ...rest }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const clamp = (n: number) => Math.min(max ?? Infinity, Math.max(min, n));
  return (
    <input
      {...rest}
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      value={editing ?? String(value)}
      onChange={(e) => {
        const raw = e.target.value.trim();
        if (raw === '') {
          setEditing('');
          onValue(empty ?? min);
          return;
        }
        const parsed = Math.floor(Number(raw));
        const n = clamp(Number.isFinite(parsed) ? parsed : (empty ?? min));
        setEditing(String(n));
        onValue(n);
      }}
      onBlur={(e) => {
        setEditing(null);
        rest.onBlur?.(e);
      }}
    />
  );
}
