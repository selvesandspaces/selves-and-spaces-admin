import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

// The case's whole path (see journeyOf): done steps tick, the current one is ringed with its detail, the rest are dashed.
export default function StageTracker({ nodes, className }) {
  return (
    <ol className={cn('flex items-start overflow-x-auto pb-1', className)} aria-label="Case progress">
      {nodes.map((n, i) => (
        <li key={n.key} aria-current={n.state === 'current' ? 'step' : undefined} className="flex items-start flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <span className={cn(
              'inline-flex h-7 w-7 items-center justify-center rounded-full border-2 flex-shrink-0',
              n.state === 'done' && 'bg-success border-success text-white',
              n.state === 'current' && 'bg-white border-brand text-plum',
              n.state === 'upcoming' && 'bg-white border-dashed border-lilac text-transparent'
            )}>
              {n.state === 'done' && <Check className="w-4 h-4" aria-hidden="true" />}
              {n.state === 'current' && <span className="h-2.5 w-2.5 rounded-full bg-brand" aria-hidden="true" />}
            </span>
            <div className="leading-tight">
              <p className={cn('text-sm whitespace-nowrap', n.state === 'upcoming' ? 'text-plum-muted' : 'text-ink font-medium')}>
                {n.label}{n.state === 'done' && <span className="sr-only"> (done)</span>}
              </p>
              {n.note && <p className="text-xs text-plum-muted whitespace-nowrap">{n.note}</p>}
            </div>
          </div>
          {i < nodes.length - 1 && (
            <span className={cn('mt-3.5 mx-3 h-0.5 w-8 flex-shrink-0 rounded', n.state === 'done' ? 'bg-success' : 'bg-lilac/60')} aria-hidden="true" />
          )}
        </li>
      ))}
    </ol>
  );
}
