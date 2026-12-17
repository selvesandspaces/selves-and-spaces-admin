import { getOrders, toOrderSummary } from '@/lib/services/orderService';
import PageHeader from '@/components/ui/PageHeader';
import DataTable from '@/components/ui/DataTable';
import LoadError from '@/components/ui/LoadError';

const COLUMNS = [
  { key: 'customer', label: 'Customer', type: 'person', sortable: true },
  { key: 'itemsLabel', label: 'Items', hideBelow: 'sm' },
  { key: 'total', label: 'Total', type: 'money', sortable: true, align: 'right' },
  { key: 'createdAt', label: 'Placed', type: 'datetime', sortable: true, hideBelow: 'md' },
  { key: 'deliveryStatus', label: 'Delivery', type: 'badge' },
];

const VIEWS = {
  key: 'deliveryStatus',
  options: [
    { value: 'order_placed', label: 'Order placed' },
    { value: 'in_transit', label: 'In transit' },
    { value: 'delivered', label: 'Delivered' },
  ],
};
const DATE_FILTER = { key: 'createdAt', label: 'Placed' };

export default async function OrdersPage() {
  let orders;
  try {
    orders = (await getOrders()).map(toOrderSummary);
  } catch (err) {
    return (
      <div className="p-4 sm:p-6">
        <PageHeader title="Orders" />
        <LoadError error={err} href="/orders" what="orders" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6">
      <PageHeader title="Orders" count={orders.length} />
      <DataTable
        rows={orders}
        columns={COLUMNS}
        getHref="/orders/{id}"
        searchKeys={['id', 'customer.name', 'customer.email', 'customer.phone']}
        views={VIEWS}
        dateFilter={DATE_FILTER}
        defaultSort={{ key: 'createdAt', dir: 'desc' }}
        searchPlaceholder="Search orders…"
        exportName="orders"
        emptyMessage="No orders yet."
        noMatchMessage="No orders match your search or filters."
      />
    </div>
  );
}
