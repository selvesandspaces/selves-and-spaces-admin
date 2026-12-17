'use client';

import Link from 'next/link';
import Badge from '@/components/ui/Badge';
import { cn, formatTime, todayIst } from '@/lib/utils';
import { INACTIVE, TYPE_LABELS, TYPE_STYLES, appointmentHref, appointmentLabel, blockLabel, blocksByDay, dayLabel, groupByDay, layoutDay } from './calUtils';

const HOUR_H = 56;

// Hours x days. Empty cells open the "new appointment" dialog; blocks open the appointment.
export default function WeekGrid({ days, appointments, blocks = [], from, onCreate, therapistNames }) {
  const today = todayIst();
  const byDay = groupByDay(appointments);
  const blockDay = blocksByDay(blocks, days);
  let first = 7;
  let last = 21;
  for (const a of appointments) {
    first = Math.min(first, Math.floor(layoutDay([a])[0].start / 60));
    last = Math.max(last, Math.ceil(layoutDay([a])[0].end / 60));
  }
  const hours = Array.from({ length: last - first }, (_, i) => first + i);

  return (
    <div className="overflow-x-auto rounded-xl border border-lilac/40 bg-white">
      <div className="min-w-[760px]">
        <div className="flex border-b border-lilac/40 sticky top-0 bg-white z-10">
          <div className="w-14 flex-shrink-0" />
          {days.map((d) => (
            <div
              key={d}
              className={cn(
                'flex-1 py-2 text-center text-xs font-semibold border-l border-lilac/30',
                d === today ? 'text-plum bg-brand/15' : 'text-ink/70'
              )}
            >
              {dayLabel(d)}
            </div>
          ))}
        </div>
        <div className="flex">
          <div className="w-14 flex-shrink-0">
            {hours.map((h) => (
              <div key={h} style={{ height: HOUR_H }} className="pr-2 text-right text-xs text-plum-muted -mt-0">
                {String(h).padStart(2, '0')}:00
              </div>
            ))}
          </div>
          {days.map((d) => (
            <div key={d} className={cn('flex-1 relative border-l border-lilac/30', d === today && 'bg-brand/5')}>
              {hours.map((h) => (
                <button
                  key={h}
                  type="button"
                  aria-label={`New appointment on ${dayLabel(d)} at ${String(h).padStart(2, '0')}:00`}
                  onClick={() => onCreate(d, `${String(h).padStart(2, '0')}:00`)}
                  style={{ height: HOUR_H }}
                  className="block w-full border-t border-lilac/20 hover:bg-brand/10 transition-colors"
                />
              ))}
              {(blockDay[d] ?? []).map((b) => {
                const top = Math.max(0, ((b.start - first * 60) / 60) * HOUR_H);
                const bottom = Math.min(hours.length * HOUR_H, ((b.end - first * 60) / 60) * HOUR_H);
                if (bottom <= top) return null;
                return (
                  <div
                    key={`${b.id}-${d}`}
                    title={`Blocked · ${blockLabel(b)}`}
                    style={{ top, height: bottom - top }}
                    className="absolute inset-x-0 pointer-events-none px-1.5 py-1 overflow-hidden text-xs leading-tight text-plum-muted border-y border-plum-muted/20 bg-[repeating-linear-gradient(135deg,rgba(107,84,128,0.14)_0,rgba(107,84,128,0.14)_6px,rgba(107,84,128,0.05)_6px,rgba(107,84,128,0.05)_12px)]"
                  >
                    <span className="block truncate font-semibold">Blocked</span>
                    <span className="block truncate">{blockLabel(b)}</span>
                  </div>
                );
              })}
              {layoutDay(byDay[d] ?? []).map((a) => (
                <Link
                  key={a.id}
                  href={appointmentHref(a.id, from)}
                  aria-label={appointmentLabel(a, therapistNames?.[a.therapistId])}
                  style={{
                    top: ((a.start - first * 60) / 60) * HOUR_H,
                    height: Math.max(((a.end - a.start) / 60) * HOUR_H - 2, 22),
                    left: `${(a.col / a.cols) * 100}%`,
                    width: `${100 / a.cols}%`,
                  }}
                  className={cn(
                    'absolute block focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:z-10 px-1.5 py-1 text-left text-xs leading-tight rounded-md border overflow-hidden shadow-sm hover:shadow-md transition-shadow',
                    TYPE_STYLES[a.type] ?? TYPE_STYLES.therapy,
                    INACTIVE.includes(a.status) && 'opacity-75'
                  )}
                >
                  <span className="flex items-baseline gap-1">
                    <span className={cn('min-w-0 truncate font-semibold', INACTIVE.includes(a.status) && 'line-through')}>
                      {a.contactName}
                    </span>
                    {INACTIVE.includes(a.status) && (
                      <span className="flex-shrink-0 text-xs font-semibold uppercase">{a.status === 'no_show' ? 'No show' : 'Cxl'}</span>
                    )}
                  </span>
                  <span className="block truncate">
                    {formatTime(a.startAt)} · {TYPE_LABELS[a.type] ?? a.type}
                  </span>
                  {a.end - a.start >= 60 && <Badge status={a.status} className="mt-0.5 !text-xs !py-0" />}
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
