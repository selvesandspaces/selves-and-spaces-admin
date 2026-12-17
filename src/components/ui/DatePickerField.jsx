'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarDays, X } from 'lucide-react';
import DateRangePicker, { fromKey, toKey } from '@/components/ui/DateRangePicker';
import { Wrapper, controlClass } from '@/components/ui/Field';
import { cn, formatDate } from '@/lib/utils';

// A themed single-date field in place of <input type="date">. value / onChange use 'YYYY-MM-DD'.
// `disablePast` greys out days before today; `minDate` ('YYYY-MM-DD') greys out everything before it.
export default function DatePickerField({ label, id, value, onChange, error, hint, disablePast = false, minDate, placeholder = 'Select a date', disabled = false }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const [pos, setPos] = useState(null);

  // Fixed to the viewport so no scroll container or card clips it; flips above when there's no room below.
  const measure = useCallback(() => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom - 8;
    const above = r.top - 8;
    const flip = below < 360 && above > below;
    const width = Math.min(288, window.innerWidth - 16);
    const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8));
    setPos(flip
      ? { bottom: window.innerHeight - r.top + 4, left, width, maxHeight: above }
      : { top: r.bottom + 4, left, width, maxHeight: below });
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, measure]);

  const date = fromKey(value);
  return (
    <Wrapper label={label} id={id} error={error} hint={hint}>
      <div ref={ref} className="relative">
        <button
          type="button"
          id={id}
          aria-haspopup="dialog"
          aria-expanded={open}
          disabled={disabled}
          onClick={() => { if (!open) measure(); setOpen((o) => !o); }}
          className={cn(controlClass(error), 'flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed')}
        >
          <span className={date ? 'text-ink' : 'text-plum-muted'}>{date ? formatDate(date.toISOString()) : placeholder}</span>
          <CalendarDays className="w-4 h-4 text-plum-muted flex-shrink-0" aria-hidden="true" />
        </button>
        {open && pos && (
          <div role="dialog" aria-label={label}
            style={{ position: 'fixed', top: pos.top, bottom: pos.bottom, left: pos.left, width: pos.width, maxHeight: pos.maxHeight }}
            className="z-50 overflow-y-auto rounded-xl border border-plum-muted/70 bg-white shadow-lg p-4 space-y-2">
            <DateRangePicker single from={value} to={value} min={minDate ?? (disablePast ? toKey(new Date()) : undefined)}
              onChange={(from) => { onChange(from); setOpen(false); }} />
            {value && (
              <button type="button" onClick={() => { onChange(''); setOpen(false); }}
                className="inline-flex items-center gap-1 text-sm font-medium text-plum hover:text-brand cursor-pointer">
                <X className="w-3.5 h-3.5" aria-hidden="true" /> Clear date
              </button>
            )}
          </div>
        )}
      </div>
    </Wrapper>
  );
}
