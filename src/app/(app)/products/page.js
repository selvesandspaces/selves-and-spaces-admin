import Link from 'next/link';
import { Plus } from 'lucide-react';
import { getProducts } from '@/lib/services/productService';
import PageHeader from '@/components/ui/PageHeader';
import ProductsTable from '@/components/products/ProductsTable';
import LoadError from '@/components/ui/LoadError';
import { buttonClasses } from '@/components/ui/buttonStyles';

const ADD_BUTTON = (
  <Link
    href="/products/new"
    className={buttonClasses({ size: 'md' })}
  >
    <Plus className="w-4 h-4" aria-hidden="true" /> Add product
  </Link>
);

export default async function ProductsPage() {
  let products;
  try {
    products = await getProducts();
  } catch (err) {
    return (
      <div className="p-4 sm:p-6">
        <PageHeader title="Products" actions={ADD_BUTTON} />
        <LoadError error={err} href="/products" what="products" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6">
      <PageHeader title="Products" count={products.length} actions={ADD_BUTTON} />
      <ProductsTable products={products} />
    </div>
  );
}
