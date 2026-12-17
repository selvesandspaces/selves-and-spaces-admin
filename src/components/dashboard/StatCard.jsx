// No 'use client': server dashboards pass the icon component, which can't cross a client boundary.
import { TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function StatCard({ title, value, delta, icon: Icon, accentColor = 'text-plum' }) {
  return (
    <div className="bg-white rounded-xl p-5 border border-lilac/50 shadow-sm flex flex-col gap-3 transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(59,31,79,0.10)]">
      <div className="flex items-start justify-between">
        <p className="text-xs font-semibold text-plum-muted uppercase tracking-wider">{title}</p>
        <div className={cn('p-2 rounded-lg bg-lilac-soft/50', accentColor)}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div>
        <p className={cn('text-3xl font-serif font-semibold', accentColor)}>{value}</p>
        {delta && (
          <p
            suppressHydrationWarning // labels like "placed 2h ago" depend on the current time
            className={cn(
              'flex items-center gap-1 text-xs mt-1',
              delta.positive ? 'text-success-ink' : 'text-red-700'
            )}
          >
            {delta.positive ? (
              <TrendingUp className="w-3 h-3" />
            ) : (
              <TrendingDown className="w-3 h-3" />
            )}
            {delta.label}
          </p>
        )}
      </div>
    </div>
  );
}
