'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Calendar, Pencil, Trash2 } from 'lucide-react';
import BackLink from '@/components/ui/BackLink';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { deleteProductAction } from '@/lib/actions/productActions';
import { parseDetailText } from '@/lib/detailText';
import { cn, formatCurrency, formatDate } from '@/lib/utils';

export default function ProductDetail({ product }) {
  const router = useRouter();
  const [active, setActive] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const images = product.images;
  const main = images[active] ?? images[0];

  function closeDialog() {
    setConfirming(false);
    setDeleteError(null);
  }

  async function handleDelete() {
    setDeleting(true);
    setDeleteError(null);
    const res = await deleteProductAction(product.id);
    if (res.ok) {
      router.push('/products');
      router.refresh();
      return;
    }
    setDeleting(false);
    setDeleteError(res.error);
  }

  return (
    <div className="p-4 sm:p-6 space-y-5">
      <BackLink href="/products">Products</BackLink>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted uppercase tracking-wider mb-0.5">Product</p>
          <h1 className="t-page-title">{product.title}</h1>
          <p className="mt-1 text-lg font-serif font-semibold text-ink">{formatCurrency(product.amount)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/products/${product.id}/edit`}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border border-plum-muted/70 bg-white/70 text-ink hover:bg-lilac-soft/60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" /> Edit
          </Link>
          <Button variant="danger" onClick={() => setConfirming(true)}>
            <Trash2 className="w-4 h-4" aria-hidden="true" /> Delete
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-6 items-start">
        <section aria-label="Product images" className="space-y-3">
          {main ? (
            <div className="relative w-full aspect-square rounded-xl overflow-hidden border border-lilac/30 bg-lilac/10">
              <Image
                src={main.url}
                alt={`${product.title}, image ${images.indexOf(main) + 1} of ${images.length}`}
                fill
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="object-cover"
                priority
              />
            </div>
          ) : (
            <div className="w-full aspect-video rounded-xl border border-dashed border-lilac/50 flex items-center justify-center text-sm text-muted">
              No images
            </div>
          )}
          {images.length > 1 && (
            <ul className="grid grid-cols-5 sm:grid-cols-6 gap-2">
              {images.map((img, i) => (
                <li key={img.id}>
                  <button
                    type="button"
                    onClick={() => setActive(i)}
                    aria-label={`Show image ${i + 1} of ${images.length}`}
                    aria-pressed={main?.id === img.id}
                    className={cn(
                      'relative block w-full aspect-square rounded-lg overflow-hidden border bg-lilac/10 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60',
                      main?.id === img.id ? 'border-brand ring-2 ring-brand/20' : 'border-lilac/30 hover:border-brand'
                    )}
                  >
                    <Image src={img.url} alt="" fill sizes="96px" className="object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-5">
          {product.description && (
            <Section title="Description">
              <p className="text-sm text-ink/80 leading-relaxed whitespace-pre-line">{product.description}</p>
            </Section>
          )}

          {product.details.map((d) => {
            const { intro, items } = parseDetailText(d.paragraph);
            return (
              <Section key={d.id} title={d.title}>
                {d.subtitle && <p className="text-sm font-medium text-ink mb-1">{d.subtitle}</p>}
                {intro && <p className="text-sm text-ink/80 leading-relaxed whitespace-pre-line">{intro}</p>}
                {items.length > 0 && (
                  <ul className={`space-y-1.5 ${intro ? 'mt-2' : ''}`}>
                    {items.map((item, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-ink/80">
                        <span className="w-1.5 h-1.5 rounded-full bg-brand mt-1.5 shrink-0" aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                )}
              </Section>
            );
          })}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted pt-2 border-t border-lilac/20">
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            {product.createdAt && <span>Added {formatDate(product.createdAt)}</span>}
            {product.updatedAt && <span>Updated {formatDate(product.updatedAt)}</span>}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirming}
        title={`Delete “${product.title}”?`}
        confirmLabel="Delete product"
        danger
        busy={deleting}
        error={deleteError}
        onConfirm={handleDelete}
        onCancel={closeDialog}
      >
        Its details and images are permanently removed. Past orders keep their record of it.
      </ConfirmDialog>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="bg-white rounded-xl border border-lilac/30 p-5">
      <h2 className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">{title}</h2>
      {children}
    </section>
  );
}
