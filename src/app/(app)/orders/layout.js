import { requireArea } from '@/lib/guard';

export default async function OrdersLayout({ children }) {
  await requireArea('orders');
  return children;
}
