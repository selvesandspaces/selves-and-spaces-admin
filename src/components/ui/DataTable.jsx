'use client';

/**
 * DataTable: reference-style data table with search, filters, sorting, paging, selection and CSV export.
 * State (q, sort, dir, page, filter keys) lives in the URL so Back restores it. Renders its own <Suspense>
 * boundary (useSearchParams), so it can be dropped into any page.
 *
 * COLUMNS. Server pages must pass plain data, so describe columns by `type` (serializable):
 *   { key, label, type?: 'text'|'person'|'badge'|'date'|'datetime'|'money'|'chips', sortable?, align?, hideBelow?, className? }
 *   text (default)  row[key] shown as is
 *   person          row[key] = { name, email?, image? } (avatar + name + email); sorts by name
 *   badge           row[key] = status string, shown with <Badge>
 *   date / datetime row[key] = ISO string, formatted in IST; sorts by timestamp
 *   money           row[key] = number|string, formatted with formatCurrency; sorts by Number
 *   chips           row[key] = array of string | { label, status }
 * Function props (`render`, `sortValue`, `csvValue`, `match`, `searchKeys` functions, `getHref` function,
 * `summary`) can ONLY be used from a client wrapper component, never passed from a server component.
 * noExport: true leaves the column out of the CSV export (e.g. clinical-adjacent data).
 * Other column props: hideBelow 'sm'|'md'|'lg' (hidden under that breakpoint), align 'left'|'right'.
 * views: { key, options: [{value,label}] }: status buttons above the table; clicking one shows only rows whose
 *   row[key] equals it (with counts), 'All' clears. Uses the same URL state as a filter on that key.
 * dateFilter: { key, label? }: a funnel button with ready-made ranges (today, past week/month/3 months) and a custom range calendar that limits rows by row[key] (ISO).
 * getHref: function (row)=>string, or a template string such as '/leads/{id}'.
 * The FIRST column cell holds a real <Link>; the whole row is also clickable. Without getHref the rows are plain.
 */

import { Suspense, useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Download, Filter, ListFilter, X } from 'lucide-react';
import Badge from '@/components/ui/Badge';
import PersonCell from '@/components/ui/PersonCell';
import SearchInput from '@/components/ui/SearchInput';
import DateRangePicker, { PRESETS, rangeBounds } from '@/components/ui/DateRangePicker';
import DataTableSkeleton from '@/components/ui/DataTableSkeleton';
import { useTableState } from '@/hooks/useTableState';
import { toCsv, downloadCsv } from '@/lib/csv';
import { cn, formatCurrency, formatDate, formatDateTime } from '@/lib/utils';

const HIDE = { sm: 'hidden sm:table-cell', md: 'hidden md:table-cell', lg: 'hidden lg:table-cell' };

const chipLabel = (c) => (typeof c === 'string' ? c : c?.label ?? '');
const timeOf = (v) => {
  const t = v ? Date.parse(v) : NaN;
  return Number.isNaN(t) ? null : t;
};

// Turn a column description into getters: sort value, cell node, plain text (for search and CSV).
function resolveColumn(col) {
  const key = col.key;
  const raw = (row) => row[key];
  let sortValue = col.sortValue ?? raw;
  let render = col.render;
  let text = null;

  switch (col.type) {
    case 'person':
      sortValue = col.sortValue ?? ((r) => r[key]?.name ?? null);
      render ??= (r) => (r[key] ? <PersonCell name={r[key].name} email={r[key].email} image={r[key].image} /> : null);
      text = (r) => [r[key]?.name, r[key]?.email].filter(Boolean).join(' ');
      break;
    case 'badge':
      render ??= (r) => (r[key] ? <Badge status={r[key]} /> : null);
      break;
    case 'date':
    case 'datetime': {
      const fmt = col.type === 'date' ? formatDate : formatDateTime;
      sortValue = col.sortValue ?? ((r) => timeOf(r[key]));
      render ??= (r) => (timeOf(r[key]) === null ? '' : fmt(r[key]));
      text = (r) => (timeOf(r[key]) === null ? '' : fmt(r[key]));
      break;
    }
    case 'money': {
      const num = (r) => (r[key] === null || r[key] === undefined || r[key] === '' ? null : Number(r[key]));
      sortValue = col.sortValue ?? num;
      render ??= (r) => (num(r) === null || Number.isNaN(num(r)) ? '' : formatCurrency(num(r)));
      text = (r) => (r[key] === null || r[key] === undefined ? '' : String(r[key]));
      break;
    }
    case 'chips':
      sortValue = col.sortValue ?? ((r) => (r[key] ?? []).map(chipLabel).join(', '));
      render ??= (r) => (
        <span className="flex flex-wrap gap-1">
          {(r[key] ?? []).map((c, i) =>
            typeof c === 'string' ? (
              <span key={i} className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-lilac-soft border border-lilac text-plum-muted whitespace-nowrap">{c}</span>
            ) : (
              <Badge key={i} status={c.status ?? c.label} />
            )
          )}
        </span>
      );
      text = (r) => (r[key] ?? []).map(chipLabel).join('; ');
      break;
    default:
      render ??= (r) => r[key];
  }

  const plain = (r) => {
    if (text) return text(r);
    const v = sortValue(r);
    return v instanceof Date ? v.toISOString() : String(v ?? '');
  };
  return {
    key,
    label: col.label,
    sortable: !!col.sortable,
    align: col.align === 'right' ? 'right' : 'left',
    hideBelow: col.hideBelow,
    noExport: !!col.noExport,
    className: col.className,
    sortValue,
    render,
    plain,
    csvValue: col.csvValue ?? ((r) => {
      if (col.type === 'person') return r[key]?.name ?? '';
      if (col.type === 'chips') return text(r);
      if (col.type === 'badge') return r[key] ?? '';
      if (col.type === 'date' || col.type === 'datetime' || col.type === 'money') return r[key] ?? '';
      const v = sortValue(r);
      return v instanceof Date ? v.toISOString() : v;
    }),
  };
}

function norm(v) {
  if (v instanceof Date) return v.getTime();
  return v;
}
function compare(a, b) {
  a = norm(a);
  b = norm(b);
  const an = a === null || a === undefined || a === '';
  const bn = b === null || b === undefined || b === '';
  if (an || bn) return an === bn ? 0 : an ? 1 : -1; // empty values always last (handled in caller for dir)
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

function hrefFor(getHref, row) {
  if (!getHref) return null; // a table with no detail page: plain rows, no link
  if (typeof getHref === 'function') return getHref(row);
  // Any {field} in the template is filled from the row, e.g. '/clients/{contactId}/sessions/{id}'.
  return String(getHref).replace(/\{(\w+)\}/g, (_, k) => encodeURIComponent(row[k] ?? ''));
}

function FilterMenu({ filters, values, onChange, onClear }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const btnRef = useRef(null);
  const panelRef = useRef(null);
  const panelId = useId();
  const active = filters.filter((f) => values[f.key] !== 'all').length;

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    panelRef.current?.focus();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={wrapRef}>
      <button
        ref={btnRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border border-plum-muted/70 bg-white/70 text-ink hover:bg-lilac-soft/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 transition-colors motion-reduce:transition-none cursor-pointer"
      >
        <ListFilter className="w-4 h-4" aria-hidden="true" />
        Filter
        {active > 0 && (
          <span className="min-w-5 h-5 px-1.5 inline-flex items-center justify-center rounded-full bg-brand text-mist text-xs">
            <span className="sr-only">Active filters: </span>
            {active}
          </span>
        )}
      </button>
      {open && (
        <div
          id={panelId}
          ref={panelRef}
          tabIndex={-1}
          role="group"
          aria-label="Filters"
          onBlur={(e) => {
            // Tab-out: focus moved to something outside the panel (the toggle button handles its own click).
            const next = e.relatedTarget;
            if (next && !e.currentTarget.contains(next) && next !== btnRef.current) setOpen(false);
          }}
          className="focus:outline-none absolute left-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-plum-muted/70 bg-white shadow-lg p-4 space-y-4"
        >
          {filters.map((f) => {
            const options = f.options.some((o) => o.value === 'all') ? f.options : [{ value: 'all', label: 'All' }, ...f.options];
            return (
              <fieldset key={f.key}>
                <legend className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">{f.label}</legend>
                <div className="space-y-1.5">
                  {options.map((o) => (
                    <label key={o.value} className="flex items-center gap-2 text-sm text-ink cursor-pointer">
                      <input
                        type="radio"
                        name={`${panelId}-${f.key}`}
                        value={o.value}
                        checked={values[f.key] === o.value}
                        onChange={() => onChange(f.key, o.value)}
                        className="w-4 h-4 accent-plum"
                      />
                      {o.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          })}
          <button
            type="button"
            onClick={onClear}
            disabled={active === 0}
            className="text-sm font-medium text-plum hover:text-brand disabled:opacity-40 disabled:pointer-events-none rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}

// Funnel button: a popover with ready-made ranges (today, past week, ...) and a custom range calendar.
function DateRangeMenu({ label, from, to, onChange }) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  const wrapRef = useRef(null);
  const btnRef = useRef(null);
  const panelId = useId();
  const active = from || to ? 1 : 0;
  const activePreset = PRESETS.find((p) => { const [f, t] = p.range(); return f === from && t === to; });
  const showCalendar = custom || (active && !activePreset);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); btnRef.current?.focus(); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const chip = (on) => cn(
    'px-3 py-1.5 text-sm font-medium rounded-lg border transition-colors motion-reduce:transition-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60',
    on ? 'bg-brand text-mist border-brand' : 'bg-white text-ink border-plum-muted/70 hover:bg-lilac-soft/60'
  );
  return (
    <div className="relative" ref={wrapRef}>
      <button
        ref={btnRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label="Filter by date"
        title="Filter by date"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border border-plum-muted/70 bg-white/70 text-ink hover:bg-lilac-soft/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 transition-colors motion-reduce:transition-none cursor-pointer"
      >
        <Filter className="w-4 h-4" aria-hidden="true" />
        {active > 0 && <span className="w-2 h-2 rounded-full bg-brand" aria-label="Date filter active" />}
      </button>
      {open && (
        <div id={panelId} role="group" aria-label="Date filter"
          className="absolute left-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-plum-muted/70 bg-white shadow-lg p-4 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button key={p.id} type="button" aria-pressed={activePreset?.id === p.id} className={chip(activePreset?.id === p.id)}
                onClick={() => { const [f, t] = p.range(); onChange(f, t); setCustom(false); }}>
                {p.label}
              </button>
            ))}
            <button type="button" aria-pressed={!!showCalendar} className={chip(!!showCalendar)} onClick={() => setCustom((c) => !c)}>
              Custom range
            </button>
          </div>
          {showCalendar && <DateRangePicker from={from} to={to} onChange={onChange} />}
          <button type="button" onClick={() => { onChange('', ''); setCustom(false); }} disabled={!active}
            className="text-sm font-medium text-plum hover:text-brand disabled:opacity-40 disabled:pointer-events-none rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 cursor-pointer">
            Clear dates
          </button>
        </div>
      )}
    </div>
  );
}

function SortIcon({ active, dir }) {
  const cls = 'w-3.5 h-3.5';
  if (!active) return <ArrowUpDown className={cn(cls, 'text-plum-muted')} aria-hidden="true" />;
  return dir === 'asc' ? <ArrowUp className={cn(cls, 'text-plum')} aria-hidden="true" /> : <ArrowDown className={cn(cls, 'text-plum')} aria-hidden="true" />;
}

function DataTableInner({
  rows,
  columns,
  getHref,
  searchKeys,
  searchPlaceholder = 'Search…',
  filters = [],
  views,
  dateFilter,
  defaultFilters,
  defaultSort,
  pageSize = 25,
  selectable = true,
  exportName,
  actions,
  emptyMessage = 'Nothing here yet.',
  noMatchMessage = 'No results match your search or filters.',
  summary,
}) {
  const router = useRouter();
  const cols = useMemo(() => columns.map(resolveColumn), [columns]);
  const sortableKeys = useMemo(() => cols.filter((c) => c.sortable).map((c) => c.key), [cols]);
  const filterCfg = useMemo(
    () => [
      ...filters.map((f) => ({ ...f, default: defaultFilters?.[f.key] ?? 'all' })),
      ...(views ? [{ key: views.key, options: views.options, default: defaultFilters?.[views.key] ?? 'all', isView: true }] : []),
    ],
    [filters, views, defaultFilters]
  );
  const state = useTableState({ sortableKeys, defaultSort, filters: filterCfg });
  const { q, sort, dir, filters: fv } = state;

  // Search box: local text for instant typing, debounced into the URL.
  const [text, setText] = useState(q);
  const timer = useRef(null);
  const lastWritten = useRef(q);
  useEffect(() => () => clearTimeout(timer.current), []);
  // Sync the input from the URL only for external changes (Back, clear): never while a debounce is
  // pending, and not for the value this component itself just wrote.
  useEffect(() => {
    if (timer.current !== null || q === lastWritten.current) return;
    lastWritten.current = q;
    setText(q);
  }, [q]);
  const onSearch = (value) => {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      lastWritten.current = value;
      state.setQ(value);
    }, 250);
  };

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const getters = (searchKeys ?? cols.map((c) => c.plain)).map((k) =>
      typeof k === 'function' ? k : (r) => {
        const v = k.split('.').reduce((o, p) => o?.[p], r);
        return v && typeof v === 'object' ? [v.name, v.email].filter(Boolean).join(' ') : v;
      }
    );
    let out = rows;
    if (dateFilter && (state.from || state.to)) {
      const [lo, hi] = rangeBounds(state.from, state.to);
      out = out.filter((r) => {
        const t = timeOf(r[dateFilter.key]);
        return t !== null && (lo === null || t >= lo) && (hi === null || t <= hi);
      });
    }
    if (needle) out = out.filter((r) => getters.some((g) => String(g(r) ?? '').toLowerCase().includes(needle)));
    for (const f of filterCfg) {
      const v = fv[f.key];
      if (v === 'all') continue;
      out = out.filter((r) => {
        if (f.match) return f.match(r, v);
        const x = r[f.key];
        return Array.isArray(x) ? x.includes(v) : x === v;
      });
    }
    const col = cols.find((c) => c.key === sort);
    if (col) {
      const sign = dir === 'desc' ? -1 : 1;
      out = [...out].sort((a, b) => {
        const x = col.sortValue(a);
        const y = col.sortValue(b);
        const xe = x === null || x === undefined || x === '';
        const ye = y === null || y === undefined || y === '';
        if (xe || ye) return xe === ye ? 0 : xe ? 1 : -1;
        return sign * compare(x, y);
      });
    }
    return out;
  }, [rows, cols, q, fv, filterCfg, searchKeys, sort, dir, dateFilter, state.from, state.to]);

  // Counts for the view buttons follow the date range, not the chosen view.
  const viewCounts = useMemo(() => {
    if (!views) return null;
    const [lo, hi] = rangeBounds(state.from, state.to);
    const counts = { all: 0 };
    for (const r of rows) {
      if (dateFilter && (lo !== null || hi !== null)) {
        const t = timeOf(r[dateFilter.key]);
        if (t === null || (lo !== null && t < lo) || (hi !== null && t > hi)) continue;
      }
      counts.all += 1;
      counts[r[views.key]] = (counts[r[views.key]] ?? 0) + 1;
    }
    return counts;
  }, [rows, views, dateFilter, state.from, state.to]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(state.page, totalPages);
  const start = (page - 1) * pageSize;
  const pageRows = filtered.slice(start, start + pageSize);

  // Selection (by row id), cleared whenever the filtered set changes.
  const [selected, setSelected] = useState(() => new Set());
  const setKey = `${q}|${JSON.stringify(fv)}|${rows.length}`;
  const [seenKey, setSeenKey] = useState(setKey);
  if (setKey !== seenKey) {
    setSeenKey(setKey);
    setSelected(new Set());
  }
  const pageIds = pageRows.map((r) => r.id);
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  const someOnPage = pageIds.some((id) => selected.has(id));
  const headCheck = useRef(null);
  useEffect(() => {
    if (headCheck.current) headCheck.current.indeterminate = someOnPage && !allOnPage;
  }, [someOnPage, allOnPage]);

  const toggleAll = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      for (const id of pageIds) (allOnPage ? next.delete(id) : next.add(id));
      return next;
    });
  const toggleOne = (id) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  function exportCsv() {
    const list = selected.size > 0 ? filtered.filter((r) => selected.has(r.id)) : filtered;
    downloadCsv(exportName, toCsv(cols.filter((c) => !c.noExport), list));
  }

  function onSort(col) {
    if (sort === col.key) state.setSort(col.key, dir === 'asc' ? 'desc' : 'asc');
    else state.setSort(col.key, 'asc');
  }

  function onRowClick(e, row) {
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.target.closest('a,button,input,label,select,textarea')) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    const href = hrefFor(getHref, row);
    if (href) router.push(href);
  }

  const colSpan = cols.length + (selectable ? 1 : 0);
  const firstText = (r) => cols[0]?.plain(r) || String(r.id);

  return (
    <div>
      {views && (
        <div role="group" aria-label="View by status" className="flex flex-wrap gap-2 mb-4">
          {[{ value: 'all', label: 'All' }, ...views.options].map((o) => {
            const on = fv[views.key] === o.value;
            return (
              <button
                key={o.value}
                type="button"
                aria-pressed={on}
                onClick={() => state.setFilter(views.key, o.value)}
                className={cn(
                  'inline-flex items-center gap-2 px-3.5 py-1.5 text-sm font-medium rounded-full border transition-colors motion-reduce:transition-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60',
                  on ? 'bg-brand text-mist border-brand' : 'bg-white/70 text-ink border-plum-muted/70 hover:bg-lilac-soft/60'
                )}
              >
                {o.label}
                <span className={cn('text-xs', on ? 'text-mist/80' : 'text-plum-muted')}>{viewCounts?.[o.value] ?? 0}</span>
              </button>
            );
          })}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <SearchInput value={text} onChange={onSearch} placeholder={searchPlaceholder} aria-label={searchPlaceholder.replace(/[….]+$/, '')} className="flex-1 min-w-48 max-w-md" />
        {filterCfg.some((f) => !f.isView) && (
          <FilterMenu filters={filterCfg.filter((f) => !f.isView)} values={fv} onChange={state.setFilter} onClear={state.clearFilters} />
        )}
        {dateFilter && (
          <DateRangeMenu label={dateFilter.label ?? 'Date and time'} from={state.from} to={state.to} onChange={state.setRange} />
        )}
        <div className="flex items-center gap-2 ml-auto">
          {exportName && (
            <button
              type="button"
              onClick={exportCsv}
              disabled={total === 0}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border border-brand text-plum hover:bg-brand hover:text-mist disabled:opacity-40 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 transition-colors motion-reduce:transition-none cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              {selected.size > 0 ? `Export ${selected.size} selected` : 'Export'}
            </button>
          )}
          {actions}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-lilac/50 overflow-hidden">
        {selected.size > 0 && (
          <div className="flex items-center gap-3 px-4 py-2 text-sm bg-brand/15 border-b border-lilac/50 text-plum" role="status">
            <span className="font-medium">{selected.size} selected</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              className="inline-flex items-center gap-1 font-medium underline underline-offset-2 hover:text-brand rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" /> Clear
            </button>
          </div>
        )}
        <div className="overflow-x-auto scroll-shadow-x">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-lilac/50 bg-mist/40 text-left">
                {selectable && (
                  <th scope="col" className="w-10 pl-4 pr-2 py-3">
                    <input
                      ref={headCheck}
                      type="checkbox"
                      aria-label="Select all rows on this page"
                      checked={allOnPage}
                      onChange={toggleAll}
                      disabled={pageRows.length === 0}
                      className="w-4 h-4 accent-plum cursor-pointer"
                    />
                  </th>
                )}
                {cols.map((c) => {
                  const isSort = c.sortable && sort === c.key;
                  return (
                    <th
                      key={c.key}
                      scope="col"
                      aria-sort={c.sortable ? (isSort ? (dir === 'asc' ? 'ascending' : 'descending') : 'none') : undefined}
                      className={cn(
                        'px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted whitespace-nowrap',
                        c.align === 'right' ? 'text-right' : 'text-left',
                        c.hideBelow && HIDE[c.hideBelow]
                      )}
                    >
                      {c.sortable ? (
                        <button
                          type="button"
                          onClick={() => onSort(c)}
                          className={cn(
                            'inline-flex items-center gap-1.5 uppercase tracking-wide rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 cursor-pointer hover:text-plum',
                            c.align === 'right' && 'flex-row-reverse',
                            isSort && 'text-plum'
                          )}
                        >
                          {c.label}
                          <SortIcon active={isSort} dir={dir} />
                        </button>
                      ) : (
                        c.label
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={colSpan} className="px-4 py-16 text-center text-muted">
                    {rows.length === 0 ? emptyMessage : noMatchMessage}
                  </td>
                </tr>
              ) : (
                pageRows.map((row) => {
                  const href = hrefFor(getHref, row);
                  const isSel = selected.has(row.id);
                  return (
                    <tr
                      key={row.id}
                      onClick={(e) => onRowClick(e, row)}
                      className={cn(
                        'border-b border-lilac/30 last:border-0 transition-colors motion-reduce:transition-none',
                        'hover:bg-lilac-soft/40 focus-within:bg-lilac-soft/40 focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-brand',
                        href && 'cursor-pointer',
                        isSel && 'bg-brand/10'
                      )}
                    >
                      {selectable && (
                        <td className="w-10 pl-4 pr-2 py-4">
                          <input
                            type="checkbox"
                            aria-label={`Select ${firstText(row)}`}
                            checked={isSel}
                            onChange={() => toggleOne(row.id)}
                            className="w-4 h-4 accent-plum cursor-pointer"
                          />
                        </td>
                      )}
                      {cols.map((c, i) => (
                        <td
                          key={c.key}
                          className={cn(
                            'px-4 py-4 text-ink/90 align-middle',
                            c.align === 'right' && 'text-right',
                            i === 0 && 'min-w-40 max-w-80',
                            c.hideBelow && HIDE[c.hideBelow],
                            c.className
                          )}
                        >
                          {i === 0 && href ? (
                            <Link href={href} className="block focus:outline-none">
                              {c.render(row)}
                            </Link>
                          ) : (
                            c.render(row)
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-lilac/50 text-sm text-muted">
          <p aria-live="polite">
            {summary
              ? summary(total, rows.length)
              : total === 0
                ? 'No results'
                : `Showing ${start + 1}–${start + pageRows.length} of ${total}`}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous page"
              disabled={page <= 1}
              onClick={() => state.setPage(page - 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-plum-muted/70 text-plum hover:bg-lilac-soft/60 disabled:opacity-40 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" /> Prev
            </button>
            <span className="tabular-nums">Page {page} of {totalPages}</span>
            <button
              type="button"
              aria-label="Next page"
              disabled={page >= totalPages}
              onClick={() => state.setPage(page + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-plum-muted/70 text-plum hover:bg-lilac-soft/60 disabled:opacity-40 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 cursor-pointer"
            >
              Next <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DataTable(props) {
  return (
    <Suspense fallback={<DataTableSkeleton columns={props.columns?.length ?? 5} selectable={props.selectable ?? true} />}>
      <DataTableInner {...props} />
    </Suspense>
  );
}
