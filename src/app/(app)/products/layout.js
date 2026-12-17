import { requireArea } from '@/lib/guard';

export default async function ProductsLayout({ children }) {
  await requireArea('products');
  return children;
}
