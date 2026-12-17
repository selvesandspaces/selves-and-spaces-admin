import Link from 'next/link';
import Image from 'next/image';
import { formatCurrency } from '@/lib/utils';

// A plain link to the product page (no popup, no client state).
export default function ProductCard({ product }) {
  const thumb = product.images[0]?.url;

  return (
    <Link
      href={`/products/${product.id}`}
      className="bg-white rounded-xl border border-lilac/30 p-5 flex flex-col gap-3 hover:border-brand hover:shadow-md transition motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
    >
      {thumb && (
        <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-lilac/10 border border-lilac/20">
          <Image src={thumb} alt="" fill sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover" />
        </div>
      )}

      <div>
        <p className="text-sm font-semibold text-ink leading-snug">{product.title}</p>
        <p className="text-xs text-muted mt-1 line-clamp-2">{product.description}</p>
      </div>

      <div className="flex items-center justify-between mt-auto pt-2 border-t border-lilac/20">
        <span className="t-card-title">{formatCurrency(product.amount)}</span>
        <span className="text-xs text-muted">
          {product.images.length} image{product.images.length !== 1 ? 's' : ''}
        </span>
      </div>
    </Link>
  );
}
