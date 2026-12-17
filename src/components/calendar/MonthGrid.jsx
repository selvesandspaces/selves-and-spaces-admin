'use client';

import { cn, todayIst } from '@/lib/utils';
import { blocksByDay, dayLabel, groupByDay, weekdayShort } from './calUtils';

export default function MonthGrid({ days, month, appointments, blocks = [], onOpenDay }) {
  const today = todayIst();
  const byDay = groupByDay(appointments);
  const blockDay = blocksByDay(blocks, days);
  return (
    <div className="overflow-x-auto rounded-xl border border-lilac/40 bg-white">
      <div className="min-w-[560px]">
        <div className="grid grid-cols-7 border-b border-lilac/40">
          {days.slice(0, 7).map((d) => (
            <div key={d} className="py-2 text-center text-xs font-semibold text-ink/70">
              {weekdayShort(d)}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((d) => {
            const list = (byDay[d] ?? []).filter((a) => a.status !== 'cancelled');
            const blocked = blockDay[d]?.length ?? 0;
            const inMonth = d.slice(0, 7) === month;
            return (
              <button
                key={d}
                type="button"
                onClick={() => onOpenDay(d)}
                aria-label={`${dayLabel(d)}, ${list.length} ${list.length === 1 ? 'appointment' : 'appointments'}${blocked ? `, ${blocked} blocked` : ''}`}
                tabIndex={inMonth ? undefined : -1}
                aria-hidden={inMonth ? undefined : true}
                className={cn(
                  'h-24 p-2 text-left border-t border-l border-lilac/20 hover:bg-brand/10 transition-colors flex flex-col',
                  !inMonth && 'bg-lilac/10 text-muted'
                )}
              >
                <span
                  className={cn(
                    'inline-flex w-6 h-6 items-center justify-center rounded-full text-xs font-medium',
                    d === today ? 'bg-brand text-mist' : inMonth ? 'text-ink/80' : 'text-muted'
                  )}
                >
                  {Number(d.slice(8))}
                </span>
                {blocked > 0 && (
                  <span className="mt-auto inline-flex self-start rounded-full border border-dashed border-plum-muted/40 bg-lilac/20 px-2 py-0.5 text-xs font-medium text-plum-muted">
                    {blocked} blocked
                  </span>
                )}
                {list.length > 0 && (
                  <span className={cn(blocked ? 'mt-1' : 'mt-auto', 'inline-flex self-start rounded-full bg-brand/25 px-2 py-0.5 text-xs font-medium text-plum')}>
                    {list.length} {list.length === 1 ? 'appt' : 'appts'}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
