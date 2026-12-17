'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

// Date keys are local 'YYYY-MM-DD' strings. Shared with DataTable's range filter.
const pad = (n) => String(n).padStart(2, '0');
export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromKey = (k) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(k ?? '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
};
// [start of the first day, end of the last day] in ms; either side may be null (open).
export function rangeBounds(from, to) {
  const f = fromKey(from);
  const t = fromKey(to);
  return [f ? f.getTime() : null, t ? new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1).getTime() - 1 : null];
}

const day = (offset) => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset);
};
const monthsAgo = (n) => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() - n, d.getDate());
};
export const PRESETS = [
  { id: 'today', label: 'Today', range: () => [toKey(day(0)), toKey(day(0))] },
  { id: 'yesterday', label: 'Yesterday', range: () => [toKey(day(-1)), toKey(day(-1))] },
  { id: 'week', label: 'Past week', range: () => [toKey(day(-7)), toKey(day(0))] },
  { id: 'month', label: 'Past month', range: () => [toKey(monthsAgo(1)), toKey(day(0))] },
  { id: '3months', label: 'Past 3 months', range: () => [toKey(monthsAgo(3)), toKey(day(0))] },
  { id: 'nextweek', label: 'Next week', range: () => [toKey(day(0)), toKey(day(7))] },
  { id: 'nextmonth', label: 'Next month', range: () => [toKey(day(0)), toKey(monthsAgo(-1))] },
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTH_FMT = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' });

// A small month calendar for picking a range: click a start day, then an end day.
// `single`: one click picks a day (onChange(day, day)). `min`: earlier days are disabled.
export default function DateRangePicker({ from, to, onChange, single = false, min }) {
  const start = fromKey(from);
  const [view, setView] = useState(() => {
    const d = start ?? new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [hover, setHover] = useState(null);
  // `picking` = a start day was chosen and we're waiting for the end day.
  const [picking, setPicking] = useState(false);

  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const count = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells = [...Array(first.getDay()).fill(null), ...Array.from({ length: count }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i + 1))];

  const todayKey = toKey(new Date());
  const lo = from;
  const hi = !single && picking && hover && hover >= from ? hover : to;

  function pick(k) {
    if (single) {
      onChange(k, k);
    } else if (!picking) {
      onChange(k, '');
      setPicking(true);
    } else if (k < from) {
      onChange(k, '');
    } else {
      onChange(from, k);
      setPicking(false);
    }
  }

  const nav = 'p-1.5 rounded-lg text-ink/60 hover:text-ink hover:bg-lilac-soft/60 transition-colors cursor-pointer';
  return (
    <div className="select-none">
      <div className="flex items-center justify-between mb-2">
        <button type="button" aria-label="Previous month" className={nav} onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}>
          <ChevronLeft className="w-4 h-4" />
        </button>
        <p className="text-sm font-semibold text-ink" aria-live="polite">{MONTH_FMT.format(view)}</p>
        <button type="button" aria-label="Next month" className={nav} onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      <div className="grid grid-cols-7 text-center text-xs font-medium text-plum-muted mb-1">
        {WEEKDAYS.map((w) => <span key={w}>{w}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-y-0.5" onMouseLeave={() => setHover(null)}>
        {cells.map((d, i) => {
          if (!d) return <span key={`b${i}`} />;
          const k = toKey(d);
          const isEdge = k === lo || k === hi;
          const disabled = !!min && k < min;
          const inRange = !single && lo && hi && k > lo && k < hi;
          return (
            <button
              key={k}
              type="button"
              disabled={disabled}
              onClick={() => pick(k)}
              onMouseEnter={() => setHover(k)}
              aria-label={d.toDateString()}
              aria-pressed={isEdge}
              className={cn(
                'h-8 text-sm transition-colors motion-reduce:transition-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60',
                disabled ? 'text-ink/25 cursor-not-allowed rounded-lg' : isEdge ? 'bg-brand text-mist font-medium rounded-lg' : inRange ? 'bg-brand/20 text-plum' : 'text-ink hover:bg-lilac-soft/60 rounded-lg',
                k === todayKey && !isEdge && 'font-semibold underline underline-offset-2'
              )}
            >
              {d.getDate()}
            </button>
          );
        })}
      </div>
      {!single && <p className="mt-2 text-xs text-plum-muted min-h-4">
        {picking ? 'Now pick the end date.' : from && to ? `${from} to ${to}` : 'Pick a start date, then an end date.'}
      </p>}
    </div>
  );
}
