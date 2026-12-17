'use client';

import Link from 'next/link';
import { CalendarX } from 'lucide-react';
import Badge from '@/components/ui/Badge';
import { cn, formatTime } from '@/lib/utils';
import { INACTIVE, TYPE_LABELS, TYPE_STYLES, appointmentHref, appointmentLabel, blockLabel, blocksByDay } from './calUtils';

export default function DayList({ appointments, blocks = [], date, therapistNames, from }) {
  const blocked = (date ? blocksByDay(blocks, [date])[date] : null) ?? [];
  if (appointments.length === 0 && blocked.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-16 text-muted rounded-xl border border-dashed border-lilac/50 bg-white/60">
        <CalendarX className="w-10 h-10" />
        <p className="text-sm">No appointments on this day</p>
      </div>
    );
  }
  const sorted = [...appointments].sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
  return (
    <ul className="space-y-2">
      {blocked.map((b) => (
        <li key={`blk-${b.id}`} className="flex items-center gap-4 rounded-xl border border-dashed border-plum-muted/30 bg-lilac/15 px-4 py-3">
          <div className="w-24 flex-shrink-0 text-sm font-semibold text-ink">
            {formatTime(b.startAt)}
            <span className="block text-xs font-normal text-muted">to {formatTime(b.endAt)}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-ink truncate">Blocked · {b.mine ? 'You' : b.ownerName}</p>
            {b.reason && <p className="text-xs text-muted truncate">{b.reason}</p>}
          </div>
        </li>
      ))}
      {sorted.map((a) => (
        <li key={a.id}>
          <Link
            href={appointmentHref(a.id, from)}
            aria-label={appointmentLabel(a, therapistNames?.[a.therapistId])}
            className={cn(
              'w-full flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand gap-4 text-left rounded-xl border bg-white px-4 py-3 hover:shadow-md transition-shadow',
              INACTIVE.includes(a.status) ? 'border-lilac/30 opacity-60' : 'border-lilac/50'
            )}
          >
            <div className="w-24 flex-shrink-0 text-sm font-semibold text-ink">
              {formatTime(a.startAt)}
              <span className="block text-xs font-normal text-muted">to {formatTime(a.endAt)}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className={cn('text-sm font-medium text-ink truncate', INACTIVE.includes(a.status) && 'line-through')}>
                {a.contactName}
              </p>
              <p className="text-xs text-muted truncate">
                {therapistNames?.[a.therapistId] ? `${therapistNames[a.therapistId]} · ` : ''}
                <span className={cn('inline-block px-1.5 rounded border', TYPE_STYLES[a.type])}>
                  {TYPE_LABELS[a.type] ?? a.type}
                </span>
              </p>
            </div>
            <Badge status={a.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
