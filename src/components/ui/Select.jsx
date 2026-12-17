'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

// A themed dropdown in place of the browser's <select> popup (which can't be styled). Follows the ARIA
// "select-only combobox" pattern: the trigger keeps focus, arrow keys move the highlight, Enter/Space pick,
// Esc closes, typing jumps to a match. Same props as the <select> it replaces: value + onChange(e) where
// e.target.value is the choice, or defaultValue + name for a plain form (a hidden input carries the value).
// options: [{ value, label, disabled? }]. `placeholder` shows when the value is '' (an option for '' is
// listed first when `placeholder` is given, like an empty <option>).
export default function Select({
  id,
  name,
  value,
  defaultValue = '',
  onChange,
  options,
  placeholder,
  disabled = false,
  required = false,
  className,
  ...aria
}) {
  const listId = useId();
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const typed = useRef({ text: '', timer: null });
  const [inner, setInner] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [pos, setPos] = useState(null);

  const current = value !== undefined ? value : inner;
  const items = placeholder !== undefined ? [{ value: '', label: placeholder }, ...options] : options;
  const selectedIndex = items.findIndex((o) => String(o.value) === String(current));
  const selected = items[selectedIndex];

  // Place the popup under the trigger (or above when there's no room), sized to the trigger.
  const measure = useCallback(() => {
    const r = rootRef.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom - 8;
    const above = r.top - 8;
    const flip = below < 200 && above > below;
    setPos(
      flip
        ? { bottom: window.innerHeight - r.top + 4, left: r.left, width: r.width, maxHeight: Math.min(260, above) }
        : { top: r.bottom + 4, left: r.left, width: r.width, maxHeight: Math.min(260, below) }
    );
  }, []);

  const firstEnabled = (from, step) => {
    for (let i = from; i >= 0 && i < items.length; i += step) if (!items[i].disabled) return i;
    return -1;
  };

  const show = () => {
    if (disabled) return;
    measure();
    setActive(selectedIndex >= 0 && !items[selectedIndex].disabled ? selectedIndex : firstEnabled(0, 1));
    setOpen(true);
  };
  const hide = () => setOpen(false);

  const choose = (i) => {
    const o = items[i];
    if (!o || o.disabled) return;
    if (value === undefined) setInner(String(o.value));
    onChange?.({ target: { value: String(o.value), name } });
    hide();
  };

  const move = (step) => {
    const next = firstEnabled(active + step, step);
    if (next >= 0) setActive(next);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Tab') return hide();
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        show();
      }
      return undefined;
    }
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); return move(1);
      case 'ArrowUp': e.preventDefault(); return move(-1);
      case 'Home': e.preventDefault(); return setActive(firstEnabled(0, 1));
      case 'End': e.preventDefault(); return setActive(firstEnabled(items.length - 1, -1));
      case 'Enter':
      case ' ': e.preventDefault(); return choose(active);
      case 'Escape':
        // Close only the list, not a dialog around it.
        e.preventDefault();
        e.stopPropagation();
        return hide();
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
          const t = typed.current;
          clearTimeout(t.timer);
          t.text += e.key.toLowerCase();
          t.timer = setTimeout(() => { t.text = ''; }, 500);
          const hit = items.findIndex((o) => !o.disabled && String(o.label).toLowerCase().startsWith(t.text));
          if (hit >= 0) setActive(hit);
        }
        return undefined;
    }
  };

  // While open: close on an outside press, keep the popup attached on resize/scroll.
  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', outside);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      document.removeEventListener('mousedown', outside);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [open, measure]);

  // Keep the highlighted option visible when arrowing through a long list.
  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        id={id}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        aria-required={required || undefined}
        disabled={disabled}
        onClick={() => (open ? hide() : show())}
        onKeyDown={onKeyDown}
        className={cn(
          'flex items-center justify-between gap-2 text-left cursor-pointer hover:border-plum-muted disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-mist',
          className
        )}
        {...aria}
      >
        <span className={cn('truncate', !selected || selected.value === '' ? 'text-muted' : '')}>
          {selected ? selected.label : placeholder ?? ''}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn('h-4 w-4 flex-shrink-0 text-plum-muted transition-transform motion-reduce:transition-none', open && 'rotate-180')}
        />
      </button>
      {name && <input type="hidden" name={name} value={current} />}

      {open && pos && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={aria['aria-label']}
          // Keep focus on the trigger while the pointer works the list.
          onMouseDown={(e) => e.preventDefault()}
          style={{ position: 'fixed', top: pos.top, bottom: pos.bottom, left: pos.left, width: pos.width, maxHeight: pos.maxHeight }}
          className="z-50 overflow-auto rounded-lg border border-lilac/40 bg-white py-1 shadow-lg"
        >
          {items.map((o, i) => (
            <li
              key={`${o.value}-${i}`}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === selectedIndex}
              aria-disabled={o.disabled || undefined}
              onMouseEnter={() => !o.disabled && setActive(i)}
              onClick={() => choose(i)}
              className={cn(
                'flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm text-ink',
                i === active && 'bg-lilac-soft/60',
                i === selectedIndex && 'font-medium text-plum',
                o.disabled && 'cursor-not-allowed opacity-50'
              )}
            >
              <span className="truncate">{o.label}</span>
              {i === selectedIndex && <Check aria-hidden="true" className="h-4 w-4 flex-shrink-0 text-plum" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
