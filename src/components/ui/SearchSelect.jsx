'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Wrapper, aria, controlClass } from '@/components/ui/Field';
import { cn } from '@/lib/utils';

// One field that is both a search box and a dropdown. Type to filter, arrows + Enter or click to pick.
// options: [{ value, label, hint? }]; the search matches label and hint (e.g. name and email).
export default function SearchSelectField({ label, id, value, onChange, options, placeholder = 'Search…', error, hint }) {
  const listId = useId();
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const selected = options.find((o) => o.value === value);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q) || (o.hint ?? '').toLowerCase().includes(q)) : options;
  }, [options, query]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!ref.current?.contains(e.target)) { setOpen(false); setQuery(''); } };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  function choose(o) {
    if (!o) return;
    onChange(o.value);
    setOpen(false);
    setQuery('');
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, shown.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter' && open) { e.preventDefault(); choose(shown[active]); }
    else if (e.key === 'Escape' && open) { e.preventDefault(); setOpen(false); setQuery(''); }
  }

  return (
    <Wrapper label={label} id={id} error={error} hint={hint}>
      <div ref={ref} className="relative">
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          {...aria(id, error, hint)}
          className={cn(controlClass(error), 'pr-10')}
          placeholder={selected ? selected.label : placeholder}
          value={open ? query : selected?.label ?? ''}
          onFocus={() => { setOpen(true); setActive(0); }}
          onClick={() => setOpen(true)}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(0); }}
          onKeyDown={onKeyDown}
        />
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-plum-muted" aria-hidden="true" />
        {open && (
          <ul id={listId} role="listbox"
            className="absolute left-0 right-0 z-30 mt-1 max-h-60 overflow-auto rounded-lg border border-plum-muted/70 bg-white shadow-lg py-1">
            {shown.length === 0 ? (
              <li className="px-3 py-2 text-sm text-plum-muted">No matches.</li>
            ) : shown.map((o, i) => (
              <li key={o.value} role="option" aria-selected={o.value === value}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(o)}
                onMouseEnter={() => setActive(i)}
                className={cn('px-3 py-2 text-sm cursor-pointer', i === active ? 'bg-lilac-soft/60' : '', o.value === value && 'font-medium text-plum')}>
                <span className="block text-ink">{o.label}</span>
                {o.hint && <span className="block text-xs text-plum-muted">{o.hint}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Wrapper>
  );
}
