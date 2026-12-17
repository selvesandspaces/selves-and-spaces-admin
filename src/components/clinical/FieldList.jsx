import Link from 'next/link';
import { Pencil } from 'lucide-react';

// Every field of a record as a table row: label, value (or "No information") and, for editors, a pencil on filled
// fields / "Add" on empty ones, both opening the form on that field.
// items: [{ key, label, value, edit? }]  (value may be text or JSX; edit: false hides the action)
export default function FieldList({ items, editBase }) {
  return (
    <dl className="text-sm divide-y divide-lilac/30 border-t border-lilac/30">
      {items.map((it) => (
        <div key={it.key} className="grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[200px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-4">
          <dt className="text-plum-muted col-span-2 sm:col-span-1">{it.label}</dt>
          <dd className={it.value ? 'text-ink whitespace-pre-wrap break-words' : 'text-plum-muted'}>{it.value || 'No information'}</dd>
          {editBase && it.edit !== false ? (
            <Link href={`${editBase}?field=${it.key}`}
              aria-label={`${it.value ? 'Edit' : 'Add'} ${it.label.toLowerCase()}`}
              className={it.value
                ? 'p-1.5 rounded-md text-plum-muted hover:text-plum hover:bg-brand/10'
                : 'px-1.5 py-1 font-semibold text-plum hover:underline'}>
              {it.value ? <Pencil className="w-4 h-4" aria-hidden="true" /> : 'Add'}
            </Link>
          ) : <span />}
        </div>
      ))}
    </dl>
  );
}
