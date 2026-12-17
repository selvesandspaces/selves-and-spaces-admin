import { notFound } from 'next/navigation';
import { requireArea } from '@/lib/guard';
import { getProduct } from '@/lib/services/productService';
import ProductDetail from '@/components/products/ProductDetail';
import LoadError from '@/components/ui/LoadError';
import BackLink from '@/components/ui/BackLink';

export default async function ProductDetailPage({ params }) {
  await requireArea('products');
  const { id } = await params;
  let product;
  try {
    product = await getProduct(id);
  } catch (err) {
    return (
      <div className="p-4 sm:p-6">
        <BackLink href="/products">Products</BackLink>
        <LoadError error={err} href={`/products/${id}`} what="this product" />
      </div>
    );
  }
  if (!product) notFound();
  return <ProductDetail product={product} />;
}
