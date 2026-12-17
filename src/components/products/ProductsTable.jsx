'use client';

import { useState } from 'react';
import { LayoutGrid, Table2 } from 'lucide-react';
import Image from 'next/image';
import DataTable from '@/components/ui/DataTable';
import SearchInput from '@/components/ui/SearchInput';
import { useSearch } from '@/hooks/useSearch';
import { cn } from '@/lib/utils';
import ProductCard from './ProductCard';

const SEARCH_KEYS = ['title', 'description'];

function ProductCell({ title, description, image }) {
  return (
    <span className="flex items-center gap-3 min-w-0">
      {image ? (
        <span className="relative w-10 h-10 rounded-lg overflow-hidden border border-lilac/20 bg-lilac/10 shrink-0">
          <Image src={image} alt="" fill sizes="40px" className="object-cover" />
        </span>
      ) : (
        <span className="w-10 h-10 rounded-lg bg-lilac/20 shrink-0" aria-hidden="true" />
      )}
      <span className="min-w-0">
        <span className="block text-sm font-medium text-ink truncate">{title}</span>
        {description ? <span className="block text-xs text-muted truncate max-w-xs">{description}</span> : null}
      </span>
    </span>
  );
}

const COLUMNS = [
  {
    key: 'title',
    label: 'Product',
    sortable: true,
    render: (r) => <ProductCell title={r.title} description={r.description} image={r.image} />,
    csvValue: (r) => r.title,
  },
  { key: 'amount', label: 'Price', type: 'money', sortable: true, align: 'right' },
  { key: 'imageCount', label: 'Images', hideBelow: 'sm' },
  { key: 'updatedAt', label: 'Updated', type: 'date', sortable: true, hideBelow: 'md' },
];

function ViewToggle({ view, setView }) {
  const btn = (v, Icon, label) => (
    <button
      type="button"
      onClick={() => setView(v)}
      aria-label={label}
      aria-pressed={view === v}
      className={cn('p-2 transition-colors cursor-pointer', view === v ? 'bg-brand text-mist' : 'bg-white text-plum-muted hover:bg-mist')}
    >
      <Icon className="w-4 h-4" aria-hidden="true" />
    </button>
  );
  return (
    <div className="flex border border-lilac/40 rounded-lg overflow-hidden">
      {btn('table', Table2, 'Table view')}
      {btn('grid', LayoutGrid, 'Grid view')}
    </div>
  );
}

// products: full product objects (plain data) from the server page.
export default function ProductsTable({ products }) {
  const [view, setView] = useState('table');
  const rows = products.map((p) => ({
    id: p.id,
    title: p.title,
    description: p.description,
    image: p.images[0]?.url ?? '',
    amount: p.amount,
    imageCount: String(p.images.length),
    updatedAt: p.updatedAt || p.createdAt,
  }));
  const { query, setQuery, filtered } = useSearch(products, SEARCH_KEYS);

  if (view === 'table') {
    return (
      <DataTable
        rows={rows}
        columns={COLUMNS}
        getHref="/products/{id}"
        searchKeys={SEARCH_KEYS}
        defaultSort={{ key: 'updatedAt', dir: 'desc' }}
        searchPlaceholder="Search products…"
        exportName="products"
        actions={<ViewToggle view={view} setView={setView} />}
        emptyMessage="No products yet."
        noMatchMessage="No products match your search."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex-1 min-w-48 max-w-sm">
          <SearchInput value={query} onChange={setQuery} placeholder="Search products…" aria-label="Search products" />
        </div>
        <div className="ml-auto"><ViewToggle view={view} setView={setView} /></div>
      </div>
      <p className="text-xs text-muted" aria-live="polite">
        {filtered.length} product{filtered.length !== 1 ? 's' : ''} found
      </p>
      {filtered.length === 0 ? (
        <p className="text-center text-sm text-muted py-10">No products found.</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}
