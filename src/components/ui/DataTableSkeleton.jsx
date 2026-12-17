// Loading placeholder for DataTable pages (no hooks, server-compatible).
export default function DataTableSkeleton({ columns = 5, rows = 8, selectable = true }) {
  return (
    <div role="status" aria-label="Loading table" className="animate-pulse motion-reduce:animate-none">
      <div className="flex gap-3 mb-4">
        <div className="h-9 flex-1 max-w-sm rounded-lg bg-lilac/40" />
        <div className="h-9 w-24 rounded-lg bg-lilac/40" />
      </div>
      <div className="bg-white rounded-2xl border border-lilac/50 overflow-hidden">
        <div className="flex gap-4 px-4 py-3 border-b border-lilac/50 bg-mist/50">
          {selectable && <div className="h-4 w-4 flex-shrink-0 rounded bg-lilac/40" />}
          {Array.from({ length: columns }).map((_, i) => (
            <div key={i} className="h-3 flex-1 rounded bg-lilac/40" />
          ))}
        </div>
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="flex items-center gap-4 px-4 py-4 border-b border-lilac/30 last:border-0">
            {selectable && <div className="h-4 w-4 flex-shrink-0 rounded bg-lilac/30" />}
            {Array.from({ length: columns }).map((_, i) => (
              <div key={i} className={`h-3 flex-1 rounded bg-lilac/30 ${i === 0 ? 'h-8' : ''}`} />
            ))}
          </div>
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
