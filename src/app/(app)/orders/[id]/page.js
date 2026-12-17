import { notFound } from 'next/navigation';
import { getOrder } from '@/lib/services/orderService';
import OrderDetail from '@/components/orders/OrderDetail';
import LoadError from '@/components/ui/LoadError';
import BackLink from '@/components/ui/BackLink';

export default async function OrderDetailPage({ params }) {
  const { id } = await params;
  let order;
  try {
    order = await getOrder(id);
  } catch (err) {
    return (
      <div className="p-4 sm:p-6">
        <BackLink href="/orders">Orders</BackLink>
        <LoadError error={err} href={`/orders/${id}`} what="this order" />
      </div>
    );
  }
  if (!order) notFound();

  // key: OrderDetail keeps the order in local state, so a new id must start fresh.
  return <OrderDetail key={order.id} order={order} />;
}
