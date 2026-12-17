'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useSearchParams, usePathname, useRouter } from 'next/navigation';

/**
 * URL-synced table state: ?q=&sort=&dir=&page=&<filterKey>=
 * config: {
 *   sortableKeys: string[],
 *   defaultSort?: { key, dir },
 *   filters?: [{ key, options: [{value,label}], default?: string }]   // default 'all'
 *   Also ?from=&to= (date range, 'YYYY-MM-DD'), read as `from` / `to`.
 * }
 * Values are validated on read, so a hand-edited URL falls back to defaults. 'all' (clear) is always valid. Default values are
 * omitted from the URL. Changing q / filters / sort resets page to 1.
 */
export function useTableState({ sortableKeys = [], defaultSort, filters = [] }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const defKey = defaultSort?.key ?? null;
  const defDir = defaultSort?.dir === 'desc' ? 'desc' : 'asc';

  const q = searchParams.get('q') ?? '';
  const rawSort = searchParams.get('sort');
  const sort = rawSort && sortableKeys.includes(rawSort) ? rawSort : defKey;
  const rawDir = searchParams.get('dir');
  const dir = rawDir === 'asc' || rawDir === 'desc' ? rawDir : defDir;
  const rawPage = Number(searchParams.get('page'));
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

  const from = searchParams.get('from') ?? '';
  const to = searchParams.get('to') ?? '';

  const filterValues = {};
  for (const f of filters) {
    const def = f.default ?? 'all';
    const raw = searchParams.get(f.key);
    filterValues[f.key] = raw !== null && (raw === 'all' || f.options.some((o) => o.value === raw)) ? raw : def;
  }

  const paramString = searchParams.toString();
  // Latest known query string (updated by navigation and by our own writes), so a delayed update
  // (e.g. the debounced search) never rebuilds the URL from stale params.
  const latestParams = useRef(paramString);
  useEffect(() => {
    latestParams.current = paramString;
  }, [paramString]);

  // patch: { q?, sort?, dir?, page?, [filterKey]? }. Anything that is not `page` resets the page.
  const update = useCallback(
    (patch) => {
      const params = new URLSearchParams(latestParams.current);
      const set = (key, value, def) => {
        if (value === undefined || value === null || value === '' || value === def) params.delete(key);
        else params.set(key, String(value));
      };
      const resetPage = Object.keys(patch).some((k) => k !== 'page');
      for (const [k, v] of Object.entries(patch)) {
        if (k === 'q') set('q', v, '');
        else if (k === 'sort') set('sort', v, defKey);
        else if (k === 'dir') set('dir', v, defDir);
        else if (k === 'page') set('page', v, 1);
        else if (k === 'from' || k === 'to') set(k, v, '');
        else {
          const f = filters.find((x) => x.key === k);
          if (f) set(k, v, f.default ?? 'all');
        }
      }
      if (resetPage) params.delete('page');
      const qs = params.toString();
      latestParams.current = qs;
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    // filters is rebuilt by callers each render; its content is static config.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pathname, router, defKey, defDir]
  );

  const setQ = useCallback((value) => update({ q: value }), [update]);
  const setPage = useCallback((value) => update({ page: value }), [update]);
  const setFilter = useCallback((key, value) => update({ [key]: value }), [update]);
  const setSort = useCallback(
    (key, nextDir) => update({ sort: key, dir: nextDir }),
    [update]
  );
  const setRange = useCallback((f, t) => update({ from: f, to: t }), [update]);
  const clearFilters = useCallback(() => {
    const patch = {};
    for (const f of filters) patch[f.key] = 'all';
    update(patch);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [update]);

  return { q, sort, dir, page, from, to, setRange, filters: filterValues, setQ, setPage, setFilter, setSort, clearFilters };
}
