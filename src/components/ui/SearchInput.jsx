import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function SearchInput({ value, onChange, placeholder = 'Search…', className, 'aria-label': ariaLabel = 'Search' }) {
  return (
    <div className={cn('relative flex items-center', className)}>
      <Search className="absolute left-3 w-4 h-4 text-plum-muted pointer-events-none" aria-hidden="true" />
      <input
        type="text"
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(
          'w-full pl-9 pr-4 py-2 text-sm bg-white/70 border border-plum-muted/70 rounded-lg',
          'text-ink placeholder:text-plum-muted',
          'focus:outline-none focus:ring-2 focus:ring-brand/60 focus:border-brand',
          'transition-all duration-150'
        )}
      />
    </div>
  );
}
