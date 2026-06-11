import { useEffect, useRef, useState } from 'react';

export interface ColorOption {
  value: string;
  label: string;
  color?: string;
}

/**
 * A select that actually shows each option's color — native <option>s can't.
 * Used for owners (member colors) and clients (client colors).
 */
export default function ColorSelect({
  value,
  options,
  onChange,
  compact = false,
  ariaLabel,
}: {
  value: string;
  options: ColorOption[];
  onChange: (v: string) => void;
  compact?: boolean;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const sel = options.find((o) => o.value === value);

  return (
    <div className={`cselect ${compact ? 'cselect-compact' : ''}`} ref={ref}>
      <button
        type="button"
        className="cselect-btn"
        style={sel?.color ? { borderColor: sel.color } : undefined}
        onClick={() => setOpen(!open)}
        aria-label={ariaLabel}
        aria-expanded={open}
      >
        {sel?.color && <span className="dot" style={{ background: sel.color }} />}
        <span className="cselect-label">{sel?.label ?? '—'}</span>
        <span className="cselect-caret">▾</span>
      </button>
      {open && (
        <div className="cselect-pop" role="listbox">
          {options.map((o) => (
            <button
              type="button"
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              className={`cselect-opt ${o.value === value ? 'cselect-sel' : ''}`}
              onClick={() => {
                setOpen(false);
                onChange(o.value);
              }}
            >
              {o.color ? <span className="dot" style={{ background: o.color }} /> : <span className="dot dot-empty" />}
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
